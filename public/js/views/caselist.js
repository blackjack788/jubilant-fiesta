import { api, store } from '../api.js';
import { dataTable } from '../ui.js';
import { openNewCase } from '../newcase.js';
import {
  esc, fmtDateShort, statusBadge, solTone, truncate, debounce, fmtMoneyShort,
} from '../util.js';

const filters = { q: '', status: '', case_type: '', attorney: '', scope: 'open' };

function selectControl(name, label, options, current, { width = '170px' } = {}) {
  return `
    <div class="field" style="min-width:${width}">
      <label for="flt_${name}">${esc(label)}</label>
      <select id="flt_${name}" data-filter="${name}">
        <option value="">All</option>
        ${options.map((opt) => `
          <option value="${esc(opt)}" ${opt === current ? 'selected' : ''}>${esc(opt)}</option>
        `).join('')}
      </select>
    </div>`;
}

function tableHTML(rows) {
  return dataTable({
    rows,
    empty: 'No cases match these filters.',
    rowAttrs: (row) => `class="clickable" data-case="${row.id}"`,
    columns: [
      {
        label: 'Case No.', className: 'nowrap', width: '92px',
        render: (r) => `<span class="mono">${esc(r.case_number)}</span>`,
      },
      {
        label: 'Client', width: '17%',
        render: (r) => `<strong>${esc(r.client_name || '—')}</strong>`,
      },
      {
        label: 'Case Name',
        render: (r) => `
          <div>${esc(truncate(r.case_name, 52))}</div>
          ${r.docket_number
            ? `<div class="mono" style="color:var(--muted)">Docket ${esc(r.docket_number)}</div>`
            : ''}`,
      },
      {
        label: 'Type', width: '13%',
        render: (r) => `<span style="color:var(--text-2)">${esc(r.case_type || '—')}</span>`,
      },
      {
        label: 'Status', className: 'nowrap', width: '110px',
        render: (r) => statusBadge(r.status),
      },
      {
        label: 'DOL', className: 'nowrap num', width: '82px',
        render: (r) => esc(fmtDateShort(r.date_of_loss)),
      },
      {
        label: 'Statute', className: 'nowrap', width: '104px',
        render: (r) => {
          if (!r.sol_date) return '<span style="color:var(--muted)">—</span>';
          const t = solTone(r.sol_date, r.sol_satisfied);
          return `<span class="badge ${t.tone}">${fmtDateShort(r.sol_date)}</span>`;
        },
      },
      {
        label: 'Value', className: 'nowrap num', width: '84px',
        render: (r) => (r.settlement_amount
          ? `<strong style="color:var(--ok)">${fmtMoneyShort(r.settlement_amount)}</strong>`
          : '<span style="color:var(--muted)">—</span>'),
      },
      {
        label: 'Attorney', className: 'nowrap', width: '120px',
        render: (r) => esc(r.attorney || '—'),
      },
    ],
  });
}

export async function render(container, _ctx) {
  container.innerHTML = `
    <div class="page-head">
      <div>
        <h1>Cases</h1>
        <div class="sub" id="case-count">Loading…</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-accent" id="new-case">+ New Case</button>
      </div>
    </div>

    <div class="filter-bar">
      <div class="field grow">
        <label for="flt_q">Find a case</label>
        <input type="search" id="flt_q" data-filter="q" placeholder="Case number, client, party, case name…"
               value="${esc(filters.q)}" autocomplete="off">
      </div>
      ${selectControl('status', 'Status', store.options('case_status'), filters.status)}
      ${selectControl('case_type', 'Case Type', store.options('case_type'), filters.case_type, { width: '190px' })}
      ${selectControl('attorney', 'Attorney', store.staffNames(), filters.attorney)}
      <div class="field" style="min-width:120px">
        <label for="flt_scope">Show</label>
        <select id="flt_scope" data-filter="scope">
          <option value="open"   ${filters.scope === 'open' ? 'selected' : ''}>Open only</option>
          <option value="closed" ${filters.scope === 'closed' ? 'selected' : ''}>Closed only</option>
          <option value="all"    ${filters.scope === 'all' ? 'selected' : ''}>All</option>
        </select>
      </div>
      <button class="btn" id="clear-filters" type="button">Clear</button>
    </div>

    <div class="card">
      <div class="card-body flush" id="case-table"><div class="spinner">Loading cases…</div></div>
    </div>`;

  const tableEl = container.querySelector('#case-table');
  const countEl = container.querySelector('#case-count');

  async function refresh() {
    try {
      const rows = await api.listCases(filters);
      tableEl.innerHTML = tableHTML(rows);
      countEl.textContent = `${rows.length} case${rows.length === 1 ? '' : 's'}`;
      tableEl.querySelectorAll('[data-case]').forEach((tr) => {
        tr.addEventListener('click', () => {
          location.hash = `#/cases/${tr.dataset.case}`;
        });
      });
    } catch (err) {
      tableEl.innerHTML = `<div class="alert red" style="margin:12px">${esc(err.message)}</div>`;
    }
  }

  const debouncedRefresh = debounce(refresh, 220);

  container.querySelectorAll('[data-filter]').forEach((el) => {
    const event = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(event, () => {
      filters[el.dataset.filter] = el.value;
      if (event === 'input') debouncedRefresh();
      else refresh();
    });
  });

  container.querySelector('#clear-filters').addEventListener('click', () => {
    Object.assign(filters, { q: '', status: '', case_type: '', attorney: '', scope: 'open' });
    render(container, _ctx);
  });

  container.querySelector('#new-case').addEventListener('click', openNewCase);

  await refresh();
}
