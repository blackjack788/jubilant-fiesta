import { partyFields } from '../../schemas.js';
import { editChild, wireEditButtons, sectionCard, editableTable, dash } from './common.js';
import {
  esc, partyName, partySubtitle, cityLine, primaryPhone, fmtDate, age,
} from '../../util.js';

/** Roles are grouped so a case reads the way a paper file does. */
const GROUPS = [
  { title: 'Client & Plaintiffs', roles: ['Client', 'Co-Plaintiff', 'Minor Client', 'Guardian', 'Spouse'] },
  { title: 'Defendants & Defense', roles: ['Defendant', 'Co-Defendant', 'Defense Attorney', 'Defense Firm', 'Adjuster'] },
  { title: 'Witnesses & Experts', roles: ['Witness', 'Expert Witness', 'Investigating Officer', 'Police Department'] },
];

function contactCell(p) {
  const bits = [];
  const phone = primaryPhone(p);
  if (phone) bits.push(`<div>${esc(phone)}</div>`);
  if (p.email) {
    bits.push(`<div><a href="mailto:${esc(p.email)}">${esc(p.email)}</a></div>`);
  }
  return bits.length ? bits.join('') : dash;
}

function columns() {
  return [
    {
      label: 'Role', className: 'nowrap', width: '130px',
      render: (p) => `<span class="pill-role">${esc(p.role)}</span>
        ${p.is_primary ? '<div style="font-size:10px;color:var(--accent);font-weight:700;margin-top:3px">PRIMARY</div>' : ''}`,
    },
    {
      label: 'Name',
      render: (p) => {
        const subtitle = partySubtitle(p);
        return `
          <div><strong>${esc(partyName(p))}</strong></div>
          ${subtitle ? `<div style="color:var(--muted);font-size:11.5px">${esc(subtitle)}</div>` : ''}
          ${p.represented_by ? `<div style="color:var(--muted);font-size:11.5px">Rep. by ${esc(p.represented_by)}</div>` : ''}`;
      },
    },
    { label: 'Contact', width: '20%', render: contactCell },
    {
      label: 'Address', width: '20%',
      render: (p) => {
        const line = cityLine(p);
        if (!p.address1 && !line) return dash;
        return `${p.address1 ? `<div>${esc(p.address1)}</div>` : ''}
                ${line ? `<div style="color:var(--muted)">${esc(line)}</div>` : ''}`;
      },
    },
    {
      label: 'DOB / Age', className: 'nowrap', width: '110px',
      render: (p) => {
        if (!p.dob) return dash;
        const years = age(p.dob);
        return `<div>${esc(fmtDate(p.dob))}</div>
                <div style="color:var(--muted);font-size:11.5px">${years} yrs</div>`;
      },
    },
  ];
}

export async function render(container, ctx) {
  const parties = ctx.data.parties;
  const used = new Set();

  const groups = GROUPS.map((group) => {
    const rows = parties.filter((p) => group.roles.includes(p.role));
    rows.forEach((r) => used.add(r.id));
    return { title: group.title, rows };
  });

  const others = parties.filter((p) => !used.has(p.id));
  if (others.length) groups.push({ title: 'Other Parties', rows: others });

  const populated = groups.filter((g) => g.rows.length);

  container.innerHTML = `
    ${sectionCard({
      title: 'All Parties',
      count: parties.length,
      addLabel: '+ Add Party',
      addId: 'add-party',
      body: parties.length
        ? populated.map((group) => `
            <div style="padding:10px 13px 2px;border-top:1px solid var(--border)">
              <div class="section-title" style="margin:0 0 6px">${esc(group.title)}
                <span class="count">${group.rows.length}</span></div>
            </div>
            ${editableTable({
              rows: group.rows,
              columns: columns(),
              resource: 'parties',
              empty: 'None',
            })}`).join('')
        : `<div class="empty">
             <strong>No parties on this case yet</strong>
             Add the client first, then defendants, witnesses and counsel.
           </div>`,
    })}`;

  container.querySelector('#add-party').addEventListener('click', () => {
    editChild({
      ctx,
      resource: 'parties',
      fields: partyFields,
      record: null,
      label: 'Party',
      defaults: {
        role: ctx.data.parties.length === 0 ? 'Client' : 'Defendant',
        party_kind: 'Person',
        is_primary: ctx.data.parties.length === 0 ? 1 : 0,
      },
    });
  });

  wireEditButtons(container, {
    ctx, resource: 'parties', fields: partyFields, rows: parties, label: 'Party',
  });
}
