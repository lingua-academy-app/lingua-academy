// Mid-level placement: unit-tagged A1 bank items drive where inside A1 the learner starts.
// Real server, real bank, real curriculum. No database writes are made for skipped units.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict'; import http from 'node:http';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pu-')); const PORT = 9500 + Math.floor(Math.random() * 100);
const bank = JSON.parse(fs.readFileSync('data-src/placement-bank.json')); const key = {}; for (const l in bank) for (const x of bank[l]) key[x.id] = x;
const mock = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ level: 'B1', feedback_ar: 'تمام', errors: [] }) }] } }] })); }); }).listen(0); await new Promise(r => mock.on('listening', r));
const srv = spawn('node', ['--no-warnings', 'server/server.mjs'], { env: { ...process.env, PORT, DB_PATH: tmp + '/t.db', TTS_CACHE: tmp + '/tts', NOTIFIER: 'off', GEMINI_API_KEY: 'K', GEMINI_BASE: 'http://localhost:' + mock.address().port }, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 2200));
const B = `http://localhost:${PORT}/api`; const call = async (m, p, body, tok) => { const r = await fetch(B + p, { method: m, headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { s: r.status, j: await r.json().catch(() => null) }; };
let pass = 0, fail = 0; const T = async (n, f) => { try { await f(); pass++; console.log('PASS', n); } catch (e) { fail++; console.log('FAIL', n, '-', e.message); } };
const reg = async e => (await call('POST', '/auth/register', { email: e, password: 'password123', name: 'P' })).j;
const order = ['A1', 'A2', 'B1', 'B2', 'C1'];
// correctUpTo: units <= n answered right inside A1; every other item wrong
async function run(tok, { correctUnitsUpTo = 0, allA1Right = false, maxLvl = 'A0' } = {}) {
  let s = await call('POST', '/placement/en/session', {}, tok); const id = s.j.id; let r = s.j, rounds = 0; const answered = [];
  while (true) { rounds++; assert.ok(rounds < 9, 'too many rounds'); const ans = {};
    for (const q of r.questions) { const x = key[q.id]; let ok;
      if (x.level === 'A1') ok = allA1Right || (Number.isInteger(x.unit) && x.unit <= correctUnitsUpTo);
      else ok = order.indexOf(x.level) <= order.indexOf(maxLvl);
      ans[q.id] = ok ? x.answer : (x.answer + 1) % 4; answered.push({ id: q.id, level: x.level, unit: x.unit ?? null, ok }); }
    const a = await call('POST', `/placement/en/session/${id}/answers`, { answers: ans }, tok); assert.equal(a.s, 200); if (a.j.done) return { id, ...a.j, answered }; r = a.j; } }
const a1 = cur => cur.levels.find(l => l.level === 'A1');
const lessonOf = (cur, unit) => a1(cur)?.units.find(u => u.unit === unit)?.lessons ?? [];
const firstOpen = cur => { for (const u of a1(cur).units) for (const l of u.lessons) if (!l.done && !l.locked && !l.skipped) return { unit: u.unit, id: l.id }; return null; };

await T('bank: every A1 item carries a unit inside 1..12, both skills per unit', () => { const a1 = bank.en.filter(x => x.level === 'A1'); assert.equal(a1.length, 24); for (const x of a1) { assert.ok(Number.isInteger(x.unit) && x.unit >= 1 && x.unit <= 12, x.id); assert.ok(['grammar', 'vocab', 'reading', 'listening'].includes(x.skill), x.id); } for (let u = 1; u <= 12; u++) assert.equal(a1.filter(x => x.unit === u).length, 2, 'unit ' + u); });
await T('a learner who only knows units 1-4 is placed at A1 and starts at their first unknown unit', async () => {
  const u = await reg('mid@t.co'); const r = await run(u.token, { correctUnitsUpTo: 4 });
  assert.equal(r.level, 'A1'); assert.ok(r.unitStart, 'unitStart missing'); assert.equal(r.unitStart.level, 'A1');
  const wrongUnits = [...new Set(r.answered.filter(a => a.level === 'A1' && a.unit != null && !a.ok).map(a => a.unit))].sort((a, b) => a - b);
  assert.ok(wrongUnits.length, 'sampled no failing unit'); assert.equal(r.unitStart.startUnit, wrongUnits[0]);
  const cur = (await call('GET', '/curriculum?lang=en', null, u.token)).j;
  const f = firstOpen(cur); assert.ok(f, 'no open lesson'); assert.equal(f.unit, r.unitStart.startUnit);
  for (let unit = 1; unit < r.unitStart.startUnit; unit++) for (const l of lessonOf(cur, unit)) { assert.equal(l.done, false); assert.equal(l.locked, false, l.id + ' should stay open'); assert.equal(l.skipped, true, l.id + ' should be marked known'); }
  const later = lessonOf(cur, r.unitStart.startUnit); assert.equal(later.filter(l => l.locked).length, later.length - 1, 'only the first lesson of the start unit is open');
});
await T('a learner who passes all A1 items starts at the first unit the test did not cover', async () => {
  const u = await reg('all@t.co'); const r = await run(u.token, { allA1Right: true });
  assert.equal(r.level, 'A1'); const seen = new Set(r.answered.filter(a => a.level === 'A1').map(a => a.unit));
  const expected = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].find(x => !seen.has(x)) ?? 13;
  assert.equal(r.unitStart.startUnit, expected); assert.ok(r.unitStart.startUnit >= 1 && r.unitStart.startUnit <= 13);
});
await T('nothing is written to progress or xp, and a later placement moves the start unit again', async () => {
  const u = await reg('rev@t.co'); const a = await run(u.token, { correctUnitsUpTo: 2 });
  const cur1 = (await call('GET', '/curriculum?lang=en', null, u.token)).j;
  for (const unit of a1(cur1).units) for (const l of unit.lessons) { assert.equal(l.done, false); assert.equal(l.score, null); }
  const me1 = (await call('GET', '/me', null, u.token)).j; assert.equal((me1.user?.xp ?? 0), 0, 'placement gave xp');
  const b = await run(u.token, { allA1Right: true });
  const latest = (await call('GET', '/placement/en/latest', null, u.token)).j.placement;
  assert.equal(latest.level, 'A1'); assert.equal(latest.unitStart.startUnit, b.unitStart.startUnit);
  const cur2 = (await call('GET', '/curriculum?lang=en', null, u.token)).j; const f = firstOpen(cur2);
  assert.equal(f.unit, b.unitStart.startUnit, 'a new placement result must move the start pointer');
  const skippedUnits = new Set(); for (const unit of a1(cur2).units) if (unit.lessons.some(l => l.skipped)) skippedUnits.add(unit.unit);
  for (const unit of skippedUnits) assert.ok(unit < b.unitStart.startUnit, 'unit ' + unit + ' still skipped after the new result');
});
await T('a level without unit-tagged items still starts at unit 1 (German unchanged)', async () => {
  const u = await reg('de@t.co'); let s = await call('POST', '/placement/de/session', {}, u.token); const id = s.j.id; let r = s.j, rounds = 0;
  while (true) { rounds++; assert.ok(rounds < 9); const ans = {}; for (const q of r.questions) { const x = key[q.id]; ans[q.id] = x.answer; } const a = await call('POST', `/placement/de/session/${id}/answers`, { answers: ans }, u.token); assert.equal(a.s, 200); if (a.j.done) { assert.equal(a.j.unitStart.startUnit, 1); assert.equal(a.j.unitStart.rule.length > 0, true); break; } r = a.j; }
});
await T('guests get a unitStart too and no error', async () => { const g = (await call('POST', '/auth/guest', {})).j; const r = await run(g.token, { correctUnitsUpTo: 3 }); assert.ok(Number.isInteger(r.unitStart.startUnit)); });
srv.kill(); mock.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
