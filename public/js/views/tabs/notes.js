import { api, store } from '../../api.js';
import { toast } from '../../ui.js';
import { noteFields } from '../../schemas.js';
import { editChild } from './common.js';
import { esc, fmtDate, today } from '../../util.js';

export function openNoteEditor(ctx, record) {
  editChild({
    ctx,
    resource: 'notes',
    fields: noteFields,
    record,
    label: 'Note',
    defaults: {
      note_date: today(),
      category: 'Phone Call',
      author: store.staffNames()[0] || '',
    },
  });
}

function noteHTML(note) {
  return `
    <div class="note ${note.pinned ? 'pinned' : ''}">
      <div class="note-head">
        ${note.pinned ? '<span title="Pinned">📌</span>' : ''}
        <span class="subject">${esc(note.subject || note.category || 'Note')}</span>
        ${note.category ? `<span class="badge gray">${esc(note.category)}</span>` : ''}
        <span class="spacer"></span>
        <span class="meta">
          ${esc(fmtDate(note.note_date))}${note.author ? ` · ${esc(note.author)}` : ''}
        </span>
        <button class="btn btn-sm" data-edit-notes="${note.id}" type="button">Edit</button>
      </div>
      ${note.body ? `<div class="note-body">${esc(note.body)}</div>` : ''}
    </div>`;
}

export async function render(container, ctx) {
  const notes = ctx.data.notes;
  const categories = ['All', ...new Set(notes.map((n) => n.category).filter(Boolean))];

  container.innerHTML = `
    <div class="card">
      <div class="card-head">
        <h3>Case Notes<span class="count">${notes.length}</span></h3>
        <div style="display:flex;gap:8px;align-items:center">
          <select id="note-filter" style="height:24px;font-size:11.5px;padding:0 6px;
                  border:1px solid var(--border-strong);border-radius:4px;background:#fff">
            ${categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
          </select>
          <button class="btn btn-sm btn-accent" id="add-note">+ Add Note</button>
        </div>
      </div>
      <div class="card-body">
        <form id="quick-note-form" style="display:flex;gap:8px;margin-bottom:13px">
          <input id="quick-note-text" placeholder="Quick note — type it and press Enter…"
                 style="flex:1;height:30px;padding:0 9px;border:1px solid var(--border-strong);
                        border-radius:4px;font:inherit;font-size:12.5px">
          <button class="btn" type="submit">Save</button>
        </form>
        <div id="note-list">
          ${notes.length ? notes.map(noteHTML).join('')
            : `<div class="empty"><strong>No notes yet</strong>
                 Every call, email and status change belongs here.</div>`}
        </div>
      </div>
    </div>`;

  /** (Re)bind edit buttons — the list is re-rendered whenever the filter changes. */
  function wireEdits(scope) {
    scope.querySelectorAll('[data-edit-notes]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const record = notes.find((n) => n.id === Number(btn.dataset.editNotes));
        if (record) openNoteEditor(ctx, record);
      });
    });
  }

  container.querySelector('#add-note').addEventListener('click', () => openNoteEditor(ctx, null));
  wireEdits(container);

  container.querySelector('#note-filter').addEventListener('change', (event) => {
    const value = event.target.value;
    const visible = value === 'All' ? notes : notes.filter((n) => n.category === value);
    const list = container.querySelector('#note-list');
    list.innerHTML = visible.length
      ? visible.map(noteHTML).join('')
      : '<div class="empty">No notes in this category.</div>';
    wireEdits(list);
  });

  container.querySelector('#quick-note-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = container.querySelector('#quick-note-text');
    const text = input.value.trim();
    if (!text) return;

    input.disabled = true;
    try {
      await api.createChild(ctx.caseId, 'notes', {
        note_date: today(),
        category: 'Status Update',
        author: store.staffNames()[0] || '',
        subject: text.length > 60 ? `${text.slice(0, 57)}…` : text,
        body: text,
      });
      input.value = '';
      toast('Note added.');
      await ctx.reload();
    } catch (err) {
      toast(err.message, 'error');
      input.disabled = false;
    }
  });
}
