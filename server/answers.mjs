// Tolerant answer matching for text exercises (fill / translate), shared by the level exams.
// One rule for every language: the same meaning typed differently is still correct.
// web/app.js keeps an identical copy for the lesson player, which grades on the device.

const AR_MAP = [['\u0623', '\u0627'], ['\u0625', '\u0627'], ['\u0622', '\u0627'], ['\u0671', '\u0627'], ['\u0649', '\u064a'], ['\u0629', '\u0647'], ['\u0624', '\u0648'], ['\u0626', '\u064a']];

// Full form and short form count as the same words.
const CONTRACTIONS = [
  [/\bcannot\b/g, 'can not'], [/\bcan not\b/g, 'can not'],
  [/\bi['\u2019`]m\b/g, 'i am'], [/\byou['\u2019`]re\b/g, 'you are'], [/\bwe['\u2019`]re\b/g, 'we are'], [/\bthey['\u2019`]re\b/g, 'they are'],
  [/\bhe['\u2019`]s\b/g, 'he is'], [/\bshe['\u2019`]s\b/g, 'she is'], [/\bit['\u2019`]s\b/g, 'it is'], [/\bthat['\u2019`]s\b/g, 'that is'],
  [/\bwhat['\u2019`]s\b/g, 'what is'], [/\bwho['\u2019`]s\b/g, 'who is'], [/\bwhere['\u2019`]s\b/g, 'where is'], [/\bhow['\u2019`]s\b/g, 'how is'],
  [/\bhere['\u2019`]s\b/g, 'here is'], [/\bthere['\u2019`]s\b/g, 'there is'], [/\bwhen['\u2019`]s\b/g, 'when is'], [/\bwhy['\u2019`]s\b/g, 'why is'],
  [/\bi['\u2019`]ve\b/g, 'i have'], [/\byou['\u2019`]ve\b/g, 'you have'], [/\bwe['\u2019`]ve\b/g, 'we have'], [/\bthey['\u2019`]ve\b/g, 'they have'],
  [/\bi['\u2019`]ll\b/g, 'i will'], [/\byou['\u2019`]ll\b/g, 'you will'], [/\bhe['\u2019`]ll\b/g, 'he will'], [/\bshe['\u2019`]ll\b/g, 'she will'],
  [/\bwe['\u2019`]ll\b/g, 'we will'], [/\bthey['\u2019`]ll\b/g, 'they will'], [/\bit['\u2019`]ll\b/g, 'it will'],
  [/\bi['\u2019`]d\b/g, 'i would'], [/\byou['\u2019`]d\b/g, 'you would'], [/\bhe['\u2019`]d\b/g, 'he would'], [/\bshe['\u2019`]d\b/g, 'she would'],
  [/\bwe['\u2019`]d\b/g, 'we would'], [/\bthey['\u2019`]d\b/g, 'they would'],
  [/\bwon['\u2019`]t\b/g, 'will not'], [/\bshan['\u2019`]t\b/g, 'shall not'], [/\blet['\u2019`]s\b/g, 'let us'],
  [/\b(\w+)n['\u2019`]t\b/g, '$1 not'],
  [/\bgonna\b/g, 'going to'], [/\bwanna\b/g, 'want to'], [/\bgotta\b/g, 'got to'], [/\bkinda\b/g, 'kind of'], [/\boutta\b/g, 'out of'],
  // German: short verb + es, and the fused prepositions
  [/\b(gibt|geht|ist|war|hat|hatte|macht|kommt|wird|kann|will|soll|wei\u00df|hab|hast|wie|was|wer|da|dann)['\u2019`]s\b/g, '$1 es'],
  [/\bim\b/g, 'in dem'], [/\bins\b/g, 'in das'], [/\bam\b/g, 'an dem'], [/\bans\b/g, 'an das'], [/\baufm\b/g, 'auf dem'], [/\baufs\b/g, 'auf das'],
  [/\bbeim\b/g, 'bei dem'], [/\bvom\b/g, 'von dem'], [/\bzum\b/g, 'zu dem'], [/\bzur\b/g, 'zu der'], [/\bdurchs\b/g, 'durch das'], [/\bf\u00fcrs\b/g, 'f\u00fcr das'], [/\bums\b/g, 'um das']
];

const CJK = /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/;

// Canonical form: case, spacing, punctuation, hamza/alef forms, apostrophes, contractions, full/half width.
export function canon(s) {
  let t = String(s ?? '').normalize('NFKC').toLowerCase();
  t = t.replace(/[\u064b-\u0652\u0640\u200f\u200e]/g, ''); // tashkeel, tatweel, direction marks
  for (const [a, b] of AR_MAP) t = t.split(a).join(b);
  t = ' ' + t.replace(/\s+/g, ' ') + ' ';
  for (const [re, rep] of CONTRACTIONS) t = t.replace(re, rep);
  t = t.replace(/\u00df/g, 'ss').replace(/['\u2019`\u00b4"\u201c\u201d]/g, '');
  t = t.replace(/[.,!?;:\u060c\u061b\u2026()\[\]{}<>\u00ab\u00bb\u201e\u00bf\u00a1~\-\u2013\u2014]/g, ' ');
  t = t.replace(/\s+/g, ' ').trim();
  if (CJK.test(t)) t = t.replace(/[\s\u3002\u3001\uff01\uff1f\u300c\u300d\u30fb\uff0c\uff0e\u3000]/g, '');
  return t;
}

const bag = t => t.split(' ').filter(Boolean).sort().join(' ');

export function lev(a, b) {
  if (a === b) return 0; const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j), cur = new Array(n + 1);
  for (let i = 1; i <= m; i++) {
    cur[0] = i;
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    [prev, cur] = [cur, prev];
  }
  return prev[n];
}

// Returns {ok, exact, order, near, suggest}. ok = the answer counts as correct.
export function matchAnswer(input, answers) {
  const got = canon(input); if (!got) return { ok: false, exact: false, suggest: '' };
  const list = (Array.isArray(answers) ? answers : [answers]).map(canon).filter(Boolean);
  const shown = (Array.isArray(answers) ? answers : [answers]).filter(x => String(x ?? '').trim())[0] || '';
  if (list.includes(got)) return { ok: true, exact: true, suggest: shown };
  const gb = bag(got);
  for (const a of list) if (bag(a) === gb) return { ok: true, order: true, suggest: shown };
  let best = { d: Infinity, a: list[0] || '' };
  for (const a of list) { const d = lev(got, a); if (d < best.d) best = { d, a }; }
  const L = Math.max(got.length, best.a.length);
  if (L >= 8 && best.d / L <= 0.12) return { ok: true, near: true, suggest: shown };
  return { ok: false, exact: false, suggest: shown };
}
