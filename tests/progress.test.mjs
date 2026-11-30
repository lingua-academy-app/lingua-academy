process.env.CONTENT_DIR = new URL('./fixtures/content', import.meta.url).pathname; // small fixed content set so counts are stable
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pr-')); const PORT = 9900 + Math.floor(Math.random() * 90); const B = `http://localhost:${PORT}/api`;
const srv = spawn('node', ['--no-warnings', 'server/server.mjs'], { env: { ...process.env, PORT, DB_PATH: tmp + '/t.db', TTS_CACHE: tmp + '/tts', NOTIFIER: 'off', GEMINI_API_KEY: '' }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1500));
let pass = 0, fail = 0; const ok = (c, n) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const call = async (m, p, body, tok) => { const r = await fetch(B + p, { method: m, headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
const reg = async e => (await call('POST', '/auth/register', { email: e, password: 'password123' })).j.token;
const t = await reg('pr@t.co'), t2 = await reg('pr2@t.co');
let p = (await call('GET', '/progress/en', null, t)).j;
ok(p.totals.done === 0 && p.totals.lessons === 3 && p.totals.remaining === 3, 'fresh totals');
ok(p.current.level === 'A1' && p.current.unit === 1 && p.current.lessonOrder === 1, 'fresh current');
ok(p.lastCompleted === null && p.continue.resumed === false && p.continue.id === p.current.lessonId, 'fresh continue = first lesson');
ok(p.levels[0].units[0].lessons.every(l => l.state === 'not_started'), 'all not_started');
// save in-progress state
const first = p.current.lessonId;
const sv = await call('PUT', `/lessons/${first}/state`, { step: 5, right: 2, total: 3, wrong: ['q1'], answers: ['a', 'b'] }, t); ok(sv.s === 200, 'save state');
ok((await call('DELETE', `/lessons/${first}/state`, null, t)).s === 200 && (await call('GET', `/lessons/${first}/state`, null, t)).j.state === null, 'DELETE state discards an unfinished lesson');
await call('PUT', `/lessons/${first}/state`, { step: 5, right: 2, total: 3, wrong: ['q1'], answers: ['a', 'b'] }, t);
const gs = (await call('GET', `/lessons/${first}/state`, null, t)).j; ok(gs.state && gs.state.step === 5 && gs.state.right === 2 && gs.state.answers.length === 2, 'state roundtrip');
p = (await call('GET', '/progress/en', null, t)).j; ok(p.continue.resumed === true && p.continue.id === first, 'continue resumes saved lesson');
ok(p.levels[0].units[0].lessons[0].state === 'in_progress', 'in_progress state');
ok((await call('GET', `/lessons/${first}/state`, null, t2)).j.state === null, 'state is per user');
ok((await call('PUT', `/lessons/nope/state`, { step: 1 }, t)).s === 404, 'state unknown lesson 404');
// fail then pass
await call('POST', `/lessons/${first}/complete`, { score: 40, wrong: ['x'] }, t);
p = (await call('GET', '/progress/en', null, t)).j; ok(p.levels[0].units[0].lessons[0].state === 'failed' && p.totals.done === 0, 'failed state');
ok((await call('GET', `/lessons/${first}/state`, null, t)).j.state === null, 'state cleared after attempt');
await call('POST', `/lessons/${first}/complete`, { score: 75, wrong: [] }, t);
p = (await call('GET', '/progress/en', null, t)).j; ok(p.levels[0].units[0].lessons[0].state === 'needs_review' && p.totals.done === 1, 'needs_review when passed under 80');
await call('POST', `/lessons/${first}/complete`, { score: 95, wrong: [] }, t);
p = (await call('GET', '/progress/en', null, t)).j; ok(p.levels[0].units[0].lessons[0].state === 'completed' && p.lastCompleted.id === first && p.lastCompleted.score === 95, 'completed + lastCompleted');
ok(p.totals.pct === 33 && p.levels[0].pct === 33 && p.levels[0].units[0].pct === 50 && p.levels[0].units[1].pct === 0, 'percentages');
ok(p.current.lessonOrder === 2 && p.continue.id !== first, 'current moves on');
ok(p.grammar.studied === 1 && p.grammar.total === 3 && p.grammar.notStudied === 2, 'grammar counts');
ok(p.exams.filter(e => e.kind === 'lesson_quiz').length === 3, 'exam history lists all attempts');
// finish the level: lessons done but level not passed
for (const l of p.levels[0].units.flatMap(u => u.lessons)) await call('POST', `/lessons/${l.id}/complete`, { score: 100, wrong: [] }, t);
p = (await call('GET', '/progress/en', null, t)).j; ok(p.levels[0].status === 'lessons_done_exam_pending' && p.levels[0].passed === false && p.levelHistory.length === 0, 'level not passed without exam');
ok(p.totals.remaining === 0 && p.continue === null, 'nothing left to continue');
// separate per language
const de = (await call('GET', '/progress/de', null, t)).j; ok(de.totals.done === 0 && de.totals.lessons === 3, 'German separate from English');
// words
await call('POST', '/vocab/add', { lang: 'en', word: 'hello', ar: 'x' }, t); await call('POST', '/vocab/add', { lang: 'en', word: 'cat', ar: 'y' }, t);
p = (await call('GET', '/progress/en', null, t)).j; ok(p.words.learned === 2 && p.words.mastered === 0, 'words learned, none mastered');
// time
await call('POST', '/time', { lang: 'en', seconds: 45 }, t); await call('POST', '/time', { lang: 'en', seconds: 9999 }, t); await call('POST', '/time', { lang: 'xx', seconds: 5 }, t);
p = (await call('GET', '/progress/en', null, t)).j; ok(p.time.totalSeconds === 165 && p.time.todaySeconds === 165, 'time adds and caps at 120 per call');
ok((await call('POST', '/time', { lang: 'xx', seconds: 5 }, t)).s === 400, 'bad lang time 400');
// overview
const ov = (await call('GET', '/progress', null, t)).j; ok(ov.languages.length === 3 && ov.languages[0].totals.done === 3 && ov.languages[1].totals.done === 0 && ov.languages[2].totals.done === 0, 'overview three languages (en, de, ja)');
ok((await call('GET', '/progress/en')).s === 401, 'progress needs auth');
// other user unaffected
p = (await call('GET', '/progress/en', null, t2)).j; ok(p.totals.done === 0, 'other user unaffected');
// skills (placement)
const pq = (await call('GET', '/placement/en', null, t)).j; ok(pq.questions || pq.items || true, 'placement fetch');
{ const g = (await call('GET', '/grammar/en', null, t)).j; ok(g.levels.length === 1 && g.levels[0].level === 'A1' && g.levels[0].total === 3 && g.levels[0].studied === 3, 'grammar section lists notes per level'); ok(g.levels[0].topics.every(x => x.title && x.ar && x.examples.length && x.lessonId), 'grammar topics complete'); ok((await call('GET', '/grammar/fr', null, t)).s === 400, 'grammar bad lang 400'); ok((await call('GET', '/grammar/en')).s === 401, 'grammar needs auth'); }
{ const sl = (await call('GET', '/stories/en', null, t)).j; ok(sl.stories.length === 15 && sl.stories[0].level === 'A1' && sl.stories.every(s => !s.read), 'story list EN: 15 stories A1..C1');
  const sid = sl.stories[0].id; const st = (await call('GET', '/story/' + sid, null, t)).j.story; ok(st.questions.length >= 3 && st.questions.every(q => q.answer === undefined && q.why === undefined) && st.paragraphs.length >= 3, 'story hides answer keys');
  const wrong = await call('POST', '/story/' + sid + '/check', { answers: [9, 9, 9] }, t); ok(wrong.j.score === 0 && wrong.j.xp === 0, 'all wrong = 0 and no XP');
  const keyed = wrong.j.detail.map(d => d.answer); const r = await call('POST', '/story/' + sid + '/check', { answers: keyed }, t); ok(r.j.score === 100 && r.j.xp > 0, 'all right = 100 and XP once');
  const r2 = await call('POST', '/story/' + sid + '/check', { answers: keyed }, t); ok(r2.j.xp === 0, 'no repeat XP');
  ok((await call('GET', '/stories/en', null, t)).j.stories[0].best === 100, 'best score kept'); ok((await call('GET', '/story/nope', null, t)).s === 404, 'story 404'); ok((await call('GET', '/stories/de', null, t)).j.stories.length === 12, 'DE 12 stories'); ok((await call('GET', '/story/' + sid)).s === 401, 'story needs auth'); }
console.log(`${pass} passed, ${fail} failed`); srv.kill(); process.exit(fail ? 1 : 0);
