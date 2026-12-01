process.env.CONTENT_DIR = new URL('./fixtures/content', import.meta.url).pathname;
// Speaking check: the bug this file guards is "any recording passes at 100%".
// 1) unit tests for the word-level comparison, 2) the real endpoint against a mock transcription model:
// silence must fail without even asking the model, a wrong sentence must fail, a partial sentence must score
// partial, an accent variant must pass, and the model must never be shown the target sentence.
import http from 'node:http'; import { spawn, execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
import { speechMatch } from '../server/speak.mjs';
const FF = process.env.FFMPEG || 'ffmpeg';
let pass = 0, fail = 0; const T = (n, f) => { try { f(); pass++; console.log('PASS', n); } catch (e) { fail++; console.log('FAIL', n, '-', e.message); } };
const TARGET = 'I would like a cup of coffee with milk, please.';

// ---- unit: word-level comparison ----
const U = (name, heard, expect) => T('compare: ' + name, () => { const m = speechMatch(heard, TARGET, 'en'); for (const [k, v] of Object.entries(expect)) assert.equal(m[k], v, `${k}: got ${JSON.stringify(m[k])} want ${JSON.stringify(v)} (score ${m.score}, band ${m.band})`); });
U('exact sentence passes at 100', TARGET, { score: 100, pass: true, band: 'correct' });
U('accent / ASR spelling slip still passes', 'I would like a cup of cofee with milk please', { pass: true, band: 'correct' });
U('contraction still passes', "I'd like a cup of coffee with milk please", { pass: true });
U('wrong content word (tea) fails, coffee named', 'I would like a cup of tea with milk, please.', { pass: false, band: 'close' });
T('wrong content word lists coffee', () => assert.ok(speechMatch('I would like a cup of tea with milk, please.', TARGET, 'en').missingContent.includes('coffee')));
U('half the sentence is partial, not a pass', 'I would like a cup of', { pass: false, band: 'close', score: 60 });
U('one word only is wrong', 'coffee', { pass: false, band: 'wrong' });
U('unrelated sentence is wrong', 'The weather is really nice today and I want to go for a walk in the park.', { pass: false, band: 'wrong' });
U('empty transcript is zero', '', { score: 0, pass: false, band: 'wrong' });
U('extra filler words still pass', 'Um, I would like a cup of coffee with milk, please, thank you.', { pass: true });
T('short substituted letters are a different word (ship/shop, milk/silk, live/love, can/cant)', () => {
  for (const [a, b] of [['ship', 'shop'], ['milk', 'silk'], ['live', 'love'], ['can', 'cant'], ['water', 'wader']]) {
    assert.equal(speechMatch(a, b, 'en').pass, false, a + ' vs ' + b);
  }
});
T('a missing or doubled letter still matches (coffe/coffee, weathr/weather)', () => {
  assert.equal(speechMatch('coffe', 'coffee', 'en').pass, true);
  assert.equal(speechMatch('weathr', 'weather', 'en').pass, true);
});
T('silk instead of milk fails and names milk', () => { const m = speechMatch('I would like a cup of silk with milk, please.', TARGET, 'en'); assert.equal(m.pass, false); });
T('german umlaut written as ae still matches', () => assert.equal(speechMatch('Ich moechte ein Glas Wasser bitte', 'Ich möchte ein Glas Wasser bitte.', 'de').pass, true));
T('german wrong noun fails', () => { const m = speechMatch('Ich möchte ein Glas Wein bitte', 'Ich möchte ein Glas Wasser bitte.', 'de'); assert.equal(m.pass, false); assert.ok(m.missingContent.includes('wasser')); });

// ---- endpoint ----
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lg-spk-'));
const silent = execFileSync(FF, ['-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-t', '2', '-c:a', 'libmp3lame', '-f', 'mp3', 'pipe:1'], { maxBuffer: 1e8 }).toString('base64');
const tone = execFileSync(FF, ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=2', '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-f', 'mp3', 'pipe:1'], { maxBuffer: 1e8 }).toString('base64');
let reply = { transcript: TARGET, language: 'en', speech: true };
const calls = [];
const mock = http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => { calls.push(JSON.parse(b)); res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }] })); }); }).listen(0);
await new Promise(r => mock.on('listening', r));
const mp = mock.address().port; const PORT = 8900 + Math.floor(Math.random() * 90);
const srv = spawn('node', ['--no-warnings', 'server/server.mjs'], { env: { ...process.env, PORT, DB_PATH: tmp + '/t.db', TTS_CACHE: tmp + '/tts', GEMINI_API_KEY: 'TESTKEY', GEMINI_BASE: 'http://localhost:' + mp, FFMPEG: FF }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1600));
const B = `http://localhost:${PORT}/api`;
const reg = await (await fetch(B + '/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'spk@t.co', password: 'password123' }) })).json();
const check = async (audio, mime = 'audio/mpeg', target = TARGET) => (await (await fetch(B + '/speak/check', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + reg.token }, body: JSON.stringify({ lang: 'en', target, audio, mime }) })).json());

