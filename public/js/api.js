/* Thin wrapper over the REST API. Every call rejects with a readable message. */

async function request(method, path, body) {
  const options = { method, headers: {} };

  if (body instanceof FormData) {
    options.body = body; // let the browser set the multipart boundary
  } else if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const res = await fetch(path, options);

  if (res.status === 204) return null;

  const contentType = res.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const message = (payload && payload.error) || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return payload;
}

const qs = (params) => {
  const usable = Object.entries(params || {}).filter(
    ([, v]) => v !== undefined && v !== null && v !== '',
  );
  return usable.length ? `?${new URLSearchParams(usable)}` : '';
};

export const api = {
  bootstrap: () => request('GET', '/api/bootstrap'),
  dashboard: () => request('GET', '/api/dashboard'),
  search: (q) => request('GET', `/api/search${qs({ q })}`),

  listCases: (filters) => request('GET', `/api/cases${qs(filters)}`),
  getCase: (id) => request('GET', `/api/cases/${id}`),
  createCase: (data) => request('POST', '/api/cases', data),
  updateCase: (id, data) => request('PATCH', `/api/cases/${id}`, data),
  deleteCase: (id) => request('DELETE', `/api/cases/${id}`),

  listChild: (caseId, resource) => request('GET', `/api/cases/${caseId}/${resource}`),
  createChild: (caseId, resource, data) => request('POST', `/api/cases/${caseId}/${resource}`, data),
  updateChild: (resource, id, data) => request('PATCH', `/api/${resource}/${id}`, data),
  deleteChild: (resource, id) => request('DELETE', `/api/${resource}/${id}`),

  uploadDocument: (caseId, formData) =>
    request('POST', `/api/cases/${caseId}/documents`, formData),
  documentUrl: (id) => `/api/documents/${id}/file`,

  contacts: (filters) => request('GET', `/api/contacts${qs(filters)}`),
  deadlines: (filters) => request('GET', `/api/deadlines${qs(filters)}`),
};

/** Code tables and staff, loaded once at startup and shared by every view. */
export const store = {
  lookups: {},
  users: [],
  async load() {
    const data = await api.bootstrap();
    this.lookups = data.lookups || {};
    this.users = data.users || [];
    return this;
  },
  options(category) {
    return this.lookups[category] || [];
  },
  staffNames() {
    return this.users.map((u) => u.name);
  },
};
