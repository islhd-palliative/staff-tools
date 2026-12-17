// Shared rendering helpers for the cover-style pages (Today, Roster, On call).
import { parseKey, toKey, addDays, dowOf } from './cover-logic.js';

// Page names. The lab copies under /v2/ use the defaults; the main pages at the site
// root set window.COVER_PAGES before loading (see scripts/build_cover_pages.py).
export const PAGES = Object.assign({
  today: 'today-cover.html', roster: 'roster-cover.html', oncall: 'oncall-cover.html',
  home: 'home-cover.html', leave: 'leave-cover.html', admin: 'admin.html', print: 'print-roster.html', lab: true, classic: null
}, (typeof window !== 'undefined' && window.COVER_PAGES) || {});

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
    // data.json sits beside lib/, wherever the page itself lives
    res = await fetch(new URL('../data.json?t=' + Date.now(), import.meta.url), { cache: 'no-store' });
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
  return `<a class="back" href="${PAGES.home}">← Staff tools</a>
    ${link('today', PAGES.today, 'Today')}
    ${link('roster', PAGES.roster, 'Roster')}
    ${link('oncall', PAGES.oncall, 'On call')}
    ${link('leave', PAGES.leave, 'Leave')}
    <span class="spacer"></span>${PAGES.lab ? '<span class="lab">LAB</span>' : ''}`;
}

export function param(name) { return new URLSearchParams(location.search).get(name); }

// Re-render when the date rolls over (pages left open overnight).
export function onNewDay(fn) {
  let seen = todayKey();
  setInterval(() => { const now = todayKey(); if (now !== seen) { seen = now; fn(); } }, 60000);
}

export { parseKey, toKey, addDays, dowOf };

// ---------- week grid (table on desktop, stacked day cards on phones) ----------

const dayHref = (key) => `${PAGES.today}?date=${key}`;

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

  return table;
}

export function legendHtml(opts = {}) {
  return `<div class="legend">
    <span class="k"><span class="swatch smo"></span><b>On-site consultant</b></span>
    <span class="k"><span class="swatch tl"></span><b>Telesupport</b>&nbsp;(phone and video)</span>
    ${opts.registrar ? '<span class="k"><span class="swatch rg"></span><b>Registrar</b></span>' : ''}
    <span class="k"><b>–</b>&nbsp;no consultant on site</span>
    ${opts.chg ? '<span class="k"><span class="swatch cg"></span>Differs from the November model</span>' : ''}
  </div>`;
}

// ---------- phone: one compact line per service ----------
// v is a dayView(). opts.leave / opts.oncall add those lines at the top.
export function dayListHtml(v, opts = {}) {
  let h = '<div class="plist">';
  if (opts.oncall) {
    const oc = v.onCall;
    h += `<div class="pl pl-oc"><div class="l"><div><div class="t">On call</div><div class="s">${oc ? esc(oc.hours) : 'No roster published'}</div></div></div>` +
         `<div class="r"><b>${oc ? esc(oc.first) : 'Not yet rostered'}</b>${oc && oc.second ? `<div class="s">2nd ${esc(oc.second)}</div>` : ''}</div></div>`;
  }
  if (opts.leave && v.leave.length) {
    h += `<div class="pl row-leave"><div class="l"><span class="dot"></span><div><div class="t">On leave</div></div></div>` +
         `<div class="r">${v.leave.map(n => `<span class="lv">${esc(n)}</span>`).join('')}</div></div>`;
  }
  if (!v.hasSites) {
    const why = v.ph ? `${esc(v.ph)}. On-call cover only.` : v.weekend ? 'Weekend. On-call cover only.' : 'No site roster is held for this date.';
    return h + `<div class="pl quietline">${why}</div></div>`;
  }
  const empty = [];
  for (const r of v.rows) {
    const noCons = r.cell.t === 'none';
    if (noCons && !r.regs.length) { empty.push(r.label); continue; }
    const sub = [];
    if (r.regs.length) sub.push('Registrar: ' + r.regs.map(x => `${esc(x.name)} (${esc(x.grade)})`).join(', '));
    if (r.cell.t === 'tele') sub.push('Phone and video');
    else if (r.cell.note) sub.push(esc(r.cell.note === 'morning' ? 'Morning' : r.cell.note));
    h += `<div class="pl ${r.cls}"><div class="l"><span class="dot"></span><div><div class="t">${esc(r.label)}</div>` +
         `${sub.length ? `<div class="s">${sub.join(' · ')}</div>` : ''}</div></div>` +
         `<div class="r">${noCons ? '<span class="nocons">No consultant</span>' : cellHtml(r.cell, false)}</div></div>`;
  }
  if (empty.length) h += `<div class="pl quietline"><b>No consultant:</b> ${empty.map(esc).join(', ')}</div>`;
  return h + '</div>';
}

export const isPhone = () => window.matchMedia('(max-width:760px)').matches;

// Footer shared by the pages. On the main pages it links back to the previous version.
export function footerHtml(data, page) {
  const old = PAGES.classic && PAGES.classic[page];
  return `<footer><span>${esc(stamp(data))}${old ? ` · <a href="${old}">Previous version of this page</a>` : ''}</span>` +
    '<span>Division of Palliative &amp; End of Life Care · ISLHD</span></footer>';
}
