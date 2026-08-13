import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(__dirname, '..');
export const DATA_DIR = process.env.CASEFILE_DATA_DIR || join(ROOT, 'data');
export const UPLOAD_DIR = process.env.CASEFILE_UPLOAD_DIR || join(ROOT, 'uploads');

mkdirSync(DATA_DIR, { recursive: true });
mkdirSync(UPLOAD_DIR, { recursive: true });

const DB_PATH = join(DATA_DIR, 'casefile.db');

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  initials      TEXT,
  email         TEXT,
  phone         TEXT,
  role          TEXT,
  active        INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS lookup_values (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  category      TEXT NOT NULL,
  value         TEXT NOT NULL,
  sort_order    INTEGER NOT NULL DEFAULT 0,
  active        INTEGER NOT NULL DEFAULT 1,
  UNIQUE (category, value)
);

CREATE TABLE IF NOT EXISTS cases (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  case_number           TEXT NOT NULL UNIQUE,
  case_name             TEXT NOT NULL,
  case_type             TEXT,
  status                TEXT NOT NULL DEFAULT 'Intake',
  date_opened           TEXT,
  date_of_loss          TEXT,
  date_closed           TEXT,
  sol_date              TEXT,
  sol_satisfied         INTEGER NOT NULL DEFAULT 0,
  sol_notes             TEXT,
  incident_description  TEXT,
  incident_location     TEXT,
  incident_county       TEXT,
  incident_state        TEXT,
  police_report_number  TEXT,
  liability_status      TEXT,
  comparative_fault_pct REAL,
  in_litigation         INTEGER NOT NULL DEFAULT 0,
  court                 TEXT,
  docket_number         TEXT,
  judge                 TEXT,
  date_filed            TEXT,
  trial_date            TEXT,
  attorney              TEXT,
  paralegal             TEXT,
  referral_source       TEXT,
  fee_percentage        REAL DEFAULT 33.33,
  settlement_amount     REAL,
  settlement_date       TEXT,
  summary               TEXT,
  created_at            TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS parties (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id         INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  role            TEXT NOT NULL DEFAULT 'Client',
  party_kind      TEXT NOT NULL DEFAULT 'Person',
  is_primary      INTEGER NOT NULL DEFAULT 0,
  prefix          TEXT,
  first_name      TEXT,
  middle_name     TEXT,
  last_name       TEXT,
  suffix          TEXT,
  company_name    TEXT,
  dob             TEXT,
  ssn_last4       TEXT,
  gender          TEXT,
  marital_status  TEXT,
  address1        TEXT,
  address2        TEXT,
  city            TEXT,
  state           TEXT,
  zip             TEXT,
  phone_mobile    TEXT,
  phone_home      TEXT,
  phone_work      TEXT,
  fax             TEXT,
  email           TEXT,
  occupation      TEXT,
  employer        TEXT,
  drivers_license TEXT,
  dl_state        TEXT,
  represented_by  TEXT,
  notes           TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS insurance (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id             INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  coverage_type       TEXT,
  carrier_name        TEXT,
  insured_name        TEXT,
  policy_number       TEXT,
  claim_number        TEXT,
  adjuster_name       TEXT,
  adjuster_phone      TEXT,
  adjuster_ext        TEXT,
  adjuster_email      TEXT,
  adjuster_fax        TEXT,
  limit_per_person    REAL,
  limit_per_occurrence REAL,
  deductible          REAL,
  limits_verified     INTEGER NOT NULL DEFAULT 0,
  date_verified       TEXT,
  status              TEXT DEFAULT 'Open',
  amount_paid         REAL,
  address1            TEXT,
  city                TEXT,
  state               TEXT,
  zip                 TEXT,
  notes               TEXT,
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS providers (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id           INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  provider_name     TEXT NOT NULL,
  provider_type     TEXT,
  patient_name      TEXT,
  first_treatment   TEXT,
  last_treatment    TEXT,
  visit_count       INTEGER,
  billed_amount     REAL,
  paid_amount       REAL,
  adjusted_amount   REAL,
  records_requested TEXT,
  records_received  TEXT,
  bills_requested   TEXT,
  bills_received    TEXT,
  address1          TEXT,
  city              TEXT,
  state             TEXT,
  zip               TEXT,
  phone             TEXT,
  fax               TEXT,
  diagnosis         TEXT,
  treatment_summary TEXT,
  notes             TEXT,
  created_at        TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS damages (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id       INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  damage_type   TEXT,
  description   TEXT,
  amount        REAL,
  date_incurred TEXT,
  verified      INTEGER NOT NULL DEFAULT 0,
  notes         TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS liens (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id           INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  lien_type         TEXT,
  lienholder        TEXT,
  account_number    TEXT,
  amount_asserted   REAL,
  amount_negotiated REAL,
  amount_final      REAL,
  status            TEXT DEFAULT 'Asserted',
  contact_name      TEXT,
  contact_phone     TEXT,
  contact_email     TEXT,
  date_asserted     TEXT,
  date_resolved     TEXT,
  notes             TEXT,
  created_at        TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS expenses (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id      INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  expense_date TEXT,
  category     TEXT,
  payee        TEXT,
  description  TEXT,
  amount       REAL,
  reimbursable INTEGER NOT NULL DEFAULT 1,
  check_number TEXT,
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS negotiations (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id     INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  entry_date  TEXT,
  entry_type  TEXT,
  amount      REAL,
  carrier     TEXT,
  made_by     TEXT,
  response    TEXT,
  notes       TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id    INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  note_date  TEXT,
  category   TEXT,
  author     TEXT,
  subject    TEXT,
  body       TEXT,
  pinned     INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS documents (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id       INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  title         TEXT,
  doc_type      TEXT,
  doc_date      TEXT,
  received_date TEXT,
  from_party    TEXT,
  direction     TEXT,
  description   TEXT,
  stored_name   TEXT,
  original_name TEXT,
  mime_type     TEXT,
  size_bytes    INTEGER,
  uploaded_by   TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS deadlines (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id        INTEGER REFERENCES cases(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  deadline_type  TEXT,
  due_date       TEXT,
  due_time       TEXT,
  assigned_to    TEXT,
  priority       TEXT DEFAULT 'Normal',
  completed      INTEGER NOT NULL DEFAULT 0,
  completed_date TEXT,
  notes          TEXT,
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_parties_case      ON parties(case_id);
CREATE INDEX IF NOT EXISTS idx_parties_last      ON parties(last_name);
CREATE INDEX IF NOT EXISTS idx_insurance_case    ON insurance(case_id);
CREATE INDEX IF NOT EXISTS idx_providers_case    ON providers(case_id);
CREATE INDEX IF NOT EXISTS idx_damages_case      ON damages(case_id);
CREATE INDEX IF NOT EXISTS idx_liens_case        ON liens(case_id);
CREATE INDEX IF NOT EXISTS idx_expenses_case     ON expenses(case_id);
CREATE INDEX IF NOT EXISTS idx_negotiations_case ON negotiations(case_id);
CREATE INDEX IF NOT EXISTS idx_notes_case        ON notes(case_id);
CREATE INDEX IF NOT EXISTS idx_documents_case    ON documents(case_id);
CREATE INDEX IF NOT EXISTS idx_deadlines_case    ON deadlines(case_id);
CREATE INDEX IF NOT EXISTS idx_deadlines_due     ON deadlines(due_date, completed);
CREATE INDEX IF NOT EXISTS idx_cases_status      ON cases(status);
CREATE INDEX IF NOT EXISTS idx_cases_sol         ON cases(sol_date);
`;

db.exec(SCHEMA);

/* ------------------------------------------------------------------ */
/* Query helpers                                                       */
/* ------------------------------------------------------------------ */

/** node:sqlite rejects booleans/undefined — coerce to storable primitives. */
function bindable(v) {
  if (v === undefined || v === null) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'number' || typeof v === 'string' || typeof v === 'bigint') return v;
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

function normalizeRow(row) {
  if (!row) return row;
  for (const k of Object.keys(row)) {
    if (typeof row[k] === 'bigint') row[k] = Number(row[k]);
  }
  return row;
}

export function all(sql, params = []) {
  return db.prepare(sql).all(...params.map(bindable)).map(normalizeRow);
}

export function get(sql, params = []) {
  return normalizeRow(db.prepare(sql).get(...params.map(bindable)));
}

export function run(sql, params = []) {
  const r = db.prepare(sql).run(...params.map(bindable));
  return { changes: Number(r.changes), lastInsertRowid: Number(r.lastInsertRowid) };
}

const typeCache = new Map();

/** Declared column types for a table, e.g. { amount: 'REAL', visit_count: 'INTEGER' }. */
function columnTypes(table) {
  if (!typeCache.has(table)) {
    const info = db.prepare(`PRAGMA table_info(${table})`).all();
    const types = {};
    for (const col of info) types[col.name] = String(col.type || '').toUpperCase();
    typeCache.set(table, types);
  }
  return typeCache.get(table);
}

/**
 * HTML forms hand back everything as strings, so numeric columns arrive as
 * "12500.00" or "" — coerce them to real numbers (or NULL) before binding.
 */
function coerce(table, data) {
  const types = columnTypes(table);
  const out = {};
  for (const [key, value] of Object.entries(data)) {
    const type = types[key];
    if ((type === 'REAL' || type === 'INTEGER') && typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed === '') {
        out[key] = null;
        continue;
      }
      const num = Number(trimmed.replace(/[$,]/g, ''));
      out[key] = Number.isFinite(num) ? num : null;
      continue;
    }
    if (typeof value === 'string' && value.trim() === '') {
      out[key] = null;
      continue;
    }
    out[key] = value;
  }
  return out;
}

/** Insert a row, restricted to a whitelist of columns. Returns the new row. */
export function insertRow(table, columns, input) {
  const data = coerce(table, input);
  const cols = columns.filter((c) => data[c] !== undefined);
  if (cols.length === 0) {
    const { lastInsertRowid } = run(`INSERT INTO ${table} DEFAULT VALUES`);
    return get(`SELECT * FROM ${table} WHERE id = ?`, [lastInsertRowid]);
  }
  const placeholders = cols.map(() => '?').join(', ');
  const { lastInsertRowid } = run(
    `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`,
    cols.map((c) => data[c]),
  );
  return get(`SELECT * FROM ${table} WHERE id = ?`, [lastInsertRowid]);
}

/** Update a row, restricted to a whitelist of columns. Returns the updated row. */
export function updateRow(table, columns, id, input) {
  const data = coerce(table, input);
  const cols = columns.filter((c) => data[c] !== undefined);
  if (cols.length > 0) {
    const setSql = cols.map((c) => `${c} = ?`).join(', ');
    run(
      `UPDATE ${table} SET ${setSql}, updated_at = datetime('now') WHERE id = ?`,
      [...cols.map((c) => data[c]), id],
    );
  }
  return get(`SELECT * FROM ${table} WHERE id = ?`, [id]);
}

export function deleteRow(table, id) {
  return run(`DELETE FROM ${table} WHERE id = ?`, [id]).changes > 0;
}

/** Next sequential case number for the current year, e.g. 2026-0007. */
export function nextCaseNumber() {
  const year = new Date().getFullYear();
  const row = get(
    `SELECT case_number FROM cases WHERE case_number LIKE ?
     ORDER BY case_number DESC LIMIT 1`,
    [`${year}-%`],
  );
  const seq = row ? Number(row.case_number.split('-')[1]) + 1 : 1;
  return `${year}-${String(seq).padStart(4, '0')}`;
}
