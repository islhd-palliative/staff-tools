// Run: node v2/tests/cover-logic.test.mjs
import assert from 'node:assert/strict';
import { resolveDay, dayView, weekView, onCallFor, modelFor, isStephFridayOff, mondayOf, addDays, leaveOn } from '../lib/cover-logic.js';
import { MODELS, HOLIDAY } from '../lib/cover-data.js';

const data = {
  staff: [{ code: 'LS', name: 'Luke Scarborough', startDate: '2027-02-01' }],
  leave: [
    { staffCode: 'SR', staffName: 'Stephanie Robinson', startDate: '2026-12-17', endDate: '2026-12-18', leaveType: 'Annual Leave' },
    { staffCode: 'MK', staffName: 'Muoi Khou', startDate: '2027-01-05', endDate: '2027-01-18', leaveType: 'Annual Leave' },
    { staffCode: 'SR', staffName: 'Stephanie Robinson', startDate: '2027-03-16', endDate: '2027-03-21', leaveType: 'TESL' }
  ],
  publicHolidays: { '2026-12-25': 'Christmas Day', '2026-12-28': 'Boxing Day (additional)', '2027-01-26': 'Australia Day' },
  oncallRoster: {
    '2026-12-17': { first: 'HY', second: null },
    '2026-12-18': { first: 'GB', second: null },
    '2026-12-19': { first: 'MP', second: 'MK' },
    '2026-12-25': { first: 'Fadz', second: null },
    '2027-01-07': { first: 'Locum', second: null, locumName: 'Stephen Tan' }
  }
};
const names = c => (c.names || []).join('+') || c.label || '-';
let n = 0;
const t = (label, fn) => { fn(); n++; console.log('ok  ' + label); };

