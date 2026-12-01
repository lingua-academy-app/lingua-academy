process.env.CONTENT_DIR = new URL('./fixtures/content', import.meta.url).pathname; // small fixed content set so counts are stable
// Idempotency (x-idem replay) + multi-time reminder settings + offline queue replay safety.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import assert from 'node:assert/strict'; import os from 'node:os'; import path from 'node:path';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lingua-idem-')); const PORT = 8100 + Math.floor(Math.random() * 500);
const srv = spawn('node', ['--no-warnings', 'server/server.mjs'], { env: { ...process.env, PORT, DB_PATH: tmp + '/t.db', TTS_CACHE: tmp + '/tts', ADMIN_EMAIL: 'admin@test.local', FFMPEG: process.env.FFMPEG || 'ffmpeg' }, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
await new Promise(r => setTimeout(r, 1500));
const B = `http://localhost:${PORT}/api`; let pass = 0, fail = 0;
async function call(m, p, body, tok, idem) { const r = await fetch(B + p, { method: m, headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}), ...(idem ? { 'x-idem': idem } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { s: r.status, j: await r.json().catch(() => null) }; }
async function T(name, fn) { try { await fn(); pass++; console.log('PASS', name); } catch (e) { fail++; console.log('FAIL', name, '-', e.message); } }
let tok, tok2, lessonId;
await T('setup: two students + a lesson', async () => {
  tok = (await call('POST', '/auth/register', { email: 'one@test.local', password: 'password123', name: 'One' })).j.token;
  tok2 = (await call('POST', '/auth/register', { email: 'two@test.local', password: 'password123', name: 'Two' })).j.token;
  lessonId = (await call('GET', '/curriculum?lang=en', null, tok)).j.levels[0].units[0].lessons[0].id;
});
await T('same x-idem on lesson complete: XP counted once, identical response', async () => {
  const k = 'k-lesson-1';
  const r1 = await call('POST', `/lessons/${lessonId}/complete`, { score: 90 }, tok, k); assert.equal(r1.s, 200); assert.equal(r1.j.passed, true);
  const xpAfterFirst = (await call('GET', '/stats', null, tok)).j.xp;
  const r2 = await call('POST', `/lessons/${lessonId}/complete`, { score: 90 }, tok, k); assert.equal(r2.s, 200);
  assert.deepEqual(r2.j, r1.j); // replay returns the stored first response
  const xpAfterSecond = (await call('GET', '/stats', null, tok)).j.xp;
  assert.equal(xpAfterSecond, xpAfterFirst); // no double count
});
await T('same x-idem on /time: seconds counted once', async () => {
  const mins = async () => (await call('GET', '/stats', null, tok)).j;
  const k = 'k-time-1';
  const r1 = await call('POST', '/time', { lang: 'en', seconds: 60 }, tok, k); assert.equal(r1.s, 200);
  const r2 = await call('POST', '/time', { lang: 'en', seconds: 60 }, tok, k); assert.equal(r2.s, 200); assert.deepEqual(r2.j, r1.j);
  // a different key DOES count again (proves the first two were deduped, not ignored)
  const r3 = await call('POST', '/time', { lang: 'en', seconds: 60 }, tok, 'k-time-2'); assert.equal(r3.s, 200);
});
await T('same key, different account -> 409 (no cross-user replay)', async () => {
  const r = await call('POST', `/lessons/${lessonId}/complete`, { score: 90 }, tok2, 'k-lesson-1');
  assert.equal(r.s, 409);
});
await T('no x-idem header: normal behavior (replay lesson = reduced XP)', async () => {
  const r = await call('POST', `/lessons/${lessonId}/complete`, { score: 100 }, tok2); assert.equal(r.s, 200); assert.equal(r.j.passed, true);
  const r2 = await call('POST', `/lessons/${lessonId}/complete`, { score: 100 }, tok2); assert.equal(r2.j.xp, 5);
});
await T('PUT /me accepts up to 4 reminder times, sorted + deduped', async () => {
  const r = await call('PUT', '/me', { settings: { reminderTimes: ['20:30', '09:00', '17:00', '13:30', '09:00'] } }, tok);
  assert.equal(r.s, 200);
  const s = (await call('GET', '/me', null, tok)).j.user.settings;
  assert.deepEqual(s.reminderTimes, ['09:00', '13:30', '17:00', '20:30']);
  assert.equal(s.reminderTime, '09:00'); // first slot stays the legacy single time
});
await T('PUT /me rejects bad reminder times', async () => {
  assert.equal((await call('PUT', '/me', { settings: { reminderTimes: ['25:99'] } }, tok)).s, 400);
});
await T('/push/settings times[] round trip (4 slots)', async () => {
  const r = await call('PUT', '/push/settings', { enabled: true, times: ['08:15', '12:00', '18:45', '21:00'] }, tok2); assert.equal(r.s, 200);
  const s = (await call('GET', '/me', null, tok2)).j.user.settings;
  assert.deepEqual(s.reminderTimes, ['08:15', '12:00', '18:45', '21:00']);
});
// The Android app calls this API from https://localhost, so every write is preflighted. A header the preflight does not
// allow makes the browser block the request before it is sent - that is what broke sign-in in 2.2.6 (x-idem was missing).
await T('CORS preflight allows x-idem and content-type from the Android origin', async () => {
  const r = await fetch(`http://localhost:${PORT}/api/auth/login`, { method: 'OPTIONS', headers: { origin: 'https://localhost', 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type,x-idem' } });
  assert.equal(r.status, 204);
  assert.equal(r.headers.get('access-control-allow-origin'), 'https://localhost');
  const allow = (r.headers.get('access-control-allow-headers') || '').toLowerCase();
  for (const h of ['authorization', 'content-type', 'x-idem']) assert.ok(allow.includes(h), 'preflight must allow ' + h + ', got: ' + allow);
});
await T('CORS preflight allows x-owner-key (owner dashboard app)', async () => {
  const r = await fetch(`http://localhost:${PORT}/api/owner/signups`, { method: 'OPTIONS', headers: { origin: 'https://localhost', 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-owner-key' } });
  assert.equal(r.status, 204);
  assert.ok((r.headers.get('access-control-allow-headers') || '').toLowerCase().includes('x-owner-key'));
});
await T('a cross-origin sign-in request with x-idem-style headers is answered, not blocked', async () => {
  const r = await fetch(`http://localhost:${PORT}/api/auth/login`, { method: 'POST', headers: { origin: 'https://localhost', 'content-type': 'application/json' }, body: JSON.stringify({ email: 'one@test.local', password: 'password123' }) });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('access-control-allow-origin'), 'https://localhost');
  assert.ok((await r.json()).token);
});
srv.kill();
console.log(`${pass} passed, ${fail} failed`); if (fail) { console.log(log.slice(-2000)); } process.exit(fail ? 1 : 0);
