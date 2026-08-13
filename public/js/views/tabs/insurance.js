import { insuranceFields } from '../../schemas.js';
import { editChild, sectionCard, dash } from './common.js';
import { esc, fmtMoney, fmtDate } from '../../util.js';

const STATUS_TONE = {
  Open: 'blue', Investigating: 'blue', 'Liability Accepted': 'green',
  'Liability Denied': 'red', Tendered: 'green', Exhausted: 'gray', Closed: 'gray',
};

/** Liability coverage first, then the client's own coverages, then everything else. */
const ORDER = [
  'BI Liability', 'Umbrella / Excess', 'Commercial General Liability', 'Dram Shop',
  'Homeowners', 'Uninsured Motorist (UM)', 'Underinsured Motorist (UIM)',
  'PIP / No-Fault', 'MedPay', 'Property Damage', 'Health Insurance', 'Workers Compensation',
];

function limitLine(row) {
  const parts = [];
  if (row.limit_per_person) parts.push(fmtMoney(row.limit_per_person));
  if (row.limit_per_occurrence) parts.push(fmtMoney(row.limit_per_occurrence));
  if (!parts.length) return '<span style="color:var(--muted)">Limits unknown</span>';
  return `${parts.join(' / ')} ${row.limits_verified
    ? '<span class="badge green">verified</span>'
    : '<span class="badge amber">unverified</span>'}`;
}

function policyCard(row) {
  const tone = STATUS_TONE[row.status] || 'gray';
  return `
    <div class="card" style="margin:0">
      <div class="card-head">
        <h3>${esc(row.coverage_type || 'Coverage')}</h3>
        <div style="display:flex;gap:7px;align-items:center">
          <span class="badge ${tone}">${esc(row.status || 'Open')}</span>
          <button class="btn btn-sm" data-edit-insurance="${row.id}" type="button">Edit</button>
        </div>
      </div>
      <div class="card-body">
        <div style="font-size:14px;font-weight:650;margin-bottom:2px">
          ${esc(row.carrier_name || 'Carrier not identified')}
        </div>
        <div style="color:var(--muted);font-size:12px;margin-bottom:10px">
          ${row.insured_name ? `Insured: ${esc(row.insured_name)}` : '&nbsp;'}
        </div>

        <dl class="kv-list" style="margin:0 0 10px">
          <dt>Policy</dt><dd class="mono">${esc(row.policy_number) || dash}</dd>
          <dt>Claim</dt><dd class="mono">${esc(row.claim_number) || dash}</dd>
          <dt>Limits</dt><dd>${limitLine(row)}</dd>
          ${row.date_verified ? `<dt>Verified</dt><dd>${esc(fmtDate(row.date_verified))}</dd>` : ''}
          ${row.amount_paid ? `<dt>Paid</dt><dd><strong style="color:var(--ok)">${fmtMoney(row.amount_paid)}</strong></dd>` : ''}
          ${row.deductible ? `<dt>Deductible</dt><dd>${fmtMoney(row.deductible)}</dd>` : ''}
        </dl>

        ${row.adjuster_name || row.adjuster_phone || row.adjuster_email ? `
          <div class="section-title" style="margin:10px 0 5px">Adjuster</div>
          <dl class="kv-list" style="margin:0">
            <dt>Name</dt><dd>${esc(row.adjuster_name) || dash}</dd>
            ${row.adjuster_phone ? `<dt>Phone</dt><dd>${esc(row.adjuster_phone)}${
              row.adjuster_ext ? ` ext. ${esc(row.adjuster_ext)}` : ''}</dd>` : ''}
            ${row.adjuster_email ? `<dt>Email</dt><dd><a href="mailto:${esc(row.adjuster_email)}">${esc(row.adjuster_email)}</a></dd>` : ''}
            ${row.adjuster_fax ? `<dt>Fax</dt><dd>${esc(row.adjuster_fax)}</dd>` : ''}
          </dl>` : ''}

        ${row.notes ? `
          <div style="margin-top:10px;padding-top:9px;border-top:1px solid var(--border);
                      color:var(--text-2);white-space:pre-wrap;font-size:12px">${esc(row.notes)}</div>` : ''}
      </div>
    </div>`;
}

export async function render(container, ctx) {
  const rows = [...ctx.data.insurance].sort((a, b) => {
    const ai = ORDER.indexOf(a.coverage_type);
    const bi = ORDER.indexOf(b.coverage_type);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

  const totalAvailable = rows
    .filter((r) => !['Health Insurance', 'PIP / No-Fault', 'MedPay'].includes(r.coverage_type))
    .reduce((total, r) => total + (r.limit_per_occurrence || r.limit_per_person || 0), 0);
  const totalPaid = rows.reduce((total, r) => total + (r.amount_paid || 0), 0);

  container.innerHTML = `
    ${rows.length ? `
      <div class="grid grid-4" style="margin-bottom:14px">
        <div class="stat">
          <div class="label">Coverages on File</div>
          <div class="value">${rows.length}</div>
        </div>
        <div class="stat">
          <div class="label">Liability Limits Identified</div>
          <div class="value">${esc(fmtMoney(totalAvailable) || '$0')}</div>
          <div class="foot">excludes PIP, MedPay and health</div>
        </div>
        <div class="stat ok">
          <div class="label">Paid / Tendered</div>
          <div class="value">${esc(fmtMoney(totalPaid) || '$0')}</div>
        </div>
        <div class="stat">
          <div class="label">Limits Unverified</div>
          <div class="value">${rows.filter((r) => !r.limits_verified).length}</div>
          <div class="foot">need a coverage affidavit</div>
        </div>
      </div>` : ''}

    ${sectionCard({
      title: 'Insurance Coverage',
      count: rows.length,
      addLabel: '+ Add Coverage',
      addId: 'add-insurance',
      body: rows.length
        ? `<div class="grid grid-2" style="padding:13px">${rows.map(policyCard).join('')}</div>`
        : `<div class="empty">
             <strong>No coverage recorded</strong>
             Add the liability carrier first, then any UM/UIM, PIP, MedPay and health coverage.
           </div>`,
    })}`;

  container.querySelector('#add-insurance').addEventListener('click', () => {
    editChild({
      ctx, resource: 'insurance', fields: insuranceFields, record: null,
      label: 'Coverage', defaults: { status: 'Open' },
    });
  });

  container.querySelectorAll('[data-edit-insurance]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const record = rows.find((r) => r.id === Number(btn.dataset.editInsurance));
      if (record) {
        editChild({ ctx, resource: 'insurance', fields: insuranceFields, record, label: 'Coverage' });
      }
    });
  });
}
