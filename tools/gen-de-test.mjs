// Builds the per-unit review test for a German level from that unit's three generated lessons.
// Deterministic (seeded per unit) and structural only: it reuses validated vocab, grammar and dialogue.
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = process.env.GEN_DIR || '/tmp/gen-de';
const REV = 2026120812;
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function shuffle(a, r) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
const strip = w => w.replace(/[.,!?;:]/g, '');
function fillFrom(v) {
  const cands = [v.w, ...v.w.split(' ').filter(x => !['der', 'die', 'das', 'sich', 'zu'].includes(x))];
  for (const c of cands) {
    const re = new RegExp('\\b' + c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
    const m = v.ex.match(re);
    if (m) return { type: 'fill', q: v.ex.replace(re, '___'), answers: [m[0]], why: `الكلمة المناسبة هنا: ${v.w} (${v.ar})` };
  }
  return null;
}
function orderFrom(v, r) {
  const words = v.ex.split(/\s+/).filter(Boolean);
  if (words.length < 3 || words.length > 8) return null;
  const bare = words.map(strip).filter(Boolean);
  let sh = shuffle(bare, r);
  if (sh.join(' ') === bare.join(' ')) sh = [...sh].reverse();
  if (sh.join(' ') === bare.join(' ')) return null;
  return { type: 'order', words: sh, answer: v.ex.replace(/[.,!?]$/, ''), hint: v.ar };
}
for (const level of process.argv.slice(2)) {
  const lv = level.toLowerCase();
  const lessons = fs.readdirSync(DIR).filter(f => f.startsWith(`de-${lv}-u`) && !f.includes('-test')).map(f => JSON.parse(fs.readFileSync(path.join(DIR, f))))
    .filter(l => l.level === level);
  const units = {};
  for (const l of lessons) (units[l.unit] ??= []).push(l);
  for (const [u, ls] of Object.entries(units)) {
    ls.sort((a, b) => a.order - b.order);
    if (ls.length < 3) { console.log('skip unit', u, 'only', ls.length); continue; }
    const r = rng(1000 + Number(u) * 7 + level.charCodeAt(0));
    const pool = ls.flatMap(l => l.vocab);
    const picked = shuffle(pool, r).slice(0, 8);
    const others = pool.filter(v => !picked.includes(v));
    const ex = [];
    for (const v of picked.slice(0, 3)) {
      const opts = shuffle([v.ar, ...shuffle(others, r).slice(0, 3).map(o => o.ar)], r);
      if (new Set(opts).size < 4) continue;
      ex.push({ type: 'mcq', q: `Was bedeutet "${v.w}" auf Arabisch?`, options: opts, answer: opts.indexOf(v.ar), why: `${v.w} = ${v.ar}` });
    }
    for (const v of picked.slice(3, 6)) { const f = fillFrom(v); if (f) ex.push(f); }
    for (const v of picked.slice(6, 8)) { const o = orderFrom(v, r); if (o) ex.push(o); }
    for (const v of picked.slice(0, 2)) ex.push({ type: 'translate', dir: 'ar2t', prompt: v.ex_ar, answers: [v.ex], why: `${v.ex_ar} = ${v.ex}` });
    for (const v of picked.slice(2, 4)) ex.push({ type: 'translate', dir: 't2ar', prompt: v.ex, answers: [v.ex_ar], why: `${v.ex} = ${v.ex_ar}` });
    const quiz = [];
    for (const v of picked.slice(4, 6)) {
      const opts = shuffle([v.ar, ...shuffle(others, r).slice(0, 3).map(o => o.ar)], r);
      if (new Set(opts).size === 4) quiz.push({ type: 'mcq', q: `Was bedeutet "${v.w}"?`, options: opts, answer: opts.indexOf(v.ar), why: `${v.w} = ${v.ar}` });
    }
    const o1 = orderFrom(picked[6] || picked[0], r); if (o1) quiz.push(o1);
    const o2 = orderFrom(picked[7] || picked[1], r); if (o2) quiz.push(o2);
    const test = {
      id: `de-${lv}-u${u}-test`, lang: 'de', level, unit: Number(u), unit_title: ls[0].unit_title, order: 4,
      title: `Wiederholungstest Unit ${u}: ${ls.map(l => l.title).join(' · ')}`,
      goal: `Beweisen, dass die Wörter und die Grammatik aus Unit ${u} sitzen.`,
      explain_ar: `ده اختبار مراجعة الوحدة ${u}. مفيش كلمات جديدة هنا: كل حاجة اتدرست في الدروس التلاتة اللي فاتت (${ls.map(l => l.title).join(' / ')}). راجع القواعد بسرعة قبل ما تبدأ، ولازم تجيب 70% على الأقل عشان الدرس يتحسب لك مكتمل، ولو غلطت في حاجة هترجع لك تاني في المراجعة.`,
      vocab: picked,
      grammar: { ...ls[0].grammar },
      dialogue: ls[0].dialogue.slice(0, 6),
      exercises: ex, quiz,
      reviewed: { by: 'built-from-validated-unit-lessons', changes: [], at: new Date().toISOString().slice(0, 10), humanReviewed: false },
      rev: REV,
    };
    fs.writeFileSync(path.join(DIR, test.id + '.json'), JSON.stringify(test));
    console.log('test', test.id, 'exercises', ex.length, 'quiz', quiz.length);
  }
}