t('dates: Monday of week, Sunday belongs to the week just ended', () => {
  assert.equal(mondayOf('2026-12-17'), '2026-12-14');
  assert.equal(mondayOf('2026-12-20'), '2026-12-14');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

t('Steph alternate Fridays match the holiday plan', () => {
  assert.equal(isStephFridayOff('2027-01-08'), true);
  assert.equal(isStephFridayOff('2027-01-15'), false);
  assert.equal(isStephFridayOff('2027-01-22'), true);
  assert.equal(isStephFridayOff('2027-01-29'), false);
  assert.equal(isStephFridayOff('2027-01-14'), false); // not a Friday
});

t('holiday day: Thu 17 Dec 2026', () => {
  const d = dayView('2026-12-17', data);
  assert.equal(d.source, 'holiday');
  assert.equal(names(d.cells.pcu), 'Ben');
  assert.equal(names(d.cells.comm), 'Helen');
  assert.equal(names(d.cells.sthHosp), 'Fadz');       // Thursday is Fadz's hospital day
  assert.equal(d.cells.sthComm.t, 'none');            // Steph on leave
  assert.equal(d.cells.clinicNowra.t, 'none');
  assert.deepEqual(d.regs.pcu, [{ name: 'Charlie McLean', grade: 'BPT' }]);
  assert.deepEqual(d.regs.sthHosp, [{ name: 'Michelle Petersen', grade: 'AT' }]);
  assert.deepEqual(d.leave, ['Steph']);
  assert.equal(d.onCall.first, 'Dr Yourlo');
  assert.equal(d.onCall.hours, '4.30 pm to 8 am Friday');
  assert.equal(d.onCallNext.first, 'Dr Barclay');
  assert.ok(!d.rows.some(r => r.key === 'support'));  // optional row hidden when empty
});

t('holiday Friday: telesupport, Nowra clinic falls to Fadz', () => {
  const d = resolveDay('2026-12-18', data);
  assert.equal(d.cells.comm.t, 'tele');
  assert.equal(d.cells.comm.chg, true);
  assert.equal(names(d.cells.sthComm), 'Fadz');
  assert.equal(names(d.cells.clinicNowra), 'Fadz');
  assert.equal(d.cells.clinicNowra.note, 'morning');
  assert.ok(d.leave.includes('Angela') && d.leave.includes('Steph')); // plan + live leave, no duplicates
  assert.equal(d.leave.filter(x => x === 'Steph').length, 1);
});

t('holiday Friday with Steph in: she has hospital and the Nowra clinic', () => {
  const d = resolveDay('2027-01-15', data);
  assert.equal(names(d.cells.sthHosp), 'Steph');
  assert.equal(names(d.cells.clinicNowra), 'Steph');
});

t('holiday Friday with nobody south: note carried, no clinic', () => {
  const d = resolveDay('2027-01-08', data);
  assert.equal(d.cells.sthHosp.t, 'none');
  assert.match(d.cells.sthHosp.note, /Friday off/);
  assert.equal(d.cells.clinicNowra.t, 'none');
});

t('public holidays show no site cover, and on call is all day', () => {
  const d = dayView('2026-12-25', data);
  assert.equal(d.source, 'ph');
  assert.equal(d.ph, 'Christmas Day');
  assert.equal(d.hasSites, false);
  assert.equal(d.onCall.hours, '8 am to 8 am Saturday');
  assert.equal(resolveDay('2026-12-28', data).ph, 'Boxing Day (additional)'); // live name beats the plan's generic one
});

t('weekend: on call only, trainee first with consultant second', () => {
  const d = dayView('2026-12-19', data);
  assert.equal(d.source, 'weekend');
  assert.equal(d.onCall.first, 'Dr Petersen');
  assert.equal(d.onCall.second, 'Dr Khou');
});

t('locum on call shows the name entered at publish', () => {
  assert.equal(onCallFor('2027-01-07', data).first, 'Dr Tan (locum)');
  assert.equal(onCallFor('2027-02-10', data), null);  // not rostered
});

t('weekly model outside the holiday period: Tue 8 Dec 2026', () => {
  const d = resolveDay('2026-12-08', data);
  assert.equal(d.source, 'model');
  assert.equal(d.label, 'November 2026 weekly model');
  assert.equal(names(d.cells.pcu), 'Greg');
  assert.equal(names(d.cells.comm), 'Muoi');
  assert.equal(names(d.cells.twh), 'CNS + Registrar');
  assert.equal(d.cells.twh.t, 'cover');
  assert.equal(names(d.cells.support), 'Angela');
  assert.equal(names(d.cells.sthHosp), 'Steph');
});

t('weekly model is leave-aware and applies the Nowra clinic rule', () => {
  const fri = resolveDay('2027-03-19', data);           // Steph on study leave
  assert.equal(names(fri.cells.clinicNowra), 'Fadz');
  assert.equal(names(fri.cells.sthHosp), 'Luke');       // 2027 model: Luke's Shoalhaven Hospital day
  const tue = resolveDay('2027-03-16', data);
  assert.equal(tue.cells.sthHosp.t, 'none');
});

t('2027 model starts Mon 1 Feb 2027, with Luke and the new registrars', () => {
  assert.equal(modelFor('2027-01-31').id, 'nov2026');
  assert.equal(modelFor('2027-02-01').id, 'y2027');
  const d = resolveDay('2027-03-18', data);            // Thursday
  assert.equal(d.label, '2027 weekly model (provisional)');
  assert.equal(names(d.cells.comm), 'Luke');
  assert.equal(names(d.cells.shh), 'Helen');
  assert.equal(names(d.cells.twh), 'CNS + Registrar');
  assert.deepEqual(d.regs.twh.map(r => r.name), ['Emily Murray', 'Mian Yang']);
  assert.deepEqual(d.regs.pcu.map(r => r.name), ['Michelle Petersen']);
  assert.equal(d.regs.sthHosp, undefined);
  assert.deepEqual(resolveDay('2027-05-04', data).regs.twh.map(r => r.name), ['Emily Murray']); // BPT term over
  assert.deepEqual(resolveDay('2027-08-03', data).regs.comm.map(r => r.name), ['Emily Murray']);
});

t('if Luke\'s start date slips he is left out until then', () => {
  const late = { ...data, staff: [{ code: 'LS', name: 'Luke Scarborough', startDate: '2027-02-15' }] };
  assert.equal(resolveDay('2027-02-04', late).cells.comm.t, 'none');     // Thursday, his community day
  assert.equal(names(resolveDay('2027-02-04', data).cells.comm), 'Luke');
  assert.equal(names(resolveDay('2027-02-18', late).cells.comm), 'Luke');
});

t('a model with no start date is never used', () => {
  const models = MODELS.map(m => m.id === 'y2027' ? { ...m, from: null } : m);
  assert.equal(modelFor('2027-03-18', models).id, 'nov2026');
});

t('dates before any model resolve to unknown, not a guess', () => {
  assert.equal(resolveDay('2026-06-03', data).source, 'unknown');
});

t('week view: Christmas week has a public holiday column', () => {
  const w = weekView('2026-12-23', data);
  assert.equal(w.monday, '2026-12-21');
  assert.equal(w.days[4].ph, 'Christmas Day');
  assert.equal(w.days[4].onCall.first, 'Dr Wan Bahrum');
  assert.equal(w.anyHoliday, true);
  assert.equal(names(w.rows.find(r => r.key === 'twh').cells[0]), 'Ben');
});

t('every weekday of the holiday plan resolves', () => {
  for (const key of Object.keys(HOLIDAY)) {
    const d = resolveDay(key, data);
    assert.ok(d.source === 'holiday' || d.source === 'ph', key + ' ' + d.source);
  }
  assert.equal(Object.keys(HOLIDAY).length, 35);
});

t('leaveOn lists each person once', () => {
  assert.deepEqual(leaveOn('2027-01-06', data).map(l => l.name), ['Muoi']);
});

console.log(`\n${n} passed`);
