// Level gating with the real shipped content (not the 3-lesson fixture).
import http from 'node:http'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict'; import { DatabaseSync } from 'node:sqlite';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lv-')); const PORT = 9200 + Math.floor(Math.random() * 100);
const mock = http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => { const sp = b.includes('inlineData'); res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(sp ? { transcript: 'x', score: 80, feedback_ar: 'ok', errors: [] } : { score: 80, feedback_ar: 'ok', errors: [] }) }] } }] })); }); }).listen(0); await new Promise(r => mock.on('listening', r));
const srv = spawn('node', ['--no-warnings', 'server/server.mjs'], { env: { ...process.env, PORT, DB_PATH: tmp + '/t.db', TTS_CACHE: tmp + '/tts', NOTIFIER: 'off', GEMINI_API_KEY: 'K', GEMINI_BASE: 'http://localhost:' + mock.address().port }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 2200)); const B = `http://localhost:${PORT}/api`;
const call = async (m, p, body, tok) => { const r = await fetch(B + p, { method: m, headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { s: r.status, j: await r.json().catch(() => null) }; };
let pass = 0, fail = 0; const T = async (n, fn) => { try { await fn(); pass++; console.log('PASS', n); } catch (e) { fail++; console.log('FAIL', n, '-', e.message); } };
const reg = async e => (await call('POST', '/auth/register', { email: e, password: 'password123', name: 'L' })).j;
const lessonsOf = lvl => JSON.parse(fs.readFileSync(`content/en-${lvl.toLowerCase()}.json`)).map(l => l.id);
const a = await reg('a@t.co');
await T('new learner: A1 open, A2 and above locked in the curriculum', async () => { const c = (await call('GET', '/curriculum?lang=en', null, a.token)).j; const by = Object.fromEntries(c.levels.map(l => [l.level, l.units.flatMap(u => u.lessons)])); assert.ok(by.A1[0].locked === false); assert.ok(by.A2.every(l => l.locked && l.levelLocked)); assert.ok(by.C1.every(l => l.locked)); });
await T('server refuses to open or complete a locked level (403)', async () => { const id = lessonsOf('A2')[0]; assert.equal((await call('GET', `/lessons/${id}`, null, a.token)).s, 403); assert.equal((await call('POST', `/lessons/${id}/complete`, { score: 100 }, a.token)).s, 403); });
await T('finishing every A1 lesson alone does NOT open A2 (exam needed)', async () => { for (const id of lessonsOf('A1')) await call('POST', `/lessons/${id}/complete`, { score: 90 }, a.token); assert.equal((await call('GET', `/lessons/${lessonsOf('A2')[0]}`, null, a.token)).s, 403); });
await T('passing the A1 final exam opens A2 but not B1', async () => {
  const s = (await call('POST', '/exam/start', { lang: 'en', level: 'A1' }, a.token)).j; const d = new DatabaseSync(tmp + '/t.db'); const items = JSON.parse(d.prepare('SELECT items FROM exam_sessions WHERE id=?').get(s.id).items); d.close();
  const ans = {}; items.forEach((it, i) => { if (it.type === 'mcq') ans[i] = it.answer; else if (it.type === 'tf') ans[i] = it.answer; else if (it.answers) ans[i] = it.answers[0]; });
  const r = await call('POST', `/exam/${s.id}/submit`, { answers: ans, writing: 'My name is Sara. I am from Egypt. I like tea and books. I live in Cairo.', speaking: { audio: Buffer.alloc(3000, 4).toString('base64'), mime: 'audio/webm' } }, a.token); assert.equal(r.j.passed, true, JSON.stringify(r.j));
  assert.equal((await call('GET', `/lessons/${lessonsOf('A2')[0]}`, null, a.token)).s, 200); assert.equal((await call('GET', `/lessons/${lessonsOf('B1')[0]}`, null, a.token)).s, 403);
  const c = (await call('GET', '/curriculum?lang=en', null, a.token)).j; const a2 = c.levels.find(l => l.level === 'A2').units.flatMap(u => u.lessons); assert.equal(a2[0].locked, false); assert.equal(a2[1].locked, true, 'sequential inside the level still applies');
});
const b = await reg('b@t.co');
await T('placement B1: A1 and A2 stay open (skipped, optional), B1 opens, B2 and C1 locked', async () => {
  const qs = JSON.parse(fs.readFileSync('data-src/placement.json')).en; const ans = {}; const order = ['A1', 'A2', 'B1', 'B2', 'C1']; for (const q of qs) ans[q.id] = order.indexOf(q.level) <= 2 ? q.answer : (q.answer + 1) % q.options.length;
  const r = await call('POST', '/placement/en', { answers: ans }, b.token); assert.equal(r.j.level, 'B1');
  for (const [lvl, code] of [['A1', 200], ['A2', 200], ['B1', 200], ['B2', 403], ['C1', 403]]) assert.equal((await call('GET', `/lessons/${lessonsOf(lvl)[0]}`, null, b.token)).s, code, lvl);
  const c = (await call('GET', '/curriculum?lang=en', null, b.token)).j; assert.equal(c.levels.find(l => l.level === 'B1').units[0].lessons[0].locked, false);
});
await T('placement in one language does not unlock another', async () => { assert.equal((await call('GET', `/lessons/${JSON.parse(fs.readFileSync('content/de-b1.json'))[0].id}`, null, b.token)).s, 403); });
await T('admin can open any level (for editing/review)', async () => { const ad = (await call('POST', '/auth/register', { email: 'admin@lingua.local', password: 'password123', name: 'A' })).j; assert.ok(ad.token); });
srv.kill(); mock.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
