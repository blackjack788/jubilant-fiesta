import { api, store } from '../api.js';
import { dataTable } from '../ui.js';
import {
  esc, partyName, partySubtitle, cityLine, primaryPhone, statusBadge, truncate, debounce,
} from '../util.js';

const filters = { q: '', role: '' };

function phoneBlock(p) {
  const rows = [
    ['M', p.phone_mobile], ['H', p.phone_home], ['W', p.phone_work],
  ].filter(([, value]) => value);
  if (!rows.length) return '<span style="color:var(--muted)">—</span>';
  return rows.map(([tag, value]) =>
    `<div><span style="color:var(--muted);font-size:10px;font-weight:700">${tag}</span> ${esc(value)}</div>`,
  ).join('');
}

function tableHTML(rows) {
  return dataTable({
    rows,
    empty: 'No contacts match this search.',
    columns: [
      {
        label: 'Name',
        render: (p) => {
          const subtitle = partySubtitle(p);
          return `
            <div><strong>${esc(partyName(p))}</strong></div>
            ${subtitle ? `<div style="color:var(--muted);font-size:11.5px">${esc(subtitle)}</div>` : ''}`;
        },
      },
      {
        label: 'Role', className: 'nowrap', width: '130px',
        render: (p) => `<span class="pill-role">${esc(p.role)}</span>`,
      },
      { label: 'Phone', className: 'nowrap', width: '150px', render: phoneBlock },
      {
        label: 'Email', width: '18%',
        render: (p) => (p.email
          ? `<a href="mailto:${esc(p.email)}">${esc(truncate(p.email, 30))}</a>`
          : '<span style="color:var(--muted)">—</span>'),
      },
      {
        label: 'Location', className: 'nowrap', width: '150px',
        render: (p) => esc(cityLine(p)) || '<span style="color:var(--muted)">—</span>',
      },
      {
        label: 'Case', width: '22%',
        render: (p) => `
          <a href="#/cases/${p.case_id}" class="mono">${esc(p.case_number)}</a>
          <div style="color:var(--muted);font-size:11.5px">${esc(truncate(p.case_name, 40))}</div>`,
      },
      {
        label: 'Case Status', className: 'nowrap', width: '110px',
        render: (p) => statusBadge(p.case_status),
      },
    ],
  });
}

export async function render(container, _ctx) {
  container.innerHTML = `
    <div class="page-head">
      <div>
        <h1>Contacts</h1>
        <div class="sub" id="contact-count">Everyone attached to a case — clients, defendants, adjusters, providers, counsel.</div>
      </div>
    </div>

    <div class="filter-bar">
      <div class="field grow">
        <label for="c_q">Search contacts</label>
        <input type="search" id="c_q" placeholder="Name, company, email, phone, employer…"
               value="${esc(filters.q)}" autocomplete="off">
      </div>
      <div class="field" style="min-width:190px">
        <label for="c_role">Role</label>
        <select id="c_role">
          <option value="">All roles</option>
          ${store.options('party_role').map((r) => `
            <option value="${esc(r)}" ${r === filters.role ? 'selected' : ''}>${esc(r)}</option>
          `).join('')}
        </select>
      </div>
      <button class="btn" id="c_clear" type="button">Clear</button>
    </div>

    <div class="card">
      <div class="card-body flush" id="contact-table"><div class="spinner">Loading contacts…</div></div>
    </div>`;

  const tableEl = container.querySelector('#contact-table');
  const countEl = container.querySelector('#contact-count');

  async function refresh() {
    try {
      const rows = await api.contacts(filters);
      tableEl.innerHTML = tableHTML(rows);
      countEl.textContent = `${rows.length} contact${rows.length === 1 ? '' : 's'}`
        + (filters.q || filters.role ? ' matching your filters' : ' across all cases');
    } catch (err) {
      tableEl.innerHTML = `<div class="alert red" style="margin:12px">${esc(err.message)}</div>`;
    }
  }

  const debouncedRefresh = debounce(refresh, 220);

  container.querySelector('#c_q').addEventListener('input', (event) => {
    filters.q = event.target.value;
    debouncedRefresh();
  });
  container.querySelector('#c_role').addEventListener('change', (event) => {
    filters.role = event.target.value;
    refresh();
  });
  container.querySelector('#c_clear').addEventListener('click', () => {
    filters.q = '';
    filters.role = '';
    render(container, _ctx);
  });

  await refresh();
}
