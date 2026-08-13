import { api } from '../api.js';
import { dataTable } from '../ui.js';
import {
  esc, highlight, fmtDateShort, fmtDate, statusBadge, partyName, primaryPhone,
  truncate, fmtMoney,
} from '../util.js';

function group(title, count, body) {
  if (!count) return '';
  return `
    <div class="card">
      <div class="card-head"><h3>${esc(title)}<span class="count">${count}</span></h3></div>
      <div class="card-body flush">${body}</div>
    </div>`;
}

export async function render(container, ctx) {
  const q = (ctx.params.get('q') || '').trim();

  if (q.length < 2) {
    container.innerHTML = `
      <div class="page-head"><div><h1>Search</h1></div></div>
      <div class="empty"><strong>Type at least two characters</strong>
        Search runs across cases, parties, insurance, notes, documents and providers.</div>`;
    return;
  }

  const results = await api.search(q);
  const total = ['cases', 'parties', 'insurance', 'notes', 'documents', 'providers']
    .reduce((sum, key) => sum + results[key].length, 0);

  const hl = (text) => highlight(text || '', q);

  container.innerHTML = `
    <div class="page-head">
      <div>
        <h1>Results for “${esc(q)}”</h1>
        <div class="sub">${total} match${total === 1 ? '' : 'es'} across the firm's files</div>
      </div>
      <div class="page-actions"><a class="btn" href="#/cases">Browse all cases</a></div>
    </div>

    ${total === 0 ? `
      <div class="empty">
        <strong>Nothing found</strong>
        Try a case number, client surname, claim number, adjuster or carrier name.
      </div>` : ''}

    ${group('Cases', results.cases.length, dataTable({
      rows: results.cases,
      rowAttrs: (r) => `class="clickable" data-case="${r.id}"`,
      columns: [
        {
          label: 'Case No.', className: 'nowrap', width: '92px',
          render: (r) => `<span class="mono">${hl(r.case_number)}</span>`,
        },
        {
          label: 'Case',
          render: (r) => `
            <div><strong>${hl(truncate(r.case_name, 60))}</strong></div>
            <div style="color:var(--muted);font-size:11.5px">
              ${esc(r.case_type || '')}${r.client_name ? ` · ${hl(r.client_name)}` : ''}
            </div>`,
        },
        { label: 'Status', className: 'nowrap', width: '112px', render: (r) => statusBadge(r.status) },
        {
          label: 'DOL', className: 'nowrap num', width: '84px',
          render: (r) => esc(fmtDateShort(r.date_of_loss)),
        },
      ],
    }))}

    ${group('Parties & Contacts', results.parties.length, dataTable({
      rows: results.parties,
      rowAttrs: (r) => `class="clickable" data-case="${r.case_id}" data-tab="parties"`,
      columns: [
        {
          label: 'Name',
          render: (p) => `
            <div><strong>${hl(partyName(p))}</strong></div>
            <div style="color:var(--muted);font-size:11.5px">
              ${esc(p.role)}${p.employer ? ` · ${hl(p.employer)}` : ''}
            </div>`,
        },
        {
          label: 'Contact', width: '24%',
          render: (p) => `
            ${primaryPhone(p) ? `<div>${hl(primaryPhone(p))}</div>` : ''}
            ${p.email ? `<div style="color:var(--muted)">${hl(p.email)}</div>` : ''}`,
        },
        {
          label: 'Case', width: '32%',
          render: (p) => `
            <span class="mono">${hl(p.case_number)}</span>
            <div style="color:var(--muted);font-size:11.5px">${esc(truncate(p.case_name, 42))}</div>`,
        },
      ],
    }))}

    ${group('Insurance', results.insurance.length, dataTable({
      rows: results.insurance,
      rowAttrs: (r) => `class="clickable" data-case="${r.case_id}" data-tab="insurance"`,
      columns: [
        {
          label: 'Carrier / Coverage',
          render: (i) => `
            <div><strong>${hl(i.carrier_name)}</strong></div>
            <div style="color:var(--muted);font-size:11.5px">${esc(i.coverage_type || '')}</div>`,
        },
        {
          label: 'Policy / Claim', width: '22%',
          render: (i) => `
            ${i.policy_number ? `<div class="mono">${hl(i.policy_number)}</div>` : ''}
            ${i.claim_number ? `<div class="mono" style="color:var(--muted)">${hl(i.claim_number)}</div>` : ''}`,
        },
        {
          label: 'Adjuster', width: '18%',
          render: (i) => hl(i.adjuster_name) || '<span style="color:var(--muted)">—</span>',
        },
        {
          label: 'Limits', className: 'nowrap num', width: '110px',
          render: (i) => esc(fmtMoney(i.limit_per_occurrence || i.limit_per_person)) || '—',
        },
        {
          label: 'Case', width: '20%',
          render: (i) => `<span class="mono">${hl(i.case_number)}</span>`,
        },
      ],
    }))}

    ${group('Notes', results.notes.length, `
      <div style="padding:11px 13px">
        ${results.notes.map((n) => `
          <div class="note ${n.pinned ? 'pinned' : ''}" style="cursor:pointer"
               data-case="${n.case_id}" data-tab="notes">
            <div class="note-head">
              <span class="subject">${hl(n.subject || n.category || 'Note')}</span>
              ${n.category ? `<span class="badge gray">${esc(n.category)}</span>` : ''}
              <span class="spacer"></span>
              <span class="meta">${esc(fmtDate(n.note_date))}${n.author ? ` · ${esc(n.author)}` : ''}</span>
            </div>
            <div class="note-body" style="font-size:12px">${hl(truncate(n.body, 260))}</div>
            <div style="margin-top:5px;font-size:11.5px">
              <span class="mono">${esc(n.case_number)}</span>
              <span style="color:var(--muted)"> · ${esc(truncate(n.case_name, 46))}</span>
            </div>
          </div>`).join('')}
      </div>`)}

    ${group('Medical Providers', results.providers.length, dataTable({
      rows: results.providers,
      rowAttrs: (r) => `class="clickable" data-case="${r.case_id}" data-tab="medical"`,
      columns: [
        {
          label: 'Provider',
          render: (p) => `
            <div><strong>${hl(p.provider_name)}</strong></div>
            <div style="color:var(--muted);font-size:11.5px">${esc(p.provider_type || '')}</div>`,
        },
        {
          label: 'Diagnosis', width: '32%',
          render: (p) => hl(truncate(p.diagnosis, 70)) || '<span style="color:var(--muted)">—</span>',
        },
        {
          label: 'Billed', className: 'num nowrap', width: '96px',
          render: (p) => esc(fmtMoney(p.billed_amount)) || '—',
        },
        {
          label: 'Case', width: '24%',
          render: (p) => `<span class="mono">${hl(p.case_number)}</span>`,
        },
      ],
    }))}

    ${group('Documents', results.documents.length, dataTable({
      rows: results.documents,
      rowAttrs: (r) => `class="clickable" data-case="${r.case_id}" data-tab="files"`,
      columns: [
        {
          label: 'Document',
          render: (d) => `
            <div><strong>${hl(d.title || d.original_name)}</strong></div>
            <div style="color:var(--muted);font-size:11.5px">${esc(d.doc_type || '')}</div>`,
        },
        {
          label: 'From / To', width: '20%',
          render: (d) => hl(d.from_party) || '<span style="color:var(--muted)">—</span>',
        },
        {
          label: 'Date', className: 'nowrap num', width: '84px',
          render: (d) => esc(fmtDateShort(d.doc_date)),
        },
        {
          label: 'Case', width: '24%',
          render: (d) => `<span class="mono">${hl(d.case_number)}</span>`,
        },
      ],
    }))}`;

  container.querySelectorAll('[data-case]').forEach((el) => {
    el.addEventListener('click', () => {
      const tab = el.dataset.tab ? `/${el.dataset.tab}` : '';
      location.hash = `#/cases/${el.dataset.case}${tab}`;
    });
  });
}
