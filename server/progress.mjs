// Study-progress tracking. Everything is computed from the real database; nothing is invented.
export const LEVEL_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const MASTERED_DAYS = 21; // a word counts as mastered when its review interval is >= 21 days
export const REVIEW_BELOW = 80; // a passed lesson with a best score under this is flagged "needs review"
export const PASS_MARK = 70;

export function buildProgress(db, uid, lang, dayStr) {
  const rows = db.prepare('SELECT id,level,unit,unit_title,ord,title,data FROM lessons WHERE lang=? AND published=1').all(lang)
    .sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level) || a.unit - b.unit || a.ord - b.ord);
  const prog = Object.fromEntries(db.prepare('SELECT lesson_id,best_score,attempts,completed_at FROM progress WHERE user_id=?').all(uid).map(p => [p.lesson_id, p]));
  const att = db.prepare('SELECT lesson_id, COUNT(*) n, MAX(at) last FROM attempts WHERE user_id=? GROUP BY lesson_id').all(uid);
  const attempted = Object.fromEntries(att.map(a => [a.lesson_id, a]));
  const inProg = Object.fromEntries(db.prepare('SELECT lesson_id, updated_at FROM lesson_state WHERE user_id=?').all(uid).map(s => [s.lesson_id, s.updated_at]));
  const levels = []; let firstOpen = null, lastDone = null;
  for (const r of rows) {
    let L = levels.find(x => x.level === r.level); if (!L) levels.push(L = { level: r.level, units: [], done: 0, total: 0 });
    let U = L.units.find(x => x.unit === r.unit); if (!U) L.units.push(U = { unit: r.unit, title: r.unit_title, lessons: [], done: 0, total: 0 });
    const p = prog[r.id];
    let state = 'not_started';
    if (p) state = p.best_score < REVIEW_BELOW ? 'needs_review' : 'completed';
    else if (inProg[r.id]) state = 'in_progress';
    else if (attempted[r.id]) state = 'failed';
    const les = { id: r.id, order: r.ord, title: r.title, state, score: p ? p.best_score : null, attempts: attempted[r.id]?.n || 0 };
    U.lessons.push(les); U.total++; L.total++; if (p) { U.done++; L.done++; if (!lastDone || p.completed_at > lastDone.at) lastDone = { id: r.id, title: r.title, level: r.level, unit: r.unit, order: r.ord, at: p.completed_at, score: p.best_score }; }
    if (!p && !firstOpen) firstOpen = { ...les, level: r.level, unit: r.unit, unit_title: r.unit_title };
  }
  for (const L of levels) {
    L.pct = L.total ? Math.round(L.done / L.total * 100) : 0;
    for (const U of L.units) U.pct = U.total ? Math.round(U.done / U.total * 100) : 0;
    // Completing every lesson is not mastery: the level counts as "passed" only after a final level exam (not built yet).
    const lr = db.prepare('SELECT overall, code, at FROM level_results WHERE user_id=? AND lang=? AND level=? AND passed=1 ORDER BY at DESC LIMIT 1').get(uid, lang, L.level);
    L.passed = !!lr; L.certificate = lr ? { code: lr.code, overall: lr.overall, at: lr.at } : null;
    L.status = lr ? 'passed' : L.done === L.total && L.total ? 'lessons_done_exam_pending' : L.done ? 'in_progress' : 'not_started';
  }
  const total = rows.length, done = Object.keys(prog).filter(id => rows.some(r => r.id === id)).length;
  // continue point: a lesson with saved in-progress state wins (most recent), otherwise the first lesson not completed
  const resume = db.prepare('SELECT s.lesson_id, s.updated_at FROM lesson_state s JOIN lessons l ON l.id=s.lesson_id WHERE s.user_id=? AND l.lang=? ORDER BY s.updated_at DESC LIMIT 1').get(uid, lang);
  const resumeLesson = resume ? rows.find(r => r.id === resume.lesson_id) : null;
  const next = resumeLesson ? { id: resumeLesson.id, title: resumeLesson.title, level: resumeLesson.level, unit: resumeLesson.unit, order: resumeLesson.ord, resumed: true } : firstOpen ? { id: firstOpen.id, title: firstOpen.title, level: firstOpen.level, unit: firstOpen.unit, order: firstOpen.order, resumed: false } : null;
  const cur = firstOpen || (rows.length ? { level: levels[levels.length - 1].level, unit: null, order: null } : null);
  const curLevel = levels.find(l => l.level === (cur && cur.level));
  const words = db.prepare('SELECT COUNT(*) c, COALESCE(SUM(CASE WHEN interval_days>=? THEN 1 ELSE 0 END),0) m FROM vocab WHERE user_id=? AND lang=?').get(MASTERED_DAYS, uid, lang);
  const doneLessons = rows.filter(r => prog[r.id]);
  const grammarTotal = rows.filter(r => JSON.parse(r.data).grammar).length;
  const grammarStudied = doneLessons.filter(r => JSON.parse(r.data).grammar).length;
  const exams = [
    ...db.prepare('SELECT a.score, a.at, a.lesson_id, l.title FROM attempts a JOIN lessons l ON l.id=a.lesson_id WHERE a.user_id=? AND l.lang=? ORDER BY a.at DESC LIMIT 100').all(uid, lang).map(a => ({ kind: 'lesson_quiz', title: a.title, score: a.score, passed: a.score >= PASS_MARK, at: a.at })),
    ...db.prepare('SELECT level, passed, overall, at FROM level_results WHERE user_id=? AND lang=? ORDER BY at DESC LIMIT 20').all(uid, lang).map(r => ({ kind: 'level_exam', title: 'Final exam ' + r.level, level: r.level, score: r.overall, passed: !!r.passed, at: r.at })),
    ...db.prepare('SELECT level, detail, at FROM placements WHERE user_id=? AND lang=? ORDER BY at DESC LIMIT 20').all(uid, lang).map(p => ({ kind: 'placement', title: 'Placement test', level: p.level, at: p.at })),
  ].sort((a, b) => b.at - a.at);
  const pl = db.prepare('SELECT detail FROM placements WHERE user_id=? AND lang=? ORDER BY id DESC LIMIT 1').get(uid, lang);
  let skills = null;
  if (pl) { const d = JSON.parse(pl.detail); skills = Object.entries(d.skills || {}).map(([k, v]) => ({ skill: k, pct: v.total ? Math.round(v.right / v.total * 100) : null, source: 'placement test' })).sort((a, b) => b.pct - a.pct); }
  const time = db.prepare('SELECT COALESCE(SUM(seconds),0) s FROM activity WHERE user_id=? AND lang=?').get(uid, lang).s;
  const timeToday = db.prepare('SELECT COALESCE(SUM(seconds),0) s FROM activity WHERE user_id=? AND lang=? AND day=?').get(uid, lang, dayStr()).s;
  return {
    lang,
    current: cur && { level: cur.level, unit: cur.unit, unitTitle: firstOpen?.unit_title ?? null, lessonId: firstOpen?.id ?? null, lessonOrder: firstOpen?.order ?? null, lessonTitle: firstOpen?.title ?? null, levelPct: curLevel ? curLevel.pct : 0, lessonsLeftInLevel: curLevel ? curLevel.total - curLevel.done : 0 },
    lastCompleted: lastDone, continue: next,
    totals: { lessons: total, done, remaining: total - done, pct: total ? Math.round(done / total * 100) : 0 },
    levels,
    words: { learned: words.c, mastered: words.m, masteredRule: `review interval of ${MASTERED_DAYS}+ days` },
    grammar: { studied: grammarStudied, total: grammarTotal, notStudied: grammarTotal - grammarStudied, note: 'Counts the grammar note of each completed lesson. A standalone grammar section is not built yet.' },
    exams,
    skills: (() => { const ex = db.prepare('SELECT skills, level, at FROM level_results WHERE user_id=? AND lang=? ORDER BY at DESC LIMIT 1').get(uid, lang); const fromExam = ex ? JSON.parse(ex.skills) : null; return { available: skills, examSkills: fromExam && { level: ex.level, at: ex.at, scores: fromExam }, notAssessed: fromExam ? [] : ['speaking', 'writing'], note: fromExam ? 'Skill bars come from the placement test. The latest final exam scores (including AI-graded writing and speaking) are in examSkills.' : 'Skill levels come only from the placement test (grammar, vocab, reading, listening). Speaking and writing are assessed only in a final level exam (AI-graded).' }; })(),
    time: { totalSeconds: time, todaySeconds: timeToday, note: 'Active study time since time tracking was added.' },
    levelHistory: db.prepare('SELECT level, passed, overall, skills, code, at FROM level_results WHERE user_id=? AND lang=? ORDER BY at DESC').all(uid, lang).map(r => ({ ...r, passed: !!r.passed, skills: JSON.parse(r.skills) })), levelExamNote: 'A level counts as passed only after its final exam: every skill at 60% or more and 70% overall. Writing and speaking are AI-graded.',
  };
}