// silence: refused before the model is asked (this is the exact bug: silence used to come back as 100%)
const before = calls.length;
let r = await check(silent);
T('silent recording fails and never reaches the model', () => { assert.equal(r.pass, false); assert.equal(r.score, 0); assert.equal(r.unclear, true); assert.equal(calls.length, before, 'model was called for silence'); });
T('silent recording message asks for a new recording', () => assert.match(String(r.message), /صوت|كلام/));

reply = { transcript: 'The weather is really nice today and I want to go for a walk in the park.', language: 'en', speech: true };
r = await check(tone);
T('wholly wrong sentence is rejected (not 100%)', () => { assert.equal(r.pass, false); assert.equal(r.band, 'wrong'); assert.ok(r.score < 30, 'score ' + r.score); });

reply = { transcript: 'I would like a cup of', language: 'en', speech: true };
r = await check(tone);
T('partial sentence scores partial and lists the missing words', () => { assert.equal(r.pass, false); assert.equal(r.band, 'close'); assert.equal(r.score, 60); assert.ok(r.wrong_words.includes('coffee') || r.wrong_words.includes('milk'), JSON.stringify(r.wrong_words)); });

reply = { transcript: 'I would like a cup of tea with milk, please.', language: 'en', speech: true };
r = await check(tone);
T('one wrong word fails and names it', () => { assert.equal(r.pass, false); assert.ok(r.wrong_words.includes('coffee')); assert.ok(r.score > 40 && r.score < 95, 'score ' + r.score); });

reply = { transcript: 'I would like a cup of coffee with milk, please.', language: 'en', speech: true };
r = await check(tone);
T('correct sentence passes at 100', () => { assert.equal(r.pass, true); assert.equal(r.score, 100); assert.equal(r.band, 'correct'); });

reply = { transcript: 'I would like a cup of cofee with milk please', language: 'en', speech: true };
r = await check(tone);
T('accent / spelling variant still passes', () => assert.equal(r.pass, true));

reply = { transcript: 'عايز كوباية قهوة باللبن', language: 'ar', speech: true };
r = await check(tone);
T('speaking the wrong language fails with a language tip', () => { assert.equal(r.pass, false); assert.equal(r.heard_lang, 'ar'); assert.match(String(r.tip_ar), /لغة|إنجليزي/); });

T('the model is never shown the target sentence (blind transcription)', () => {
  assert.ok(calls.length >= 5);
  for (const c of calls) { const all = JSON.stringify(c); assert.ok(!all.includes('cup of coffee'), 'target leaked into the prompt: ' + all.slice(0, 200)); }
});
T('the response reports a word-match score, not a pronunciation claim', () => { assert.equal(r.aiNote, 'Blind transcription + word match'); });

srv.kill(); mock.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
