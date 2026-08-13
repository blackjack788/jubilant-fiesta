import { api } from '../api.js';
import { dataTable } from '../ui.js';
import {
  esc, fmtDate, fmtDateShort, fmtMoneyShort, statusBadge, solTone, daysUntil,
  relativeDays, truncate,
} from '../util.js';

function statTile({ label, value, foot, tone = '' }) {
  return `
    <div class="stat ${tone}">
      <div class="label">${esc(label)}</div>
      <div class="value">${esc(value)}</div>
      ${foot ? `<div class="foot">${esc(foot)}</div>` : ''}
    </div>`;
}

function deadlineRows(items, { showOverdue = false } = {}) {
  return dataTable({
    rows: items,
    empty: 'Nothing scheduled.',
    rowAttrs: (row) => (row.case_id ? `class="clickable" data-case="${row.case_id}"` : ''),
    columns: [
      {
        label: 'Due', className: 'nowrap', width: '108px',
        render: (r) => {
          const n = daysUntil(r.due_date);
          const tone = n < 0 ? 'red' : n === 0 ? 'amber' : '';
          return `<span class="badge ${tone}">${fmtDateShort(r.due_date)}</span>`;
        },
      },
      {
        label: 'Task',
        render: (r) => `
          <div class="title"><strong>${esc(r.title)}</strong></div>
          <div style="color:var(--muted);font-size:11.5px">
            ${esc(r.deadline_type || '')}${r.assigned_to ? ` · ${esc(r.assigned_to)}` : ''}
            ${showOverdue ? ` · <span style="color:var(--danger)">${esc(relativeDays(r.due_date))}</span>` : ''}
          </div>`,
      },
      {
        label: 'Case', width: '30%',
        render: (r) => (r.case_number
          ? `<div class="mono">${esc(r.case_number)}</div>
             <div style="color:var(--muted);font-size:11.5px">${esc(truncate(r.case_name, 46))}</div>`
          : '<span style="color:var(--muted)">—</span>'),
      },
    ],
  });
}

