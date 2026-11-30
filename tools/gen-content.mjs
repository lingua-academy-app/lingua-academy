// Generates lessons with Gemini (free tier), validates the structure, runs a second "reviewer" pass, and caches each lesson in GEN_DIR.
// Usage: GEMINI_API_KEY=... node tools/gen-content.mjs <lang> <level> [budgetSeconds]   then:  node tools/gen-content.mjs --assemble
import fs from 'node:fs'; import path from 'node:path';
const KEY = process.env.GEMINI_API_KEY; const DIR = process.env.GEN_DIR || '/tmp/gen'; const OUT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../content');
const MODELS = (process.env.GEN_MODELS || 'gemini-3.8-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite').split(',');
export const PLAN = {
  'en-A2': [['Daily Life', ['Daily routines and time', 'Past simple: what I did yesterday']], ['Food and Shopping', ['Ordering food and drinks', 'Shopping: prices, sizes and quantities']], ['Places and Travel', ['Asking for directions', 'Transport and tickets']], ['People and Plans', ['Describing people and family', 'Future plans with going to']]],
  'de-A2': [['Alltag', ['Tagesablauf und Uhrzeit', 'Perfekt: Was ich gestern gemacht habe']], ['Essen und Einkaufen', ['Im Restaurant bestellen', 'Einkaufen: Preise und Mengen']], ['Orte und Reisen', ['Nach dem Weg fragen', 'Verkehrsmittel und Fahrkarten']], ['Menschen und Pläne', ['Personen und Familie beschreiben', 'Zukunftspläne mit werden und Präsens']]],
  'en-A1': [3, ['Family and Friends', ['My family', 'Describing people: adjectives']], ['Home and Food', ['Rooms and furniture: there is / there are', 'Food and drink: I like / I would like']], ['Daily Basics', ['Days, months and dates', 'Present simple: I work, he works']]],
  'de-A1': [3, ['Familie und Freunde', ['Meine Familie', 'Personen beschreiben: Adjektive']], ['Zuhause und Essen', ['Zimmer und Möbel: es gibt', 'Essen und Trinken: ich mag / ich möchte']], ['Alltag', ['Wochentage, Monate und Datum', 'Präsens: ich arbeite, er arbeitet']]],
  'en-B1': [['Work and Study', ['Talking about jobs and careers', 'Present perfect: experience and life events']], ['Health and Lifestyle', ['At the doctor and healthy habits', 'Modal verbs: advice and obligation']], ['Society and Media', ['News, social media and opinions', 'Passive voice in everyday contexts']], ['Hypothetical Situations', ['First and second conditional', 'Reported speech']]],
  'de-B1': [['Arbeit und Studium', ['Über Berufe und Karriere sprechen', 'Nebensätze mit weil, dass und wenn']], ['Gesundheit und Lebensstil', ['Beim Arzt und gesunde Gewohnheiten', 'Modalverben: Ratschläge und Pflichten']], ['Gesellschaft und Medien', ['Nachrichten, soziale Medien und Meinungen', 'Passiv im Alltag']], ['Hypothetische Situationen', ['Konjunktiv II: Wünsche und Ratschläge', 'Relativsätze']]],
  'en-B2': [['Work and Business', ['Meetings, emails and negotiations', 'Expressing opinions and persuading']], ['Society and Ideas', ['Environment and global issues', 'Advanced passive and causative']], ['Abstract Topics', ['Third conditional and mixed conditionals', 'Linking ideas: contrast, concession, result']], ['Culture and Communication', ['Reading between the lines: tone and implication', 'Phrasal verbs and collocations in context']]],
  'de-B2': [['Beruf und Wirtschaft', ['Besprechungen, E-Mails und Verhandlungen', 'Meinungen äußern und überzeugen']], ['Gesellschaft und Ideen', ['Umwelt und globale Themen', 'Passiv und Passiversatzformen']], ['Abstrakte Themen', ['Irreale Wünsche und Bedingungen mit hätte und wäre', 'Konnektoren: Gegensatz, Einräumung, Folge']], ['Kultur und Kommunikation', ['Zwischen den Zeilen: Ton und Andeutung', 'Nominalisierung und Funktionsverbgefüge']]],
  'en-C1': [['Professional Communication', ['Presentations and formal writing', 'Nuance, hedging and diplomatic language']], ['Complex Ideas', ['Inversion and emphasis structures', 'Discussing research and evidence']], ['Language in Use', ['Idioms, register and style', 'Academic vocabulary and cohesion']], ['Critical Thinking', ['Arguing and evaluating arguments', 'Summarising and paraphrasing complex texts']]],
};
const SPEC = `Return ONE JSON object (no markdown) with exactly these fields:
{"id","lang","level","unit":int,"unit_title","order":int,"title","goal","explain_ar" (Egyptian Arabic explanation, 60-120 words, mixing the target-language examples),
"vocab":[8-10 items {"w","ar","pron" (Arabic-letter pronunciation),"pos","ex" (example sentence),"ex_ar"}],
"grammar":{"title","ar" (Arabic explanation),"examples":[3-4 pairs ["target sentence","Arabic translation"]]},
"dialogue":[6-8 lines {"spk":"A" or "B","text","ar"}],
"exercises":[8-9 items, mix of: {"type":"mcq","q","options":[4 strings],"answer":index int,"why":Arabic}, {"type":"tf","q","answer":true|false,"why"}, {"type":"fill","q":"sentence with ___","answers":[accepted strings],"why"}, {"type":"order","words":[shuffled words],"answer":"correct sentence","hint":Arabic}, {"type":"translate","dir":"ar2t" or "t2ar","prompt","answers":[accepted strings],"why"}],
"quiz":[4 items of type mcq or order]}
Rules: language level strictly appropriate; all target-language text must be natural and 100% correct; exactly one option correct in each mcq; the order answer must equal the words joined by spaces; Arabic explanations in Egyptian Arabic; no offensive or political content; no real people.`;
export function validate(l, want) {
  const e = []; const need = (c, m) => { if (!c) e.push(m); };
  for (const k of ['id', 'lang', 'level', 'unit_title', 'title', 'goal', 'explain_ar']) need(typeof l[k] === 'string' && l[k].trim(), 'missing ' + k);
  need(l.id === want.id && l.lang === want.lang && l.level === want.level && l.unit === want.unit && l.order === want.order, 'id/lang/level/unit/order mismatch');
  need(Array.isArray(l.vocab) && l.vocab.length >= 8 && l.vocab.every(v => v.w && v.ar && v.pron && v.pos && v.ex && v.ex_ar), 'vocab');
  need(l.grammar && l.grammar.title && l.grammar.ar && Array.isArray(l.grammar.examples) && l.grammar.examples.length >= 3 && l.grammar.examples.every(x => Array.isArray(x) && x.length === 2 && x[0] && x[1]), 'grammar');
  need(Array.isArray(l.dialogue) && l.dialogue.length >= 6 && l.dialogue.every(d => ['A', 'B'].includes(d.spk) && d.text && d.ar), 'dialogue');
  const chk = (x, q) => {
    if (x.type === 'mcq') { need(Array.isArray(x.options) && x.options.length === 4 && new Set(x.options.map(o => String(o).trim().toLowerCase())).size === 4 && Number.isInteger(x.answer) && x.answer >= 0 && x.answer < 4 && x.q, 'mcq'); }
    else if (x.type === 'tf') need(typeof x.answer === 'boolean' && x.q, 'tf');
    else if (x.type === 'fill') need(x.q && x.q.includes('___') && Array.isArray(x.answers) && x.answers.length && x.answers.every(a => typeof a === 'string' && a.trim()), 'fill');
    else if (x.type === 'order') need(Array.isArray(x.words) && x.words.length >= 3 && typeof x.answer === 'string' && [...x.words].map(w => w.replace(/[.,!?]/g, '')).sort().join('|') === x.answer.replace(/[.,!?]/g, '').split(/\s+/).sort().join('|') && x.words.join(' ') !== x.answer, 'order: words must be a shuffled permutation of the answer');
    else if (x.type === 'translate') need(['ar2t', 't2ar'].includes(x.dir) && x.prompt && Array.isArray(x.answers) && x.answers.length, 'translate');
    else e.push('unknown type ' + x.type);
  };
  need(Array.isArray(l.exercises) && l.exercises.length >= 7, 'exercises count'); (l.exercises || []).forEach(x => chk(x));
  need(Array.isArray(l.quiz) && l.quiz.length >= 3, 'quiz count'); (l.quiz || []).forEach(x => { need(['mcq', 'order'].includes(x.type), 'quiz type'); chk(x); });
  return e;
}
async function gem(system, user, tries = 6) {
  let last; for (let t = 0; t < tries; t++) {
    const model = MODELS[t % MODELS.length];
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', signal: AbortSignal.timeout(110000), headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.5 } }) });
      if (!r.ok) { last = new Error(r.status + ' ' + (await r.text()).slice(0, 100)); await new Promise(x => setTimeout(x, 2000 * (t + 1))); continue; }
      const j = await r.json(); return JSON.parse((j.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '').replace(/^```json\s*|```$/g, ''));
    } catch (e) { last = e; }
  } throw last;
}
async function one(lang, level, unitIdx, ord, topic, unitTitle) {
  const want = { id: `${lang}-${level.toLowerCase()}-u${unitIdx}-l${ord}`, lang, level, unit: unitIdx, order: ord };
  const f = path.join(DIR, want.id + '.json'); if (fs.existsSync(f)) return 'cached ' + want.id;
  const L = lang === 'en' ? 'English' : 'German';
  const gsys = `You are an expert CEFR ${level} ${L} curriculum writer for Arabic-speaking (Egyptian) adults. ${SPEC}`;
  const guser = `Write lesson ${want.id}: lang "${lang}", level "${level}", unit ${unitIdx} titled "${unitTitle}", order ${ord}, topic "${topic}". Use these exact id, lang, level, unit, unit_title, order values.`;
  let lesson, errs = ['not generated']; for (let a = 0; a < 3 && errs.length; a++) { lesson = await gem(gsys, guser + (a ? ` Previous attempt had these problems, fix them: ${errs.join('; ')}` : '')); errs = validate(lesson, want); }
  if (errs.length) return 'FAILED validation ' + want.id + ': ' + errs.join('; ');
  const rsys = `You are a strict native-level ${L} teacher and an Egyptian Arabic editor reviewing a CEFR ${level} lesson. Check: every target-language sentence is correct and natural; Arabic translations are accurate; each mcq has exactly one correct option and the answer index points to it; fill answers are right; the level is appropriate. Fix every problem. Return the full corrected lesson as ONE JSON object in the same format, plus a top-level field "review_changes": array of short strings describing each fix (empty array if none). ${SPEC}`;
  let rev = await gem(rsys, JSON.stringify(lesson)); const changes = rev.review_changes || []; delete rev.review_changes; const e2 = validate(rev, want);
  const final = e2.length ? lesson : rev; // if the reviewer broke the structure, keep the validated original
  final.reviewed = { by: 'gemini-second-pass', changes: e2.length ? ['reviewer output invalid, kept original: ' + e2.join('; ')] : changes, at: new Date().toISOString().slice(0, 10), humanReviewed: false };
  for (const q of [...(final.exercises||[]),...(final.quiz||[])].filter(e=>e.type==='mcq')) { const c = q.options[q.answer]; q.options.sort(() => Math.random() - .5); q.answer = q.options.indexOf(c); } // models bias the answer position, so shuffle
  fs.writeFileSync(f, JSON.stringify(final)); return 'ok ' + want.id + ' fixes:' + changes.length;
}
if (process.argv[2] === '--assemble') {
  const by = {}; for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.json'))) { const l = JSON.parse(fs.readFileSync(path.join(DIR, f))); (by[l.lang + '-' + l.level.toLowerCase()] ??= []).push(l); }
  for (const [k, ls] of Object.entries(by)) { const of = path.join(OUT, k + '.json'); const ex = fs.existsSync(of) ? JSON.parse(fs.readFileSync(of)) : []; const ids = new Set(ls.map(x => x.id)); ls.push(...ex.filter(x => !ids.has(x.id))); ls.sort((a, b) => a.unit - b.unit || a.order - b.order); fs.writeFileSync(of, JSON.stringify(ls, null, 1)); console.log('wrote', k, ls.length); }
} else if (process.argv[2]) {
  const [lang, level] = process.argv.slice(2, 4); const budget = +process.argv[4] || 90; const t0 = Date.now(); fs.mkdirSync(DIR, { recursive: true });
  const jobs = []; const pl = [...PLAN[`${lang}-${level}`]]; const start = typeof pl[0] === 'number' ? pl.shift() : 1; pl.forEach(([ut, topics], ui) => topics.forEach((tp, ti) => jobs.push([lang, level, ui + start, ti + 1, tp, ut])));
  const q = [...jobs]; const res = []; await Promise.all(Array.from({ length: 4 }, async () => { while (q.length && Date.now() - t0 < budget * 1000) { const j = q.shift(); try { res.push(await one(...j)); } catch (e) { res.push('ERR ' + j[4] + ' ' + String(e.message).slice(0, 80)); } } }));
  console.log(res.join('\n')); console.log('remaining unstarted:', q.length);
}
