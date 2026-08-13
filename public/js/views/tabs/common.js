/* Helpers shared by the case-detail tabs. */

import { api } from '../../api.js';
import { toast, recordEditor, dataTable } from '../../ui.js';
import { esc } from '../../util.js';

/**
 * Open the add/edit modal for one of a case's child records.
 * Passing `record: null` creates a new one.
 */
export function editChild({
  ctx, resource, fields, record, label, defaults = {}, width = '',
}) {
  const isEdit = Boolean(record && record.id);

  recordEditor({
    title: isEdit ? `Edit ${label}` : `Add ${label}`,
    fields,
    width,
    record: isEdit ? record : defaults,
    async onSave(data) {
      if (isEdit) await api.updateChild(resource, record.id, data);
      else await api.createChild(ctx.caseId, resource, data);
      toast(isEdit ? `${label} saved.` : `${label} added.`);
      await ctx.reload();
    },
    onDelete: isEdit
      ? async () => {
          await api.deleteChild(resource, record.id);
          toast(`${label} deleted.`);
          await ctx.reload();
        }
      : null,
  });
}

/** Wire up every `[data-edit]` button inside `container` to the record editor. */
export function wireEditButtons(container, { ctx, resource, fields, rows, label, width = '' }) {
  container.querySelectorAll(`[data-edit-${resource}]`).forEach((el) => {
    el.addEventListener('click', (event) => {
      event.stopPropagation();
      const id = Number(el.dataset[`edit${resource.charAt(0).toUpperCase()}${resource.slice(1)}`]);
      const record = rows.find((r) => r.id === id);
      if (record) editChild({ ctx, resource, fields, record, label, width });
    });
  });
}

/** A card with a title, an "add" button and a table body. */
export function sectionCard({ title, count, addLabel, addId, body }) {
  return `
    <div class="card">
      <div class="card-head">
        <h3>${esc(title)}${count !== undefined ? `<span class="count">${count}</span>` : ''}</h3>
        ${addLabel ? `<button class="btn btn-sm btn-accent" id="${esc(addId)}">${esc(addLabel)}</button>` : ''}
      </div>
      <div class="card-body flush">${body}</div>
    </div>`;
}

/** Table with a trailing Edit-button column. */
export function editableTable({ rows, columns, empty, resource, footer }) {
  return dataTable({
    rows,
    empty,
    footer,
    columns: [
      ...columns,
      {
        label: '', className: 'actions', width: '1%',
        render: (r) => `
          <span class="row-actions">
            <button class="btn btn-sm" data-edit-${resource}="${r.id}" type="button">Edit</button>
          </span>`,
      },
    ],
  });
}

export const dash = '<span style="color:var(--muted)">—</span>';
