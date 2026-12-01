// Content matching for "say the sentence" speaking checks.
// The transcript is produced by a blind transcription (the target sentence is NOT shown to the model), and the
// comparison happens here, deterministically: word-level, tolerant of accents/ASR spelling, strict about content.
const STOP = new Set(('a an the to of in on at for with and or but is am are was were be been being do does did i you he she it we they my your his her its our their this that these those there here please').split(' '));
const DE_STOP = new Set(('der die das den dem des ein eine einen einem einer und oder aber ist sind war waren bin bist seid zu zum zur mit von bei auf in an aus für ich du er sie es wir ihr mein dein sein ihr unser euer diese dieser dieses bitte').split(' '));
const CONTRACT = [[/\bi['’]m\b/g, 'i am'], [/\bi['’]d\b/g, 'i would'], [/\bi['’]ll\b/g, 'i will'], [/\bi['’]ve\b/g, 'i have'], [/\bwe['’]re\b/g, 'we are'], [/\bthey['’]re\b/g, 'they are'], [/\byou['’]re\b/g, 'you are'], [/\bit['’]s\b/g, 'it is'], [/\bdon['’]t\b/g, 'do not'], [/\bdoesn['’]t\b/g, 'does not'], [/\bcan['’]t\b/g, 'can not'], [/\bwon['’]t\b/g, 'will not']];

export function normalizeSpeech(text, lang = 'en') {
  let t = String(text ?? '').normalize('NFKC').toLowerCase();
  if (lang === 'en') for (const [re, rep] of CONTRACT) t = t.replace(re, rep);
  if (lang === 'de') t = t.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
  t = t.replace(/[.,!?;:"'`´’“”()\[\]{}<>。、！？「」『』…・~\-–—_/\\]/g, ' ').replace(/\s+/g, ' ').trim();
  return t;
}

export function speechTokens(text, lang = 'en') {
  const t = normalizeSpeech(text, lang);
  if (!t) return [];
  if (lang === 'ja') return [...t.replace(/\s+/g, '')]; // no word spacing: compare characters
  return t.split(' ').filter(Boolean);
}

const lev = (a, b) => {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[n];
};

// Two words count as the same when they are identical, or close enough that a different accent, an ASR spelling
// slip or a doubled letter still matches. A different word (coffee vs tea) never matches.
const sameWord = (a, b) => {
  if (a === b) return true;
  const min = Math.min(a.length, b.length), len = Math.max(a.length, b.length);
  if (min < 4) return false;               // short words must match exactly: can/can't, tea/sea
  const d = lev(a, b);
  if (d === 0) return true;
  if (len >= 9) return d <= 2;             // long words: a couple of letters may slip
  if (len >= 7) return d <= 1;             // weather / weathr
  // 4-6 letters: only a missing or doubled letter counts (coffe / coffee). A substituted letter
  // makes a different word (ship / shop, milk / silk, live / love) and must not match.
  return d === 1 && Math.abs(a.length - b.length) === 1;
};

const STOPWORDS = lang => (lang === 'de' ? DE_STOP : STOP);

/** Word-level match of what was heard against the target sentence.
 *  score: 0-100; pass needs most of the sentence said, and no missing content word. */
export function speechMatch(heard, target, lang = 'en') {
  const T = speechTokens(target, lang), H = speechTokens(heard, lang);
  if (!T.length) return { score: 0, coverage: 0, missing: [], missingContent: [], extra: 0, pass: false, band: 'wrong', words: 0, matched: 0 };
  if (!H.length) return { score: 0, coverage: 0, missing: T.slice(), missingContent: T.filter(w => !STOPWORDS(lang).has(w)), extra: 0, pass: false, band: 'wrong', words: T.length, matched: 0 };
  const stop = STOPWORDS(lang);
  // order-preserving alignment (LCS) with tolerant word equality, so repeated words count correctly
  const dp = Array.from({ length: T.length + 1 }, () => new Array(H.length + 1).fill(0));
  for (let i = 1; i <= T.length; i++) for (let j = 1; j <= H.length; j++) {
    dp[i][j] = sameWord(T[i - 1], H[j - 1]) ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  }
  const matchedIdx = new Array(T.length).fill(false);
  let i = T.length, j = H.length;
  while (i > 0 && j > 0) {
    if (sameWord(T[i - 1], H[j - 1]) && dp[i][j] === dp[i - 1][j - 1] + 1) { matchedIdx[i - 1] = true; i--; j--; }
    else if (dp[i - 1][j] >= dp[i][j - 1]) i--; else j--;
  }
  const matched = matchedIdx.filter(Boolean).length;
  const coverage = matched / T.length;
  const missing = T.filter((w, k) => !matchedIdx[k]);
  const missingContent = missing.filter(w => !stop.has(w));
  const extra = Math.max(0, H.length - matched);
  const penalty = Math.min(30, extra * 12);
  const score = Math.max(0, Math.min(100, Math.round(coverage * 100 - penalty)));
  const short = T.length <= 3;
  const pass = short ? coverage === 1 && extra === 0 : coverage >= 0.85 && missingContent.length === 0;
  // Three bands so the app can say what actually happened: the whole sentence, part of it, or a different sentence.
  const band = pass ? 'correct' : (coverage >= 0.6 || score >= 50) ? 'close' : 'wrong';
  return { score, coverage: Math.round(coverage * 100), missing: missing.slice(0, 6), missingContent, extra, pass, band, words: T.length, matched };
}
