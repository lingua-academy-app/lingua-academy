// Unit test for the Android notification planner (native/learn-notify.js): default varied slots, custom times,
// quiet hours, comeback tapering, per-kind pyramid icons. Runs the real planner file in a stubbed JS context.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const dir = new URL('.', import.meta.url).pathname;
let src = fs.readFileSync(dir + '../../apps/native/learn-notify.js', 'utf8');
const pools = fs.readFileSync(dir + '../../apps/native/pools.json', 'utf8');
assert.ok(src.includes('/*POOLS*/{}/*END*/'), 'POOLS marker present');
src = src.replace('/*POOLS*/{}/*END*/', pools);
const sandbox = { window: { addEventListener() { } }, document: { addEventListener() { } }, setTimeout: () => 0, clearTimeout() { }, setInterval: () => 0, localStorage: { getItem: () => null, setItem() { } }, fetch: async () => { throw new Error('offline'); }, console };
vm.createContext(sandbox); vm.runInContext(src, sandbox);
const plan = sandbox.window.__lnPlan; assert.equal(typeof plan, 'function', 'planner exposed');
let p = 0, f = 0; const T = (n, fn) => { try { fn(); p++; console.log('PASS', n); } catch (e) { f++; console.log('FAIL', n, e.message); } };
const NOW = new Date(2026, 11, 1, 6, 0, 0); // 06:00 local: every default slot today is still in the future
const DEF = [9 * 60, 13 * 60 + 30, 17 * 60, 20 * 60 + 30];
const sameDay = (d, off) => { const x = new Date(2026, 11, 1 + off); return d.getFullYear() === x.getFullYear() && d.getMonth() === x.getMonth() && d.getDate() === x.getDate(); };
const kindsOn = (list, off) => list.filter(n => sameDay(new Date(n.schedule.at), off));
const base = { learning: 'en', lang: 'ar', slots: DEF, practiced: false, streak: 0, due: 0, lastPractice: NOW.getTime() }; // active yesterday/today: full slots for 3 days
T('default: 4 varied reminders per day, spread morning to evening', () => {
  const list = plan(base, NOW);
  for (const off of [0, 1, 2]) {
    const day = kindsOn(list, off); assert.equal(day.length, 4, 'day ' + off);
    const hours = day.map(n => new Date(n.schedule.at).getHours()).sort((a, b) => a - b);
    assert.ok(hours[0] >= 8 && hours[0] <= 10 && hours[3] >= 20 && hours[3] <= 22, JSON.stringify(hours));
  }
});
T('kind rotation: morning + due + streak + practice icons with streak/due state', () => {
  const list = plan({ ...base, streak: 5, due: 8 }, NOW); const day1 = kindsOn(list, 1);
  const icons = Array.from(day1, n => n.largeIcon).sort();
  assert.equal(icons.join(','), ['ic_pyr_due', 'ic_pyr_morning', 'ic_pyr_practice', 'ic_pyr_streak'].sort().join(','));
  const streak = day1.find(n => n.largeIcon === 'ic_pyr_streak'); assert.ok(/5/.test(streak.body), streak.body);
  const due = day1.find(n => n.largeIcon === 'ic_pyr_due'); assert.ok(/8/.test(due.body), due.body);
});
T('practiced today: only the evening well-done remains for today, future days keep 4', () => {
  const list = plan({ ...base, practiced: true, streak: 3 }, NOW);
  const day0 = kindsOn(list, 0); assert.equal(day0.length, 1); assert.equal(day0[0].largeIcon, 'ic_pyr_praise');
  assert.equal(kindsOn(list, 1).length, 4);
});
T('lapsed 3+ days: one comeback every other day, not 4 pings', () => {
  const list = plan({ ...base, lastPractice: NOW.getTime() - 3 * 864e5 }, NOW);
  for (let off = 0; off < 14; off++) { const day = kindsOn(list, off); const inact = 3 + off; assert.ok(day.length <= 1, 'day ' + off); if (inact % 2 === 0) assert.equal(day.length, 0, 'even inactive day ' + inact); else { assert.equal(day.length, 1); assert.equal(day[0].largeIcon, 'ic_pyr_comeback'); } }
});
T('quiet hours: a 03:00 custom slot is clamped into 08:00-22:30', () => {
  const list = plan({ ...base, slots: [3 * 60] }, NOW);
  for (const n of list) { const d = new Date(n.schedule.at); const mins = d.getHours() * 60 + d.getMinutes(); assert.ok(mins >= 480 && mins <= 22 * 60 + 30, 'mins=' + mins); }
});
T('custom times honored: exactly those slots fire', () => {
  const list = plan({ ...base, slots: [10 * 60, 19 * 60] }, NOW); assert.equal(kindsOn(list, 1).length, 2); assert.equal(kindsOn(list, 0).length, 2);
});
T('all ids unique across the 14-day plan', () => {
  const list = plan({ ...base, streak: 5, due: 8 }, NOW); const ids = list.map(n => n.id);
  assert.equal(new Set(ids).size, ids.length);
});
T('every notification carries a pyramid largeIcon matching its kind + the status smallIcon', () => {
  const list = plan({ ...base, streak: 5, due: 8 }, NOW);
  for (const n of list) { assert.equal(n.smallIcon, 'ic_stat_lingua'); assert.match(n.largeIcon, /^ic_pyr_(morning|practice|streak|due|praise|comeback)$/); }
});
T('14-day plan: full slots while active, tapering when lapsed, allowWhileIdle, never in the past', () => {
  const list = plan(base, NOW); assert.equal(list.length, 18, 'count ' + list.length); // 3 days x 4 + 6 comeback days x 1
  for (const n of list) { assert.ok(n.schedule.allowWhileIdle); assert.ok(new Date(n.schedule.at) > NOW); }
});
console.log(`${p} passed, ${f} failed`); process.exit(f ? 1 : 0);
