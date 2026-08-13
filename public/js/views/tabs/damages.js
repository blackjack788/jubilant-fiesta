import { damageFields, lienFields, expenseFields, negotiationFields } from '../../schemas.js';
import { editChild, wireEditButtons, sectionCard, editableTable, dash } from './common.js';
import { esc, fmtMoney, fmtMoneyCents, fmtDateShort, sum, truncate } from '../../util.js';

const LIEN_TONE = {
  Asserted: 'amber', Verifying: 'amber', Negotiating: 'blue',
  Reduced: 'green', Resolved: 'green', Waived: 'green', Disputed: 'red',
};

const NEGOTIATION_TONE = (type) =>
  (/demand/i.test(type) ? 'blue' : /accepted/i.test(type) ? 'green' : 'amber');

function disbursementPanel(data) {
  const f = data.financials;

  if (!data.settlement_amount) {
    return `
      <div class="card">
        <div class="card-head"><h3>Settlement Disbursement</h3></div>
        <div class="card-body">
          <div class="empty" style="padding:16px">
            <strong>Not settled yet</strong>
            Enter a settlement amount on the Case tab and the disbursement will calculate here.
          </div>
          <div class="money-summary" style="margin-top:6px">
            <span class="label">Documented special damages</span>
            <span class="amount">${fmtMoneyCents(f.specials)}</span>
            <span class="label">Liens asserted against recovery</span>
            <span class="amount">${fmtMoneyCents(f.liensAsserted)}</span>
            <span class="label">Case costs advanced</span>
            <span class="amount">${fmtMoneyCents(f.costs)}</span>
            <span class="label">Best offer received</span>
            <span class="amount">${f.bestOffer ? fmtMoneyCents(f.bestOffer) : '—'}</span>
          </div>
        </div>
      </div>`;
  }

  return `
    <div class="card">
      <div class="card-head">
        <h3>Settlement Disbursement</h3>
        <span class="badge green">Settled ${esc(fmtDateShort(data.settlement_date))}</span>
      </div>
      <div class="card-body">
        <div class="money-summary">
          <span class="label"><strong>Gross settlement</strong></span>
          <span class="amount"><strong>${fmtMoneyCents(f.gross)}</strong></span>

          <span class="label deduct">Attorney fee (${esc(f.feePct)}%)</span>
          <span class="amount deduct">− ${fmtMoneyCents(f.fee)}</span>

          <span class="label deduct">Case costs advanced</span>
          <span class="amount deduct">− ${fmtMoneyCents(f.costs)}</span>

          <span class="label deduct">Liens &amp; subrogation</span>
          <span class="amount deduct">− ${fmtMoneyCents(f.liensFinal)}</span>

          <span class="label total">Net to client</span>
          <span class="amount total" style="color:var(--ok)">${fmtMoneyCents(f.netToClient)}</span>
        </div>
        <div style="margin-top:11px;padding-top:9px;border-top:1px solid var(--border);
                    color:var(--muted);font-size:11.5px">
          Liens use the final payoff where recorded, otherwise the negotiated or asserted amount.
          Confirm every lien is resolved before disbursing.
        </div>
      </div>
    </div>`;
}

