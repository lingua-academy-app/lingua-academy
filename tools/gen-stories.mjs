// Generates graded short stories with Gemini (free tier), validates, runs a reviewer pass. Usage: node tools/gen-stories.mjs <lang> <level> [budgetSeconds] | --assemble
import fs from 'node:fs'; import path from 'node:path';
const KEY = process.env.GEMINI_API_KEY; const DIR = process.env.GEN_DIR || '/tmp/genst'; const OUT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../stories');
const MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const TOPICS = { en: ['A lost wallet in the city', 'A surprise birthday', 'A trip that goes wrong'], de: ['Eine verlorene Tasche im Zug', 'Eine Überraschungsparty', 'Ein Ausflug mit Hindernissen'] };
const LEN = { A1: '60-90 words, very simple present tense sentences', A2: '100-140 words, simple past and everyday vocabulary', B1: '160-220 words, mixed tenses, connectors', B2: '230-300 words, varied structures and some idioms', C1: '300-380 words, rich vocabulary and complex structures' };
export function validate(s, want) {
  const e = []; const n = (c, m) => { if (!c) e.push(m); };
  n(s.id === want.id && s.lang === want.lang && s.level === want.level, 'id/lang/level'); n(s.title && s.title_ar, 'titles');
  n(Array.isArray(s.paragraphs) && s.paragraphs.length >= 3 && s.paragraphs.every(p => p.text && p.ar), 'paragraphs');
  n(Array.isArray(s.vocab) && s.vocab.length >= 5 && s.vocab.every(v => v.w && v.ar), 'vocab');
  n(Array.isArray(s.questions) && s.questions.length >= 3 && s.questions.every(q => q.q && Array.isArray(q.options) && q.options.length === 4 && new Set(q.options).size === 4 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4 && q.why), 'questions');
  return e;
}
async function gem(system, user) { let last; for (let t = 0; t < 6; t++) { try { const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELS[t % 3]}:generateContent`, { method: 'POST', signal: AbortSignal.timeout(90000), headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.7 } }) }); if (!r.ok) { last = new Error(r.status); await new Promise(x => setTimeout(x, 1500 * (t + 1))); continue; } const j = await r.json(); return JSON.parse((j.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '').replace(/^```json\s*|```$/g, '')); } catch (e) { last = e; } } throw last; }
const SPEC = `Return ONE JSON object: {"id","lang","level","title","title_ar","paragraphs":[3-6 items {"text","ar" (Egyptian Arabic translation)}],"vocab":[6-8 key words {"w","ar"}],"questions":[3-4 multiple-choice reading comprehension items {"q","options":[4 distinct strings],"answer":index,"why":Arabic explanation}]}. The story text must be natural, correct, level-appropriate, safe for all ages, no real people, no politics or religion.`;
async function one(lang, level, i, topic) {
  const want = { id: `${lang}-${level.toLowerCase()}-s${i}`, lang, level }; const f = path.join(DIR, want.id + '.json'); if (fs.existsSync(f)) return 'cached ' + want.id; const L = lang === 'en' ? 'English' : 'German';
  const sys = `You write graded readers for Arabic-speaking adult learners of ${L} at CEFR ${level}. Length: ${LEN[level]}. ${SPEC}`; let s, errs = ['x'];
  for (let a = 0; a < 3 && errs.length; a++) { s = await gem(sys, `Write story ${want.id} (lang "${lang}", level "${level}") about: ${topic}.` + (a ? ` Fix: ${errs.join('; ')}` : '')); errs = validate(s, want); }
  if (errs.length) return 'FAILED ' + want.id + ' ' + errs.join('; ');
  let rev = await gem(`You are a strict native ${L} teacher reviewing a CEFR ${level} reader for Arabic speakers. Fix any language errors, wrong Arabic translations, wrong answer keys or level mismatches. Return the full corrected object plus "review_changes" (array of short strings). ${SPEC}`, JSON.stringify(s));
  const ch = rev.review_changes || []; delete rev.review_changes; const e2 = validate(rev, want); const fin = e2.length ? s : rev; fin.reviewed = { by: 'gemini-second-pass', changes: e2.length ? ['reviewer output invalid, kept original'] : ch, humanReviewed: false };
  for (const q of fin.questions) { const c = q.options[q.answer]; q.options.sort(() => Math.random() - .5); q.answer = q.options.indexOf(c); } // models bias the answer position, so shuffle
  fs.writeFileSync(f, JSON.stringify(fin)); return 'ok ' + want.id + ' fixes:' + ch.length;
}
if (process.argv[2] === '--assemble') { const by = {}; for (const f of fs.readdirSync(DIR)) { const s = JSON.parse(fs.readFileSync(path.join(DIR, f))); (by[s.lang + '-' + s.level.toLowerCase()] ??= []).push(s); } fs.mkdirSync(OUT, { recursive: true }); for (const [k, v] of Object.entries(by)) { v.sort((a, b) => a.id.localeCompare(b.id)); fs.writeFileSync(path.join(OUT, k + '.json'), JSON.stringify(v, null, 1)); console.log('wrote', k, v.length); } }
else if (process.argv[2]) { const [lang, level] = process.argv.slice(2, 4); const t0 = Date.now(); fs.mkdirSync(DIR, { recursive: true }); const q = TOPICS[lang].map((t, i) => [lang, level, i + 1, t]); const res = []; await Promise.all(q.map(async j => { if (Date.now() - t0 > (+process.argv[4] || 40) * 1000) return; try { res.push(await one(...j)); } catch (e) { res.push('ERR ' + j[3] + ' ' + String(e.message).slice(0, 60)); } })); console.log(res.join('\n')); }
