import { api, store } from '../../api.js';
import { toast } from '../../ui.js';
import { deadlineFields } from '../../schemas.js';
import { editChild, wireEditButtons, sectionCard, editableTable, dash } from './common.js';
import { esc, fmtDateShort, daysUntil, relativeDays, today } from '../../util.js';

export function openDeadlineEditor(ctx, record) {
  editChild({
    ctx,
    resource: 'deadlines',
    fields: deadlineFields,
    record,
    label: 'Deadline',
    defaults: {
      priority: 'Normal',
      assigned_to: ctx.data.paralegal || store.staffNames()[0] || '',
    },
  });
}

function dueCell(row) {
  if (!row.due_date) return dash;
  const n = daysUntil(row.due_date);
  const tone = row.completed ? 'gray' : n < 0 ? 'red' : n <= 7 ? 'amber' : 'blue';
  return `
    <span class="badge ${tone}">${esc(fmtDateShort(row.due_date))}</span>
    ${row.due_time ? `<div style="font-size:10.5px;color:var(--muted);margin-top:2px">${esc(row.due_time)}</div>` : ''}
    ${!row.completed
      ? `<div style="font-size:10.5px;color:${n < 0 ? 'var(--danger)' : 'var(--muted)'};margin-top:2px">${esc(relativeDays(row.due_date))}</div>`
      : ''}`;
}

function columns(includeToggle = true) {
  return [
    ...(includeToggle ? [{
      label: '', className: 'nowrap', width: '30px',
      render: (r) => `<input type="checkbox" data-toggle="${r.id}" ${r.completed ? 'checked' : ''}
                        title="Mark complete" style="cursor:pointer">`,
    }] : []),
    { label: 'Due', className: 'nowrap', width: '104px', render: dueCell },
    {
      label: 'Task',
      render: (r) => `
        <div class="title"><strong>${esc(r.title)}</strong></div>
        <div style="color:var(--muted);font-size:11.5px">
          ${esc(r.deadline_type || '')}${r.assigned_to ? ` · ${esc(r.assigned_to)}` : ''}
        </div>
        ${r.notes ? `<div style="color:var(--text-2);font-size:11.5px;margin-top:2px">${esc(r.notes)}</div>` : ''}`,
    },
    {
      label: 'Priority', className: 'nowrap', width: '84px',
      render: (r) => {
        const tone = r.priority === 'High' ? 'red' : r.priority === 'Low' ? 'gray' : 'blue';
        return `<span class="badge ${tone}">${esc(r.priority || 'Normal')}</span>`;
      },
    },
  ];
}

export async function render(container, ctx) {
  const rows = ctx.data.deadlines;
  const open = rows.filter((r) => !r.completed);
  const done = rows.filter((r) => r.completed);
  const overdue = open.filter((r) => r.due_date && daysUntil(r.due_date) < 0);

  container.innerHTML = `
    ${overdue.length ? `
      <div class="alert red">
        <span>⚠</span>
        <div><strong>${overdue.length} task${overdue.length === 1 ? ' is' : 's are'} past due on this case.</strong></div>
      </div>` : ''}

    ${sectionCard({
      title: 'Open Deadlines & Tasks',
      count: open.length,
      addLabel: '+ Add Deadline',
      addId: 'add-deadline',
      body: editableTable({
        rows: open,
        resource: 'deadlines',
        empty: 'Nothing outstanding. Add the next thing that has to happen on this file.',
        columns: columns(),
      }),
    })}

    ${done.length ? sectionCard({
      title: 'Completed',
      count: done.length,
      body: editableTable({
        rows: done,
        resource: 'deadlines',
        empty: '',
        columns: columns(),
      }),
    }) : ''}`;

  container.querySelector('#add-deadline').addEventListener('click', () => {
    openDeadlineEditor(ctx, null);
  });

  container.querySelectorAll('[data-toggle]').forEach((box) => {
    box.addEventListener('change', async () => {
      const id = Number(box.dataset.toggle);
      box.disabled = true;
      try {
        await api.updateChild('deadlines', id, {
          completed: box.checked ? 1 : 0,
          completed_date: box.checked ? today() : null,
        });
        toast(box.checked ? 'Marked complete.' : 'Reopened.');
        await ctx.reload();
      } catch (err) {
        toast(err.message, 'error');
        box.checked = !box.checked;
        box.disabled = false;
      }
    });
  });

  // Completed rows appear in a second table, so wire both sets against all rows.
  wireEditButtons(container, {
    ctx, resource: 'deadlines', fields: deadlineFields, rows, label: 'Deadline',
  });
}
