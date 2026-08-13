import { providerFields } from '../../schemas.js';
import { editChild, wireEditButtons, sectionCard, editableTable, dash } from './common.js';
import { esc, fmtMoney, fmtDateShort, sum, truncate } from '../../util.js';

function statusDot(requested, received, label) {
  if (received) return `<span class="badge green">${label} in</span>`;
  if (requested) return `<span class="badge amber">${label} pending</span>`;
  return `<span class="badge gray">${label} not requested</span>`;
}

export async function render(container, ctx) {
  const rows = ctx.data.providers;

  const billed = sum(rows, 'billed_amount');
  const paid = sum(rows, 'paid_amount');
  const adjusted = sum(rows, 'adjusted_amount');
  const visits = sum(rows, 'visit_count');
  const outstandingRecords = rows.filter((r) => !r.records_received).length;

  const treatmentDates = rows
    .flatMap((r) => [r.first_treatment, r.last_treatment])
    .filter(Boolean)
    .sort();

  container.innerHTML = `
    ${rows.length ? `
      <div class="grid grid-4" style="margin-bottom:14px">
        <div class="stat">
          <div class="label">Total Billed</div>
          <div class="value">${esc(fmtMoney(billed))}</div>
          <div class="foot">${rows.length} provider${rows.length === 1 ? '' : 's'} · ${visits} visits</div>
        </div>
        <div class="stat">
          <div class="label">Paid / Adjusted</div>
          <div class="value" style="font-size:19px">${esc(fmtMoney(paid))} / ${esc(fmtMoney(adjusted))}</div>
          <div class="foot">insurance payments and write-offs</div>
        </div>
        <div class="stat">
          <div class="label">Treatment Window</div>
          <div class="value" style="font-size:16px">
            ${treatmentDates.length
              ? `${esc(fmtDateShort(treatmentDates[0]))} – ${esc(fmtDateShort(treatmentDates[treatmentDates.length - 1]))}`
              : '—'}
          </div>
        </div>
        <div class="stat ${outstandingRecords ? 'warn' : 'ok'}">
          <div class="label">Records Outstanding</div>
          <div class="value">${outstandingRecords}</div>
          <div class="foot">${outstandingRecords ? 'chase these before the demand' : 'all records received'}</div>
        </div>
      </div>` : ''}

    ${sectionCard({
      title: 'Medical Providers & Treatment',
      count: rows.length,
      addLabel: '+ Add Provider',
      addId: 'add-provider',
      body: editableTable({
        rows,
        resource: 'providers',
        empty: 'No providers recorded. Add each treater so the specials build automatically.',
        columns: [
          {
            label: 'Provider',
            render: (r) => `
              <div><strong>${esc(r.provider_name)}</strong></div>
              <div style="color:var(--muted);font-size:11.5px">
                ${esc(r.provider_type || '')}${r.patient_name ? ` · ${esc(r.patient_name)}` : ''}
              </div>`,
          },
          {
            label: 'Diagnosis / Treatment', width: '26%',
            render: (r) => (r.diagnosis || r.treatment_summary
              ? `${r.diagnosis ? `<div>${esc(r.diagnosis)}</div>` : ''}
                 ${r.treatment_summary
                   ? `<div style="color:var(--muted);font-size:11.5px">${esc(truncate(r.treatment_summary, 90))}</div>`
                   : ''}`
              : dash),
          },
          {
            label: 'Dates', className: 'nowrap', width: '110px',
            render: (r) => (r.first_treatment
              ? `<div>${esc(fmtDateShort(r.first_treatment))}</div>
                 <div style="color:var(--muted)">${r.last_treatment ? `to ${esc(fmtDateShort(r.last_treatment))}` : 'ongoing'}</div>`
              : dash),
          },
          {
            label: 'Visits', className: 'num nowrap', width: '58px',
            render: (r) => (r.visit_count ? esc(r.visit_count) : dash),
          },
          {
            label: 'Billed', className: 'num nowrap', width: '96px',
            render: (r) => (r.billed_amount
              ? `<strong>${fmtMoney(r.billed_amount)}</strong>`
              : dash),
          },
          {
            label: 'Records / Bills', className: 'nowrap', width: '150px',
            render: (r) => `
              <div>${statusDot(r.records_requested, r.records_received, 'Recs')}</div>
              <div style="margin-top:3px">${statusDot(r.bills_requested, r.bills_received, 'Bills')}</div>`,
          },
        ],
        footer: rows.length
          ? `<tr>
               <td colspan="3">Totals</td>
               <td class="num">${visits || ''}</td>
               <td class="num">${fmtMoney(billed)}</td>
               <td colspan="2"></td>
             </tr>`
          : null,
      }),
    })}`;

  container.querySelector('#add-provider').addEventListener('click', () => {
    const client = ctx.data.parties.find((p) => p.is_primary && p.role === 'Client')
      || ctx.data.parties.find((p) => p.role === 'Client');
    editChild({
      ctx, resource: 'providers', fields: providerFields, record: null, label: 'Provider',
      defaults: {
        patient_name: client
          ? [client.first_name, client.last_name].filter(Boolean).join(' ')
          : '',
      },
    });
  });

  wireEditButtons(container, {
    ctx, resource: 'providers', fields: providerFields, rows, label: 'Provider',
  });
}
