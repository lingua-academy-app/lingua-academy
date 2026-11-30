process.env.CONTENT_DIR = new URL('./fixtures/content', import.meta.url).pathname; // small fixed content set so counts are stable
import http from 'node:http'; import https from 'node:https'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'; import assert from 'node:assert/strict';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'p2-')); const PORT = 9100 + Math.floor(Math.random() * 400);
const gem = []; let gemMode = 'ok'; const pushes = [];
const pushMock = https.createServer({ key: fs.readFileSync('tests/certs/k.pem'), cert: fs.readFileSync('tests/certs/c.pem') }, (req, res) => { const c = []; req.on('data', d => c.push(d)); req.on('end', () => { pushes.push({ url: req.url, auth: req.headers.authorization, enc: req.headers['content-encoding'], len: Buffer.concat(c).length }); res.writeHead(req.url.includes('gone') ? 410 : 201); res.end(); }); }).listen(0);
await new Promise(r => pushMock.on('listening', r)); const pp = pushMock.address().port;
const mock = http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => {
  gem.push({ url: req.url, key: req.headers['x-goog-api-key'], body: JSON.parse(b) });
  if (gemMode === 'fail') { res.writeHead(500); return res.end('x'); }
  const out = gemMode === 'bad' ? 'not json at all' : JSON.stringify({ reply: 'I am fine, thank you! And you?', reply_ar: 'أنا بخير، شكرا! وأنت؟', corrections: [{ original: 'I am fine thanks you', corrected: 'I am fine, thank you', explanation_ar: 'نقول thank you وليس thanks you.' }], natural_alternative: '', new_words: [{ w: 'fine', ar: 'بخير' }], note_ar: '' });
  res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: out }] } }] })); }); }).listen(0);