export async function render(container, ctx) {
  const { damages, liens, expenses, negotiations } = ctx.data;

  const specialsTotal = sum(damages, 'amount');
  const liensAsserted = sum(liens, 'amount_asserted');
  const liensFinal = liens.reduce(
    (total, l) => total + (l.amount_final ?? l.amount_negotiated ?? l.amount_asserted ?? 0), 0,
  );
  const costsTotal = sum(expenses, 'amount');

  container.innerHTML = `
    <div class="grid grid-2" style="align-items:start">
      <div>
        ${sectionCard({
          title: 'Special Damages',
          count: damages.length,
          addLabel: '+ Add Damage',
          addId: 'add-damage',
          body: editableTable({
            rows: damages,
            resource: 'damages',
            empty: 'No damages itemized yet.',
            columns: [
              {
                label: 'Type / Description',
                render: (d) => `
                  <div><strong>${esc(d.damage_type || 'Damage')}</strong></div>
                  ${d.description ? `<div style="color:var(--muted);font-size:11.5px">${esc(truncate(d.description, 70))}</div>` : ''}`,
              },
              {
                label: 'Date', className: 'nowrap', width: '78px',
                render: (d) => esc(fmtDateShort(d.date_incurred)) || dash,
              },
              {
                label: 'Verified', className: 'nowrap', width: '76px',
                render: (d) => (d.verified
                  ? '<span class="badge green">yes</span>'
                  : '<span class="badge amber">no</span>'),
              },
              {
                label: 'Amount', className: 'num nowrap', width: '100px',
                render: (d) => `<strong>${fmtMoney(d.amount)}</strong>`,
              },
            ],
            footer: damages.length
              ? `<tr><td colspan="3">Total specials</td>
                     <td class="num">${fmtMoney(specialsTotal)}</td><td></td></tr>`
              : null,
          }),
        })}

        ${sectionCard({
          title: 'Liens & Subrogation',
          count: liens.length,
          addLabel: '+ Add Lien',
          addId: 'add-lien',
          body: editableTable({
            rows: liens,
            resource: 'liens',
            empty: 'No liens asserted.',
            columns: [
              {
                label: 'Lienholder',
                render: (l) => `
                  <div><strong>${esc(l.lienholder || 'Unnamed')}</strong></div>
                  <div style="color:var(--muted);font-size:11.5px">${esc(l.lien_type || '')}</div>`,
              },
              {
                label: 'Status', className: 'nowrap', width: '96px',
                render: (l) => `<span class="badge ${LIEN_TONE[l.status] || 'gray'}">${esc(l.status || '—')}</span>`,
              },
              {
                label: 'Asserted', className: 'num nowrap', width: '92px',
                render: (l) => fmtMoney(l.amount_asserted) || dash,
              },
              {
                label: 'Payoff', className: 'num nowrap', width: '92px',
                render: (l) => {
                  const payoff = l.amount_final ?? l.amount_negotiated;
                  return payoff
                    ? `<strong style="color:var(--ok)">${fmtMoney(payoff)}</strong>`
                    : dash;
                },
              },
            ],
            footer: liens.length
              ? `<tr><td colspan="2">Totals</td>
                     <td class="num">${fmtMoney(liensAsserted)}</td>
                     <td class="num">${fmtMoney(liensFinal)}</td><td></td></tr>`
              : null,
          }),
        })}
      </div>

      <div>
        ${disbursementPanel(ctx.data)}

        ${sectionCard({
          title: 'Demands & Offers',
          count: negotiations.length,
          addLabel: '+ Log Entry',
          addId: 'add-negotiation',
          body: editableTable({
            rows: negotiations,
            resource: 'negotiations',
            empty: 'Nothing demanded or offered yet.',
            columns: [
              {
                label: 'Date', className: 'nowrap', width: '78px',
                render: (n) => esc(fmtDateShort(n.entry_date)) || dash,
              },
              {
                label: 'Entry',
                render: (n) => `
                  <div><span class="badge ${NEGOTIATION_TONE(n.entry_type || '')}">${esc(n.entry_type || '—')}</span></div>
                  <div style="color:var(--muted);font-size:11.5px;margin-top:3px">
                    ${esc(n.carrier || '')}${n.made_by ? ` · ${esc(n.made_by)}` : ''}
                  </div>
                  ${n.response ? `<div style="font-size:11.5px;margin-top:2px">→ ${esc(n.response)}</div>` : ''}`,
              },
              {
                label: 'Amount', className: 'num nowrap', width: '104px',
                render: (n) => `<strong>${fmtMoney(n.amount)}</strong>`,
              },
            ],
          }),
        })}

        ${sectionCard({
          title: 'Case Costs Advanced',
          count: expenses.length,
          addLabel: '+ Add Cost',
          addId: 'add-expense',
          body: editableTable({
            rows: expenses,
            resource: 'expenses',
            empty: 'No costs advanced.',
            columns: [
              {
                label: 'Date', className: 'nowrap', width: '78px',
                render: (e) => esc(fmtDateShort(e.expense_date)) || dash,
              },
              {
                label: 'Payee / Description',
                render: (e) => `
                  <div><strong>${esc(e.payee || e.category || 'Cost')}</strong></div>
                  <div style="color:var(--muted);font-size:11.5px">
                    ${esc(e.category || '')}${e.description ? ` · ${esc(truncate(e.description, 46))}` : ''}
                  </div>`,
              },
              {
                label: 'Amount', className: 'num nowrap', width: '92px',
                render: (e) => `${fmtMoneyCents(e.amount)}
                  ${e.reimbursable ? '' : '<div style="font-size:10px;color:var(--muted)">not reimbursable</div>'}`,
              },
            ],
            footer: expenses.length
              ? `<tr><td colspan="2">Total advanced</td>
                     <td class="num">${fmtMoneyCents(costsTotal)}</td><td></td></tr>`
              : null,
          }),
        })}
      </div>
    </div>`;

  const sections = [
    { id: 'add-damage', resource: 'damages', fields: damageFields, rows: damages, label: 'Damage' },
    { id: 'add-lien', resource: 'liens', fields: lienFields, rows: liens, label: 'Lien',
      defaults: { status: 'Asserted' } },
    { id: 'add-expense', resource: 'expenses', fields: expenseFields, rows: expenses,
      label: 'Cost', defaults: { reimbursable: 1, expense_date: new Date().toISOString().slice(0, 10) } },
    { id: 'add-negotiation', resource: 'negotiations', fields: negotiationFields,
      rows: negotiations, label: 'Entry',
      defaults: { entry_date: new Date().toISOString().slice(0, 10) } },
  ];

  for (const section of sections) {
    container.querySelector(`#${section.id}`).addEventListener('click', () => {
      editChild({
        ctx,
        resource: section.resource,
        fields: section.fields,
        record: null,
        label: section.label,
        defaults: section.defaults || {},
      });
    });
    wireEditButtons(container, {
      ctx, resource: section.resource, fields: section.fields,
      rows: section.rows, label: section.label,
    });
  }
}
