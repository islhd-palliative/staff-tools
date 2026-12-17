// Pure roster logic for the cover-style Today and Week pages. No DOM in here,
// so it runs under node for tests (v2/tests/cover-logic.test.mjs).
//
// Inputs: a date key ('YYYY-MM-DD', local) and the parsed v2/data.json
// (staff, leave, publicHolidays, oncallRoster). Site content comes from
// cover-data.js: the dated holiday plan first, then the weekly model in force.

import {
  FIRST_NAMES, ONCALL_NAMES, ROWS, MODELS, SOUTH_PATTERN, STEPH_OFF_FRIDAY_REF,
  NOWRA_CLINIC, REGISTRARS, HOLIDAY, HOLIDAY_LABEL
} from './cover-data.js';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// ---------- dates ----------

export function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(key, n) {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

export function dowOf(key) { return parseKey(key).getDay(); }
export function dayName(key) { return DAY_NAMES[dowOf(key)]; }

// Monday of the week containing key (a Sunday belongs to the week just ended).
export function mondayOf(key) {
  const dow = dowOf(key);
  return addDays(key, dow === 0 ? -6 : 1 - dow);
}

export function isValidKey(key) {
  return /^\d{4}-\d{2}-\d{2}$/.test(key || '') && toKey(parseKey(key)) === key;
}

// ---------- people ----------

export function isStephFridayOff(key) {
  if (dowOf(key) !== 5) return false;
  const weeks = Math.round((parseKey(key) - parseKey(STEPH_OFF_FRIDAY_REF)) / WEEK_MS);
  return weeks % 2 === 0;
}

// Everyone with a leave entry covering the date: [{ code, name, type }].
export function leaveOn(key, data) {
  const out = [];
  const seen = new Set();
  for (const l of (data.leave || [])) {
    if (l.startDate <= key && key <= l.endDate && !seen.has(l.staffCode)) {
      seen.add(l.staffCode);
      out.push({
        code: l.staffCode,
        name: FIRST_NAMES[l.staffCode] || (l.staffName || l.staffCode).split(' ')[0],
        type: l.leaveType || 'Leave'
      });
    }
  }
  return out;
}

function notStarted(code, key, data) {
  const rec = (data.staff || []).find(s => s.code === code);
  return !!(rec && rec.startDate && key < rec.startDate);
}

// ---------- models ----------

// The weekly model in force on a date: the latest one whose start date has passed.
// Models with from: null are held back and never returned.
export function modelFor(key, models = MODELS) {
  let best = null;
  for (const m of models) {
    if (!m.from || m.from > key) continue;
    if (!best || m.from > best.from) best = m;
  }
  return best;
}

export function holidayRange() {
  const keys = Object.keys(HOLIDAY).sort();
  return { from: keys[0], to: keys[keys.length - 1] };
}

export function inHoliday(key) { return Object.prototype.hasOwnProperty.call(HOLIDAY, key); }

// ---------- one day ----------

const none = (extra) => Object.assign({ t: 'none' }, extra || {});

function copyCell(c) {
  if (!c) return none();
  const out = { t: c.t };
  if (c.names) out.names = c.names.slice();
  if (c.label) out.label = c.label;
  if (c.note) out.note = c.note;
  if (c.chg) out.chg = true;
  return out;
}

function fromHoliday(key, hol) {
  const dow = dowOf(key);
  const cells = {};
  for (const k of ['pcu', 'comm', 'clinic', 'twh', 'shh']) cells[k] = copyCell(hol[k]);

  // Split the plan's single Shoalhaven line into hospital and community.
  const sth = hol.sth || none();
  const present = sth.names || [];
  const byRow = { sthHosp: [], sthComm: [] };
  for (const name of present) {
    const row = (SOUTH_PATTERN[name] || {})[dow];
    if (row) byRow[row].push(name);
  }
  for (const row of ['sthHosp', 'sthComm']) {
    cells[row] = byRow[row].length ? { t: 'name', names: byRow[row] } : none();
    if (sth.chg) cells[row].chg = true;
  }
  if (!present.length && sth.note) cells.sthHosp.note = sth.note;

  // Clinic (Nowra): Friday mornings, Steph if she is in, otherwise Fadz.
  cells.clinicNowra = none();
  if (dow === NOWRA_CLINIC.dow) {
    const who = NOWRA_CLINIC.order.map(c => FIRST_NAMES[c]).find(n => present.includes(n));
    cells.clinicNowra = who ? { t: 'name', names: [who], note: NOWRA_CLINIC.note } : none({ note: 'No clinic' });
  }
  cells.support = none();
  return cells;
}

function fromModel(key, model, data, away) {
  const dow = dowOf(key);
  const byRow = {};
  const working = new Set();
  for (const [code, sched] of Object.entries(model.people)) {
    if (away.has(code)) continue;
    if (code === 'SR' && isStephFridayOff(key)) continue;
    if (notStarted(code, key, data)) continue;
    const row = sched[dow];
    if (!row) continue;
    working.add(code);
    (byRow[row] = byRow[row] || []).push(FIRST_NAMES[code] || code);
  }
  const cells = {};
  for (const r of ROWS) {
    const names = byRow[r.key];
    const cover = model.cover && model.cover[r.key] && model.cover[r.key][dow];
    if (names && names.length) cells[r.key] = { t: 'name', names };
    else if (cover) cells[r.key] = { t: 'cover', label: cover };
    else cells[r.key] = none();
  }
  if (dow === NOWRA_CLINIC.dow) {
    const who = NOWRA_CLINIC.order.find(c => working.has(c));
    cells.clinicNowra = who
      ? { t: 'name', names: [FIRST_NAMES[who]], note: NOWRA_CLINIC.note }
      : none({ note: 'No clinic' });
  }
  return cells;
}

// Resolve everything known about one date.
//   source: 'weekend' | 'ph' | 'holiday' | 'model' | 'unknown'
export function resolveDay(key, data) {
  const dow = dowOf(key);
  const weekend = dow === 0 || dow === 6;
  const hol = HOLIDAY[key];
  const ph = (data.publicHolidays || {})[key] || (hol && hol.ph) || null;

  const leave = leaveOn(key, data);
  const away = new Set(leave.map(l => l.code));
  const leaveNames = leave.map(l => l.name);
  if (hol && hol.leave) for (const n of hol.leave.names) if (!leaveNames.includes(n)) leaveNames.push(n);

  const cells = {};
  for (const r of ROWS) cells[r.key] = none();
  let source = 'unknown';
  let label = null;

  if (ph) {
    source = 'ph';
  } else if (weekend) {
    source = 'weekend';
  } else if (hol) {
    Object.assign(cells, fromHoliday(key, hol));
    source = 'holiday';
    label = HOLIDAY_LABEL;
  } else {
    const model = modelFor(key);
    if (model) {
      Object.assign(cells, fromModel(key, model, data, away));
      source = 'model';
      label = model.label;
    }
  }

  const regs = {};
  if (source === 'holiday' || source === 'model') {
    for (const r of REGISTRARS) {
      if (r.from <= key && key <= r.to) (regs[r.row] = regs[r.row] || []).push({ name: r.name, grade: r.grade });
    }
  }

  return { key, dow, weekend, ph, source, label, cells, regs, leave: leaveNames };
}

// ---------- on call ----------

function onCallName(code, entry) {
  if (code === 'Locum') {
    const n = (entry.locumName || '').trim().replace(/^dr\.?\s+/i, '');
    return n ? `Dr ${n.split(' ').pop()} (locum)` : 'Locum';
  }
  return ONCALL_NAMES[code] || code;
}

// Who is on call for the night (or 24 hours) starting on the date. null if not rostered.
export function onCallFor(key, data) {
  const e = (data.oncallRoster || {})[key];
  if (!e || !e.first) return null;
  const dow = dowOf(key);
  const allDay = dow === 0 || dow === 6 || !!(data.publicHolidays || {})[key] || !!(HOLIDAY[key] && HOLIDAY[key].ph);
  const next = dayName(addDays(key, 1));
  return {
    first: onCallName(e.first, e),
    second: e.second ? onCallName(e.second, e) : null,
    hours: allDay ? `8 am to 8 am ${next}` : `4.30 pm to 8 am ${next}`
  };
}

// ---------- views ----------

function defaultNote(rowKey, cell, dow) {
  if (cell.note) return cell.note === 'morning' ? 'Morning clinic' : cell.note;
  if (cell.t === 'tele') return 'Phone and video; no consultant on site';
  if (cell.t === 'cover') return 'Consultant advice available';
  if (cell.t === 'closed') return 'Clinic closed';
  if (cell.t === 'none') {
    if (rowKey === 'clinic') return 'No clinic today';
    if (rowKey === 'clinicNowra') return dow === NOWRA_CLINIC.dow ? 'No clinic today' : 'Friday mornings only';
    if (rowKey === 'support') return '';
    return 'No consultant on site';
  }
  return '';
}

const isEmpty = (c) => !c || c.t === 'none';

// Everything the Today page shows for one date.
export function dayView(key, data) {
  const day = resolveDay(key, data);
  const next = addDays(key, 1);
  const rows = ROWS
    .filter(r => !(r.optional && isEmpty(day.cells[r.key])))
    .map(r => ({
      key: r.key, label: r.label, cls: r.cls,
      cell: day.cells[r.key],
      regs: day.regs[r.key] || [],
      note: defaultNote(r.key, day.cells[r.key], day.dow)
    }));
  return {
    ...day,
    rows,
    hasSites: day.source === 'holiday' || day.source === 'model',
    onCall: onCallFor(key, data),
    onCallNext: onCallFor(next, data),
    // Before 8 am the person on call is still last night's.
    onCallPrev: onCallFor(addDays(key, -1), data),
    leaveNext: resolveDay(next, data).leave
  };
}

// Monday to Friday of the week containing the date.
export function weekView(key, data) {
  const monday = mondayOf(key);
  const days = [0, 1, 2, 3, 4].map(i => {
    const k = addDays(monday, i);
    const d = resolveDay(k, data);
    return { ...d, onCall: onCallFor(k, data) };
  });
  const rows = ROWS
    .filter(r => !(r.optional && days.every(d => isEmpty(d.cells[r.key]))))
    .map(r => ({ key: r.key, label: r.label, cls: r.cls, cells: days.map(d => d.cells[r.key]) }));
  const sources = new Set(days.map(d => d.source));
  return {
    monday, days, rows,
    anyHoliday: sources.has('holiday'),
    anySites: sources.has('holiday') || sources.has('model'),
    labels: [...new Set(days.map(d => d.label).filter(Boolean))]
  };
}
