# CaseFile

A case management system and client CRM for plaintiff personal injury practice, built in the
spirit of the old Needles system from Assembly Software: dense, tabbed, form-driven screens
where everything about a file lives one click away.

Runs with **zero dependencies** — no `npm install`, no build step, no database server. It uses
Node's built-in SQLite and serves a plain ES-module front end.

```bash
npm start           # http://localhost:4000
```

The first run creates `data/casefile.db`, fills the code tables, and loads eight demo cases so
you can see how a populated file looks. Delete the `data/` directory to start from nothing.

---

## What's in it

### Global

| Screen | What it does |
| --- | --- |
| **Dashboard** | Statute-of-limitations watch list, past-due and upcoming deadlines, recent activity across every file, caseload by status, settlements year to date |
| **Cases** | Filterable case list — free-text search, status, case type, attorney, open/closed |
| **Contacts** | Directory of every party on every case: clients, defendants, adjusters, providers, defense counsel |
| **Calendar** | All deadlines and court dates grouped by month and day, filterable by staff member |
| **Search** | One box across cases, parties, insurance, notes, documents and providers |

The search bar is focused by pressing <kbd>/</kbd> anywhere in the app. It matches case numbers,
client names, claim and policy numbers, adjuster names, note text, document titles, providers,
and phone numbers typed in any format — `4075550182`, `(407) 555-0182` and `407-555-0182` all
find the same person.

### Case tabs

Open any case and the file is split the way a paper file is:

- **Case** — case number, style, type, status, dates, statute tracking, incident narrative,
  venue and docket, assignment, fee percentage, settlement
- **Parties** — grouped into client/plaintiffs, defendants and defense, witnesses and experts.
  Full contact details, DOB and age, employer, driver's license, opposing counsel
- **Insurance** — one card per coverage: carrier, policy and claim numbers, limits with a
  verified/unverified flag, adjuster contact block, amount tendered. Totals across the case
  showing identified liability limits and how many coverages still need a limits affidavit
- **Medical** — every treater with treatment window, visit count, billed amount, diagnosis, and
  a records/bills requested-vs-received tracker so nothing goes into a demand half-documented
- **Damages & Settlement** — itemized special damages, liens and subrogation with asserted vs.
  negotiated vs. final payoff, case costs advanced, a demand/offer log, and a disbursement
  calculator that nets the settlement down to the client's check
- **Notes** — chronological case notes with categories, authors, pinning, and a one-line quick-note
  box for logging a call without opening a dialog
- **Files** — document index with drag-and-drop upload. Records can also be indexed without a
  file attached, for paper you haven't scanned
- **Deadlines** — tasks and deadlines with priority, assignment and one-click completion

### Statute of limitations tracking

Statutes are treated as the thing most likely to end a firm, so they surface everywhere: the
dashboard leads with anything running inside 180 days, the case list colours the statute column
red inside 60 days and amber inside 180, and the case header flags it in red until you tick
**SOL satisfied** (suit filed or tolled).

---

## Running it

```bash
npm start     # serve on http://localhost:4000
npm run dev   # same, with auto-restart on file changes
npm run seed  # (re)load code tables and staff; adds demo cases only if there are none
npm run reset # wipe all case data and reload the demo set
```

Set `PORT` to serve somewhere else. Requires Node 22.5 or newer for `node:sqlite`.

**Your data lives in two places, both gitignored:**

- `data/casefile.db` — the SQLite database
- `uploads/` — uploaded document files

Back up both together. Copying them to another machine moves the whole practice.

---

## Layout

```
server/
  index.js          HTTP server, routing, file upload/download
  db.js             schema, query helpers, type coercion
  resources.js      column whitelists and default code tables
  seed.js           code tables, staff, demo cases
  lib/http.js       JSON, static files, errors
  lib/multipart.js  multipart/form-data parser
public/
  index.html
  css/app.css
  js/app.js         hash router and shell
  js/api.js         REST client + shared code-table store
  js/ui.js          modals, toasts, schema-driven forms, tables
  js/schemas.js     every form definition
  js/util.js        formatting helpers
  js/views/         dashboard, case list, case detail, contacts, calendar, search
  js/views/tabs/    the eight case tabs
```

Adding a field is usually two edits: add the column to the `CREATE TABLE` in `server/db.js` and
to the matching whitelist in `server/resources.js`, then add a field descriptor to the relevant
schema in `public/js/schemas.js`. The form, the editor modal and the API all pick it up.

Dropdown contents live in the `lookup_values` table, seeded from `DEFAULT_LOOKUPS` in
`server/resources.js` — case types, statuses, party roles, coverage types, provider types,
document types, lien types and so on. Edit that table to match how your firm actually talks.

---

## API

All endpoints return JSON. `:resource` is one of `parties`, `insurance`, `providers`, `damages`,
`liens`, `expenses`, `negotiations`, `notes`, `documents`, `deadlines`.

```
GET    /api/bootstrap                  code tables + staff
GET    /api/dashboard                  dashboard rollup
GET    /api/search?q=                  cross-file search
GET    /api/contacts?q=&role=          all parties across cases
GET    /api/deadlines?from=&to=        calendar feed

GET    /api/cases?q=&status=&scope=    case list
POST   /api/cases                      create (case number auto-assigned)
GET    /api/cases/:id                  case + all children + computed financials
PATCH  /api/cases/:id
DELETE /api/cases/:id                  cascades to children and stored files

GET    /api/cases/:id/:resource
POST   /api/cases/:id/:resource
PATCH  /api/:resource/:id
DELETE /api/:resource/:id

POST   /api/cases/:id/documents        JSON to index, multipart to upload a file
GET    /api/documents/:id/file         download
```

---

## Notes on scope

This is a single-firm, single-network application. It has **no authentication** — anyone who can
reach the port can read every file — so run it on `localhost` or behind a VPN, never exposed to
the open internet. Adding real user accounts, an audit trail and per-user permissions is the
first thing to build before this holds live client data, alongside encryption at rest for the
`data/` and `uploads/` directories.

Nothing here is legal advice, and the seeded cases are fictional.