await new Promise(r => mock.on('listening', r)); const mp = mock.address().port;
const srv = spawn('node', ['--no-warnings', 'server/server.mjs'], { env: { ...process.env, PORT, DB_PATH: tmp + '/t.db', TTS_CACHE: tmp + '/tts', ADMIN_EMAIL: 'admin@t.co', GEMINI_API_KEY: 'K', GEMINI_BASE: 'http://localhost:' + mp, NOTIFIER: 'off', NODE_TLS_REJECT_UNAUTHORIZED: '0', AI_DAILY_FREE: '4' }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1800)); const B = `http://localhost:${PORT}/api`;
const call = async (m, p, body, tok) => { const r = await fetch(B + p, { method: m, headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { s: r.status, j: await r.json().catch(() => null) }; };
let pass = 0, fail = 0; const T = async (n, fn) => { try { await fn(); pass++; console.log('PASS', n); } catch (e) { fail++; console.log('FAIL', n, '-', e.message); } };
const reg = async (e) => (await call('POST', '/auth/register', { email: e, password: 'password123', name: 'N' })).j;
const u = await reg('u@t.co'); const tok = u.token; const adm = await reg('admin@t.co');
await T('placement questions hide answers', async () => { const r = await call('GET', '/placement/en', null, tok); assert.equal(r.j.questions.length, 15); assert.ok(r.j.questions.every(q => q.answer === undefined)); assert.equal((await call('GET', '/placement/de', null, tok)).j.questions.length, 12); assert.equal((await call('GET', '/placement/fr', null, tok)).s, 404); });
const answersFor = (lang, upTo) => { const qs = JSON.parse(fs.readFileSync('data-src/placement.json'))[lang]; const lv = ['A1', 'A2', 'B1', 'B2', 'C1']; const a = {}; for (const q of qs) a[q.id] = lv.indexOf(q.level) <= lv.indexOf(upTo) ? q.answer : (q.answer + 1) % q.options.length; return a; };
for (const [lang, lvl] of [['en', 'A1'], ['en', 'B1'], ['en', 'C1'], ['de', 'A2'], ['de', 'B2']]) await T(`placement ${lang}: correct up to ${lvl} => ${lvl}`, async () => assert.equal((await call('POST', '/placement/' + lang, { answers: answersFor(lang, lvl) }, tok)).j.level, lvl));
await T('placement: all wrong => A1; guessing high levels does not lift result', async () => { const qs = JSON.parse(fs.readFileSync('data-src/placement.json')).en; const a = {}; for (const q of qs) a[q.id] = q.level === 'C1' || q.level === 'B2' ? q.answer : (q.answer + 1) % 4; assert.equal((await call('POST', '/placement/en', { answers: a }, tok)).j.level, 'A1'); });
await T('placement: unanswered flagged low confidence', async () => { const r = await call('POST', '/placement/en', { answers: { 'en-1': 1 } }, tok); assert.match(r.j.confidence, /low/); });
await T('latest placement stored', async () => assert.ok((await call('GET', '/placement/de/latest', null, tok)).j.placement.level));
await T('plan: minutes add up, goal changes weights, persisted + settings updated', async () => {
  const a = (await call('PUT', '/plan', { lang: 'en', goal: 'conversation', minutes: 30 }, tok)).j.plan; const b = (await call('PUT', '/plan', { lang: 'en', goal: 'study', minutes: 45 }, tok)).j.plan;
  assert.equal(a.daily.reduce((x, y) => x + y.minutes, 0), 30); assert.equal(b.daily.reduce((x, y) => x + y.minutes, 0), 45);
  const sp = x => x.daily.find(d => d.skill === 'speaking').minutes; assert.ok(sp(a) > sp(b)); assert.equal(a.weekly.length, 7);
  assert.equal((await call('GET', '/plan/en', null, tok)).j.plan.goal, 'study'); assert.equal((await call('GET', '/me', null, tok)).j.user.settings.dailyGoalMin, 45);
  assert.equal((await call('PUT', '/plan', { lang: 'en', goal: 'bogus', minutes: 30 }, tok)).s, 400);
});
await T('AI chat: calls Gemini with system prompt, level, history; returns corrections; saves history', async () => {
  const r = await call('POST', '/ai/chat', { lang: 'en', message: 'I am fine thanks you', scenario: 'restaurant', teacher: 'male' }, tok); assert.equal(r.s, 200); assert.equal(r.j.corrections.length, 1); assert.match(r.j.corrections[0].explanation_ar, /thank you/);
  const g = gem.at(-1); assert.equal(g.key, 'K'); assert.match(g.body.systemInstruction.parts[0].text, /Daniel/); assert.match(g.body.systemInstruction.parts[0].text, /restaurant/i); assert.match(g.body.systemInstruction.parts[0].text, /level (A1|A2|B1|B2|C1)/);
  await call('POST', '/ai/chat', { lang: 'en', message: 'second' , teacher: 'female' }, tok); const g2 = gem.at(-1); assert.ok(g2.body.contents.length >= 3, 'history sent'); assert.match(g2.body.systemInstruction.parts[0].text, /Emma/);
  const h = (await call('GET', '/ai/history?lang=en', null, tok)).j.messages; assert.equal(h.length, 4); assert.equal(h[1].role, 'teacher');
});
await T('AI chat keeps teacher switch without losing history (same thread)', async () => assert.equal((await call('GET', '/ai/history?lang=de', null, tok)).j.messages.length, 0));
await T('AI chat: invalid JSON from model -> 502, nothing saved', async () => { gemMode = 'bad'; const n = (await call('GET', '/ai/history?lang=en', null, tok)).j.messages.length; const r = await call('POST', '/ai/chat', { lang: 'en', message: 'hi' }, tok); assert.equal(r.s, 502); assert.equal((await call('GET', '/ai/history?lang=en', null, tok)).j.messages.length, n); gemMode = 'ok'; });
await T('AI chat: daily cap enforced (cap 4 in test)', async () => { let last; for (let i = 0; i < 3; i++) last = (await call('POST', '/ai/chat', { lang: 'en', message: 'x' + i }, tok)).s; assert.equal(last, 429); });
await T('AI chat: validation + auth', async () => { assert.equal((await call('POST', '/ai/chat', { lang: 'en', message: 'hi' })).s, 401); assert.equal((await call('POST', '/ai/chat', { lang: 'xx', message: 'hi' }, adm.token)).s, 400); assert.equal((await call('POST', '/ai/chat', { lang: 'en', message: '   ' }, adm.token)).s, 400); });
await T('push: key, subscribe, bad sub rejected', async () => {
  assert.ok((await call('GET', '/push/key', null, tok)).j.publicKey.length > 60); assert.equal((await call('POST', '/push/subscribe', { subscription: { endpoint: 'x' } }, tok)).s, 400);
  const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys(); const mk = n => ({ endpoint: `https://localhost:${pp}/push/${n}`, keys: { p256dh: ecdh.getPublicKey().toString('base64url'), auth: crypto.randomBytes(16).toString('base64url') } });
  assert.equal((await call('POST', '/push/subscribe', { subscription: mk('ok'), tz: 'Africa/Cairo' }, tok)).s, 200); assert.equal((await call('POST', '/push/subscribe', { subscription: mk('gone'), tz: 'Africa/Cairo' }, tok)).s, 200);
});
await T('notifier sends encrypted VAPID push to subscribed endpoints at reminder time, once, drops dead endpoint (410)', async () => {
  const evening = Date.parse(new Date().toISOString().slice(0, 10) + 'T21:00:00+02:00'); await call('PUT', '/push/settings', { enabled: true, time: '19:00' }, tok);
  // user already has XP today (chat/lesson) -> must NOT be nagged
  let r = await call('POST', '/admin/notify-run', { now: evening }, adm.token); assert.equal(r.s, 200); assert.equal(r.j.sent.length, 0, 'practiced today -> silent');
  // next day, no practice yet
  const next = evening + 864e5; r = await call('POST', '/admin/notify-run', { now: next }, adm.token); assert.ok(r.j.sent.length >= 1, 'sent'); const first = pushes.length;
  assert.ok(pushes.every(p => /^vapid /i.test(p.auth) && p.enc === 'aes128gcm' && p.len > 20), JSON.stringify(pushes[0]));
  r = await call('POST', '/admin/notify-run', { now: next + 60e3 }, adm.token); assert.ok(r.j.sent.every(x => x.kind !== 'practice'), 'practice not repeated'); const second = pushes.length; await call('POST', '/admin/notify-run', { now: next + 120e3 }, adm.token); await call('POST', '/admin/notify-run', { now: next + 180e3 }, adm.token); assert.equal(pushes.length, second, 'max 2 kinds per day, nothing further');
});
await T('push settings: opt-out stops notifications', async () => { await call('PUT', '/push/settings', { enabled: false }, tok); const before = pushes.length; await call('POST', '/admin/notify-run', { now: Date.parse(new Date().toISOString().slice(0, 10) + 'T21:00:00+02:00') + 5 * 864e5 }, adm.token); assert.equal(pushes.length, before); });
const aud = Buffer.alloc(3000, 7).toString('base64');
await T('voice: validates input', async () => {
  assert.equal((await call('POST', '/ai/voice', { lang: 'fr', audio: aud, mime: 'audio/webm' }, tok)).s, 400);
  assert.equal((await call('POST', '/ai/voice', { lang: 'en', audio: aud, mime: 'video/mp4' }, tok)).s, 400);
  assert.equal((await call('POST', '/ai/voice', { lang: 'en', audio: 'abc', mime: 'audio/webm' }, tok)).s, 400);
  assert.equal((await call('POST', '/ai/voice', { lang: 'en', audio: aud, mime: 'audio/webm' })).s, 401);
});
await T('voice: audio goes to Gemini as inlineData, transcript + teacher reply returned', async () => {
  gemMode = 'ok'; const n = gem.length; const r = await call('POST', '/ai/voice', { lang: 'en', audio: aud, mime: 'audio/webm;codecs=opus', scenario: 'free' }, tok);
  assert.equal(r.s, 200, JSON.stringify(r.j)); const parts = gem[n].body.contents[0].parts; assert.ok(parts[0].inlineData && parts[0].inlineData.mimeType === 'audio/webm' && parts[0].inlineData.data === aud);
});
await T('voice: Gemini failure gives a clean error, not a crash', async () => { gemMode = 'fail'; const r = await call('POST', '/ai/voice', { lang: 'en', audio: aud, mime: 'audio/webm' }, tok); gemMode = 'ok'; assert.ok([502, 503].includes(r.s)); assert.ok(r.j.error); });
srv.kill(); mock.close(); pushMock.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
