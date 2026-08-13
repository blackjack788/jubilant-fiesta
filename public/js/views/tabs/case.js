import { api } from '../../api.js';
import { toast, renderForm, readForm } from '../../ui.js';
import { caseFields } from '../../schemas.js';
import { esc, fmtDateTime } from '../../util.js';

export async function render(container, ctx) {
  const data = ctx.data;

  container.innerHTML = `
    <div class="card">
      <div class="card-head">
        <h3>Case File</h3>
        <div style="display:flex;gap:8px;align-items:center">
          <span style="color:var(--muted);font-size:11.5px">
            Last updated ${esc(fmtDateTime(data.updated_at))}
          </span>
          <button class="btn btn-accent btn-sm" id="save-case">Save Changes</button>
        </div>
      </div>
      <div class="card-body">
        <form id="case-form" novalidate>${renderForm(caseFields, data)}</form>
      </div>
    </div>`;

  const form = container.querySelector('#case-form');
  const saveBtn = container.querySelector('#save-case');

  async function save() {
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving…';
    try {
      const payload = readForm(form, caseFields);
      if (!payload.case_name) throw new Error('Case name cannot be empty.');
      await api.updateCase(ctx.caseId, payload);
      toast('Case saved.');
      await ctx.reload();
    } catch (err) {
      toast(err.message, 'error');
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save Changes';
    }
  }

  saveBtn.addEventListener('click', save);

  form.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 's') {
      event.preventDefault();
      save();
    }
  });
}
