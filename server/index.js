import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { writeFileSync, unlinkSync, existsSync, statSync } from 'node:fs';
import { join, extname, basename } from 'node:path';

import {
  all, get, insertRow, updateRow, deleteRow, nextCaseNumber, ROOT, UPLOAD_DIR,
} from './db.js';
import { RESOURCES, CASE_COLUMNS } from './resources.js';
import { seed } from './seed.js';
import {
  sendJSON, sendError, readJSON, serveStatic, sendFileDownload, HttpError,
} from './lib/http.js';
import { parseMultipart } from './lib/multipart.js';

const PORT = Number(process.env.PORT) || 4000;
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = join(ROOT, 'public');

const CLOSED_STATUSES = ['Closed', 'Declined', 'Referred Out'];
const closedList = CLOSED_STATUSES.map(() => '?').join(', ');

/* ------------------------------------------------------------------ */
/* Shared query fragments                                              */
/* ------------------------------------------------------------------ */

/** The primary client's display name, used everywhere a case is listed. */
const CLIENT_NAME_SQL = `
  (SELECT COALESCE(
            NULLIF(TRIM(COALESCE(p.first_name,'') || ' ' || COALESCE(p.last_name,'')), ''),
            p.company_name)
     FROM parties p
    WHERE p.case_id = c.id AND p.role IN ('Client','Co-Plaintiff','Minor Client')
    ORDER BY p.is_primary DESC, p.id
    LIMIT 1)`;

function caseListSQL(where = '', orderBy = 'c.updated_at DESC') {
  return `
    SELECT c.*, ${CLIENT_NAME_SQL} AS client_name
      FROM cases c
      ${where}
     ORDER BY ${orderBy}`;
}

function requireCase(id) {
  const row = get('SELECT * FROM cases WHERE id = ?', [id]);
  if (!row) throw new HttpError(404, `No case with id ${id}`);
  return row;
}

function resourceConfig(name) {
  const cfg = RESOURCES[name];
  if (!cfg) throw new HttpError(404, `Unknown resource "${name}"`);
  return cfg;
}

/* ------------------------------------------------------------------ */
/* Handlers                                                            */
/* ------------------------------------------------------------------ */

function getBootstrap() {
  const lookups = {};
  for (const row of all(
    'SELECT category, value FROM lookup_values WHERE active = 1 ORDER BY category, sort_order, value',
  )) {
    (lookups[row.category] ||= []).push(row.value);
  }
  return {
    lookups,
    users: all('SELECT * FROM users WHERE active = 1 ORDER BY role, name'),
    resources: Object.keys(RESOURCES),
  };
}

