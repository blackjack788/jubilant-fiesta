/* Shell, hash router and global actions. */

import { store } from './api.js';
import { openNewCase } from './newcase.js';

import * as dashboard from './views/dashboard.js';
import * as caselist from './views/caselist.js';
import * as casedetail from './views/casedetail.js';
import * as contacts from './views/contacts.js';
import * as calendar from './views/calendar.js';
import * as search from './views/search.js';

const view = document.getElementById('view');
const searchInput = document.getElementById('global-search');

const ROUTES = [
  [/^\/dashboard$/, dashboard, 'dashboard'],
  [/^\/cases$/, caselist, 'cases'],
  [/^\/cases\/(\d+)(?:\/([a-z]+))?$/, casedetail, 'cases'],
  [/^\/contacts$/, contacts, 'contacts'],
  [/^\/calendar$/, calendar, 'calendar'],
  [/^\/search$/, search, null],
];

function parseHash() {
  const raw = location.hash.slice(1) || '/dashboard';
  const [path, queryString] = raw.split('?');
  return { path, params: new URLSearchParams(queryString || '') };
}

function setActiveNav(key) {
  for (const link of document.querySelectorAll('#nav a')) {
    link.classList.toggle('active', link.dataset.nav === key);
  }
}

let renderToken = 0;

async function router() {
  const { path, params } = parseHash();
  const token = ++renderToken;

  for (const [pattern, module, navKey] of ROUTES) {
    const match = path.match(pattern);
    if (!match) continue;

    setActiveNav(navKey);
    view.innerHTML = '<div class="spinner">Loading…</div>';

    try {
      await module.render(view, { args: match.slice(1), params });
    } catch (err) {
      if (token !== renderToken) return; // a newer navigation already took over
      console.error(err);
      view.innerHTML = `
        <div class="alert red">
          <strong>Could not load this page.</strong>&nbsp;${err.message}
        </div>`;
    }

    if (token === renderToken) view.scrollTop = 0;
    return;
  }

  setActiveNav(null);
  view.innerHTML = `
    <div class="empty">
      <strong>Page not found</strong>
      <a href="#/dashboard">Back to the dashboard</a>
    </div>`;
}

/* ---------- global search ---------- */

document.getElementById('global-search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const q = searchInput.value.trim();
  if (q.length >= 2) location.hash = `#/search?q=${encodeURIComponent(q)}`;
});

document.addEventListener('keydown', (event) => {
  const typingInField = ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName);
  if (event.key === '/' && !typingInField) {
    event.preventDefault();
    searchInput.focus();
    searchInput.select();
  }
  if (event.key === 'Escape' && event.target === searchInput) searchInput.blur();
});

/* ---------- new case ---------- */

document.getElementById('new-case-btn').addEventListener('click', openNewCase);

/* ---------- boot ---------- */

document.getElementById('today-label').textContent = new Date().toLocaleDateString('en-US', {
  weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
});

window.addEventListener('hashchange', router);

(async function boot() {
  try {
    await store.load();
  } catch (err) {
    view.innerHTML = `
      <div class="alert red">
        <strong>Could not reach the server.</strong>&nbsp;${err.message}
      </div>`;
    return;
  }
  router();
})();
