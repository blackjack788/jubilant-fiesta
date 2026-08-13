/* Formatting and small DOM helpers shared across views. */

export function esc(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ---------- dates ---------- */

export const today = () => new Date().toISOString().slice(0, 10);

/** Parse a YYYY-MM-DD string as a local date, avoiding UTC shift. */
function parseDate(value) {
  if (!value) return null;
  const str = String(value).slice(0, 10);
  const m = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function fmtDate(value) {
  const d = parseDate(value);
  if (!d) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function fmtDateShort(value) {
  const d = parseDate(value);
  if (!d) return '';
  return d.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' });
}

export function fmtDateTime(value) {
  if (!value) return '';
  const d = new Date(String(value).replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return fmtDate(value);
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

/** Whole days from today to `value`; negative means it has already passed. */
export function daysUntil(value) {
  const d = parseDate(value);
  if (!d) return null;
  const now = new Date();
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((d - a) / 86400000);
}

export function relativeDays(value) {
  const n = daysUntil(value);
  if (n === null) return '';
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  if (n < 0) return `${Math.abs(n)} days ago`;
  if (n < 45) return `in ${n} days`;
  const months = Math.round(n / 30.44);
  if (months < 24) return `in ${months} month${months === 1 ? '' : 's'}`;
  return `in ${(n / 365.25).toFixed(1)} years`;
}

export function age(dob) {
  const d = parseDate(dob);
  if (!d) return null;
  const now = new Date();
  let years = now.getFullYear() - d.getFullYear();
  const monthDiff = now.getMonth() - d.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < d.getDate())) years--;
  return years;
}

/* ---------- numbers ---------- */

export function fmtMoney(value, { blankIfZero = false, cents = false } = {}) {
  if (value === null || value === undefined || value === '') return '';
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  if (blankIfZero && n === 0) return '';
  return n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  });
}

export function fmtMoneyCents(value) {
  return fmtMoney(value, { cents: true });
}

/** Compact form for stat tiles: $1.2M, $675K. */
export function fmtMoneyShort(value) {
  const n = Number(value || 0);
  if (!Number.isFinite(n)) return '$0';
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `$${(n / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1)}M`;
  if (abs >= 1_000) return `$${Math.round(n / 1_000)}K`;
  return fmtMoney(n);
}

/* ---------- names & display ---------- */

export function partyName(p) {
  if (!p) return '';
  if (p.party_kind === 'Company' || (!p.first_name && !p.last_name)) {
    return p.company_name || '(unnamed)';
  }
  return [p.prefix, p.first_name, p.middle_name, p.last_name, p.suffix]
    .filter(Boolean).join(' ').replace(/\s+/g, ' ').trim() || '(unnamed)';
}

export function partySubtitle(p) {
  const bits = [];
  if (p.party_kind !== 'Company' && p.company_name) bits.push(p.company_name);
  if (p.occupation) bits.push(p.occupation);
  if (p.employer && p.employer !== p.company_name) bits.push(p.employer);
  return bits.join(' · ');
}

export function cityLine(r) {
  const cityState = [r.city, r.state].filter(Boolean).join(', ');
  return [cityState, r.zip].filter(Boolean).join(' ');
}

export function primaryPhone(p) {
  return p.phone_mobile || p.phone_home || p.phone_work || '';
}

/* ---------- status colouring ---------- */

const STATUS_TONE = {
  Intake: 'gray', 'Signed Up': 'blue', Investigation: 'blue',
  Treating: 'purple', 'Records Collection': 'purple',
  'Demand Prepared': 'amber', 'Demand Sent': 'amber', Negotiation: 'amber',
  Litigation: 'red', Discovery: 'red', Mediation: 'red', 'Trial Set': 'red',
  Settled: 'green', Disbursement: 'green', Closed: 'gray',
  Declined: 'gray', 'Referred Out': 'gray',
};

export const statusTone = (status) => STATUS_TONE[status] || 'gray';

export function statusBadge(status) {
  return `<span class="badge ${statusTone(status)}">${esc(status || '—')}</span>`;
}

/** Statute-of-limitations urgency, used for both colour and sorting. */
export function solTone(solDate, satisfied) {
  if (satisfied) return { tone: 'green', label: 'Satisfied' };
  const n = daysUntil(solDate);
  if (n === null) return { tone: 'gray', label: 'Not set' };
  if (n < 0) return { tone: 'red', label: 'EXPIRED' };
  if (n <= 60) return { tone: 'red', label: `${n} days` };
  if (n <= 180) return { tone: 'amber', label: `${n} days` };
  return { tone: 'gray', label: relativeDays(solDate) };
}

/* ---------- misc ---------- */

export function highlight(text, query) {
  const safe = esc(text);
  if (!query || query.length < 2) return safe;
  const pattern = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return safe.replace(new RegExp(`(${pattern})`, 'gi'), '<mark>$1</mark>');
}

export function truncate(text, max = 160) {
  const str = String(text || '');
  return str.length > max ? `${str.slice(0, max - 1)}…` : str;
}

export function fmtBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(n) / Math.log(1024)), units.length - 1);
  return `${(n / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function sum(rows, key) {
  return rows.reduce((total, row) => total + (Number(row[key]) || 0), 0);
}

export function debounce(fn, wait = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}
