// Content re-import: a shipped lesson file replaces an existing lesson only when it carries a newer rev.
// Admin edits (which keep the rev) survive restarts. Lessons without a rev are never overwritten.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'seed-')); const PORT = 9400 + Math.floor(Math.random() * 100);
const CDIR = tmp + '/content'; fs.mkdirSync(CDIR);
const lesson = (title, rev) => ({ id: 'en-a1-u9-l9', lang: 'en', level: 'A1', unit: 9, unit_title: 'Seed', order: 1, title, goal: 'g', explain_ar: 'شرح', vocab: [{ w: 'seed', ipa: '/siːd/', ar: 'بذرة', pron: 'سيد', pos: 'noun', ex: 'A seed.', ex_ar: 'بذرة.', rel: 'seeds', use: 'test' }], grammar: { title: 'g', ar: 'a', examples: [['A seed.', 'بذرة.'], ['Two seeds.', 'بذرتين.'], ['The seed.', 'البذرة.']] }, dialogue: [{ spk: 'A', text: 'A seed.', ar: 'بذرة.' }, { spk: 'B', text: 'Two seeds.', ar: 'بذرتين.' }, { spk: 'A', text: 'A seed.', ar: 'بذرة.' }, { spk: 'B', text: 'Two seeds.', ar: 'بذرتين.' }, { spk: 'A', text: 'A seed.', ar: 'بذرة.' }, { spk: 'B', text: 'Two seeds.', ar: 'بذرتين.' }], exercises: [{ type: 'mcq', q: 'q', options: ['a', 'b', 'c', 'd'], answer: 0, why: 'w' }, { type: 'mcq', q: 'q', options: ['a', 'b', 'c', 'd'], answer: 1, why: 'w' }, { type: 'mcq', q: 'q', options: ['a', 'b', 'c', 'd'], answer: 2, why: 'w' }, { type: 'mcq', q: 'q', options: ['a', 'b', 'c', 'd'], answer: 3, why: 'w' }, { type: 'mcq', q: 'q', options: ['a', 'b', 'c', 'd'], answer: 0, why: 'w' }, { type: 'mcq', q: 'q', options: ['a', 'b', 'c', 'd'], answer: 1, why: 'w' }, { type: 'mcq', q: 'q', options: ['a', 'b', 'c', 'd'], answer: 2, why: 'w' }], quiz: [{ type: 'mcq', q: 'q', options: ['a', 'b', 'c', 'd'], answer: 0, why: 'w' }, { type: 'mcq', q: 'q', options: ['a', 'b', 'c', 'd'], answer: 1, why: 'w' }, { type: 'mcq', q: 'q', options: ['a', 'b', 'c', 'd'], answer: 2, why: 'w' }], ...(rev ? { rev } : {}) });
const write = (l) => fs.writeFileSync(CDIR + '/en-a1.json', JSON.stringify([l]));
let srv = null;
const boot = async () => { srv = spawn('node', ['--no-warnings', 'server/server.mjs'], { env: { ...process.env, PORT, DB_PATH: tmp + '/t.db', CONTENT_DIR: CDIR, TTS_CACHE: tmp + '/tts', NOTIFIER: 'off', ADMIN_EMAIL: 'admin@seed.local', AUTH_SECRET: 'seedsecret' }, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 2200)); };
const stop = async () => { if (srv) { srv.kill('SIGKILL'); await new Promise(r => setTimeout(r, 400)); srv = null; } };
const B = `http://localhost:${PORT}/api`;
const call = async (m, p, body, tok) => { const r = await fetch(B + p, { method: m, headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { s: r.status, j: await r.json().catch(() => null) }; };
let pass = 0, fail = 0; const T = async (n, fn) => { try { await fn(); pass++; console.log('PASS', n); } catch (e) { fail++; console.log('FAIL', n, '-', e.message); } };
const title = async tok => (await call('GET', '/lessons/en-a1-u9-l9', null, tok)).j.lesson.title;
try {
  write(lesson('V1', 1)); await boot();
  const u = (await call('POST', '/auth/register', { email: 'u@seed.co', password: 'password123', name: 'U' })).j;
  await T('first boot inserts the lesson from the content file', async () => { assert.equal(await title(u.token), 'V1'); });
  await stop();
  write(lesson('V2', 2)); await boot();
  const u2 = (await call('POST', '/auth/login', { email: 'u@seed.co', password: 'password123' })).j;
  await T('a newer rev in the content file replaces the stored lesson on restart', async () => { assert.equal(await title(u2.token), 'V2'); });
  const ad = (await call('POST', '/auth/register', { email: 'admin@seed.local', password: 'password123', name: 'A' })).j;
  await T('an admin can edit a lesson and the edit is stored', async () => {
    const cur = (await call('GET', '/admin/lessons/en-a1-u9-l9', null, ad.token)).j.lesson; cur.title = 'ADMIN';
    assert.equal((await call('PUT', '/admin/lessons', { lesson: cur }, ad.token)).s, 200);
    assert.equal(await title(ad.token), 'ADMIN');
  });
  await stop(); await boot();
  const ad2 = (await call('POST', '/auth/login', { email: 'admin@seed.local', password: 'password123' })).j;
  await T('admin edit survives a restart with the same rev in the file', async () => { assert.equal(await title(ad2.token), 'ADMIN'); });
  await stop(); write(lesson('NOREW')); await boot();
  const ad3 = (await call('POST', '/auth/login', { email: 'admin@seed.local', password: 'password123' })).j;
  await T('a file with no rev never overwrites an existing lesson', async () => { assert.equal(await title(ad3.token), 'ADMIN'); });
  await stop(); write(lesson('V3', 3)); await boot();
  const ad4 = (await call('POST', '/auth/login', { email: 'admin@seed.local', password: 'password123' })).j;
  await T('a strictly newer rev still wins over an older admin edit', async () => { assert.equal(await title(ad4.token), 'V3'); });
} finally { await stop(); }
console.log(fail ? `${fail} failed` : 'all seed tests passed'); process.exit(fail ? 1 : 0);
