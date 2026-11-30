process.env.CONTENT_DIR = new URL('./fixtures/content', import.meta.url).pathname; // small fixed content set so counts are stable
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import assert from 'node:assert/strict'; import os from 'node:os'; import path from 'node:path';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lingua-')); const PORT = 8100 + Math.floor(Math.random() * 500);
const srv = spawn('node', ['--no-warnings', 'server/server.mjs'], { env: { ...process.env, PORT, DB_PATH: tmp + '/t.db', TTS_CACHE: tmp + '/tts', ADMIN_EMAIL: 'admin@test.local', FFMPEG: process.env.FFMPEG || 'ffmpeg' }, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
await new Promise(r => setTimeout(r, 1500));
const B = `http://localhost:${PORT}/api`; let pass = 0, fail = 0;
async function call(m, p, body, tok) { const r = await fetch(B + p, { method: m, headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined }); const ct = r.headers.get('content-type') || ''; return { s: r.status, j: ct.includes('json') ? await r.json() : null, buf: ct.includes('audio') ? Buffer.from(await r.arrayBuffer()) : null, h: r.headers }; }
async function T(name, fn) { try { await fn(); pass++; console.log('PASS', name); } catch (e) { fail++; console.log('FAIL', name, '-', e.message); } }
let tok, adm, lessonIds;
await T('register rejects short password', async () => assert.equal((await call('POST', '/auth/register', { email: 'a@b.co', password: '123' })).s, 400));
await T('register ok', async () => { const r = await call('POST', '/auth/register', { email: 'stu@test.local', password: 'password123', name: 'Stu' }); assert.equal(r.s, 200); tok = r.j.token; assert.equal(r.j.user.role, 'student'); });
await T('duplicate email 409', async () => assert.equal((await call('POST', '/auth/register', { email: 'STU@test.local', password: 'password123' })).s, 409));
await T('wrong password 401', async () => assert.equal((await call('POST', '/auth/login', { email: 'stu@test.local', password: 'nope-nope' })).s, 401));
await T('login ok', async () => assert.equal((await call('POST', '/auth/login', { email: 'stu@test.local', password: 'password123' })).s, 200));
await T('unauthenticated /me 401', async () => assert.equal((await call('GET', '/me')).s, 401));
await T('tampered token rejected', async () => assert.equal((await call('GET', '/me', null, tok.slice(0, -2) + 'xx')).s, 401));
await T('curriculum en: 3 lessons, only first unlocked', async () => { const r = await call('GET', '/curriculum?lang=en', null, tok); const ls = r.j.levels.flatMap(l => l.units.flatMap(u => u.lessons)); assert.equal(ls.length, 3); lessonIds = ls.map(l => l.id); assert.deepEqual(ls.map(l => l.locked), [false, true, true]); });
await T('curriculum de has 3 lessons', async () => assert.equal((await call('GET', '/curriculum?lang=de', null, tok)).j.levels[0].units.flatMap(u => u.lessons).length, 3));
await T('lesson fetch', async () => { const r = await call('GET', '/lessons/' + lessonIds[0], null, tok); assert.ok(r.j.lesson.vocab.length >= 8); assert.ok(r.j.lesson.exercises.length >= 6); });
await T('failing score does not unlock', async () => { const r = await call('POST', `/lessons/${lessonIds[0]}/complete`, { score: 50, wrong: ['x'] }, tok); assert.equal(r.j.passed, false); const c = await call('GET', '/curriculum?lang=en', null, tok); assert.equal(c.j.levels[0].units[0].lessons[1].locked, true); });
await T('passing score unlocks next + XP', async () => { const r = await call('POST', `/lessons/${lessonIds[0]}/complete`, { score: 90 }, tok); assert.equal(r.j.passed, true); assert.ok(r.j.xp >= 20); const c = await call('GET', '/curriculum?lang=en', null, tok); assert.equal(c.j.levels[0].units[0].lessons[1].locked, false); assert.equal(r.j.stats.streak, 1); });
await T('replay gives reduced XP', async () => assert.equal((await call('POST', `/lessons/${lessonIds[0]}/complete`, { score: 100 }, tok)).j.xp, 5));
await T('invalid score 400', async () => assert.equal((await call('POST', `/lessons/${lessonIds[0]}/complete`, { score: 'abc' }, tok)).s, 400));
await T('vocab add + due + SRS intervals', async () => {
  await call('POST', '/vocab/add', { lang: 'en', word: 'hello', ar: 'مرحبا' }, tok); await call('POST', '/vocab/add', { lang: 'en', word: 'hello', ar: 'مرحبا' }, tok);
  let v = (await call('GET', '/vocab?lang=en&due=1', null, tok)).j.words; assert.equal(v.length, 1);
  const id = v[0].id; let r = await call('POST', `/vocab/${id}/review`, { quality: 2 }, tok); assert.equal(r.j.interval_days, 1);
  r = await call('POST', `/vocab/${id}/review`, { quality: 2 }, tok); assert.equal(r.j.interval_days, 6);
  r = await call('POST', `/vocab/${id}/review`, { quality: 0 }, tok); assert.equal(r.j.interval_days, 0);
  assert.equal((await call('POST', `/vocab/${id}/review`, { quality: 9 }, tok)).s, 400);
  assert.equal((await call('POST', `/vocab/${id}/favorite`, { favorite: true }, tok)).s, 200);
});
await T('vocab isolated per language', async () => assert.equal((await call('GET', '/vocab?lang=de', null, tok)).j.words.length, 0));
await T('settings persist (teacher=male, speed=slow)', async () => { await call('PUT', '/me', { settings: { teacher: 'male', speed: 'slow', theme: 'dark' } }, tok); const s = (await call('GET', '/me', null, tok)).j.user.settings; assert.equal(s.teacher, 'male'); assert.equal(s.speed, 'slow'); assert.equal(s.theme, 'dark'); });
await T('invalid setting rejected', async () => assert.equal((await call('PUT', '/me', { settings: { teacher: 'robot' } }, tok)).s, 400));
await T('learning languages keep separate progress', async () => { await call('PUT', '/me', { settings: { learning: 'de' } }, tok); const s = (await call('GET', '/stats', null, tok)).j; assert.equal(s.lessonsDone, 0); await call('PUT', '/me', { settings: { learning: 'en' } }, tok); assert.equal((await call('GET', '/stats', null, tok)).j.lessonsDone, 1); });
const ttsHashes = {};
for (const lang of ['en', 'de']) for (const voice of ['female', 'male']) await T(`TTS ${lang}/${voice} returns real audio`, async () => { const text = lang === 'en' ? 'Hello, nice to meet you.' : 'Hallo, freut mich.'; const r = await call('GET', `/tts?lang=${lang}&voice=${voice}&speed=normal&text=${encodeURIComponent(text)}`, null, tok); assert.equal(r.s, 200); assert.ok(r.buf.length > 3000, 'size ' + r.buf.length); assert.ok(r.buf[0] === 0xff || r.buf.subarray(0, 3).toString() === 'ID3', 'mp3 header'); ttsHashes[lang + voice] = r.buf.length; console.log('   provider', r.h.get('x-tts-provider'), r.buf.length, 'bytes'); });
await T('female and male audio differ', async () => { assert.notEqual(ttsHashes.enfemale, ttsHashes.enmale); assert.notEqual(ttsHashes.defemale, ttsHashes.demale); });
await T('TTS slow is longer than fast', async () => { const f = async s => (await call('GET', `/tts?lang=en&voice=female&speed=${s}&text=${encodeURIComponent('How old are you today?')}`, null, tok)).buf.length; const a = await f('slow'), b = await f('fast'); assert.ok(a > b, `${a} vs ${b}`); });
await T('TTS validation', async () => { assert.equal((await call('GET', '/tts?lang=fr&text=x', null, tok)).s, 400); assert.equal((await call('GET', '/tts?lang=en&text=' + 'a'.repeat(1300), null, tok)).s, 400); assert.equal((await call('GET', '/tts?lang=en&text=hi')).s, 401); });
await T('admin endpoints forbidden to student', async () => assert.equal((await call('GET', '/admin/lessons', null, tok)).s, 403));
await T('admin can create/edit/delete lesson without rebuild; students see it', async () => {
  adm = (await call('POST', '/auth/register', { email: 'admin@test.local', password: 'adminpass123' })).j; assert.equal(adm.user.role, 'admin');
  const lesson = { id: 'en-a1-u9-l1', lang: 'en', level: 'A1', unit: 9, unit_title: 'Extra', order: 99, title: 'Colors', goal: 'g', explain_ar: 'شرح', vocab: [{ w: 'red', ar: 'أحمر', pron: 'ريد', pos: 'adj', ex: 'A red car.', ex_ar: 'سيارة حمراء' }], exercises: [{ type: 'mcq', q: 'red?', options: ['أحمر', 'أزرق'], answer: 0, why: 'w' }] };
  assert.equal((await call('PUT', '/admin/lessons', { lesson }, adm.token)).s, 200);
  assert.equal((await call('PUT', '/admin/lessons', { lesson: { ...lesson, exercises: [{ type: 'bogus' }] } }, adm.token)).s, 400);
  let c = await call('GET', '/curriculum?lang=en', null, tok); assert.equal(c.j.levels[0].units.flatMap(u => u.lessons).length, 4);
  lesson.title = 'Colours'; await call('PUT', '/admin/lessons', { lesson }, adm.token); assert.equal((await call('GET', '/lessons/en-a1-u9-l1', null, tok)).j.lesson.title, 'Colours');
  assert.equal((await call('DELETE', '/admin/lessons/en-a1-u9-l1', null, adm.token)).s, 200);
  assert.equal((await call('GET', '/curriculum?lang=en', null, tok)).j.levels[0].units.flatMap(u => u.lessons).length, 3);
});
await T('password reset flow (token from server log)', async () => {
  await call('POST', '/auth/forgot', { email: 'stu@test.local' }); assert.equal((await call('POST', '/auth/forgot', { email: 'nobody@x.co' })).s, 200);
  await new Promise(r => setTimeout(r, 200)); const m = /#\/reset\/(\S+)/.exec(log); assert.ok(m, 'token logged');
  assert.equal((await call('POST', '/auth/reset', { token: m[1], password: 'newpassword1' })).s, 200);
  assert.equal((await call('POST', '/auth/reset', { token: m[1], password: 'newpassword2' })).s, 400, 'token single use');
  assert.equal((await call('POST', '/auth/login', { email: 'stu@test.local', password: 'newpassword1' })).s, 200);
});
await T('login rate limit (429 after repeated failures)', async () => { let last; for (let i = 0; i < 10; i++) last = (await call('POST', '/auth/login', { email: 'brute@x.co', password: 'wrongwrong' })).s; assert.equal(last, 429); });
await T('static files + SPA fallback', async () => { for (const p of ['/', '/app.js', '/style.css', '/sw.js', '/manifest.webmanifest', '/some/route']) { const r = await fetch(`http://localhost:${PORT}${p}`); assert.equal(r.status, 200, p); } });
await T('path traversal blocked', async () => { const r = await fetch(`http://localhost:${PORT}/..%2f..%2fetc/passwd`); const tx = await r.text(); assert.ok(!tx.includes('root:')); });
await T('API key not in any web file', async () => { for (const f of fs.readdirSync('web', { recursive: true }).filter(f => fs.statSync('web/' + f).isFile() && !/\.(png)$/.test(f))) assert.ok(!/AIza|GEMINI_API_KEY/.test(fs.readFileSync('web/' + f, 'utf8')), f); });
srv.kill(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
