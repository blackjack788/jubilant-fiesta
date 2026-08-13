/* Reusable UI pieces: toasts, modals, schema-driven forms and data tables. */

import { esc } from './util.js';
import { store } from './api.js';

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */

export function toast(message, kind = 'ok') {
  const root = document.getElementById('toast-root');
  const node = document.createElement('div');
  node.className = `toast ${kind}`;
  node.textContent = message;
  root.appendChild(node);
  setTimeout(() => node.remove(), kind === 'error' ? 6000 : 3200);
}

/* ------------------------------------------------------------------ */
/* Modals                                                              */
/* ------------------------------------------------------------------ */

let openModals = 0;

export function openModal({ title, body, footer = '', width = '', onMount }) {
  const root = document.getElementById('modal-root');
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal ${width}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head">
        <h2>${esc(title)}</h2>
        <button class="close" type="button" aria-label="Close">×</button>
      </div>
      <div class="modal-body">${body}</div>
      ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
    </div>`;

  root.appendChild(backdrop);
  openModals++;

  const close = () => {
    if (!backdrop.isConnected) return;
    backdrop.remove();
    openModals = Math.max(0, openModals - 1);
    document.removeEventListener('keydown', onKey);
  };

  function onKey(event) {
    // Only the topmost modal should react to Escape.
    if (event.key === 'Escape' && backdrop === root.lastElementChild) {
      event.stopPropagation();
      close();
    }
  }

  backdrop.querySelector('.close').addEventListener('click', close);
  backdrop.addEventListener('mousedown', (event) => {
    if (event.target === backdrop) close();
  });
  document.addEventListener('keydown', onKey);

  if (onMount) onMount(backdrop, close);

  const focusTarget = backdrop.querySelector(
    'input:not([type=hidden]):not([readonly]), select, textarea',
  );
  if (focusTarget) focusTarget.focus();

  return close;
}

export function confirmDialog({
  title = 'Are you sure?',
  message = '',
  confirmLabel = 'Confirm',
  danger = false,
}) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    const close = openModal({
      title,
      width: 'narrow',
      body: `<p style="margin:0;color:var(--text-2);line-height:1.55">${esc(message)}</p>`,
      footer: `
        <button class="btn" data-act="cancel" type="button">Cancel</button>
        <button class="btn ${danger ? 'btn-danger' : 'btn-accent'}" data-act="ok" type="button">
          ${esc(confirmLabel)}
        </button>`,
      onMount(root, closeModal) {
        root.querySelector('[data-act=cancel]').addEventListener('click', () => {
          finish(false);
          closeModal();
        });
        root.querySelector('[data-act=ok]').addEventListener('click', () => {
          finish(true);
          closeModal();
        });
        // Backdrop click / Escape resolve as a cancel.
        new MutationObserver((_records, observer) => {
          if (!root.isConnected) {
            finish(false);
            observer.disconnect();
          }
        }).observe(root.parentNode, { childList: true });
      },
    });

    void close;
  });
}

/* ------------------------------------------------------------------ */
/* Schema-driven forms                                                 */
/* ------------------------------------------------------------------ */

/**
 * A field descriptor looks like:
 *   { name, label, type, span, lookup, options, staff, placeholder, hint, rows }
 * `type` is one of: text, textarea, date, time, number, money, percent,
 * select, checkbox, tel, email, section.
 */
function fieldOptions(field) {
  if (field.staff) return store.staffNames();
  if (field.lookup) return store.options(field.lookup);
  return field.options || [];
}

function renderField(field, data = {}) {
  if (field.type === 'section') {
    return `<div class="form-section">${esc(field.label)}</div>`;
  }

  const value = data[field.name];
  const span = field.span ? `span-${field.span}` : '';
  const id = `f_${field.name}`;
  const common = `id="${id}" name="${esc(field.name)}" data-type="${esc(field.type || 'text')}"`;
  const hint = field.hint ? `<span class="hint">${esc(field.hint)}</span>` : '';

  if (field.type === 'checkbox') {
    return `
      <div class="field check ${span}">
        <input type="checkbox" ${common} ${value ? 'checked' : ''}>
        <label for="${id}">${esc(field.label)}</label>
      </div>`;
  }

  let control;
  if (field.type === 'select') {
    const options = fieldOptions(field);
    const current = value === null || value === undefined ? '' : String(value);
    // Keep a legacy value selectable even if it is no longer in the code table.
    const list = current && !options.includes(current) ? [current, ...options] : options;
    control = `
      <select ${common}>
        <option value="">${esc(field.placeholder || '—')}</option>
        ${list.map((opt) => `
          <option value="${esc(opt)}" ${opt === current ? 'selected' : ''}>${esc(opt)}</option>
        `).join('')}
      </select>`;
  } else if (field.type === 'textarea') {
    control = `<textarea ${common} rows="${field.rows || 4}"
      placeholder="${esc(field.placeholder || '')}">${esc(value)}</textarea>`;
  } else {
    const inputType = {
      date: 'date', time: 'time', number: 'number', money: 'text',
      percent: 'number', tel: 'tel', email: 'email',
    }[field.type] || 'text';
    const extra = [
      field.type === 'percent' ? 'step="0.01" min="0" max="100"' : '',
      field.type === 'number' ? 'step="any"' : '',
      field.type === 'money' ? 'inputmode="decimal"' : '',
      field.readonly ? 'readonly' : '',
    ].filter(Boolean).join(' ');
    control = `<input type="${inputType}" ${common} ${extra}
      value="${esc(value)}" placeholder="${esc(field.placeholder || '')}">`;
  }

  return `
    <div class="field ${span}">
      <label for="${id}">${esc(field.label)}</label>
      ${control}
      ${hint}
    </div>`;
}

export function renderForm(fields, data = {}) {
  return `<div class="form-grid">${fields.map((f) => renderField(f, data)).join('')}</div>`;
}

/** Read a schema-defined form back into a plain object. */
export function readForm(container, fields) {
  const out = {};
  for (const field of fields) {
    if (field.type === 'section' || field.readonly) continue;
    const el = container.querySelector(`[name="${CSS.escape(field.name)}"]`);
    if (!el) continue;

    if (field.type === 'checkbox') {
      out[field.name] = el.checked ? 1 : 0;
    } else if (field.type === 'money') {
      const raw = el.value.replace(/[$,\s]/g, '').trim();
      out[field.name] = raw === '' ? null : Number(raw);
    } else if (field.type === 'number' || field.type === 'percent') {
      out[field.name] = el.value.trim() === '' ? null : Number(el.value);
    } else {
      out[field.name] = el.value.trim();
    }
  }
  return out;
}

/**
 * Open a modal that creates or edits one record.
 * `onSave(data)` and `onDelete()` should return promises.
 */
export function recordEditor({
  title, fields, record = {}, onSave, onDelete, width = '', deleteLabel = 'Delete',
}) {
  const isEdit = Boolean(record && record.id);

  openModal({
    title,
    width,
    body: `<form id="record-form" novalidate>${renderForm(fields, record)}</form>`,
    footer: `
      ${isEdit && onDelete
        ? `<button class="btn btn-danger left" type="button" data-act="delete">${esc(deleteLabel)}</button>`
        : ''}
      <button class="btn" type="button" data-act="cancel">Cancel</button>
      <button class="btn btn-accent" type="button" data-act="save">
        ${isEdit ? 'Save Changes' : 'Add Record'}
      </button>`,
    onMount(root, close) {
      const form = root.querySelector('#record-form');
      const saveBtn = root.querySelector('[data-act=save]');

      const save = async () => {
        saveBtn.disabled = true;
        try {
          await onSave(readForm(form, fields));
          close();
        } catch (err) {
          toast(err.message, 'error');
          saveBtn.disabled = false;
        }
      };

      saveBtn.addEventListener('click', save);
      root.querySelector('[data-act=cancel]').addEventListener('click', close);

      form.addEventListener('keydown', (event) => {
        // Enter submits from single-line inputs; textareas keep their newlines.
        if (event.key === 'Enter' && event.target.tagName !== 'TEXTAREA') {
          event.preventDefault();
          save();
        }
      });

      const deleteBtn = root.querySelector('[data-act=delete]');
      if (deleteBtn) {
        deleteBtn.addEventListener('click', async () => {
          const ok = await confirmDialog({
            title: 'Delete this record?',
            message: 'This cannot be undone.',
            confirmLabel: 'Delete',
            danger: true,
          });
          if (!ok) return;
          try {
            await onDelete();
            close();
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      }
    },
  });
}

/* ------------------------------------------------------------------ */
/* Tables                                                              */
/* ------------------------------------------------------------------ */

/**
 * Build a data table.
 * `columns` entries are { label, render(row), className, width }.
 * `rowAttrs(row)` may return extra attributes (used for click targets).
 */
export function dataTable({ columns, rows, empty = 'Nothing here yet.', rowAttrs, footer }) {
  if (!rows.length) {
    return `<div class="empty"><strong>${esc(empty)}</strong></div>`;
  }
  const head = columns.map((c) =>
    `<th class="${c.className || ''}" ${c.width ? `style="width:${c.width}"` : ''}>${esc(c.label)}</th>`,
  ).join('');

  const body = rows.map((row) => `
    <tr ${rowAttrs ? rowAttrs(row) : ''}>
      ${columns.map((c) => `<td class="${c.className || ''}">${c.render(row)}</td>`).join('')}
    </tr>`).join('');

  return `
    <div class="table-wrap">
      <table class="data">
        <thead><tr>${head}</tr></thead>
        <tbody>${body}</tbody>
        ${footer ? `<tfoot>${footer}</tfoot>` : ''}
      </table>
    </div>`;
}
