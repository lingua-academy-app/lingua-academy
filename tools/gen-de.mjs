// German curriculum generator: writes one CEFR lesson per Gemini call, validates it, runs a second
// native-level reviewer pass, and caches it in GEN_DIR. Mirrors tools/gen-content.mjs (the pipeline
// that produced the English A1-B2 content) with the richer field set the English A1-B1 lessons use.
// Usage: node tools/gen-de.mjs <level> [budgetSeconds] [unitsFrom-unitsTo]   then: node tools/gen-de.mjs --assemble
import fs from 'node:fs'; import path from 'node:path';
function validate(l, want) {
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


const KEY = fs.readFileSync(process.env.GEMINI_KEY_FILE || '/home/sandbox/.vault/gemini-api-key-lingua-academy-037483/password', 'utf8').trim();
const DIR = process.env.GEN_DIR || '/tmp/gen-de';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PLAN = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/de-plan.json'), 'utf8'));
const MODELS = (process.env.GEN_MODELS || 'gemini-flash-lite-latest,gemini-3.5-flash-lite,gemini-3.1-flash-lite').split(',');
const REV = 2026120812; // content revision stamp: newer than anything seeded, so the live DB re-imports these lessons

const VOCN_OF = { A1: "17-18", A2: "17-20", B1: "18-20", B2: "18-22" };
const SPEC_OF = (level) => SPEC.replace("${VOCN}", VOCN_OF[level] || "16-18");
const SPEC = `Return ONE JSON object (no markdown fences) with exactly these fields:
{"id","lang":"de","level","unit":int,"unit_title","order":int,"title","goal",
"explain_ar": Egyptian Arabic explanation of the lesson, 90-140 words, natural Egyptian dialect, quoting the German examples inline,
"vocab":[\${VOCN} items {"w": German word or phrase, "ipa": IPA in slashes, "ar": Egyptian Arabic meaning, "pron": pronunciation written in Arabic letters, "pos": German part of speech (Nomen, Verb, Adjektiv, Adverb, Präposition, Phrase ...), "ex": natural German example sentence, "ex_ar": its Arabic translation, "rel": related words (synonym / opposite / word family) with a short Arabic gloss, "use": one Arabic sentence on when and how to use the word, including a usage trap if there is one}],
"grammar":{"title","ar": Arabic explanation 60-120 words,"examples":[5-6 pairs ["German sentence","Arabic translation"]],"mistakes":[2-3 triples ["wrong German","correct German","Arabic why"]]},
"dialogue":[6-8 lines {"spk":"A" or "B","text": German,"ar": Arabic}],
"exercises":[12-14 items, mixed: {"type":"mcq","q","options":[4 distinct strings],"answer":index,"why":Arabic}, {"type":"tf","q","answer":true|false,"why":Arabic}, {"type":"fill","q":"German sentence with ___","answers":[accepted strings],"why":Arabic}, {"type":"order","words":[shuffled words],"answer":"correct German sentence","hint":Arabic}, {"type":"translate","dir":"ar2t"|"t2ar","prompt","answers":[accepted strings],"why":Arabic}],
"quiz":[4-5 items of type mcq or order]}
Hard rules: German must be 100% correct, natural and idiomatic at exactly this CEFR level, with correct case endings, articles, verb forms and word order; nouns in vocab carry their article (der/die/das) inside "w"; "ipa" is real German IPA; "pron" is Arabic letters, not Latin; every mcq has exactly one correct option; for "order" the answer must be the words joined by single spaces and words must be a shuffled permutation of the answer; Arabic is Egyptian dialect, not MSA-only; no politics, no real people, nothing offensive.`;

async function gem(system, user, tries = 8, slot = 0) {
  let last;
  for (let t = 0; t < tries; t++) {
    const model = MODELS[(t + slot) % MODELS.length];
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST', signal: AbortSignal.timeout(110000),
        headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: user }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.55, maxOutputTokens: 8192 },
        }),
      });
      if (!r.ok) {
        const body = (await r.text()).slice(0, 160);
        last = new Error(r.status + ' ' + model + ' ' + body);
        if (r.status === 429) { await new Promise(x => setTimeout(x, 20000 * (t + 1))); continue; }
        await new Promise(x => setTimeout(x, 3000 * (t + 1))); continue;
      }
      const j = await r.json();
      const txt = (j.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '').replace(/^```json\s*|```$/g, '');
      return JSON.parse(txt);
    } catch (e) { last = e; await new Promise(x => setTimeout(x, 2000 * (t + 1))); }
  }
  throw last;
}

const MINW = { A1: 17, A2: 17, B1: 18, B2: 18 };
function extra(l, level) {
  const e = [];
  const v = l.vocab || [];
  const min = MINW[level] || 16;
  if (v.length < min) e.push('vocab<' + min + ' (' + v.length + ')');
  for (const w of v) if (!w.ipa || !w.rel || !w.use) { e.push('vocab missing ipa/rel/use: ' + w.w); break; }
  if (!(l.grammar && Array.isArray(l.grammar.mistakes) && l.grammar.mistakes.length >= 2)) e.push('grammar.mistakes');
  if (!(l.exercises && l.exercises.length >= 12)) e.push('exercises<12');
  if (!(l.quiz && l.quiz.length >= 4)) e.push('quiz<4');
  return e;
}