export async function render(container, _ctx) {
  const data = await api.dashboard();
  const { totals, solWatch, deadlines, recentNotes, byStatus, financial } = data;

  const urgentSol = solWatch.filter((c) => {
    const n = daysUntil(c.sol_date);
    return n !== null && n <= 90;
  });
  const overdueCount = deadlines.overdue.length;

  container.innerHTML = `
    <div class="page-head">
      <div>
        <h1>Dashboard</h1>
        <div class="sub">Everything that needs attention across the firm's open files.</div>
      </div>
    </div>

    ${overdueCount || urgentSol.length ? `
      <div class="alert ${urgentSol.length ? 'red' : 'amber'}">
        <span>⚠</span>
        <div>
          ${urgentSol.length ? `<strong>${urgentSol.length} case${urgentSol.length === 1 ? ' has a statute' : 's have statutes'} running within 90 days.</strong> ` : ''}
          ${overdueCount ? `<strong>${overdueCount} task${overdueCount === 1 ? ' is' : 's are'} past due.</strong>` : ''}
        </div>
      </div>` : ''}

    <div class="grid grid-4" style="margin-bottom:14px">
      ${statTile({ label: 'Open Cases', value: totals.open_cases || 0, foot: `${totals.all_cases} total files` })}
      ${statTile({ label: 'In Litigation', value: totals.litigation_cases || 0, foot: 'suit filed' })}
      ${statTile({
        label: 'Statutes < 90 Days', value: urgentSol.length,
        foot: urgentSol.length ? 'needs review now' : 'nothing urgent',
        tone: urgentSol.length ? 'danger' : 'ok',
      })}
      ${statTile({
        label: 'Past Due Tasks', value: overdueCount,
        foot: overdueCount ? 'overdue' : 'all current',
        tone: overdueCount ? 'warn' : 'ok',
      })}
    </div>

    <div class="grid grid-2">
      <div>
        <div class="card">
          <div class="card-head">
            <h2>Statute of Limitations Watch<span class="count">${solWatch.length}</span></h2>
            <a href="#/cases" class="btn btn-sm">All cases</a>
          </div>
          <div class="card-body flush">
            ${dataTable({
              rows: solWatch,
              empty: 'No statutes running in the next 180 days.',
              rowAttrs: (row) => `class="clickable" data-case="${row.id}"`,
              columns: [
                {
                  label: 'SOL Date', className: 'nowrap', width: '120px',
                  render: (r) => {
                    const t = solTone(r.sol_date, r.sol_satisfied);
                    return `<span class="badge ${t.tone}">${fmtDateShort(r.sol_date)}</span>
                            <div style="font-size:10.5px;color:var(--muted);margin-top:2px">${esc(t.label)}</div>`;
                  },
                },
                {
                  label: 'Case',
                  render: (r) => `
                    <div><strong>${esc(truncate(r.case_name, 44))}</strong></div>
                    <div class="mono" style="color:var(--muted)">${esc(r.case_number)}
                      ${r.client_name ? ` · ${esc(r.client_name)}` : ''}</div>`,
                },
                {
                  label: 'Status', className: 'nowrap', width: '120px',
                  render: (r) => statusBadge(r.status),
                },
              ],
            })}
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h2>Recent Activity</h2></div>
          <div class="card-body flush">
            ${recentNotes.length ? recentNotes.map((n) => `
              <div class="note" style="margin:0;border-radius:0;border-left-width:3px;border-top:none;border-right:none">
                <div class="note-head">
                  <span class="subject">${esc(n.subject || n.category || 'Note')}</span>
                  <span class="badge gray">${esc(n.category || '')}</span>
                  <span class="spacer"></span>
                  <span class="meta">${esc(fmtDate(n.note_date))}${n.author ? ` · ${esc(n.author)}` : ''}</span>
                </div>
                <div class="note-body" style="font-size:12px">${esc(truncate(n.excerpt, 180))}</div>
                <div style="margin-top:5px">
                  <a href="#/cases/${n.case_id}/notes" class="mono">${esc(n.case_number)}</a>
                  <span style="color:var(--muted);font-size:11.5px"> · ${esc(truncate(n.case_name, 48))}</span>
                </div>
              </div>`).join('') : '<div class="empty">No notes recorded yet.</div>'}
          </div>
        </div>
      </div>

      <div>
        ${deadlines.overdue.length ? `
          <div class="card">
            <div class="card-head">
              <h2 style="color:var(--danger)">Past Due<span class="count">${deadlines.overdue.length}</span></h2>
            </div>
            <div class="card-body flush">${deadlineRows(deadlines.overdue, { showOverdue: true })}</div>
          </div>` : ''}

        ${deadlines.today.length ? `
          <div class="card">
            <div class="card-head"><h2>Due Today<span class="count">${deadlines.today.length}</span></h2></div>
            <div class="card-body flush">${deadlineRows(deadlines.today)}</div>
          </div>` : ''}

        <div class="card">
          <div class="card-head">
            <h2>Next 30 Days<span class="count">${deadlines.upcoming.length}</span></h2>
            <a href="#/calendar" class="btn btn-sm">Calendar</a>
          </div>
          <div class="card-body flush">${deadlineRows(deadlines.upcoming)}</div>
        </div>

        <div class="card">
          <div class="card-head"><h2>Caseload by Status</h2></div>
          <div class="card-body">
            ${byStatus.length ? byStatus.map((s) => {
              const pct = Math.round((s.n / Math.max(1, totals.all_cases)) * 100);
              return `
                <div style="margin-bottom:9px">
                  <div style="display:flex;justify-content:space-between;font-size:12.5px">
                    <span>${statusBadge(s.status)}</span>
                    <span class="num"><strong>${s.n}</strong></span>
                  </div>
                  <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
                </div>`;
            }).join('') : '<div class="empty">No cases yet.</div>'}
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h2>Settlements This Year</h2></div>
          <div class="card-body">
            <div style="display:flex;gap:24px">
              <div>
                <div class="label" style="font-size:10.5px;text-transform:uppercase;letter-spacing:.8px;color:var(--muted);font-weight:600">Gross Recovered</div>
                <div style="font-size:24px;font-weight:650;color:var(--ok)">${fmtMoneyShort(financial.settled_total)}</div>
              </div>
              <div>
                <div class="label" style="font-size:10.5px;text-transform:uppercase;letter-spacing:.8px;color:var(--muted);font-weight:600">Cases Settled</div>
                <div style="font-size:24px;font-weight:650">${financial.settled_count}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>`;

  container.querySelectorAll('[data-case]').forEach((row) => {
    row.addEventListener('click', () => {
      location.hash = `#/cases/${row.dataset.case}`;
    });
  });
}
