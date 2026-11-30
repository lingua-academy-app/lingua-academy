// Gamification: daily challenges, badges (computed from real data), friends by invite code, leaderboards (7-day XP).
import crypto from 'node:crypto';
import { LANGS } from './langs.mjs';
export const BADGES = [
  { id: 'streak3', t: 'Streak 3 days', ar: 'سلسلة ٣ أيام', kind: 'streak', n: 3 }, { id: 'streak7', t: 'Streak 7 days', ar: 'سلسلة ٧ أيام', kind: 'streak', n: 7 }, { id: 'streak30', t: 'Streak 30 days', ar: 'سلسلة ٣٠ يوما', kind: 'streak', n: 30 },
  { id: 'lessons1', t: 'First lesson', ar: 'أول درس', kind: 'lessons', n: 1 }, { id: 'lessons10', t: '10 lessons', ar: '١٠ دروس', kind: 'lessons', n: 10 }, { id: 'lessons50', t: '50 lessons', ar: '٥٠ درسا', kind: 'lessons', n: 50 },
  { id: 'perfect1', t: 'Perfect lesson (100%)', ar: 'درس كامل ١٠٠٪', kind: 'perfect', n: 1 },
  { id: 'stories1', t: 'First story', ar: 'أول قصة', kind: 'stories', n: 1 }, { id: 'stories10', t: '10 stories', ar: '١٠ قصص', kind: 'stories', n: 10 },
  { id: 'words50', t: '50 words learned', ar: '٥٠ كلمة', kind: 'words', n: 50 }, { id: 'words200', t: '200 words learned', ar: '٢٠٠ كلمة', kind: 'words', n: 200 },
  { id: 'level1', t: 'Passed a level exam', ar: 'نجحت في اختبار مستوى', kind: 'levels', n: 1 }, { id: 'level3', t: 'Passed 3 level exams', ar: '٣ اختبارات مستوى', kind: 'levels', n: 3 },
  { id: 'xp500', t: '500 XP', ar: '٥٠٠ نقطة', kind: 'xp', n: 500 }, { id: 'xp5000', t: '5000 XP', ar: '٥٠٠٠ نقطة', kind: 'xp', n: 5000 },
];
export const CHALLENGES = [
  { key: 'xp30', t: 'Earn 30 XP today', ar: 'اكسب ٣٠ نقطة اليوم', metric: 'xp', target: 30 }, { key: 'xp60', t: 'Earn 60 XP today', ar: 'اكسب ٦٠ نقطة اليوم', metric: 'xp', target: 60 },
  { key: 'lesson1', t: 'Finish 1 lesson today', ar: 'أنهِ درسا واحدا اليوم', metric: 'lessons', target: 1 }, { key: 'lesson2', t: 'Finish 2 lessons today', ar: 'أنهِ درسين اليوم', metric: 'lessons', target: 2 },
  { key: 'story1', t: 'Read 1 story today', ar: 'اقرأ قصة اليوم', metric: 'stories', target: 1 },
  { key: 'chat3', t: 'Send 3 messages to the AI teacher', ar: 'ارسل ٣ رسائل للمدرس الذكي', metric: 'chat', target: 3 },
  { key: 'words10', t: 'Review 10 words today', ar: 'راجع ١٠ كلمات اليوم', metric: 'reviews', target: 10 },
];
export const CHALLENGE_BONUS_XP = 10;
export function pickChallenges(day) { // 3 per day, deterministic for everyone, always includes one XP challenge
  const h = [...day].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); const xp = CHALLENGES.filter(c => c.metric === 'xp'); const rest = CHALLENGES.filter(c => c.metric !== 'xp');
  const out = [xp[h % xp.length]]; let i = h; while (out.length < 3) { i = (i * 1103515245 + 12345) >>> 0; const c = rest[i % rest.length]; if (!out.includes(c)) out.push(c); } return out;
}
// start of the current day in the app's timezone, found by stepping back until dayStr changes (handles DST)
function dayStart(dayStr) { const d = dayStr(); let t = Date.now(); while (dayStr(t - 60000) === d) t -= 60000; return t; }
const weekStartDay = (dayStr) => dayStr(Date.now() - 6 * 86400000);
export function mountSocial(c) {
  const { R, db, authUser, body, json, HttpErr, addXp, dayStr, stats } = c;
  db.exec(`CREATE TABLE IF NOT EXISTS invite_codes(user_id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL);
  CREATE TABLE IF NOT EXISTS friends(user_id INTEGER NOT NULL, friend_id INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(user_id, friend_id));
  CREATE TABLE IF NOT EXISTS social_settings(user_id INTEGER PRIMARY KEY, nickname TEXT, global_opt_in INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS challenge_claims(user_id INTEGER NOT NULL, day TEXT NOT NULL, key TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(user_id, day, key));
  CREATE TABLE IF NOT EXISTS review_log(user_id INTEGER NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(user_id, day));`);
  const real = u => { if (u.role === 'guest') throw new HttpErr(403, 'Create a free account to use friends and leaderboards. / أنشئ حسابا مجانيا لاستخدام الأصدقاء والمتصدرين.'); };
  const code = uid => { let r = db.prepare('SELECT code FROM invite_codes WHERE user_id=?').get(uid); if (r) return r.code; for (;;) { const cd = crypto.randomBytes(4).toString('hex').toUpperCase(); try { db.prepare('INSERT INTO invite_codes(user_id,code) VALUES(?,?)').run(uid, cd); return cd; } catch { } } };
  const setting = uid => db.prepare('SELECT nickname, global_opt_in FROM social_settings WHERE user_id=?').get(uid) || { nickname: null, global_opt_in: 0 };
  const shownName = (uid, name) => { const s = setting(uid); return (s.nickname || String(name || 'Learner').split(/\s+/)[0]).slice(0, 20); }; // first name only unless a nickname is set
  const weekXp = uid => db.prepare('SELECT COALESCE(SUM(amount),0) s FROM xp_log WHERE user_id=? AND day>=?').get(uid, weekStartDay(dayStr)).s;
  const metrics = uid => {
    const d = dayStr(), from = dayStart(dayStr);
    return { xp: db.prepare('SELECT COALESCE(SUM(amount),0) s FROM xp_log WHERE user_id=? AND day=?').get(uid, d).s,
      lessons: db.prepare('SELECT COUNT(DISTINCT lesson_id) c FROM attempts WHERE user_id=? AND score>=70 AND at>=?').get(uid, from).c,
      stories: db.prepare('SELECT COUNT(*) c FROM story_progress WHERE user_id=? AND at>=?').get(uid, from).c,
      chat: db.prepare("SELECT COUNT(*) c FROM chat_messages WHERE user_id=? AND role='user' AND at>=?").get(uid, from).c,
      reviews: db.prepare('SELECT COALESCE(n,0) n FROM review_log WHERE user_id=? AND day=?').get(uid, d)?.n || 0 };
  };
  const earned = (uid, lang = 'en') => {
    const st = stats(uid, lang);
    const v = { streak: st.streak, xp: st.xp, lessons: db.prepare('SELECT COUNT(*) c FROM progress p JOIN lessons l ON l.id=p.lesson_id WHERE p.user_id=? AND l.lang=?').get(uid, lang).c, perfect: db.prepare('SELECT COUNT(*) c FROM progress p JOIN lessons l ON l.id=p.lesson_id WHERE p.user_id=? AND l.lang=? AND p.best_score=100').get(uid, lang).c,
      stories: db.prepare("SELECT COUNT(*) c FROM story_progress WHERE user_id=? AND best_score>=60 AND story_id LIKE ?").get(uid, lang + '-%').c, words: db.prepare('SELECT COUNT(*) c FROM vocab WHERE user_id=? AND lang=?').get(uid, lang).c, levels: db.prepare('SELECT COUNT(DISTINCT lang||level) c FROM level_results WHERE user_id=? AND lang=? AND passed=1').get(uid, lang).c };
    return BADGES.map(b => ({ id: b.id, title: b.t, title_ar: b.ar, target: b.n, value: Math.min(v[b.kind], b.n), earned: v[b.kind] >= b.n }));
  };
  R('GET', '/api/badges', async (req, res, q) => { const u = authUser(req); let lg = q.get('lang'); if (!LANGS.includes(lg)) { try { lg = JSON.parse(u.settings).learning; } catch { } } if (!LANGS.includes(lg)) lg = 'en'; const b = earned(u.id, lg); json(res, 200, { badges: b, earned: b.filter(x => x.earned).length, total: b.length }); });
  R('GET', '/api/challenges', async (req, res) => {
    const u = authUser(req); const d = dayStr(), m = metrics(u.id); const claimed = new Set(db.prepare('SELECT key FROM challenge_claims WHERE user_id=? AND day=?').all(u.id, d).map(r => r.key));
    json(res, 200, { day: d, bonusXp: CHALLENGE_BONUS_XP, challenges: pickChallenges(d).map(c => ({ key: c.key, title: c.t, title_ar: c.ar, target: c.target, value: Math.min(m[c.metric], c.target), done: m[c.metric] >= c.target, claimed: claimed.has(c.key) })) });
  });
  R('POST', '/api/challenges/:key/claim', async (req, res, q, p) => {
    const u = authUser(req); const d = dayStr(); const ch = pickChallenges(d).find(c => c.key === p.key); if (!ch) throw new HttpErr(404, 'Not a challenge today');
    if (metrics(u.id)[ch.metric] < ch.target) throw new HttpErr(409, 'Challenge not finished yet');
    const r = db.prepare('INSERT OR IGNORE INTO challenge_claims(user_id,day,key,at) VALUES(?,?,?,?)').run(u.id, d, ch.key, Date.now()); if (!r.changes) throw new HttpErr(409, 'Already claimed');
    addXp(u.id, CHALLENGE_BONUS_XP, 'challenge'); json(res, 200, { xp: CHALLENGE_BONUS_XP });
  });
  R('GET', '/api/social/me', async (req, res) => { const u = authUser(req); real(u); const s = setting(u.id); json(res, 200, { code: code(u.id), nickname: s.nickname, globalOptIn: !!s.global_opt_in, shownAs: shownName(u.id, u.name), note: 'Friends see your first name (or nickname), weekly XP and streak. The global board is off until you turn it on.' }); });
  R('PUT', '/api/social/settings', async (req, res) => { const u = authUser(req); real(u); const b = await body(req); const nick = b.nickname == null ? null : String(b.nickname).trim().slice(0, 20) || null;
    if (nick && !/^[\p{L}\p{N} ._-]+$/u.test(nick)) throw new HttpErr(400, 'Nickname: letters, numbers, space . _ - only');
    db.prepare('INSERT INTO social_settings(user_id,nickname,global_opt_in) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET nickname=excluded.nickname, global_opt_in=excluded.global_opt_in').run(u.id, nick, b.globalOptIn ? 1 : 0); json(res, 200, { ok: true }); });
  R('POST', '/api/social/friends', async (req, res) => {
    const u = authUser(req); real(u); if (c.limited && c.limited('friend' + u.id, 10, 3600e3)) throw new HttpErr(429, 'Too many tries. Try later.'); const b = await body(req);
    const row = db.prepare('SELECT user_id FROM invite_codes WHERE code=?').get(String(b.code || '').trim().toUpperCase()); if (!row) throw new HttpErr(404, 'Invite code not found');
    if (row.user_id === u.id) throw new HttpErr(400, 'That is your own code');
    const t = Date.now(); db.prepare('INSERT OR IGNORE INTO friends(user_id,friend_id,at) VALUES(?,?,?)').run(u.id, row.user_id, t); db.prepare('INSERT OR IGNORE INTO friends(user_id,friend_id,at) VALUES(?,?,?)').run(row.user_id, u.id, t);
    json(res, 200, { ok: true }); // sharing a code is the consent: the friendship is mutual and either side can remove it
  });
  R('DELETE', '/api/social/friends/:id', async (req, res, q, p) => { const u = authUser(req); real(u); const id = +p.id; db.prepare('DELETE FROM friends WHERE (user_id=? AND friend_id=?) OR (user_id=? AND friend_id=?)').run(u.id, id, id, u.id); json(res, 200, { ok: true }); });
  R('GET', '/api/leaderboard', async (req, res, q) => {
    const u = authUser(req); real(u); const scope = q.get('scope') === 'global' ? 'global' : 'friends';
    let ids; if (scope === 'friends') ids = [u.id, ...db.prepare('SELECT friend_id FROM friends WHERE user_id=?').all(u.id).map(r => r.friend_id)];
    else ids = db.prepare('SELECT user_id FROM social_settings WHERE global_opt_in=1').all().map(r => r.user_id).filter(id => id !== u.id).concat(setting(u.id).global_opt_in ? [u.id] : []);
    const rows = ids.map(id => { const usr = db.prepare('SELECT id,name FROM users WHERE id=?').get(id); return usr && { id, me: id === u.id, name: shownName(id, usr.name), weekXp: weekXp(id), streak: stats(id, JSON.parse(db.prepare('SELECT settings FROM users WHERE id=?').get(id)?.settings || '{}').learning || 'en').streak }; }).filter(Boolean).sort((a, b) => b.weekXp - a.weekXp || a.name.localeCompare(b.name)).slice(0, 50).map((r, i) => ({ rank: i + 1, ...r, id: r.me ? r.id : undefined }));
    json(res, 200, { scope, window: 'last 7 days', optedIn: !!setting(u.id).global_opt_in, rows });
  });
  R('GET', '/api/social/friends', async (req, res) => { const u = authUser(req); real(u); json(res, 200, { friends: db.prepare('SELECT f.friend_id id, u.name FROM friends f JOIN users u ON u.id=f.friend_id WHERE f.user_id=?').all(u.id).map(r => ({ id: r.id, name: shownName(r.id, r.name), weekXp: weekXp(r.id), streak: stats(r.id, 'en').streak })) }); });
}
