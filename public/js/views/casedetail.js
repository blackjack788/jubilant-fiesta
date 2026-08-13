import { api } from '../api.js';
import { toast, confirmDialog } from '../ui.js';
import {
  esc, fmtDate, statusBadge, solTone, fmtMoney, daysUntil, relativeDays, partyName, truncate,
} from '../util.js';

import * as tabCase from './tabs/case.js';
import * as tabParties from './tabs/parties.js';
import * as tabInsurance from './tabs/insurance.js';
import * as tabMedical from './tabs/medical.js';
import * as tabDamages from './tabs/damages.js';
import * as tabNotes from './tabs/notes.js';
import * as tabFiles from './tabs/files.js';
import * as tabDeadlines from './tabs/deadlines.js';

const TABS = [
  { key: 'case', label: 'Case', module: tabCase },
  { key: 'parties', label: 'Parties', module: tabParties, countKey: 'parties' },
  { key: 'insurance', label: 'Insurance', module: tabInsurance, countKey: 'insurance' },
  { key: 'medical', label: 'Medical', module: tabMedical, countKey: 'providers' },
  { key: 'damages', label: 'Damages & Settlement', module: tabDamages },
  { key: 'notes', label: 'Notes', module: tabNotes, countKey: 'notes' },
  { key: 'files', label: 'Files', module: tabFiles, countKey: 'documents' },
  { key: 'deadlines', label: 'Deadlines', module: tabDeadlines, countKey: 'deadlines' },
];

function factsHTML(data) {
  const sol = solTone(data.sol_date, data.sol_satisfied);
  const openDeadlines = data.deadlines.filter((d) => !d.completed);
  const nextDeadline = openDeadlines
    .filter((d) => d.due_date)
    .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)))[0];

  const facts = [
    { k: 'Date of Loss', v: fmtDate(data.date_of_loss) || '—' },
    {
      k: 'Statute of Limitations',
      v: data.sol_date
        ? `${fmtDate(data.sol_date)}${data.sol_satisfied ? ' (satisfied)' : ''}`
        : 'Not set',
      cls: data.sol_satisfied ? '' : (sol.tone === 'red' ? 'danger' : sol.tone === 'amber' ? 'warn' : ''),
    },
    { k: 'Attorney', v: data.attorney || 'Unassigned' },
    { k: 'Paralegal', v: data.paralegal || 'Unassigned' },
    { k: 'Case Type', v: data.case_type || '—' },
    {
      k: 'Special Damages',
      v: fmtMoney(data.financials.specials) || '$0',
    },
    data.settlement_amount
      ? { k: 'Settlement', v: fmtMoney(data.settlement_amount), cls: 'ok' }
      : { k: 'Best Offer', v: data.financials.bestOffer ? fmtMoney(data.financials.bestOffer) : '—' },
    nextDeadline
      ? {
          k: 'Next Deadline',
          v: `${truncate(nextDeadline.title, 36)} — ${relativeDays(nextDeadline.due_date)}`,
          cls: daysUntil(nextDeadline.due_date) < 0 ? 'danger' : '',
        }
      : { k: 'Next Deadline', v: 'None scheduled' },
  ];

  return facts.map((f) => `
    <div class="fact">
      <span class="k">${esc(f.k)}</span>
      <span class="v ${f.cls || ''}">${esc(f.v)}</span>
    </div>`).join('');
}

export async function render(container, ctx) {
  const caseId = Number(ctx.args[0]);
  const activeTab = TABS.some((t) => t.key === ctx.args[1]) ? ctx.args[1] : 'case';

  let data = await api.getCase(caseId);

  const tabCtx = {
    caseId,
    get data() { return data; },
    async reload() {
      data = await api.getCase(caseId);
      paintHeader();
      await paintTab();
    },
  };

  container.innerHTML = `
    <div id="case-head"></div>
    <div class="tabs" id="tab-strip"></div>
    <div class="tab-panel" id="tab-panel"><div class="spinner">Loading…</div></div>`;

  const headEl = container.querySelector('#case-head');
  const stripEl = container.querySelector('#tab-strip');
  const panelEl = container.querySelector('#tab-panel');

  function paintHeader() {
    const client = data.parties.find((p) => p.is_primary && p.role === 'Client')
      || data.parties.find((p) => p.role === 'Client');

    headEl.innerHTML = `
      <div class="case-head">
        <div class="case-head-top">
          <div class="case-title">
            <div class="case-no">${esc(data.case_number)}</div>
            <h1>${esc(data.case_name)}</h1>
            <div class="client-line">
              ${client ? `Client: <strong>${esc(partyName(client))}</strong>` : 'No client on file'}
              ${data.in_litigation ? ' · <span class="badge red">In Litigation</span>' : ''}
              ${data.docket_number ? ` · <span class="mono">${esc(data.docket_number)}</span>` : ''}
            </div>
          </div>
          <div class="page-actions">
            ${statusBadge(data.status)}
            <button class="btn btn-sm" id="quick-note">+ Note</button>
            <button class="btn btn-sm" id="quick-deadline">+ Deadline</button>
            <button class="btn btn-sm btn-danger" id="delete-case">Delete Case</button>
          </div>
        </div>
        <div class="case-facts">${factsHTML(data)}</div>
      </div>`;

    headEl.querySelector('#quick-note').addEventListener('click', () => {
      tabNotes.openNoteEditor(tabCtx, null);
    });
    headEl.querySelector('#quick-deadline').addEventListener('click', () => {
      tabDeadlines.openDeadlineEditor(tabCtx, null);
    });
    headEl.querySelector('#delete-case').addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: `Delete ${data.case_number}?`,
        message:
          `This permanently removes the case and every party, note, document and deadline `
          + `attached to it. This cannot be undone.`,
        confirmLabel: 'Delete case',
        danger: true,
      });
      if (!ok) return;
      await api.deleteCase(caseId);
      toast('Case deleted.');
      location.hash = '#/cases';
    });
  }

  function paintStrip() {
    stripEl.innerHTML = TABS.map((t) => {
      const count = t.countKey ? (data[t.countKey] || []).length : null;
      return `
        <button data-tab="${t.key}" class="${t.key === activeTab ? 'active' : ''}">
          ${esc(t.label)}${count ? `<span class="tab-count">${count}</span>` : ''}
        </button>`;
    }).join('');

    stripEl.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        location.hash = `#/cases/${caseId}/${btn.dataset.tab}`;
      });
    });
  }

  async function paintTab() {
    const tab = TABS.find((t) => t.key === activeTab);
    panelEl.innerHTML = '';
    await tab.module.render(panelEl, tabCtx);
    paintStrip();
  }

  paintHeader();
  paintStrip();
  await paintTab();
}
