import { api, store } from '../../api.js';
import { toast, openModal, renderForm, readForm } from '../../ui.js';
import { documentFields } from '../../schemas.js';
import { editChild, wireEditButtons, editableTable, dash } from './common.js';
import { esc, fmtDateShort, fmtBytes, truncate, today } from '../../util.js';

const DIRECTION_TONE = { Incoming: 'blue', Outgoing: 'purple', Internal: 'gray' };

/** Metadata prompt shown after a file is chosen, before it is uploaded. */
function openUploadDialog(ctx, file) {
  const fields = documentFields.filter((f) => f.name !== 'title');
  const defaults = {
    doc_date: today(),
    received_date: today(),
    direction: 'Incoming',
    uploaded_by: store.staffNames()[0] || '',
  };

  openModal({
    title: 'Upload Document',
    body: `
      <div class="alert amber" style="background:var(--accent-soft);border-color:#bcd6ef;color:var(--accent-dark)">
        <span>📎</span>
        <div>
          <strong>${esc(file.name)}</strong>
          <div style="font-size:11.5px">${esc(fmtBytes(file.size))} · ${esc(file.type || 'unknown type')}</div>
        </div>
      </div>
      <form id="upload-form" novalidate>
        <div class="form-grid">
          <div class="field span-8">
            <label for="f_title">Title</label>
            <input type="text" id="f_title" name="title" value="${esc(file.name)}">
          </div>
        </div>
        ${renderForm(fields, defaults)}
      </form>`,
    footer: `
      <button class="btn" type="button" data-act="cancel">Cancel</button>
      <button class="btn btn-accent" type="button" data-act="upload">Upload</button>`,
    onMount(root, close) {
      const uploadBtn = root.querySelector('[data-act=upload]');
      root.querySelector('[data-act=cancel]').addEventListener('click', close);

      uploadBtn.addEventListener('click', async () => {
        uploadBtn.disabled = true;
        uploadBtn.textContent = 'Uploading…';
        try {
          const form = root.querySelector('#upload-form');
          const values = readForm(form, fields);
          values.title = form.querySelector('#f_title').value.trim() || file.name;

          const payload = new FormData();
          payload.append('file', file, file.name);
          for (const [key, value] of Object.entries(values)) {
            if (value !== null && value !== undefined && value !== '') {
              payload.append(key, String(value));
            }
          }

          await api.uploadDocument(ctx.caseId, payload);
          toast(`${file.name} uploaded.`);
          close();
          await ctx.reload();
        } catch (err) {
          toast(err.message, 'error');
          uploadBtn.disabled = false;
          uploadBtn.textContent = 'Upload';
        }
      });
    },
  });
}

export async function render(container, ctx) {
  const rows = ctx.data.documents;
  const withFiles = rows.filter((d) => d.stored_name);
  const totalBytes = withFiles.reduce((total, d) => total + (d.size_bytes || 0), 0);

  container.innerHTML = `
    <div class="grid grid-4" style="margin-bottom:14px">
      <div class="stat">
        <div class="label">Documents Indexed</div>
        <div class="value">${rows.length}</div>
        <div class="foot">${withFiles.length} with an attached file</div>
      </div>
      <div class="stat">
        <div class="label">Storage Used</div>
        <div class="value" style="font-size:20px">${esc(fmtBytes(totalBytes) || '0 B')}</div>
      </div>
      <div class="stat" style="grid-column:span 2">
        <div class="label">Add a Document</div>
        <div style="display:flex;gap:8px;margin-top:7px">
          <button class="btn btn-accent btn-sm" id="pick-file">Upload File</button>
          <button class="btn btn-sm" id="add-doc-record">Index Without File</button>
        </div>
        <div class="foot" style="margin-top:6px">
          Index-only records track paper documents you have not scanned.
        </div>
      </div>
    </div>

    <div class="dropzone" id="dropzone" style="margin-bottom:14px">
      <strong>Drop a file here to upload it to this case</strong>
      Retainers, medical records, bills, police reports, correspondence, pleadings, photos
    </div>

    <input type="file" id="file-input" hidden>

    <div class="card">
      <div class="card-head"><h3>Case File Index<span class="count">${rows.length}</span></h3></div>
      <div class="card-body flush">
        ${editableTable({
          rows,
          resource: 'documents',
          empty: 'Nothing filed yet. Upload the signed retainer to get started.',
          columns: [
            {
              label: 'Document',
              render: (d) => `
                <div>
                  ${d.stored_name
                    ? `<a href="${api.documentUrl(d.id)}" download><strong>${esc(d.title || d.original_name)}</strong></a>`
                    : `<strong>${esc(d.title || 'Untitled')}</strong>`}
                </div>
                <div style="color:var(--muted);font-size:11.5px">
                  ${esc(d.doc_type || 'Uncategorized')}
                  ${d.size_bytes ? ` · ${esc(fmtBytes(d.size_bytes))}` : ' · no file attached'}
                </div>
                ${d.description
                  ? `<div style="color:var(--text-2);font-size:11.5px;margin-top:2px">${esc(truncate(d.description, 88))}</div>`
                  : ''}`,
            },
            {
              label: 'Direction', className: 'nowrap', width: '92px',
              render: (d) => (d.direction
                ? `<span class="badge ${DIRECTION_TONE[d.direction] || 'gray'}">${esc(d.direction)}</span>`
                : dash),
            },
            {
              label: 'From / To', width: '16%',
              render: (d) => esc(d.from_party) || dash,
            },
            {
              label: 'Doc Date', className: 'nowrap num', width: '84px',
              render: (d) => esc(fmtDateShort(d.doc_date)) || dash,
            },
            {
              label: 'Received', className: 'nowrap num', width: '84px',
              render: (d) => esc(fmtDateShort(d.received_date)) || dash,
            },
            {
              label: 'Filed By', className: 'nowrap', width: '110px',
              render: (d) => esc(d.uploaded_by) || dash,
            },
            {
              label: '', className: 'actions nowrap', width: '1%',
              render: (d) => (d.stored_name
                ? `<a class="btn btn-sm" href="${api.documentUrl(d.id)}" download>Download</a>`
                : ''),
            },
          ],
        })}
      </div>
    </div>`;

  const fileInput = container.querySelector('#file-input');
  const dropzone = container.querySelector('#dropzone');

  const handleFiles = (fileList) => {
    const file = fileList && fileList[0];
    if (file) openUploadDialog(ctx, file);
  };

  container.querySelector('#pick-file').addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    handleFiles(fileInput.files);
    fileInput.value = '';
  });

  ['dragenter', 'dragover'].forEach((type) => {
    dropzone.addEventListener(type, (event) => {
      event.preventDefault();
      dropzone.classList.add('over');
    });
  });
  ['dragleave', 'drop'].forEach((type) => {
    dropzone.addEventListener(type, (event) => {
      event.preventDefault();
      dropzone.classList.remove('over');
    });
  });
  dropzone.addEventListener('drop', (event) => handleFiles(event.dataTransfer.files));

  container.querySelector('#add-doc-record').addEventListener('click', () => {
    editChild({
      ctx, resource: 'documents', fields: documentFields, record: null, label: 'Document',
      defaults: {
        doc_date: today(),
        direction: 'Incoming',
        uploaded_by: store.staffNames()[0] || '',
      },
    });
  });

  wireEditButtons(container, {
    ctx, resource: 'documents', fields: documentFields, rows, label: 'Document',
  });
}