async function one(level, unit, ord, unitTitle, topic, slot = 0) {
  const want = { id: `de-${level.toLowerCase()}-u${unit}-l${ord}`, lang: 'de', level, unit, order: ord };
  const f = path.join(DIR, want.id + '.json');
  if (fs.existsSync(f)) return 'cached ' + want.id;
  const SPEC = SPEC_OF(level); const sys = `You are an expert CEFR ${level} German curriculum writer for Egyptian Arabic-speaking adults. ${SPEC}`;
  const user = `Write lesson ${want.id}: lang "de", level "${level}", unit ${unit} titled "${unitTitle}", order ${ord}, topic "${topic}". Use exactly these id, lang, level, unit, unit_title, order values.`;
  let lesson, errs = ['not generated'];
  for (let a = 0; a < 4 && errs.length; a++) {
    lesson = await gem(sys, user + (a ? ` The previous attempt had these problems, fix them: ${errs.join('; ')}` : ''), 8, slot + a);
    errs = [...validate(lesson, want), ...extra(lesson, level)];
  }
  if (errs.length) return 'FAILED ' + want.id + ': ' + errs.join('; ');
  const rsys = `You are a strict native German teacher and an Egyptian Arabic editor reviewing a CEFR ${level} German lesson for Arabic speakers. Check every German sentence for correctness, naturalness, article/case endings, verb position, and CEFR level fit; check every Arabic translation; check that each mcq has exactly one correct option and the answer index points to it; check fill answers and order permutations. Fix every problem. Return the full corrected lesson as ONE JSON object in the same format, plus a top-level field "review_changes": array of short strings (empty array if none). ${SPEC}`;
  let rev, changes = [];
  try { rev = await gem(rsys, JSON.stringify(lesson), 8, slot + 1); changes = rev.review_changes || []; delete rev.review_changes; } catch (e) { rev = null; }
  const e2 = rev ? [...validate(rev, want), ...extra(rev, level)] : ['no reviewer output'];
  const final = rev && !e2.length ? rev : lesson;
  final.reviewed = { by: rev && !e2.length ? 'gemini-second-pass' : 'gemini-first-pass-only', changes: rev && !e2.length ? changes : ['reviewer failed: ' + e2.join('; ')], at: new Date().toISOString().slice(0, 10), humanReviewed: false };
  for (const q of [...(final.exercises || []), ...(final.quiz || [])].filter(x => x.type === 'mcq')) {
    const c = q.options[q.answer]; q.options.sort(() => Math.random() - 0.5); q.answer = q.options.indexOf(c);
  }
  fs.writeFileSync(f, JSON.stringify(final));
  return 'ok ' + want.id + ' words:' + final.vocab.length + ' fixes:' + (final.reviewed.changes || []).length;
}

if (process.argv[2] === '--assemble') {
  const wantLevel = process.argv[3] ? process.argv[3].toUpperCase() : null;
  const from = process.argv[4] ? Number(process.argv[4]) : null;
  const to = process.argv[5] ? Number(process.argv[5]) : null;
  const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter(f => f.endsWith('.json')) : [];
  const all = files.map(f => JSON.parse(fs.readFileSync(path.join(DIR, f))));
  // only publish a unit when all three teaching lessons of it exist in the cache
  const byUnit = {};
  for (const l of all) { const k = l.level + ':' + l.unit; (byUnit[k] ??= new Set()).add(l.order); }
  const complete = new Set(Object.entries(byUnit).filter(([, ords]) => [1, 2, 3].every(o => ords.has(o))).map(([k]) => k));
  const inScope = l => (!wantLevel || l.level === wantLevel) && (from === null || (l.unit >= from && l.unit <= to));
  const picked = all.filter(l => inScope(l) && complete.has(l.level + ':' + l.unit));
  const by = {};
  for (const l of picked) (by[l.lang + '-' + l.level.toLowerCase()] ??= []).push(l);
  for (const [k, ls] of Object.entries(by)) {
    const of = path.join(ROOT, 'content', k + '.json');
    const ex = fs.existsSync(of) ? JSON.parse(fs.readFileSync(of)) : [];
    const ids = new Set(ls.map(x => x.id));
    const keep = ex.filter(x => !ids.has(x.id));
    const merged = [...ls, ...keep];
    for (const l of merged) l.rev = REV;
    merged.sort((a, b) => a.unit - b.unit || a.order - b.order);
    fs.writeFileSync(of, JSON.stringify(merged, null, 1));
    console.log('wrote', k, merged.length, 'lessons,', merged.reduce((n, l) => n + l.vocab.length, 0), 'words');
  }
} else if (process.argv[2]) {
  const level = process.argv[2];
  const budget = +process.argv[3] || 600;
  const range = process.argv[4] ? process.argv[4].split('-').map(Number) : null;
  const CONC = +(process.env.CONC || 3);
  fs.mkdirSync(DIR, { recursive: true });
  const jobs = [];
  PLAN[level].forEach(([ut, topics], ui) => {
    const u = ui + 1;
    if (range && (u < range[0] || u > range[1])) return;
    topics.forEach((tp, ti) => jobs.push([level, u, ti + 1, ut, tp, jobs.length]));
  });
  const t0 = Date.now(); const q = [...jobs]; const res = [];
  await Promise.all(Array.from({ length: CONC }, async () => {
    while (q.length && Date.now() - t0 < budget * 1000) {
      const j = q.shift();
      try { const r = await one(...j); res.push(r); console.log(r); } catch (e) { const m = 'ERR ' + j[4] + ' ' + String(e.message).slice(0, 120); res.push(m); console.log(m); }
    }
  }));
  console.log('done', res.filter(r => r.startsWith('ok') || r.startsWith('cached')).length, 'of', jobs.length, 'unstarted:', q.length);
}
