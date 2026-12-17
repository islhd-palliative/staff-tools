// Shared rendering helpers for the cover-style pages (Today, Roster, On call).
import { parseKey, toKey, addDays, dowOf } from './cover-logic.js';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const todayKey = () => toKey(new Date());

export function longDate(key) {
  const d = parseKey(key);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
export function shortDate(key) {
  const d = parseKey(key);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
// "14 – 18 December" or "28 December – 1 January"
export function weekLabel(monday) {
  const a = parseKey(monday), b = parseKey(addDays(monday, 4));
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()} – ${b.getDate()} ${MONTHS[b.getMonth()]}`
    : `${a.getDate()} ${MONTHS[a.getMonth()]} – ${b.getDate()} ${MONTHS[b.getMonth()]}`;
}

// Fetch the shared data file. Throws with a plain-English message on failure.
export async function loadData() {
  let res;
  try {
    res = await fetch('data.json?t=' + Date.now(), { cache: 'no-store' });
  } catch (e) {
    throw new Error('Could not reach the roster data. Check your connection and reload.');
  }
  if (!res.ok) throw new Error(`Could not load the roster data (error ${res.status}). Reload to try again.`);
  return res.json();
}

export function showError(message) {
  const el = document.getElementById('error');
  if (!el) return;
  el.innerHTML = `<div class="err">${esc(message)}</div>`;
}

export function stamp(data) {
  if (!data || !data.generatedAt) return '';
  const d = new Date(data.generatedAt);
  if (isNaN(d)) return '';
  return `Roster data last updated ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

// One site cell as HTML. withNote adds the small note under the cell.
export function cellHtml(cell, withNote = true) {
  const c = cell || { t: 'none' };
  let h;
  if (c.t === 'name') h = `<span class="name">${esc(c.names.join(' + '))}</span>`;
  else if (c.t === 'tele') h = `<span class="tele">${esc(c.label)}</span>`;
  else if (c.t === 'cover') h = `<span class="cover">${esc(c.label)}</span>`;
  else if (c.t === 'closed') h = `<span class="closed">${esc(c.label || 'Closed')}</span>`;
  else h = '<span class="none">–</span>';
  if (withNote && c.note) h += `<span class="note-inline">${esc(c.note)}</span>`;
  return h;
}

export const regHtml = (regs) => (regs || [])
  .map(r => `<span class="regp">${esc(r.name)}<small>${esc(r.grade)}</small></span>`).join(' ');

// Navigation strip above the sheet. active: 'today' | 'roster' | 'oncall'
export function topbar(active) {
  const link = (id, href, label) => `<a href="${href}"${active === id ? ' class="on"' : ''}>${label}</a>`;
  return `<a class="back" href="index.html">← Staff tools</a>
    ${link('today', 'today-cover.html', 'Today')}
    ${link('roster', 'roster-cover.html', 'Roster')}
    ${link('oncall', 'oncall-cover.html', 'On call')}
    <span class="spacer"></span><span class="lab">LAB</span>`;
}

export function param(name) { return new URLSearchParams(location.search).get(name); }

// Re-render when the date rolls over (pages left open overnight).
export function onNewDay(fn) {
  let seen = todayKey();
  setInterval(() => { const now = todayKey(); if (now !== seen) { seen = now; fn(); } }, 60000);
}

export { parseKey, toKey, addDays, dowOf };

// ---------- week grid (table on desktop, stacked day cards on phones) ----------

const dayHref = (key) => `today-cover.html?date=${key}`;

function leaveCell(d) {
  return d.leave.length ? d.leave.map(n => `<span class="lv">${esc(n)}</span>`).join('') : '<span class="none">–</span>';
}
function phText(d) {
  const oc = d.onCall ? `On call: ${esc(d.onCall.second ? d.onCall.first + ' / ' + d.onCall.second : d.onCall.first)}` : 'On call: not yet rostered';
  return { name: esc(d.ph), oc };
}

export function weekHtml(w, nowKey) {
  const span = w.rows.length + 1;
  const cls = (d, extra) => {
    const c = [];
    if (d.key === nowKey) c.push('now');
    if (extra) c.push(extra);
    return c.length ? ` class="${c.join(' ')}"` : '';
  };
  let head = '<th>Service</th>';
  for (const d of w.days) {
    head += `<th${cls(d)}><a href="${dayHref(d.key)}">${DAYS[d.dow]}<small>${parseKey(d.key).getDate()}</small></a></th>`;
  }
  let body = '<tr class="row-leave"><th><span class="svc"><span class="dot"></span>On leave</span></th>';
  for (const d of w.days) {
    if (d.ph) { const p = phText(d); body += `<td${cls(d, 'ph')} rowspan="${span}">${p.name}<small>${p.oc}</small></td>`; }
    else body += `<td${cls(d)}>${leaveCell(d)}</td>`;
  }
  body += '</tr>';
  for (const r of w.rows) {
    body += `<tr class="${r.cls}"><th><span class="svc"><span class="dot"></span>${esc(r.label)}</span></th>`;
    w.days.forEach((d, i) => {
      if (d.ph) return;
      const c = r.cells[i];
      body += `<td${cls(d, c.chg ? 'chg' : '')}>${cellHtml(c)}</td>`;
    });
    body += '</tr>';
  }
  const table = `<div class="wkt wk-table"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;

  let cards = '<div class="wk-cards">';
  for (const d of w.days) {
    const i = w.days.indexOf(d);
    cards += `<div class="daycard${d.key === nowKey ? ' now' : ''}"><h3><a href="${dayHref(d.key)}">${DAYS[d.dow]} ${parseKey(d.key).getDate()} ${MONTHS[parseKey(d.key).getMonth()]}</a></h3>`;
    if (d.ph) {
      const p = phText(d);
      cards += `<div class="phline">${p.name}<br><span class="stamp">${p.oc}</span></div>`;
    } else {
      if (d.leave.length) cards += `<div class="ln"><span class="svc">On leave</span><span class="v">${leaveCell(d)}</span></div>`;
      for (const r of w.rows) {
        cards += `<div class="ln"><span class="svc">${esc(r.label)}</span><span class="v">${cellHtml(r.cells[i])}</span></div>`;
      }
    }
    cards += '</div>';
  }
  cards += '</div>';
  return table + cards;
}

export function legendHtml(opts = {}) {
  return `<div class="legend">
    <span class="k"><span class="swatch smo"></span><b>On-site consultant</b></span>
    <span class="k"><span class="swatch tl"></span><b>Telesupport</b>&nbsp;(phone and video)</span>
    ${opts.registrar ? '<span class="k"><span class="swatch rg"></span><b>Registrar</b></span>' : ''}
    <span class="k"><i>CNS / Registrar</i>&nbsp;led, consultant advice available</span>
    <span class="k"><b>–</b>&nbsp;no consultant on site</span>
    ${opts.chg ? '<span class="k"><span class="swatch cg"></span>Differs from the November model</span>' : ''}
  </div>`;
}
