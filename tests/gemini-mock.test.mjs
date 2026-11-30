process.env.CONTENT_DIR = new URL('./fixtures/content', import.meta.url).pathname; // small fixed content set so counts are stable
// Verifies the Gemini TTS integration code path against a local mock that mimics the documented response shape.
// This does NOT prove the real Google API works with the real key; see README.
import http from 'node:http'; import { spawn, execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
const FF = process.env.FFMPEG || 'ffmpeg';
const pcm = execFileSync(FF, ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', '-ar', '24000', '-ac', '1', '-f', 's16le', 'pipe:1'], { maxBuffer: 1e8 });
const wav = execFileSync(FF, ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', '-ar', '24000', '-ac', '1', '-f', 'wav', 'pipe:1'], { maxBuffer: 1e8 });
const seen = []; let mode = 'wav';
const mock = http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => { seen.push({ url: req.url, key: req.headers['x-goog-api-key'], body: JSON.parse(b) }); if (mode === 'fail') { res.writeHead(500); return res.end('boom'); } const data = (mode === 'wav' ? wav : pcm).toString('base64'); res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: mode === 'wav' ? 'audio/wav' : 'audio/L16;rate=24000', data } }] } }] })); }); }).listen(0);
await new Promise(r => mock.on('listening', r)); const mp = mock.address().port;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lg-')); const PORT = 8700 + Math.floor(Math.random() * 200);
const srv = spawn('node', ['--no-warnings', 'server/server.mjs'], { env: { ...process.env, PORT, DB_PATH: tmp + '/t.db', TTS_CACHE: tmp + '/tts', GEMINI_API_KEY: 'TESTKEY', GEMINI_BASE: 'http://localhost:' + mp, FFMPEG: FF }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1500)); const B = `http://localhost:${PORT}/api`;
const reg = await (await fetch(B + '/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'g@t.co', password: 'password123' }) })).json();
const get = async q => fetch(B + '/tts?' + q, { headers: { authorization: 'Bearer ' + reg.token } });
let fails = 0; const ok = (n, f) => { try { f(); console.log('PASS', n); } catch (e) { fails++; console.log('FAIL', n, e.message); } };
let r = await get('lang=en&voice=female&speed=normal&text=Hello+there'); let buf = Buffer.from(await r.arrayBuffer());
ok('WAV response -> mp3, provider gemini', () => { assert.equal(r.status, 200); assert.equal(r.headers.get('x-tts-provider'), 'gemini'); assert.ok(buf.length > 2000); });
ok('request uses female voice Erinome + API key header + AUDIO modality', () => { const s = seen.at(-1); assert.equal(s.key, 'TESTKEY'); assert.equal(s.body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, 'Erinome'); assert.deepEqual(s.body.generationConfig.responseModalities, ['AUDIO']); assert.match(s.url, /gemini-3\.8-flash-lite-tts:generateContent/); });
mode = 'pcm'; r = await get('lang=de&voice=male&speed=slow&text=Guten+Morgen'); buf = Buffer.from(await r.arrayBuffer());
ok('raw L16 PCM response handled, male voice Charon, slowed', () => { assert.equal(r.status, 200); assert.equal(seen.at(-1).body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, 'Charon'); fs.writeFileSync(tmp + '/o.mp3', buf); const dur = parseFloat(execFileSync(FF.replace(/ffmpeg$/, 'ffprobe'), ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', tmp + '/o.mp3']).toString()); assert.ok(dur > 1.25 && dur < 1.45, 'slow 1s -> ~1.33s, got ' + dur); });
const n = seen.length; r = await get('lang=de&voice=male&speed=slow&text=Guten+Morgen'); await r.arrayBuffer();
ok('second identical request served from cache (no new Gemini call)', () => assert.equal(seen.length, n));
mode = 'fail'; r = await get('lang=en&voice=female&speed=normal&text=Different+text+here'); buf = Buffer.from(await r.arrayBuffer());
ok('Gemini failure falls back to edge voice instead of silence', () => { assert.equal(r.status, 200); assert.equal(r.headers.get('x-tts-provider'), 'edge-fallback'); });
srv.kill(); mock.close(); console.log(fails ? 'FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