function listCases(params) {
  const clauses = [];
  const args = [];

  const q = (params.get('q') || '').trim();
  if (q) {
    clauses.push(`(
      c.case_number LIKE ? OR c.case_name LIKE ? OR c.docket_number LIKE ?
      OR ${CLIENT_NAME_SQL} LIKE ?
      OR EXISTS (SELECT 1 FROM parties p2 WHERE p2.case_id = c.id AND (
           p2.last_name LIKE ? OR p2.first_name LIKE ? OR p2.company_name LIKE ?))
    )`);
    const like = `%${q}%`;
    args.push(like, like, like, like, like, like, like);
  }

  const status = params.get('status');
  if (status) {
    clauses.push('c.status = ?');
    args.push(status);
  }

  const caseType = params.get('case_type');
  if (caseType) {
    clauses.push('c.case_type = ?');
    args.push(caseType);
  }

  const attorney = params.get('attorney');
  if (attorney) {
    clauses.push('c.attorney = ?');
    args.push(attorney);
  }

  const scope = params.get('scope') || 'open';
  if (scope === 'open' || scope === 'closed') {
    clauses.push(`c.status ${scope === 'open' ? 'NOT IN' : 'IN'} (${closedList})`);
    args.push(...CLOSED_STATUSES);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return all(caseListSQL(where), args);
}

function getCaseFull(id) {
  const record = get(caseListSQL('WHERE c.id = ?'), [id]);
  if (!record) throw new HttpError(404, `No case with id ${id}`);

  const children = {};
  for (const [name, cfg] of Object.entries(RESOURCES)) {
    children[name] = all(
      `SELECT * FROM ${cfg.table} WHERE case_id = ? ORDER BY ${cfg.order}`,
      [id],
    );
  }
  return { ...record, ...children, financials: computeFinancials(id, record) };
}

/** Settlement math: gross, fee, costs, liens and the client's net. */
function computeFinancials(caseId, record) {
  const sum = (sql) => get(sql, [caseId]).total || 0;

  const specials = sum('SELECT SUM(amount) AS total FROM damages WHERE case_id = ?');
  const billed = sum('SELECT SUM(billed_amount) AS total FROM providers WHERE case_id = ?');
  const costs = sum('SELECT SUM(amount) AS total FROM expenses WHERE case_id = ? AND reimbursable = 1');
  const liensAsserted = sum('SELECT SUM(amount_asserted) AS total FROM liens WHERE case_id = ?');
  const liensFinal = sum(
    `SELECT SUM(COALESCE(amount_final, amount_negotiated, amount_asserted)) AS total
       FROM liens WHERE case_id = ?`,
  );

  const gross = record.settlement_amount || 0;
  const feePct = record.fee_percentage ?? 33.33;
  const fee = Math.round(gross * (feePct / 100) * 100) / 100;
  // Only meaningful once the case has actually settled.
  const netToClient = gross > 0
    ? Math.round((gross - fee - costs - liensFinal) * 100) / 100
    : null;

  const bestOffer = get(
    `SELECT MAX(amount) AS total FROM negotiations
      WHERE case_id = ? AND entry_type IN ('Offer','Counter-Offer','Final Offer','Mediation Number')`,
    [caseId],
  ).total || 0;

  return {
    specials, billed, costs, liensAsserted, liensFinal,
    gross, feePct, fee, netToClient, bestOffer,
  };
}

function globalSearch(q) {
  if (!q || q.trim().length < 2) {
    return { query: q || '', cases: [], parties: [], insurance: [], notes: [], documents: [], providers: [] };
  }
  const like = `%${q.trim()}%`;
  const digits = q.replace(/\D/g, '');
  const phoneLike = digits.length >= 7 ? `%${digits}%` : null;

  const cases = all(
    `${caseListSQL(`WHERE c.case_number LIKE ? OR c.case_name LIKE ? OR c.summary LIKE ?
        OR c.incident_description LIKE ? OR c.docket_number LIKE ?
        OR c.police_report_number LIKE ? OR c.incident_location LIKE ?`)} LIMIT 40`,
    [like, like, like, like, like, like, like],
  );

  const parties = all(
    `SELECT p.*, c.case_number, c.case_name, c.status AS case_status
       FROM parties p JOIN cases c ON c.id = p.case_id
      WHERE p.first_name LIKE ? OR p.last_name LIKE ? OR p.company_name LIKE ?
         OR p.email LIKE ? OR p.ssn_last4 LIKE ? OR p.employer LIKE ?
         OR (? IS NOT NULL AND (
              REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(p.phone_mobile,''),'(',''),')',''),'-',''),' ','') LIKE ?
           OR REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(p.phone_home,''),'(',''),')',''),'-',''),' ','') LIKE ?
           OR REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(p.phone_work,''),'(',''),')',''),'-',''),' ','') LIKE ?))
      ORDER BY p.last_name, p.company_name LIMIT 60`,
    [like, like, like, like, like, like, phoneLike, phoneLike, phoneLike, phoneLike],
  );

  const insurance = all(
    `SELECT i.*, c.case_number, c.case_name
       FROM insurance i JOIN cases c ON c.id = i.case_id
      WHERE i.carrier_name LIKE ? OR i.policy_number LIKE ? OR i.claim_number LIKE ?
         OR i.adjuster_name LIKE ? OR i.insured_name LIKE ?
      ORDER BY i.carrier_name LIMIT 40`,
    [like, like, like, like, like],
  );

  const notes = all(
    `SELECT n.*, c.case_number, c.case_name
       FROM notes n JOIN cases c ON c.id = n.case_id
      WHERE n.subject LIKE ? OR n.body LIKE ? OR n.author LIKE ?
      ORDER BY n.note_date DESC LIMIT 40`,
    [like, like, like],
  );

  const documents = all(
    `SELECT d.*, c.case_number, c.case_name
       FROM documents d JOIN cases c ON c.id = d.case_id
      WHERE d.title LIKE ? OR d.description LIKE ? OR d.original_name LIKE ?
         OR d.from_party LIKE ?
      ORDER BY d.doc_date DESC LIMIT 40`,
    [like, like, like, like],
  );

  const providers = all(
    `SELECT pr.*, c.case_number, c.case_name
       FROM providers pr JOIN cases c ON c.id = pr.case_id
      WHERE pr.provider_name LIKE ? OR pr.diagnosis LIKE ? OR pr.patient_name LIKE ?
      ORDER BY pr.provider_name LIMIT 40`,
    [like, like, like],
  );

  return { query: q, cases, parties, insurance, notes, documents, providers };
}

function getDashboard() {
  const openWhere = `WHERE c.status NOT IN (${closedList})`;

  const byStatus = all(
    `SELECT status, COUNT(*) AS n FROM cases GROUP BY status ORDER BY n DESC`,
  );
  const byType = all(
    `SELECT case_type, COUNT(*) AS n FROM cases
      WHERE status NOT IN (${closedList}) GROUP BY case_type ORDER BY n DESC`,
    CLOSED_STATUSES,
  );

  const totals = get(
    `SELECT
       COUNT(*) AS all_cases,
       SUM(CASE WHEN status NOT IN (${closedList}) THEN 1 ELSE 0 END) AS open_cases,
       SUM(CASE WHEN status IN (${closedList}) THEN 1 ELSE 0 END) AS closed_cases,
       SUM(CASE WHEN in_litigation = 1 THEN 1 ELSE 0 END) AS litigation_cases
     FROM cases`,
    [...CLOSED_STATUSES, ...CLOSED_STATUSES],
  );

  const solWatch = all(
    `${caseListSQL(
      `${openWhere} AND c.sol_date IS NOT NULL AND c.sol_satisfied = 0
         AND date(c.sol_date) <= date('now', '+180 day')`,
      'date(c.sol_date)',
    )} LIMIT 25`,
    CLOSED_STATUSES,
  );

  const deadlineSQL = (condition) => all(
    `SELECT d.*, c.case_number, c.case_name
       FROM deadlines d LEFT JOIN cases c ON c.id = d.case_id
      WHERE d.completed = 0 AND d.due_date IS NOT NULL AND ${condition}
      ORDER BY date(d.due_date), d.priority DESC LIMIT 40`,
  );

  const recentNotes = all(
    `SELECT n.id, n.case_id, n.note_date, n.category, n.author, n.subject,
            substr(COALESCE(n.body,''), 1, 220) AS excerpt,
            c.case_number, c.case_name
       FROM notes n JOIN cases c ON c.id = n.case_id
      ORDER BY date(n.note_date) DESC, n.id DESC LIMIT 12`,
  );

  const financial = get(
    `SELECT
       COALESCE(SUM(settlement_amount), 0) AS settled_total,
       COUNT(settlement_amount) AS settled_count
     FROM cases
     WHERE settlement_date IS NOT NULL
       AND strftime('%Y', settlement_date) = strftime('%Y', 'now')`,
  );

  return {
    totals,
    byStatus,
    byType,
    solWatch,
    deadlines: {
      overdue: deadlineSQL(`date(d.due_date) < date('now')`),
      today: deadlineSQL(`date(d.due_date) = date('now')`),
      upcoming: deadlineSQL(`date(d.due_date) > date('now') AND date(d.due_date) <= date('now', '+30 day')`),
    },
    recentNotes,
    financial,
  };
}

function listContacts(params) {
  const clauses = [];
  const args = [];
  const q = (params.get('q') || '').trim();
  if (q) {
    const like = `%${q}%`;
    clauses.push(`(p.first_name LIKE ? OR p.last_name LIKE ? OR p.company_name LIKE ?
                   OR p.email LIKE ? OR p.phone_mobile LIKE ? OR p.employer LIKE ?)`);
    args.push(like, like, like, like, like, like);
  }
  const role = params.get('role');
  if (role) {
    clauses.push('p.role = ?');
    args.push(role);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return all(
    `SELECT p.*, c.case_number, c.case_name, c.status AS case_status
       FROM parties p JOIN cases c ON c.id = p.case_id
       ${where}
      ORDER BY COALESCE(NULLIF(p.last_name,''), p.company_name), p.first_name
      LIMIT 500`,
    args,
  );
}

function listAllDeadlines(params) {
  const clauses = ['d.due_date IS NOT NULL'];
  const args = [];

  if (params.get('completed') !== 'all') {
    clauses.push('d.completed = ?');
    args.push(params.get('completed') === '1' ? 1 : 0);
  }
  const assigned = params.get('assigned_to');
  if (assigned) {
    clauses.push('d.assigned_to = ?');
    args.push(assigned);
  }
  const from = params.get('from');
  if (from) {
    clauses.push('date(d.due_date) >= date(?)');
    args.push(from);
  }
  const to = params.get('to');
  if (to) {
    clauses.push('date(d.due_date) <= date(?)');
    args.push(to);
  }

  return all(
    `SELECT d.*, c.case_number, c.case_name
       FROM deadlines d LEFT JOIN cases c ON c.id = d.case_id
      WHERE ${clauses.join(' AND ')}
      ORDER BY date(d.due_date), d.priority DESC, d.id
      LIMIT 500`,
    args,
  );
}

/* ---------- documents with file payloads ---------- */

async function createDocument(req, caseId) {
  requireCase(caseId);
  const cfg = RESOURCES.documents;
  const contentType = req.headers['content-type'] || '';

  if (!contentType.includes('multipart/form-data')) {
    const body = await readJSON(req);
    return insertRow(cfg.table, [...cfg.columns, 'case_id'], { ...body, case_id: caseId });
  }

  const { fields, files } = await parseMultipart(req);
  const upload = files.find((f) => f.field === 'file') || files[0];

  const data = { ...fields, case_id: caseId };
  if (upload) {
    const safeExt = extname(basename(upload.filename)).slice(0, 12);
    const storedName = `${randomUUID()}${safeExt}`;
    writeFileSync(join(UPLOAD_DIR, storedName), upload.data);
    Object.assign(data, {
      stored_name: storedName,
      original_name: basename(upload.filename),
      mime_type: upload.mimeType,
      size_bytes: upload.data.length,
      title: fields.title?.trim() || basename(upload.filename),
    });
  }

  return insertRow(
    cfg.table,
    [...cfg.columns, 'case_id', 'stored_name', 'original_name', 'mime_type', 'size_bytes'],
    data,
  );
}

function downloadDocument(res, id) {
  const doc = get('SELECT * FROM documents WHERE id = ?', [id]);
  if (!doc) throw new HttpError(404, 'Document not found');
  if (!doc.stored_name) throw new HttpError(404, 'This document record has no attached file');

  const filePath = join(UPLOAD_DIR, basename(doc.stored_name));
  if (!existsSync(filePath)) throw new HttpError(410, 'Stored file is missing from disk');

  sendFileDownload(res, filePath, {
    filename: doc.original_name || doc.title,
    mimeType: doc.mime_type,
    size: statSync(filePath).size,
  });
}

function deleteDocument(id) {
  const doc = get('SELECT * FROM documents WHERE id = ?', [id]);
  if (!doc) throw new HttpError(404, 'Document not found');
  if (doc.stored_name) {
    const filePath = join(UPLOAD_DIR, basename(doc.stored_name));
    try {
      if (existsSync(filePath)) unlinkSync(filePath);
    } catch {
      // A missing or locked file shouldn't block removing the record.
    }
  }
  deleteRow('documents', id);
  return { deleted: true };
}

/* ------------------------------------------------------------------ */
/* Routing                                                             */
/* ------------------------------------------------------------------ */

const routes = [
  ['GET', /^\/api\/bootstrap$/, () => getBootstrap()],
  ['GET', /^\/api\/dashboard$/, () => getDashboard()],
  ['GET', /^\/api\/search$/, (_m, { params }) => globalSearch(params.get('q'))],
  ['GET', /^\/api\/contacts$/, (_m, { params }) => listContacts(params)],
  ['GET', /^\/api\/deadlines$/, (_m, { params }) => listAllDeadlines(params)],

  ['GET', /^\/api\/cases$/, (_m, { params }) => listCases(params)],
  ['POST', /^\/api\/cases$/, async (_m, { req }) => {
    const body = await readJSON(req);
    if (!body.case_name || !String(body.case_name).trim()) {
      throw new HttpError(400, 'case_name is required');
    }
    return insertRow('cases', CASE_COLUMNS, {
      date_opened: new Date().toISOString().slice(0, 10),
      ...body,
      case_number: body.case_number?.trim() || nextCaseNumber(),
    });
  }],

  ['GET', /^\/api\/cases\/(\d+)$/, ([id]) => getCaseFull(Number(id))],
  ['PATCH', /^\/api\/cases\/(\d+)$/, async ([id], { req }) => {
    requireCase(Number(id));
    return updateRow('cases', CASE_COLUMNS, Number(id), await readJSON(req));
  }],
  ['DELETE', /^\/api\/cases\/(\d+)$/, ([id]) => {
    requireCase(Number(id));
    for (const doc of all('SELECT id FROM documents WHERE case_id = ?', [Number(id)])) {
      deleteDocument(doc.id);
    }
    deleteRow('cases', Number(id));
    return { deleted: true };
  }],

  // Documents need file handling, so they precede the generic child routes.
  ['POST', /^\/api\/cases\/(\d+)\/documents$/, ([id], { req }) => createDocument(req, Number(id))],
  ['GET', /^\/api\/documents\/(\d+)\/file$/, ([id], { res }) => {
    downloadDocument(res, Number(id));
    return undefined; // response already streamed
  }],
  ['DELETE', /^\/api\/documents\/(\d+)$/, ([id]) => deleteDocument(Number(id))],

  ['GET', /^\/api\/cases\/(\d+)\/([a-z]+)$/, ([id, name]) => {
    requireCase(Number(id));
    const cfg = resourceConfig(name);
    return all(`SELECT * FROM ${cfg.table} WHERE case_id = ? ORDER BY ${cfg.order}`, [Number(id)]);
  }],
  ['POST', /^\/api\/cases\/(\d+)\/([a-z]+)$/, async ([id, name], { req }) => {
    requireCase(Number(id));
    const cfg = resourceConfig(name);
    const body = await readJSON(req);
    return insertRow(cfg.table, [...cfg.columns, 'case_id'], { ...body, case_id: Number(id) });
  }],
  ['PATCH', /^\/api\/([a-z]+)\/(\d+)$/, async ([name, id], { req }) => {
    const cfg = resourceConfig(name);
    if (!get(`SELECT id FROM ${cfg.table} WHERE id = ?`, [Number(id)])) {
      throw new HttpError(404, `No ${name} record with id ${id}`);
    }
    return updateRow(cfg.table, cfg.columns, Number(id), await readJSON(req));
  }],
  ['DELETE', /^\/api\/([a-z]+)\/(\d+)$/, ([name, id]) => {
    const cfg = resourceConfig(name);
    if (!deleteRow(cfg.table, Number(id))) {
      throw new HttpError(404, `No ${name} record with id ${id}`);
    }
    return { deleted: true };
  }],
];

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const path = url.pathname;
  const method = req.method === 'PUT' ? 'PATCH' : req.method;

  if (!path.startsWith('/api/')) {
    if (serveStatic(res, PUBLIC_DIR, path)) return;
    // Unknown non-API path: hand back the SPA shell so client routing works.
    if (serveStatic(res, PUBLIC_DIR, '/index.html')) return;
    sendError(res, 404, 'Not found');
    return;
  }

  try {
    for (const [routeMethod, pattern, handler] of routes) {
      const match = path.match(pattern);
      if (!match) continue;
      if (routeMethod !== method) continue;

      const result = await handler(match.slice(1), { req, res, params: url.searchParams });
      if (result !== undefined) sendJSON(res, method === 'POST' ? 201 : 200, result);
      return;
    }
    sendError(res, 404, `No route for ${req.method} ${path}`);
  } catch (err) {
    if (err instanceof HttpError) {
      sendError(res, err.status, err.message);
      return;
    }
    console.error(`[error] ${req.method} ${path}`, err);
    sendError(res, 500, 'Internal server error', err.message);
  }
});

const summary = seed();

server.listen(PORT, HOST, () => {
  console.log(`\n  CaseFile — plaintiff PI case management`);
  console.log(`  Running at http://localhost:${PORT}`);
  console.log(
    `  ${summary.cases} cases · ${summary.parties} parties · ${summary.staff} staff members\n`,
  );
});
