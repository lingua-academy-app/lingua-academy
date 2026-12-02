process.env.CONTENT_DIR = new URL('./fixtures/content', import.meta.url).pathname; // small fixed content set so counts are stable
import assert from 'node:assert/strict'; import { decide, POOLS, LNAME, formatMsg } from '../server/notify.mjs';
let p = 0, f = 0; const T = (n, fn) => { try { fn(); p++; console.log('PASS', n); } catch (e) { f++; console.log('FAIL', n, e.message); } };
const at = (h, m = 0) => Date.parse(`2026-12-01T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+02:00`); // Cairo is UTC+2 in December
const base = { enabled: true, reminderTime: '19:00', tz: 'Africa/Cairo', uiLang: 'ar', practicedToday: false, streak: 0, dueWords: 0, daysInactive: 1, sentToday: [], now: at(19, 5) };
T('practice reminder at reminder time', () => assert.equal(decide(base).kind, 'practice'));
T('not before reminder time', () => assert.equal(decide({ ...base, now: at(18, 0) }), null));
T('never after practicing today', () => assert.equal(decide({ ...base, practicedToday: true, streak: 5 }), null));
T('disabled -> nothing', () => assert.equal(decide({ ...base, enabled: false }), null));
T('quiet hours: nothing at 23:00 or 07:00', () => { assert.equal(decide({ ...base, now: at(23, 0) }), null); assert.equal(decide({ ...base, reminderTime: '06:00', now: at(7, 0) }), null); });
T('no repeat of same kind same day', () => assert.equal(decide({ ...base, sentToday: ['practice'] }), null));
T('streak nudge in the evening when streak>0', () => { const d = decide({ ...base, streak: 7, sentToday: ['practice'], now: at(20, 30) }); assert.equal(d.kind, 'streak'); assert.match(d.body, /7/); });
T('streak nudge fires even after non-lesson practice (only a lesson saves the streak)', () => { const d = decide({ ...base, streak: 7, practicedToday: true, lessonToday: false, now: at(20, 30) }); assert.equal(d.kind, 'streak'); assert.match(d.body, /7/); });
T('no streak nudge once a lesson is completed today', () => assert.equal(decide({ ...base, streak: 7, practicedToday: true, lessonToday: true, now: at(20, 30) }), null));
T('freeze pool renders with the streak number', () => { const m = formatMsg('freeze', 12, 'ar', 'en', 20261202); assert.match(m.body, /12/); assert.equal(m.title, 'Lingua Academy'); });
T('max 2 pushes/day', () => assert.equal(decide({ ...base, streak: 7, sentToday: ['practice', 'streak'], dueWords: 9, now: at(21) }), null));
T('due words nudge after practice reminder', () => { const d = decide({ ...base, dueWords: 8, sentToday: ['practice'], now: at(19, 30) }); assert.equal(d.kind, 'due'); assert.match(d.body, /8/); });
T('comeback after 3 inactive days', () => assert.equal(decide({ ...base, daysInactive: 3 }).kind, 'comeback'));
T('comeback not every day (only odd inactive days)', () => assert.equal(decide({ ...base, daysInactive: 4 }), null));
T('timezone respected (same instant, different local time)', () => { const now = at(19, 5); assert.equal(decide({ ...base, tz: 'America/New_York', now }), null); /* 12:05 local, before 19:00 */ });
T('message language follows UI language, all pools filled', () => { for (const l of ['ar', 'en', 'de']) { const d = decide({ ...base, uiLang: l }); assert.ok(POOLS.practice[l].map(x => x.replace(/\{L\}/g, LNAME[l].en)).includes(d.body)); } for (const k of Object.keys(POOLS)) for (const l of ['ar', 'en', 'de']) assert.ok(POOLS[k][l].length >= 2, k + l); });
T('reminderTimes win over legacy reminderTime (first anchor)', () => { const d = decide({ ...base, reminderTime: '19:00', reminderTimes: ['09:00'], now: at(9, 30) }); assert.equal(d.kind, 'practice'); });
T('reminderTimes: nothing before the first anchor', () => assert.equal(decide({ ...base, reminderTimes: ['09:00'], now: at(8, 0) }), null));
T('reminderTimes: second anchor carries the streak nudge', () => { const d = decide({ ...base, reminderTimes: ['09:00', '14:00', '20:00'], streak: 7, sentToday: ['practice'], now: at(14, 30) }); assert.equal(d.kind, 'streak'); assert.match(d.body, /7/); });
T('reminderTimes: third anchor carries the due-words nudge', () => { const d = decide({ ...base, reminderTimes: ['09:00', '14:00', '20:00'], dueWords: 8, sentToday: ['practice'], now: at(20, 30) }); assert.equal(d.kind, 'due'); assert.match(d.body, /8/); });
T('empty reminderTimes falls back to reminderTime', () => assert.equal(decide({ ...base, reminderTimes: [], now: at(18, 0) }), null));
console.log(`${p} passed, ${f} failed`); process.exit(f ? 1 : 0);
