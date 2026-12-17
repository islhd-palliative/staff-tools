import assert from 'node:assert/strict';
import { entryKey, validate, makeEntry, applySave, applyDelete } from '../lib/leave-edit.js';

const staff = [{ code: 'RW', name: 'Ron Wai', region: 'North' }];
const base = () => ({ generatedAt: '2026-01-01', leave: [
  { staffCode: 'RW', staffName: 'Ron Wai', region: 'North', startDate: '2026-12-29', endDate: '2026-12-29', leaveType: 'Annual Leave', notes: 'x' },
  { staffCode: 'SR', staffName: 'Stephanie Robinson', region: 'South', startDate: '2027-03-16', endDate: '2027-03-21', leaveType: 'TESL' } ] });
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('validate', () => {
  assert.equal(validate({ staffCode: 'RW', startDate: '2027-01-02', endDate: '2027-01-01', leaveType: 'TESL' }), 'End date must be the same as or after the start date.');
  assert.match(validate({ staffCode: '', startDate: 'a', endDate: 'b', leaveType: 'c' }), /fill in/);
  assert.equal(validate({ staffCode: 'RW', startDate: '2027-01-01', endDate: '2027-01-01', leaveType: 'TESL' }), null);
});
t('makeEntry takes name and region from the staff list, trims notes, omits empty notes', () => {
  assert.deepEqual(makeEntry(staff, { staffCode: 'RW', startDate: '2027-01-04', endDate: '2027-01-05', leaveType: 'Annual Leave', notes: '  ' }),
    { staffCode: 'RW', staffName: 'Ron Wai', region: 'North', startDate: '2027-01-04', endDate: '2027-01-05', leaveType: 'Annual Leave' });
  assert.equal(makeEntry(staff, { staffCode: 'RW', startDate: 'a', endDate: 'b', leaveType: 'c', notes: ' hi ' }).notes, 'hi');
});
t('add appends, stamps the date, and writes the classic commit message', () => {
  const d = base(); const e = makeEntry(staff, { staffCode: 'RW', startDate: '2027-01-04', endDate: '2027-01-05', leaveType: 'Annual Leave' });
  const r = applySave(d, null, e);
  assert.equal(d.leave.length, 3); assert.deepEqual(d.leave[2], e);
  assert.equal(r.message, 'v2: add leave for RW 2027-01-04..2027-01-05 (Annual Leave)');
  assert.equal(d.generatedAt, new Date().toISOString().slice(0, 10));
});
t('add refuses an exact duplicate and leaves the data alone', () => {
  const d = base(); const r = applySave(d, null, { ...d.leave[0] });
  assert.match(r.error, /identical/); assert.equal(d.leave.length, 2); assert.equal(d.generatedAt, '2026-01-01');
});
t('edit replaces in place', () => {
  const d = base(); const key = entryKey(d.leave[1]);
  const e = { ...d.leave[1], endDate: '2027-03-22' };
  const r = applySave(d, key, e);
  assert.equal(r.action, 'update'); assert.equal(d.leave.length, 2); assert.equal(d.leave[1].endDate, '2027-03-22');
  assert.equal(d.leave[0].staffCode, 'RW');
});
t('edit of an entry that has gone reports it', () => {
  const d = base(); assert.match(applySave(d, 'nope', d.leave[0]).error, /no longer exists/); assert.equal(d.leave.length, 2);
});
t('delete removes exactly one entry', () => {
  const d = base(); const r = applyDelete(d, entryKey(d.leave[0]));
  assert.equal(r.message, 'v2: delete leave for RW 2026-12-29..2026-12-29');
  assert.equal(d.leave.length, 1); assert.equal(d.leave[0].staffCode, 'SR');
  assert.match(applyDelete(d, 'nope').error, /no longer exists/);
});
console.log(n, 'passed');
