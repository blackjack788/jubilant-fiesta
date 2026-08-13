import { api, store } from '../api.js';
import { esc, daysUntil, truncate, today } from '../util.js';

const filters = { assigned_to: '', completed: '0', range: '90' };

function monthLabel(dateStr) {
  const [year, month] = dateStr.split('-');
  return new Date(Number(year), Number(month) - 1, 1)
    .toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function dayParts(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return {
    dow: date.toLocaleDateString('en-US', { weekday: 'short' }),
    dnum: date.getDate(),
  };
}

function itemHTML(item) {
  const priority = item.priority === 'High' ? 'high' : '';
  return `
    <div class="cal-item ${item.completed ? 'done' : priority}">
      <span class="ci-title">${esc(item.title)}</span>
      ${item.due_time ? `<span class="ci-meta">${esc(item.due_time)}</span>` : ''}
      <span class="ci-meta">${esc(item.deadline_type || '')}</span>
      ${item.assigned_to ? `<span class="ci-meta">· ${esc(item.assigned_to)}</span>` : ''}
      ${item.case_number
        ? `<span class="ci-meta" style="margin-left:auto">
             <a href="#/cases/${item.case_id}/deadlines" class="mono">${esc(item.case_number)}</a>
             · ${esc(truncate(item.case_name, 34))}
           </span>`
        : ''}
    </div>`;
}

function groupByMonthAndDay(items) {
  const months = new Map();
  for (const item of items) {
    const day = String(item.due_date).slice(0, 10);
    const month = day.slice(0, 7);
    if (!months.has(month)) months.set(month, new Map());
    const days = months.get(month);
    if (!days.has(day)) days.set(day, []);
    days.get(day).push(item);
  }
  return months;
}

export async function render(container, _ctx) {
  container.innerHTML = `
    <div class="page-head">
      <div>
        <h1>Calendar</h1>
        <div class="sub" id="cal-count">Deadlines, court dates and tasks across every case.</div>
      </div>
    </div>

    <div class="filter-bar">
      <div class="field" style="min-width:190px">
        <label for="cal_assigned">Assigned To</label>
        <select id="cal_assigned">
          <option value="">Everyone</option>
          ${store.staffNames().map((n) => `
            <option value="${esc(n)}" ${n === filters.assigned_to ? 'selected' : ''}>${esc(n)}</option>
          `).join('')}
        </select>
      </div>
      <div class="field" style="min-width:150px">
        <label for="cal_status">Show</label>
        <select id="cal_status">
          <option value="0"   ${filters.completed === '0' ? 'selected' : ''}>Open only</option>
          <option value="1"   ${filters.completed === '1' ? 'selected' : ''}>Completed only</option>
          <option value="all" ${filters.completed === 'all' ? 'selected' : ''}>All</option>
        </select>
      </div>
      <div class="field" style="min-width:150px">
        <label for="cal_range">Range</label>
        <select id="cal_range">
          <option value="30"  ${filters.range === '30' ? 'selected' : ''}>Next 30 days</option>
          <option value="90"  ${filters.range === '90' ? 'selected' : ''}>Next 90 days</option>
          <option value="365" ${filters.range === '365' ? 'selected' : ''}>Next 12 months</option>
          <option value="all" ${filters.range === 'all' ? 'selected' : ''}>Everything</option>
        </select>
      </div>
    </div>

    <div class="card">
      <div class="card-body" id="cal-body"><div class="spinner">Loading calendar…</div></div>
    </div>`;

  const bodyEl = container.querySelector('#cal-body');
  const countEl = container.querySelector('#cal-count');

  async function refresh() {
    const query = { completed: filters.completed, assigned_to: filters.assigned_to };
    if (filters.range !== 'all') {
      const end = new Date();
      end.setDate(end.getDate() + Number(filters.range));
      query.to = end.toISOString().slice(0, 10);
    }

    try {
      const items = await api.deadlines(query);
      countEl.textContent = `${items.length} item${items.length === 1 ? '' : 's'} scheduled`;

      if (!items.length) {
        bodyEl.innerHTML = '<div class="empty"><strong>Nothing scheduled</strong>Add deadlines from any case.</div>';
        return;
      }

      const todayStr = today();
      const months = groupByMonthAndDay(items);

      bodyEl.innerHTML = [...months.entries()].map(([month, days]) => `
        <div class="cal-month">
          <div class="section-title" style="font-size:12px;color:var(--accent)">${esc(monthLabel(`${month}-01`))}</div>
          ${[...days.entries()].map(([day, dayItems]) => {
            const { dow, dnum } = dayParts(day);
            const overdue = daysUntil(day) < 0;
            const isToday = day === todayStr;
            return `
              <div class="cal-day ${isToday ? 'is-today' : ''} ${overdue ? 'is-past' : ''}">
                <div class="cal-date">
                  <div class="dow">${esc(dow)}${isToday ? ' · today' : ''}</div>
                  <div class="dnum">${dnum}</div>
                </div>
                <div class="cal-items">${dayItems.map(itemHTML).join('')}</div>
              </div>`;
          }).join('')}
        </div>`).join('');
    } catch (err) {
      bodyEl.innerHTML = `<div class="alert red">${esc(err.message)}</div>`;
    }
  }

  container.querySelector('#cal_assigned').addEventListener('change', (event) => {
    filters.assigned_to = event.target.value;
    refresh();
  });
  container.querySelector('#cal_status').addEventListener('change', (event) => {
    filters.completed = event.target.value;
    refresh();
  });
  container.querySelector('#cal_range').addEventListener('change', (event) => {
    filters.range = event.target.value;
    refresh();
  });

  await refresh();
}
