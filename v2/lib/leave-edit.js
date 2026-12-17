// Leave editor logic for the cover-style Leave page. Same behaviour as the classic
// leave.html editor: fetch the latest data.json, change one entry, post the whole file
// to the publish worker with the password. Pure functions first, network last.

export const PUBLISH_ENDPOINT = 'https://staff-tools-publish.benjamin-thomas.workers.dev';

// Identity of an entry in data.json (dates are 'YYYY-MM-DD' strings).
export const entryKey = (l) => [l.staffCode, l.startDate, l.endDate, l.leaveType, l.notes || ''].join('|');

// Returns a message for the user, or null if the form is fine.
export function validate({ staffCode, startDate, endDate, leaveType }) {
  if (!staffCode || !startDate || !endDate || !leaveType) return 'Please fill in staff, dates and leave type.';
  if (endDate < startDate) return 'End date must be the same as or after the start date.';
  return null;
}

export function makeEntry(staffList, { staffCode, startDate, endDate, leaveType, notes }) {
  const s = (staffList || []).find(x => x.code === staffCode);
  const entry = { staffCode, staffName: s ? s.name : staffCode, region: s ? s.region : '', startDate, endDate, leaveType };
  if (notes && notes.trim()) entry.notes = notes.trim();
  return entry;
}

const stampToday = (fresh) => { fresh.generatedAt = new Date().toISOString().slice(0, 10); };

// Add (editingKey null) or replace. Mutates fresh. Returns { action, message } or { error }.
export function applySave(fresh, editingKey, entry) {
  if (!Array.isArray(fresh.leave)) fresh.leave = [];
  if (editingKey) {
    const idx = fresh.leave.findIndex(l => entryKey(l) === editingKey);
    if (idx === -1) return { error: 'That entry no longer exists on the server (someone else changed it). Close and reopen to see the latest.' };
    fresh.leave[idx] = entry;
  } else {
    if (fresh.leave.some(l => entryKey(l) === entryKey(entry))) return { error: 'An identical leave entry already exists.' };
    fresh.leave.push(entry);
  }
  stampToday(fresh);
  const action = editingKey ? 'update' : 'add';
  return { action, message: `v2: ${action} leave for ${entry.staffCode} ${entry.startDate}..${entry.endDate} (${entry.leaveType})` };
}

export function applyDelete(fresh, key) {
  if (!Array.isArray(fresh.leave)) fresh.leave = [];
  const idx = fresh.leave.findIndex(l => entryKey(l) === key);
  if (idx === -1) return { error: 'That entry no longer exists on the server (someone else may have already deleted it).' };
  const [gone] = fresh.leave.splice(idx, 1);
  stampToday(fresh);
  return { message: `v2: delete leave for ${gone.staffCode} ${gone.startDate}..${gone.endDate}` };
}

export async function fetchFresh() {
  const res = await fetch(new URL('../data.json?' + Date.now(), import.meta.url), { cache: 'no-store' });
  if (!res.ok) throw new Error('Could not load latest leave data.');
  return res.json();
}

// Returns { ok } or { error } with the same wording the classic editor used.
export async function publish(password, data, message) {
  const res = await fetch(PUBLISH_ENDPOINT, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password, data, message })
  });
  let result = {};
  try { result = await res.json(); } catch {}
  if (res.ok && result.ok) return { ok: true };
  if (res.status === 401) return { error: 'Wrong password. Please try again.' };
  if (res.status === 409) return { error: 'Someone else just published. Close and reopen the editor, then try again.' };
  return { error: `Publish failed: ${result.error || result.detail || 'HTTP ' + res.status}` };
}
