// Owner dashboard backend. Same database as the learner app, separate owner accounts and sessions.
// Mounted from server.mjs with mountOwner(ctx). Every route here is owner-only (opaque session token, idle timeout).
import crypto from 'node:crypto';
import { buildWorkbook } from './xlsx.mjs';
import { LANGS } from './langs.mjs';

const LV = ['A1', 'A2', 'B1', 'B2', 'C1'], CAP = { en: 5, de: 4, ja: 3 }, DAY = 86400e3;
const SKILLS = ['grammar_vocab', 'reading', 'listening', 'writing', 'speaking'];
const IDX = "CASE level WHEN 'A1' THEN 1 WHEN 'A2' THEN 2 WHEN 'B1' THEN 3 WHEN 'B2' THEN 4 WHEN 'C1' THEN 5 END";
const TZ = 'Africa/Cairo';
const tzOff = ts => { const s = new Date(ts).toLocaleString('sv-SE', { timeZone: TZ }); return Date.parse(s.replace(' ', 'T') + 'Z') - Math.floor(ts / 1000) * 1000; };
const dayOf = (t = Date.now()) => new Date(t).toLocaleDateString('en-CA', { timeZone: TZ });
const cairoStart = day => { const z = Date.parse(day + 'T00:00:00Z'); let t = z - tzOff(z); t = z - tzOff(t); return t; };
const fmt = t => t ? new Date(t).toLocaleString('sv-SE', { timeZone: TZ }) : '';
const hashPw = pw => { const salt = crypto.randomBytes(16); return 'scrypt$' + salt.toString('hex') + '$' + crypto.scryptSync(pw, salt, 64).toString('hex'); };
const checkPw = (pw, h) => { try { const [, s, k] = String(h).split('$'); return crypto.timingSafeEqual(crypto.scryptSync(pw, Buffer.from(s, 'hex'), 64), Buffer.from(k, 'hex')); } catch { return false; } };
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function initOwnerSchema(db) {
  for (const a of ['ALTER TABLE users ADD COLUMN registered_at INTEGER', "ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active'", 'ALTER TABLE users ADD COLUMN last_login_at INTEGER', 'ALTER TABLE users ADD COLUMN admin_note TEXT']) { try { db.exec(a); } catch { } }
  db.exec(`CREATE TABLE IF NOT EXISTS owners(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, pw_hash TEXT NOT NULL, created_at INTEGER NOT NULL, last_login_at INTEGER);
CREATE TABLE IF NOT EXISTS owner_sessions(token_hash TEXT PRIMARY KEY, owner_id INTEGER NOT NULL, created_at INTEGER NOT NULL, last_seen INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS audit_log(id INTEGER PRIMARY KEY, at INTEGER NOT NULL, owner_id INTEGER, actor TEXT NOT NULL, action TEXT NOT NULL, user_id INTEGER, detail TEXT);
CREATE INDEX IF NOT EXISTS idx_audit_at ON audit_log(at);
CREATE TABLE IF NOT EXISTS owner_notifs(id INTEGER PRIMARY KEY, at INTEGER NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT, user_id INTEGER, read INTEGER NOT NULL DEFAULT 0, dedupe TEXT UNIQUE);
CREATE INDEX IF NOT EXISTS idx_notif_read ON owner_notifs(read, at);
CREATE INDEX IF NOT EXISTS idx_users_reg ON users(registered_at);
CREATE INDEX IF NOT EXISTS idx_lr_user ON level_results(user_id, lang);
CREATE INDEX IF NOT EXISTS idx_pl_user ON placements(user_id, lang);
CREATE INDEX IF NOT EXISTS idx_prog_user ON progress(user_id);
CREATE INDEX IF NOT EXISTS idx_xp_user_at ON xp_log(user_id, at);
CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);`);
}
// Create or reset an owner account (used by tools/create-owner.mjs and the optional env bootstrap).
export function createOwner(db, email, password) {
  email = String(email || '').trim().toLowerCase(); if (!EMAIL_RE.test(email)) throw new Error('Invalid email'); if (String(password || '').length < 10) throw new Error('Password must be at least 10 characters');
  const h = hashPw(String(password)); const ex = db.prepare('SELECT id FROM owners WHERE email=?').get(email);
  if (ex) { db.prepare('UPDATE owners SET pw_hash=? WHERE id=?').run(h, ex.id); db.prepare('DELETE FROM owner_sessions WHERE owner_id=?').run(ex.id); return { id: ex.id, created: false }; }
  return { id: db.prepare('INSERT INTO owners(email,pw_hash,created_at) VALUES(?,?,?)').run(email, h, Date.now()).lastInsertRowid, created: true };
}

export function mountOwner(ctx) {
  const { db, R, json, body, HttpErr, limited, env, buildPage } = ctx;
  initOwnerSchema(db);
  const metaGet = k => db.prepare('SELECT v FROM meta WHERE k=?').get(k)?.v;
  const metaSet = (k, v) => db.prepare('INSERT INTO meta(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, String(v));
  if (env.OWNER_BOOTSTRAP_EMAIL && env.OWNER_BOOTSTRAP_PASSWORD && !db.prepare('SELECT 1 FROM owners LIMIT 1').get()) { try { createOwner(db, env.OWNER_BOOTSTRAP_EMAIL, env.OWNER_BOOTSTRAP_PASSWORD); console.log('[owner] first owner account created from environment'); } catch (e) { console.error('[owner] bootstrap failed:', e.message); } }

  // ---------- settings, audit, notifications, realtime ----------
  const settings = () => { let s = {}; try { s = JSON.parse(metaGet('owner_settings') || '{}'); } catch { } return { idleMinutes: Math.min(240, Math.max(5, +s.idleMinutes || 30)), soundDefault: !!s.soundDefault, defaultLang: s.defaultLang === 'en' ? 'en' : 'ar', inactiveDays: Math.min(90, Math.max(1, +s.inactiveDays || 7)) }; };
  const audit = (owner, action, userId, detail) => { db.prepare('INSERT INTO audit_log(at,owner_id,actor,action,user_id,detail) VALUES(?,?,?,?,?,?)').run(Date.now(), owner?.id ?? null, owner ? owner.email : 'system', action, userId ?? null, detail == null ? null : JSON.stringify(detail)); };
  const clients = new Set();
  const emit = (ev, data) => { const m = `event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`; for (const c of clients) { try { c.write(m); } catch { clients.delete(c); } } };
  const unread = () => db.prepare('SELECT COUNT(*) c FROM owner_notifs WHERE read=0').get().c;
  // Readable Arabic text for events from external apps (stored raw as "[App] title" + "user: x" + JSON details).
  const EXT_AR = { 'app opened': 'تم فتح التطبيق', 'opened a lesson': 'تم فتح درس', 'lesson complete': 'تم إكمال درس', 'lesson completed': 'تم إكمال درس', 'new signup': 'تسجيل حساب جديد', 'signup': 'تسجيل حساب جديد', 'login': 'تسجيل دخول', 'control_probe': 'رسالة اختبار اتصال' };
  const EXT_KEY = { lesson: 'الدرس', note: 'ملاحظة', probe: 'رمز الاختبار', score: 'النتيجة', level: 'المستوى', device: 'الجهاز' };
  function prettyExt(n) {
    if (!n || !String(n.kind || '').startsWith('ext_')) return n;
    const m = /^\[([^\]]+)\]\s*(.*)$/s.exec(n.title || ''); const app = m ? m[1] : '', raw = m ? m[2] : n.title || ''; const kind = n.kind.slice(4);
    const um = /^user: (.*)$/m.exec(n.body || ''); const rest = String(n.body || '').replace(/^user: .*\n?/m, '').trim();
    let obj = null; try { const j = JSON.parse(rest); if (j && typeof j === 'object' && !Array.isArray(j)) obj = j; } catch { }
    const lesson = obj && obj.lesson ? String(obj.lesson) : '';
    let ar = EXT_AR[raw.trim().toLowerCase()] || EXT_AR[kind]; if (ar && lesson && /درس$/.test(ar)) ar += ' ' + lesson;
    const title = ar || raw; const who = um ? um[1].trim() : obj && obj.device ? 'جهاز ' + obj.device : '';
    const lines = []; if (who) lines.push('المتعلم: ' + who);
    if (obj) { for (const [k, v] of Object.entries(obj)) { if (k === 'device' || (k === 'lesson' && ar && lesson)) continue; lines.push((EXT_KEY[k] || k) + ': ' + (typeof v === 'object' ? JSON.stringify(v) : v)); } } else if (rest) lines.push(rest);
    return { ...n, title: app ? `[${app}] ${title}` : title, body: lines.join('\n'), _title: title, _who: who, _detail: lines.filter(l => !l.startsWith('المتعلم: ')).join(' · ') };
  }
  function notify(kind, title, bodyText, userId, dedupe, { silent = false, read = 0, at = Date.now() } = {}) {
    const r = db.prepare('INSERT OR IGNORE INTO owner_notifs(at,kind,title,body,user_id,read,dedupe) VALUES(?,?,?,?,?,?,?)').run(at, kind, title, bodyText || '', userId ?? null, read, dedupe || null);
    if (!r.changes) return null; const n = { id: +r.lastInsertRowid, at, kind, title, body: bodyText || '', userId: userId ?? null, read: !!read };
    if (!silent) emit('notif', { notif: prettyExt(n), unread: unread() }); return n;
  }
  // New registered users: one notification per user id (unique key), covers guest upgrades and rows created by any other path.
  function scanSignups(initial = false) {
    const rows = db.prepare("SELECT u.id,u.name,u.email,COALESCE(u.registered_at,u.created_at) t FROM users u LEFT JOIN owner_notifs n ON n.dedupe='signup:'||u.id WHERE u.role!='guest' AND n.id IS NULL ORDER BY u.id LIMIT 500").all(); let made = 0;
    for (const u of rows) {
      const n = notify('signup', u.name || u.email, u.email, u.id, 'signup:' + u.id, { silent: initial, read: initial ? 1 : 0, at: u.t });
      if (n) { made++; if (!initial) { audit(null, 'user_registered', u.id, { email: u.email }); emit('signup', { id: u.id, name: u.name || '', email: u.email, at: u.t, notifId: n.id, unread: unread(), total: db.prepare("SELECT COUNT(*) c FROM users WHERE role!='guest'").get().c }); } }
    }
    if (!initial && made) { const recent = db.prepare("SELECT COUNT(*) c FROM users WHERE role!='guest' AND COALESCE(registered_at,created_at)>?").get(Date.now() - 600e3).c; if (recent >= 10) notify('unusual', 'Many sign-ups in 10 minutes', `${recent} new accounts in the last 10 minutes. Check the list for bots.`, null, 'burst:' + Math.floor(Date.now() / 3600e3)); }
    return made;
  }
  scanSignups(true);
  const scanTimer = setInterval(() => { try { scanSignups(); } catch (e) { console.error('owner scan', e.message); } }, 5000); scanTimer.unref?.();
  const keepAlive = setInterval(() => { for (const c of clients) { try { c.write(': ping\n\n'); } catch { clients.delete(c); } } }, 25000); keepAlive.unref?.();
  ctx.hooks.onSignup = () => setImmediate(() => { try { scanSignups(); } catch (e) { console.error(e.message); } });
  ctx.hooks.notify = (kind, title, text, dedupe) => notify(kind, title, text, null, dedupe);

  // ---------- external-app activity ingest (e.g. Living City) ----------
  // POST /api/owner/ingest, header x-ingest-key = INGEST_KEY (env, min 24 chars). Body: {app, user, kind, title, body, at, dedupe}.
  // Events land in the same owner notifications feed as the academy's own activity. dedupe makes retries safe (same app+dedupe = stored once).
  R('POST', '/api/owner/ingest', async (req, res) => {
    const key = String(env.INGEST_KEY || ''), got = String(req.headers['x-ingest-key'] || '');
    if (limited('ingest' + req.socket.remoteAddress, 1200, 3600e3)) throw new HttpErr(429, 'Too many requests');
    const a = Buffer.from(got), b2 = Buffer.from(key);
    if (key.length < 24 || a.length !== b2.length || !crypto.timingSafeEqual(a, b2)) throw new HttpErr(401, 'Unauthorized');
    const b = await body(req); const list = Array.isArray(b.events) ? b.events.slice(0, 100) : [b]; let stored = 0, duplicate = 0;
    const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
    for (const e of list) {
      const app = clean(e.app, 40), user = clean(e.user, 120), kind = clean(e.kind, 30).toLowerCase().replace(/[^a-z0-9_]/g, '_'), dedupe = clean(e.dedupe, 120);
      if (!app || !kind || !dedupe) throw new HttpErr(400, 'app, kind and dedupe are required');
      const t = Number.isFinite(+e.at) && +e.at > 0 ? +e.at : Date.parse(e.at); const at = Number.isFinite(t) && t > 0 && t <= Date.now() + 3600e3 ? t : Date.now();
      const title = clean(e.title, 160) || `${app}: ${user || kind}`;
      const n = notify('ext_' + kind, `[${app}] ${title}`, [user && 'user: ' + user, clean(e.body, 1000)].filter(Boolean).join('\n'), null, 'ext:' + app + ':' + dedupe, { at });
      if (n) stored++; else duplicate++;
    }
    json(res, 200, { ok: true, stored, duplicate });
  });

  // External apps (e.g. Living City): summary built from the events stored by POST /api/owner/ingest (owner_notifs rows with kind ext_*, title "[App] ...", body "user: ...").
  function externalSummary() {
    const rows = db.prepare("SELECT at,kind,title,body FROM owner_notifs WHERE kind LIKE 'ext\\_%' ESCAPE '\\' ORDER BY at ASC, id ASC").all();
    const apps = new Map(); const now = Date.now(), d7 = now - 7 * DAY, dayStart = cairoStart(dayOf(now));
    const get = a => { if (!apps.has(a)) apps.set(a, { app: a, users: new Map(), signups: 0, events: 0, recent: [] }); return apps.get(a); };
    get('Living City');
    for (const r of rows) {
      const m = /^\[([^\]]+)\]\s*(.*)$/s.exec(r.title || ''); const A = get(m ? m[1] : 'Other'); const title = m ? m[2] : r.title; const kind = r.kind.slice(4);
      const um = /^user: (.*)$/m.exec(r.body || ''); const rest0 = String(r.body || '').replace(/^user: .*\n?/m, '').trim();
      let device = '', rest = rest0; try { const j = JSON.parse(rest0); if (j && typeof j === 'object' && !Array.isArray(j)) { device = String(j.device || ''); rest = Object.entries(j).filter(([k]) => k !== 'device').map(([k, v]) => k + ': ' + (typeof v === 'object' ? JSON.stringify(v) : v)).join(' · '); } } catch { }
      const user = um ? um[1].trim() : device ? 'device ' + device : '';
      A.events++; if (kind === 'signup') A.signups++;
      if (user) { let u = A.users.get(user); if (!u) A.users.set(user, u = { user, events: 0, first: r.at, last: 0, lastKind: '', lastTitle: '', signedUp: 0 }); u.events++; u.first = Math.min(u.first, r.at); if (r.at >= u.last) { u.last = r.at; u.lastKind = kind; u.lastTitle = title; } if (kind === 'signup' && !u.signedUp) u.signedUp = r.at; }
      { const P = prettyExt({ kind: r.kind, title: r.title, body: r.body }); A.recent.push({ at: r.at, when: fmt(r.at), kind, title: P._title, user, body: P._detail }); }
    }
    return [...apps.values()].map(A => { const us = [...A.users.values()].sort((a, b) => b.last - a.last); return { app: A.app, accounts: us.length, signups: A.signups, events: A.events, activeToday: us.filter(u => u.last >= dayStart).length, active7: us.filter(u => u.last >= d7).length, learners: us.slice(0, 200).map(u => ({ ...u, firstWhen: fmt(u.first), lastWhen: fmt(u.last), signedUpWhen: u.signedUp ? fmt(u.signedUp) : '' })), recent: A.recent.slice(-60).reverse() }; });
  }
  // ---------- owner auth ----------
  function ownerAuth(req) {
    const t = (req.headers.authorization || '').replace(/^Bearer /, ''); if (!t) throw new HttpErr(401, 'Not signed in');
    const s = db.prepare('SELECT s.*, o.email FROM owner_sessions s JOIN owners o ON o.id=s.owner_id WHERE s.token_hash=?').get(sha(t)); if (!s) throw new HttpErr(401, 'Not signed in');
    const now = Date.now(); if (now - s.last_seen > settings().idleMinutes * 60e3 || now - s.created_at > 14 * DAY) { db.prepare('DELETE FROM owner_sessions WHERE token_hash=?').run(s.token_hash); throw new HttpErr(401, 'Session expired after inactivity. Sign in again.'); }
    if (now - s.last_seen > 15e3) db.prepare('UPDATE owner_sessions SET last_seen=? WHERE token_hash=?').run(now, s.token_hash);
    return { id: s.owner_id, email: s.email, tokenHash: s.token_hash };
  }
  const O = (m, p, h) => R(m, '/api/owner' + p, async (req, res, q, pr) => h(ownerAuth(req), req, res, q, pr));
  let extCache = { at: 0, v: null };
  O('GET', '/external', async (o, req, res) => { if (!extCache.v || Date.now() - extCache.at > 10000) extCache = { at: Date.now(), v: externalSummary() }; json(res, 200, { apps: extCache.v }); });
  const fails = new Map(); const failN = k => (fails.get(k) || []).filter(t => Date.now() - t < 900e3).length; const failAdd = k => fails.set(k, [...(fails.get(k) || []).filter(t => Date.now() - t < 900e3), Date.now()]);
  R('POST', '/api/owner/login', async (req, res) => {
    const b = await body(req); const email = String(b.email || '').trim().toLowerCase(), ip = req.socket.remoteAddress;
    if (failN('ip' + ip) >= 30 || failN(email) >= 8) throw new HttpErr(429, 'Too many attempts. Try again in 15 minutes.');
    const o = db.prepare('SELECT * FROM owners WHERE email=?').get(email); const ok = o ? checkPw(String(b.password || ''), o.pw_hash) : (checkPw('x', 'scrypt$00$00'), false);
    if (!ok) { failAdd('ip' + ip); failAdd(email); audit(null, 'login_failed', null, { email: email.slice(0, 80) }); const fails = db.prepare("SELECT COUNT(*) c FROM audit_log WHERE action='login_failed' AND at>?").get(Date.now() - 900e3).c; if (fails >= 5) notify('unusual', 'Repeated failed owner logins', `${fails} failed owner logins in 15 minutes.`, null, 'fails:' + Math.floor(Date.now() / 900e3)); throw new HttpErr(401, 'Wrong email or password'); }
    const tok = crypto.randomBytes(32).toString('base64url'); db.prepare('INSERT INTO owner_sessions(token_hash,owner_id,created_at,last_seen) VALUES(?,?,?,?)').run(sha(tok), o.id, Date.now(), Date.now()); db.prepare('DELETE FROM owner_sessions WHERE last_seen<?').run(Date.now() - 14 * DAY);
    db.prepare('UPDATE owners SET last_login_at=? WHERE id=?').run(Date.now(), o.id); audit({ id: o.id, email: o.email }, 'login', null, null);
    json(res, 200, { token: tok, owner: { id: o.id, email: o.email }, settings: settings() });
  });
  O('POST', '/logout', async (o, req, res) => { db.prepare('DELETE FROM owner_sessions WHERE token_hash=?').run(o.tokenHash); audit(o, 'logout', null, null); json(res, 200, { ok: true }); });
  O('GET', '/me', async (o, req, res) => json(res, 200, { owner: { id: o.id, email: o.email }, settings: settings(), unread: unread() }));
  O('POST', '/password', async (o, req, res) => {
    const b = await body(req); const row = db.prepare('SELECT * FROM owners WHERE id=?').get(o.id); if (limited('opw' + o.id, 5, 15 * 60e3)) throw new HttpErr(429, 'Too many attempts');
    if (!checkPw(String(b.current || ''), row.pw_hash)) throw new HttpErr(400, 'Current password is wrong'); const np = String(b.password || ''); if (np.length < 10) throw new HttpErr(400, 'New password must be at least 10 characters'); if (np === String(b.current)) throw new HttpErr(400, 'Choose a different password');
    db.prepare('UPDATE owners SET pw_hash=? WHERE id=?').run(hashPw(np), o.id); db.prepare('DELETE FROM owner_sessions WHERE owner_id=? AND token_hash!=?').run(o.id, o.tokenHash); audit(o, 'owner_password_changed', null, null); json(res, 200, { ok: true });
  });
  O('GET', '/settings', async (o, req, res) => json(res, 200, { settings: settings(), env: { emailAlerts: !!env.OWNER_REPORT_EMAIL && ctx.smtpOn(), webhook: /^https:\/\//.test(String(env.OWNER_WEBHOOK_URL || '')), publicUrl: env.PUBLIC_URL || '', realtime: 'SSE', clients: clients.size, lastBackup: metaGet('last_backup') || null }, owner: { email: o.email } }));
  O('PUT', '/settings', async (o, req, res) => {
    const b = await body(req); const old = settings(), nu = { ...old };
    if (b.idleMinutes != null) { const n = Math.round(+b.idleMinutes); if (!(n >= 5 && n <= 240)) throw new HttpErr(400, 'Idle timeout must be 5 to 240 minutes'); nu.idleMinutes = n; }
    if (b.inactiveDays != null) { const n = Math.round(+b.inactiveDays); if (!(n >= 1 && n <= 90)) throw new HttpErr(400, 'Inactive days must be 1 to 90'); nu.inactiveDays = n; }
    if (b.soundDefault != null) nu.soundDefault = !!b.soundDefault; if (b.defaultLang) nu.defaultLang = b.defaultLang === 'en' ? 'en' : 'ar';
    metaSet('owner_settings', JSON.stringify(nu)); audit(o, 'settings_changed', null, { old, new: nu }); json(res, 200, { settings: nu });
  });
  O('POST', '/backup', async (o, req, res) => { const r = ctx.backupNow(); metaSet('last_backup', Date.now()); audit(o, 'backup_created', null, { file: r.file.split(/[\\/]/).pop() }); json(res, 200, { ok: true, kept: r.kept }); });

  // realtime: one-time ticket, then Server-Sent Events (no reload needed)
  const tickets = new Map();
  O('POST', '/stream-ticket', async (o, req, res) => { const t = crypto.randomBytes(18).toString('base64url'); tickets.set(t, Date.now() + 60e3); for (const [k, v] of tickets) if (v < Date.now()) tickets.delete(k); json(res, 200, { ticket: t }); });
  R('GET', '/api/owner/stream', async (req, res, q) => {
    const t = q.get('ticket') || ''; const exp = tickets.get(t); tickets.delete(t); if (!exp || exp < Date.now()) throw new HttpErr(401, 'Bad ticket');
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store, no-transform', connection: 'keep-alive', 'x-accel-buffering': 'no' }); res.write(`retry: 3000\nevent: hello\ndata: ${JSON.stringify({ unread: unread() })}\n\n`);
    clients.add(res); req.on('close', () => clients.delete(res));
  });

  // ---------- users query (real database, SQL-side search, filters, sort, paging) ----------
  const IDXS = "CASE level WHEN 'A1' THEN 1 WHEN 'A2' THEN 2 WHEN 'B1' THEN 3 WHEN 'B2' THEN 4 WHEN 'C1' THEN 5 END";
  const onE = l => `(CASE WHEN COALESCE(pg.${l}_n,0)>0 OR pl.${l}_pl IS NOT NULL OR lr.${l}_any=1 OR ac.${l}_a=1 THEN 1 ELSE 0 END)`;
  const idxE = l => `(CASE WHEN lr.${l}_mp IS NOT NULL THEN MIN(lr.${l}_mp+1,${CAP[l]}) WHEN pl.${l}_pl IS NOT NULL THEN pl.${l}_pl WHEN ${onE(l)}=1 THEN 1 END)`;
  // Aggregates are computed once per table (not once per user), so list/search/summary stay fast with many users.
  const base = (uid = null) => { const U = uid ? +uid : 0, w = (c, pre = 'WHERE') => U ? `${pre} ${c}=${U}` : '';
    return `SELECT u.id,u.email,u.name,u.plan,u.status,u.role,u.admin_note, COALESCE(u.registered_at,u.created_at) reg, u.last_login_at,
 COALESCE(x.xp,0) xp, COALESCE(pg.n,0) lessons, COALESCE(lr.n,0) exams, lr.av avg_exam,
 MAX(COALESCE(x.mx,0), COALESCE(pg.mx,0), COALESCE(u.last_login_at,0), COALESCE(u.registered_at,u.created_at)) last_at,
 ${LANGS.map(l => `${idxE(l)} ${l}_idx, COALESCE(pg.${l}_n,0) ${l}_done, ${onE(l)} ${l}_on`).join(', ')}
 FROM users u
 LEFT JOIN (SELECT user_id, SUM(amount) xp, MAX(at) mx FROM xp_log ${w('user_id')} GROUP BY user_id) x ON x.user_id=u.id
 LEFT JOIN (SELECT p.user_id, COUNT(*) n, ${LANGS.map(l => `SUM(l.lang='${l}') ${l}_n`).join(', ')}, MAX(p.completed_at) mx FROM progress p JOIN lessons l ON l.id=p.lesson_id ${w('p.user_id')} GROUP BY p.user_id) pg ON pg.user_id=u.id
 LEFT JOIN (SELECT user_id, COUNT(*) n, AVG(overall) av, ${LANGS.map(l => `MAX(CASE WHEN lang='${l}' AND passed=1 THEN i END) ${l}_mp, MAX(lang='${l}') ${l}_any`).join(', ')} FROM (SELECT user_id,lang,passed,overall,${IDXS} i FROM level_results ${w('user_id')}) GROUP BY user_id) lr ON lr.user_id=u.id
 LEFT JOIN (SELECT user_id, ${LANGS.map(l => `MAX(CASE WHEN lang='${l}' THEN i END) ${l}_pl`).join(', ')} FROM (SELECT user_id,lang,${IDXS} i FROM placements WHERE id IN (SELECT MAX(id) FROM placements ${w('user_id')} GROUP BY user_id,lang)) GROUP BY user_id) pl ON pl.user_id=u.id
 LEFT JOIN (SELECT user_id, ${LANGS.map(l => `MAX(lang='${l}') ${l}_a`).join(', ')} FROM activity ${w('user_id')} GROUP BY user_id) ac ON ac.user_id=u.id
 WHERE u.role!='guest'${U ? ' AND u.id=' + U : ''}`; };
  const BASE = base();
  const totals = () => Object.fromEntries(LANGS.map(l => [l, db.prepare('SELECT COUNT(*) c FROM lessons WHERE lang=? AND published=1').get(l).c]));
  function where(q, p) {
    const w = []; const now = Date.now(), today = dayOf(now);
    const s = (q.get('q') || '').trim().toLowerCase();
    if (s) {
      const parts = []; parts.push('LOWER(email) LIKE ?'); p.push('%' + s + '%'); parts.push('LOWER(name) LIKE ?'); p.push('%' + s + '%');
      if (/^#?\d+$/.test(s)) { parts.push('id=?'); p.push(+s.replace('#', '')); }
      if (/^(a1|a2|b1|b2|c1)$/.test(s)) { const i = LV.indexOf(s.toUpperCase()) + 1; parts.push(LANGS.map(l => l + '_idx=?').join(' OR ')); LANGS.forEach(() => p.push(i)); }
      if (/^(en|english|الانجليزية|الإنجليزية|انجليزي)$/.test(s)) parts.push('en_on=1'); if (/^(de|german|deutsch|الالمانية|الألمانية|المانى|ألماني)$/.test(s)) parts.push('de_on=1'); if (/^(ja|japanese|japan|nihongo|اليابانية|ياباني|يابانى|日本語)$/.test(s)) parts.push('ja_on=1');
      if (/^\d{4}-\d{2}(-\d{2})?$/.test(s)) { const a = cairoStart(s.length === 7 ? s + '-01' : s); const nx = s.length === 7 ? (() => { const [y, m] = s.split('-').map(Number); return cairoStart(`${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01`); })() : a + DAY; parts.push('(reg>=? AND reg<?)'); p.push(a, nx); }
      w.push('(' + parts.join(' OR ') + ')');
    }
    const lang = q.get('lang'); if (LANGS.includes(lang)) w.push(lang + '_on=1'); else if (lang === 'both') w.push('(' + LANGS.map(l => l + '_on').join('+') + ')>=2');
    const lv = (q.get('level') || '').toUpperCase(); if (LV.includes(lv)) { const i = LV.indexOf(lv) + 1; if (LANGS.includes(lang)) { w.push(lang + '_idx=?'); p.push(i); } else { w.push('(' + LANGS.map(l => l + '_idx=?').join(' OR ') + ')'); LANGS.forEach(() => p.push(i)); } }
    const st = q.get('status'); if (['active', 'suspended', 'archived'].includes(st)) { w.push('status=?'); p.push(st); }
    const pn = q.get('plan'); if (pn === 'free') w.push("plan='free'"); else if (pn === 'paid') w.push("plan!='free'");
    const f = q.get('filter');
    if (f === 'today') { w.push('reg>=?'); p.push(cairoStart(today)); } else if (f === 'week') { w.push('reg>=?'); p.push(cairoStart(dayOf(now - 6 * DAY))); } else if (f === 'month') { w.push('reg>=?'); p.push(cairoStart(today.slice(0, 8) + '01')); }
    const inact = settings().inactiveDays * DAY; if (f === 'active') { w.push('last_at>=?'); p.push(now - inact); } else if (f === 'inactive') { w.push('last_at<?'); p.push(now - inact); }
    if (/^\d{4}-\d{2}-\d{2}$/.test(q.get('from') || '')) { w.push('reg>=?'); p.push(cairoStart(q.get('from'))); }
    if (/^\d{4}-\d{2}-\d{2}$/.test(q.get('to') || '')) { w.push('reg<?'); p.push(cairoStart(q.get('to')) + DAY); }
    return w.length ? ' WHERE ' + w.join(' AND ') : '';
  }
  const SORT = { newest: 'reg DESC,id DESC', oldest: 'reg ASC,id ASC', xp_desc: 'xp DESC,id DESC', xp_asc: 'xp ASC,id ASC', progress: '(' + LANGS.map(l => l + '_done').join('+') + ') DESC,id DESC', activity: 'last_at DESC,id DESC', name: 'LOWER(name) ASC,id ASC', email: 'LOWER(email) ASC,id ASC' };
  function query(q, { page = 1, size = 25, all = false } = {}) {
    const p = []; const wh = where(q, p); const ord = SORT[q.get('sort')] || SORT.newest;
    const total = db.prepare(`SELECT COUNT(*) c FROM (${BASE})${wh}`).get(...p).c;
    const rows = db.prepare(`SELECT * FROM (${BASE})${wh} ORDER BY ${ord} ${all ? 'LIMIT 50000' : 'LIMIT ? OFFSET ?'}`).all(...p, ...(all ? [] : [size, (page - 1) * size]));
    return { total, rows };
  }
  const levelName = i => i ? LV[i - 1] : null;
  const current = (uid, lang, idx) => { // first not-completed lesson of the learner's current level
    if (!idx) return null; const lv = LV[idx - 1];
    const r = db.prepare('SELECT unit,unit_title,title,id FROM lessons WHERE lang=? AND level=? AND published=1 AND id NOT IN (SELECT lesson_id FROM progress WHERE user_id=?) ORDER BY unit,ord LIMIT 1').get(lang, lv, uid);
    const tot = db.prepare('SELECT COUNT(*) c FROM lessons WHERE lang=? AND level=? AND published=1').get(lang, lv).c; const dn = db.prepare('SELECT COUNT(*) c FROM progress p JOIN lessons l ON l.id=p.lesson_id WHERE p.user_id=? AND l.lang=? AND l.level=?').get(uid, lang, lv).c;
    return r ? { unit: r.unit, unitTitle: r.unit_title || '', lesson: r.title, lessonId: r.id, levelDone: dn, levelTotal: tot } : { unit: null, lesson: null, levelComplete: true, levelDone: dn, levelTotal: tot };
  };
  function shape(r, T, withCur = true) {
    const langs = LANGS.filter(l => r[l + '_on']); const o = { id: r.id, name: r.name || '', email: r.email, plan: r.plan, status: r.status || 'active', isLearnerAdmin: r.role === 'admin', registeredAt: r.reg, registered: fmt(r.reg), lastActiveAt: r.last_at, lastActive: fmt(r.last_at), lastLoginAt: r.last_login_at || null, languages: langs, xp: r.xp, lessons: r.lessons, exams: r.exams, avgExam: r.avg_exam == null ? null : Math.round(r.avg_exam), note: r.admin_note || '', active: Date.now() - r.last_at < settings().inactiveDays * DAY };
    for (const l of LANGS) { const idx = r[l + '_idx']; o[l] = langs.includes(l) ? { level: levelName(idx), done: r[l + '_done'], total: T[l], pct: T[l] ? r[l + '_done'] / T[l] : 0, ...(withCur ? { cur: current(r.id, l, idx) } : {}) } : null; }
    return o;
  }
  O('GET', '/users', async (o, req, res, q) => { const size = Math.min(100, Math.max(1, +q.get('size') || 25)), page = Math.max(1, +q.get('page') || 1); const t = totals(); const { total, rows } = query(q, { page, size }); json(res, 200, { total, page, size, pages: Math.ceil(total / size), users: rows.map(r => shape(r, t)) }); });

  // ---------- summary / charts ----------
  // Everyone who opened the app: guests AND registered accounts (including returning users who open with a saved session - recorded as 'visit' rows by GET /api/me). Sorted by most recent activity/sign-in.
  O('GET', '/guests', async (o, req, res) => {
    const rows = db.prepare("SELECT u.id, u.name, u.email, u.role, u.created_at, COALESCE(json_extract(u.settings,'$.learning'),'en') learning, (SELECT COUNT(*) FROM progress p WHERE p.user_id=u.id) lessons, (SELECT COALESCE(SUM(amount),0) FROM xp_log x WHERE x.user_id=u.id) xp, MAX(COALESCE((SELECT MAX(at) FROM login_log g WHERE g.user_id=u.id),0), COALESCE((SELECT MAX(at) FROM xp_log x WHERE x.user_id=u.id),0), COALESCE((SELECT MAX(completed_at) FROM progress p WHERE p.user_id=u.id),0), u.created_at) last_at, (SELECT GROUP_CONCAT(DISTINCT l.lang) FROM progress p JOIN lessons l ON l.id=p.lesson_id WHERE p.user_id=u.id) langs FROM users u ORDER BY last_at DESC LIMIT 100").all();
    json(res, 200, { items: rows.map(r => ({ id: r.id, name: r.name || '', email: r.role === 'guest' ? '' : r.email, kind: r.role === 'guest' ? 'guest' : 'user', createdAt: r.created_at, lastAt: r.last_at, lessons: r.lessons, xp: r.xp, learning: r.learning || 'en', langs: r.langs ? r.langs.split(',') : [] })), total: db.prepare("SELECT COUNT(*) c FROM users WHERE role='guest'").get().c, totalAll: db.prepare('SELECT COUNT(*) c FROM users').get().c });
  });
  O('GET', '/summary', async (o, req, res) => {
    const now = Date.now(), today = dayOf(now), T = totals(), inact = settings().inactiveDays * DAY;
    const regs = db.prepare("SELECT COALESCE(registered_at,created_at) t FROM users WHERE role!='guest'").all().map(r => r.t);
    const memo = new Map(), dOf = t => { const k = Math.floor(t / 3600e3); let v = memo.get(k); if (!v) memo.set(k, v = dayOf(k * 3600e3 + 1800e3)); return v; }; const rdays = regs.map(dOf); // hour-bucket: day lookups are cached
    const ago = n => cairoStart(dayOf(now - n * DAY)); const cnt = a => regs.filter(t => t >= a).length;
    const total = regs.length, tod = cnt(cairoStart(today)), wk = cnt(ago(6)), mo = cnt(cairoStart(today.slice(0, 8) + '01'));
    const rows = db.prepare(`SELECT status,plan,last_at,${LANGS.map(l => `${l}_on,${l}_idx`).join(',')} FROM (${BASE})`).all();
    const act = rows.filter(r => r.last_at >= now - inact).length;
    const lv = l => LV.map((x, i) => ({ level: x, n: rows.filter(r => r[l + '_idx'] === i + 1).length }));
    const days = [...Array(30)].map((_, i) => dayOf(now - (29 - i) * DAY)), per = Object.fromEntries(days.map(d => [d, 0])); for (const d of rdays) { if (d in per) per[d]++; }
    let cum = total - days.reduce((s, d) => s + per[d], 0); const daily = days.map(d => ({ label: d, n: per[d], total: (cum += per[d]) }));
    const weeks = [...Array(12)].map((_, i) => { const a = cairoStart(dayOf(now - (11 - i) * 7 * DAY - 6 * DAY)), b = i === 11 ? now + 1 : cairoStart(dayOf(now - (10 - i) * 7 * DAY - 6 * DAY)); return { label: dayOf(a), a, b }; }); let cw = 0; for (const w of weeks) { w.n = regs.filter(t => t >= w.a && t < w.b).length; } cw = total - weeks.reduce((s, w) => s + w.n, 0); for (const w of weeks) { cw += w.n; w.total = cw; delete w.a; delete w.b; }
    const mons = []; { const d = new Date(Date.parse(today.slice(0, 7) + '-01T00:00:00Z')); for (let i = 11; i >= 0; i--) { const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1)); mons.push(x.toISOString().slice(0, 7)); } } let cm = 0; const monthly = mons.map(m => ({ label: m, n: rdays.filter(d => d.slice(0, 7) === m).length })); cm = total - monthly.reduce((s, m) => s + m.n, 0); for (const m of monthly) { cm += m.n; m.total = cm; }
    const a0 = days[0]; const actRows = db.prepare("SELECT day, COUNT(DISTINCT user_id) users, SUM(CASE WHEN amount>0 THEN amount ELSE 0 END) xp FROM xp_log WHERE day>=? AND user_id IN (SELECT id FROM users WHERE role!='guest') GROUP BY day").all(a0); const am = Object.fromEntries(actRows.map(r => [r.day, r]));
    const G = "FROM users WHERE role='guest'", gr = db.prepare('SELECT created_at t ' + G).all().map(r => r.t), c0 = cairoStart(today), c7 = ago(6);
    const guests = { total: gr.length, today: gr.filter(t => t >= c0).length, week: gr.filter(t => t >= c7).length, withProgress: db.prepare("SELECT COUNT(DISTINCT p.user_id) c FROM progress p JOIN users u ON u.id=p.user_id WHERE u.role='guest'").get().c };
    const lg = { since: db.prepare("SELECT MIN(at) m FROM login_log").get().m || null, today: db.prepare("SELECT COUNT(*) c FROM login_log WHERE kind='login' AND at>=?").get(c0).c, todayUsers: db.prepare("SELECT COUNT(DISTINCT user_id) c FROM login_log WHERE kind='login' AND at>=?").get(c0).c, weekUsers: db.prepare("SELECT COUNT(DISTINCT user_id) c FROM login_log WHERE kind='login' AND at>=?").get(c7).c, activeToday: db.prepare("SELECT COUNT(DISTINCT user_id) c FROM (SELECT user_id FROM xp_log WHERE day=? UNION SELECT user_id FROM activity WHERE day=? AND seconds>0) WHERE user_id IN (SELECT id FROM users WHERE role!='guest')").get(today, today).c };
    json(res, 200, { guestStats: guests, logins: lg, total, today: tod, week: wk, month: mo, active: act, inactive: total - act, en: rows.filter(r => r.en_on).length, de: rows.filter(r => r.de_on).length, ja: rows.filter(r => r.ja_on).length, both: rows.filter(r => LANGS.filter(l => r[l + '_on']).length >= 2).length, free: rows.filter(r => r.plan === 'free').length, paid: rows.filter(r => r.plan !== 'free').length, suspended: rows.filter(r => r.status === 'suspended').length, archived: rows.filter(r => r.status === 'archived').length, guests: db.prepare("SELECT COUNT(*) c FROM users WHERE role='guest'").get().c, subscriptionsEnabled: false,
      levelsEn: lv('en'), levelsDe: lv('de'), levelsJa: lv('ja'), langDist: [...LANGS.map(l => ({ k: l, n: rows.filter(r => r[l + '_on'] && LANGS.filter(x => r[x + '_on']).length === 1).length })), { k: 'both', n: rows.filter(r => LANGS.filter(l => r[l + '_on']).length >= 2).length }, { k: 'none', n: rows.filter(r => !LANGS.some(l => r[l + '_on'])).length }],
      growth: { daily, weekly: weeks, monthly }, activity: days.map(d => ({ label: d, users: am[d]?.users || 0, xp: am[d]?.xp || 0 })), unread: unread(), serverTime: now, inactiveDays: settings().inactiveDays });
  });

  // ---------- one user ----------
  O('GET', '/users/:id', async (o, req, res, q, pr) => {
    const id = +pr.id; const p = []; const row = db.prepare(`SELECT * FROM (${base(id)}) WHERE id=?`).get(id); if (!row) throw new HttpErr(404, 'No such user'); const T = totals(); const u = shape(row, T);
    const out = { user: u, personal: { id, name: u.name, email: u.email, registeredAt: row.reg, registered: fmt(row.reg), lastLogin: row.last_login_at ? fmt(row.last_login_at) : null, lastLoginAt: row.last_login_at || null, status: u.status, plan: u.plan, note: u.note } };
    out.langs = {}; for (const l of LANGS) {
      const levels = LV.slice(0, CAP[l]).map(x => { const tot = db.prepare('SELECT COUNT(*) c FROM lessons WHERE lang=? AND level=? AND published=1').get(l, x).c, dn = db.prepare('SELECT COUNT(*) c FROM progress p JOIN lessons ls ON ls.id=p.lesson_id WHERE p.user_id=? AND ls.lang=? AND ls.level=?').get(id, l, x).c; const ex = db.prepare('SELECT MAX(overall) m, MAX(passed) ps FROM level_results WHERE user_id=? AND lang=? AND level=?').get(id, l, x); return { level: x, done: dn, total: tot, pct: tot ? dn / tot : 0, passedExam: !!ex.ps, bestExam: ex.m }; });
      const last = db.prepare('SELECT l.title,l.level,l.unit,p.completed_at,p.best_score FROM progress p JOIN lessons l ON l.id=p.lesson_id WHERE p.user_id=? AND l.lang=? ORDER BY p.completed_at DESC LIMIT 1').get(id, l);
      const w = db.prepare('SELECT COUNT(*) n, SUM(CASE WHEN reps>=3 OR interval_days>=21 THEN 1 ELSE 0 END) m FROM vocab WHERE user_id=? AND lang=?').get(id, l);
      const grammar = db.prepare("SELECT l.title,l.level,l.unit FROM progress p JOIN lessons l ON l.id=p.lesson_id WHERE p.user_id=? AND l.lang=? ORDER BY p.completed_at DESC LIMIT 40").all(id, l);
      const errs = db.prepare('SELECT e.lesson_id, l.title, COUNT(*) n FROM errors e LEFT JOIN lessons l ON l.id=e.lesson_id WHERE e.user_id=? AND e.lang=? GROUP BY e.lesson_id ORDER BY n DESC LIMIT 5').all(id, l);
      const latest = db.prepare('SELECT skills,level,at FROM level_results WHERE user_id=? AND lang=? ORDER BY at DESC LIMIT 1').get(id, l); let weak = []; if (latest) { try { const sk = JSON.parse(latest.skills); weak = SKILLS.filter(k => (sk[k]?.score ?? sk[k]) < 70).map(k => ({ skill: k, score: sk[k]?.score ?? sk[k] })).sort((a, b) => a.score - b.score); } catch { } }
      out.langs[l] = { on: !!row[l + '_on'], level: levelName(row[l + '_idx']), cur: current(id, l, row[l + '_idx']), levels, lastLesson: last ? { title: last.title, level: last.level, unit: last.unit, at: last.completed_at, score: last.best_score } : null, words: w.n || 0, mastered: w.m || 0, grammar, weakSkills: weak, errorLessons: errs.map(e => ({ id: e.lesson_id, title: e.title || e.lesson_id, n: e.n })), done: row[l + '_done'], total: T[l] };
    }
    const exams = db.prepare('SELECT lang,level,passed,overall,skills,code,at FROM level_results WHERE user_id=? ORDER BY at DESC LIMIT 100').all(id).map(e => { let sk = {}; try { sk = JSON.parse(e.skills); } catch { } return { lang: e.lang, level: e.level, passed: !!e.passed, overall: e.overall, skills: Object.fromEntries(SKILLS.map(k => [k, sk[k]?.score ?? sk[k] ?? null])), code: e.code, at: e.at }; });
    const avg = {}; for (const k of SKILLS) { const v = exams.map(e => e.skills[k]).filter(x => typeof x === 'number'); avg[k] = v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; }
    out.results = { exams, passed: exams.filter(e => e.passed).length, failed: exams.filter(e => !e.passed).length, skillAvg: avg, placements: db.prepare('SELECT lang,level,at FROM placements WHERE user_id=? ORDER BY at DESC LIMIT 10').all(id) };
    const dayRows = db.prepare('SELECT day, SUM(amount) xp FROM xp_log WHERE user_id=? AND day>=? GROUP BY day').all(id, dayOf(Date.now() - 29 * DAY)); const dm = Object.fromEntries(dayRows.map(r => [r.day, r.xp]));
    const learnDays = db.prepare('SELECT COUNT(*) c FROM (SELECT day FROM xp_log WHERE user_id=? UNION SELECT day FROM activity WHERE user_id=? AND seconds>0)').get(id, id).c, secs = db.prepare('SELECT COALESCE(SUM(seconds),0) s FROM activity WHERE user_id=?').get(id).s;
    const events = [...db.prepare('SELECT at, amount, reason FROM xp_log WHERE user_id=? ORDER BY at DESC LIMIT 30').all(id).map(e => ({ at: e.at, kind: 'xp', text: `${e.amount > 0 ? '+' : ''}${e.amount} XP`, extra: e.reason || '' })), ...db.prepare('SELECT p.completed_at at, l.title, p.best_score FROM progress p JOIN lessons l ON l.id=p.lesson_id WHERE p.user_id=? ORDER BY p.completed_at DESC LIMIT 20').all(id).map(e => ({ at: e.at, kind: 'lesson', text: e.title, extra: e.best_score + '%' })), ...exams.slice(0, 10).map(e => ({ at: e.at, kind: 'exam', text: `${e.lang.toUpperCase()} ${e.level}`, extra: `${e.overall}% ${e.passed ? 'passed' : 'not passed'}` }))].sort((a, b) => b.at - a.at).slice(0, 40);
    const ach = []; for (const e of exams.filter(e => e.passed)) ach.push({ at: e.at, kind: 'certificate', text: `${e.lang.toUpperCase()} ${e.level}`, code: e.code }); for (const m of [100, 500, 1000, 5000, 10000]) if (row.xp >= m) ach.push({ kind: 'xp', text: m + ' XP' }); for (const m of [1, 10, 25, 50, 100]) if (row.lessons >= m) ach.push({ kind: 'lessons', text: m + ' lessons' });
    out.activity = { lastActive: fmt(row.last_at), lastActiveAt: row.last_at, learningDays: learnDays, learningSeconds: secs, lessons: row.lessons, xp: row.xp, xpByDay: [...Array(30)].map((_, i) => { const d = dayOf(Date.now() - (29 - i) * DAY); return { label: d, xp: dm[d] || 0 }; }), events, achievements: ach, streakNote: 'Achievements are derived from certificates, XP and lesson counts (the learner app has no separate badges table).' };
    out.audit = db.prepare('SELECT id,at,actor,action,detail FROM audit_log WHERE user_id=? ORDER BY id DESC LIMIT 50').all(id).map(a => ({ ...a, when: fmt(a.at), detail: a.detail ? JSON.parse(a.detail) : null }));
    out.logins = { count: db.prepare("SELECT COUNT(*) c FROM login_log WHERE user_id=? AND kind='login'").get(id).c, recent: db.prepare("SELECT at FROM login_log WHERE user_id=? AND kind='login' ORDER BY at DESC LIMIT 10").all(id).map(r => r.at), since: db.prepare('SELECT MIN(at) m FROM login_log').get().m || null };
    json(res, 200, out);
  });
  const target = pr => { const u = db.prepare("SELECT id,email,name,plan,status,role,admin_note FROM users WHERE id=? AND role!='guest'").get(+pr.id); if (!u) throw new HttpErr(404, 'No such user'); return u; };
  O('PATCH', '/users/:id', async (o, req, res, q, pr) => {
    const u = target(pr), b = await body(req), ch = {};
    if (b.name !== undefined) { const n = String(b.name).trim().slice(0, 60); if (n !== (u.name || '')) { ch.name = [u.name || '', n]; db.prepare('UPDATE users SET name=? WHERE id=?').run(n, u.id); } }
    if (b.plan !== undefined) { if (!['free', 'paid'].includes(b.plan)) throw new HttpErr(400, 'Plan must be free or paid'); if (b.plan !== u.plan) { ch.plan = [u.plan, b.plan]; db.prepare('UPDATE users SET plan=? WHERE id=?').run(b.plan, u.id); notify('subscription', `Plan changed: ${u.name || u.email}`, `${u.plan} to ${b.plan} (by owner)`, u.id, null); } }
    if (b.note !== undefined) { const n = String(b.note).slice(0, 500); if (n !== (u.admin_note || '')) { ch.note = [u.admin_note || '', n]; db.prepare('UPDATE users SET admin_note=? WHERE id=?').run(n, u.id); } }
    if (!Object.keys(ch).length) throw new HttpErr(400, 'Nothing to change'); audit(o, 'user_updated', u.id, ch); json(res, 200, { ok: true, changed: Object.keys(ch) });
  });
  O('POST', '/users/:id/status', async (o, req, res, q, pr) => {
    const u = target(pr), b = await body(req); if (!['active', 'suspended', 'archived'].includes(b.status)) throw new HttpErr(400, 'Status must be active, suspended or archived'); if (b.status === (u.status || 'active')) throw new HttpErr(400, 'Already ' + b.status);
    db.prepare('UPDATE users SET status=? WHERE id=?').run(b.status, u.id); audit(o, b.status === 'active' ? 'user_reactivated' : 'user_status_changed', u.id, { old: u.status || 'active', new: b.status, reason: String(b.reason || '').slice(0, 200) }); json(res, 200, { ok: true, status: b.status });
  });
  O('POST', '/users/:id/points', async (o, req, res, q, pr) => {
    const u = target(pr), b = await body(req); const d = Math.round(+b.delta); const reason = String(b.reason || '').trim();
    if (!Number.isFinite(d) || d === 0 || Math.abs(d) > 10000) throw new HttpErr(400, 'Change must be a non-zero whole number up to 10000'); if (reason.length < 5) throw new HttpErr(400, 'A reason (5+ characters) is required');
    const oldXp = db.prepare('SELECT COALESCE(SUM(amount),0) s FROM xp_log WHERE user_id=?').get(u.id).s; if (oldXp + d < 0) throw new HttpErr(400, 'Total XP cannot go below 0');
    db.prepare('INSERT INTO xp_log(user_id,amount,reason,day,at) VALUES(?,?,?,?,?)').run(u.id, d, 'owner adjustment: ' + reason.slice(0, 120), dayOf(), Date.now()); audit(o, 'points_changed', u.id, { old: oldXp, new: oldXp + d, delta: d, reason: reason.slice(0, 200) }); json(res, 200, { ok: true, xp: oldXp + d });
  });
  O('POST', '/users/:id/reset-link', async (o, req, res, q, pr) => { const u = target(pr); const tok = crypto.randomBytes(24).toString('base64url'); db.prepare('INSERT INTO reset_tokens(token_hash,user_id,expires_at) VALUES(?,?,?)').run(sha(tok), u.id, Date.now() + 3600e3); audit(o, 'reset_link_created', u.id, null); json(res, 200, { link: `${env.PUBLIC_URL || ''}/#/reset/${tok}`, expiresInMinutes: 60 }); });
  O('POST', '/users/:id/delete', async (o, req, res, q, pr) => {
    const u = target(pr), b = await body(req); if ((u.status || 'active') !== 'archived') throw new HttpErr(409, 'Archive the account first, then delete it.'); if (String(b.confirm || '').trim().toLowerCase() !== u.email.toLowerCase()) throw new HttpErr(400, 'Type the exact email of the account to confirm deletion');
    audit(o, 'user_deleted', u.id, { email: u.email, name: u.name || '' }); ctx.deleteUser(u.id); db.prepare('UPDATE owner_notifs SET user_id=NULL WHERE user_id=?').run(u.id); json(res, 200, { ok: true });
  });

  // ---------- notifications / audit ----------
  O('GET', '/notifications', async (o, req, res, q) => {
    const w = [], p = []; const s = (q.get('q') || '').trim().toLowerCase(); if (s) { w.push('(LOWER(title) LIKE ? OR LOWER(body) LIKE ?)'); p.push('%' + s + '%', '%' + s + '%'); }
    if (q.get('unread') === '1') w.push('read=0'); if (q.get('kind')) { w.push('kind=?'); p.push(q.get('kind')); } const wh = w.length ? ' WHERE ' + w.join(' AND ') : ''; const size = Math.min(100, +q.get('size') || 30), page = Math.max(1, +q.get('page') || 1);
    const total = db.prepare('SELECT COUNT(*) c FROM owner_notifs' + wh).get(...p).c; json(res, 200, { total, page, size, unread: unread(), items: db.prepare('SELECT id,at,kind,title,body,user_id,read FROM owner_notifs' + wh + ' ORDER BY at DESC, id DESC LIMIT ? OFFSET ?').all(...p, size, (page - 1) * size).map(n => { const p = prettyExt(n); return { id: n.id, at: n.at, kind: n.kind, title: p.title, body: p.body, user_id: n.user_id, read: !!n.read, when: fmt(n.at) }; }) });
  });
  O('POST', '/notifications/read', async (o, req, res) => { const b = await body(req); const val = b.read === false ? 0 : 1; if (b.all) db.prepare('UPDATE owner_notifs SET read=?').run(val); else { const ids = (Array.isArray(b.ids) ? b.ids : []).map(Number).filter(Number.isInteger).slice(0, 500); for (const i of ids) db.prepare('UPDATE owner_notifs SET read=? WHERE id=?').run(val, i); } emit('unread', { unread: unread() }); json(res, 200, { unread: unread() }); });
  O('GET', '/audit', async (o, req, res, q) => {
    const w = [], p = []; const s = (q.get('q') || '').trim().toLowerCase(); if (s) { w.push("(LOWER(a.actor) LIKE ? OR LOWER(a.action) LIKE ? OR LOWER(COALESCE(a.detail,'')) LIKE ? OR CAST(a.user_id AS TEXT)=? OR LOWER(COALESCE(u.email,'')) LIKE ? OR LOWER(COALESCE(u.name,'')) LIKE ?)"); p.push('%' + s + '%', '%' + s + '%', '%' + s + '%', s.replace('#', ''), '%' + s + '%', '%' + s + '%'); } if (q.get('action')) { w.push('a.action=?'); p.push(q.get('action')); }
    const wh = w.length ? ' WHERE ' + w.join(' AND ') : ''; const size = Math.min(100, +q.get('size') || 30), page = Math.max(1, +q.get('page') || 1); const J = ' FROM audit_log a LEFT JOIN users u ON u.id=a.user_id'; const total = db.prepare('SELECT COUNT(*) c' + J + wh).get(...p).c;
    json(res, 200, { total, page, size, actions: db.prepare('SELECT DISTINCT action FROM audit_log ORDER BY action').all().map(r => r.action), items: db.prepare('SELECT a.id,a.at,a.actor,a.owner_id,a.action,a.user_id,a.detail,u.email user_email' + J + wh + ' ORDER BY a.id DESC LIMIT ? OFFSET ?').all(...p, size, (page - 1) * size).map(a => ({ ...a, when: fmt(a.at), detail: a.detail ? JSON.parse(a.detail) : null })) });
  });

  // ---------- Excel (real .xlsx; same filters as the list; audited) ----------
  O('GET', '/export.xlsx', async (o, req, res, q) => {
    const T = totals(); const { total, rows } = query(q, { all: true }); const ar = q.get('ui') === 'ar'; const H = (a, e) => `${a} / ${e}`;
    const head = [H('رقم المستخدم', 'User ID'), H('الاسم', 'Name'), H('البريد الإلكتروني', 'Email'), H('تاريخ التسجيل', 'Registered date'), H('وقت التسجيل', 'Registered time'), H('آخر نشاط', 'Last activity'), H('اللغة', 'Language'), H('المستوى الإنجليزي', 'English level'), H('المستوى الألماني', 'German level'), H('المستوى الياباني', 'Japanese level'), H('الوحدة الحالية', 'Current unit'), H('الدرس الحالي', 'Current lesson'), H('نسبة التقدم', 'Progress'), H('النقاط XP', 'XP'), H('الدروس المكتملة', 'Lessons completed'), H('نتائج الاختبارات', 'Exam results'), H('حالة الحساب', 'Account status'), H('الاشتراك', 'Plan')];
    const exQ = db.prepare('SELECT lang,level,passed,overall FROM level_results WHERE user_id=? ORDER BY at'); const off = tzOff(Date.now()) / 60000; const out = [head];
    for (const r of rows) {
      const langs = LANGS.filter(l => r[l + '_on']); const curs = langs.map(l => ({ l, c: current(r.id, l, r[l + '_idx']) })); const done = langs.reduce((s, l) => s + r[l + '_done'], 0), tot = langs.reduce((s, l) => s + T[l], 0);
      const midnight = cairoStart(dayOf(r.reg)); const st = (r.status || 'active');
      out.push([{ v: r.id, t: 'int' }, r.name || '', r.email, { v: midnight, t: 'date' }, new Date(r.reg).toLocaleTimeString('en-GB', { timeZone: TZ }), { v: r.last_at, t: 'date' }, langs.map(l => l === 'en' ? 'English' : l === 'de' ? 'Deutsch' : '日本語 Japanese').join(' + ') || 'غير محدد / Not set', levelName(r.en_idx) || (r.en_on ? '-' : 'غير محدد / Not set'), levelName(r.de_idx) || (r.de_on ? '-' : 'غير محدد / Not set'), levelName(r.ja_idx) || (r.ja_on ? '-' : 'غير محدد / Not set'),
        curs.map(x => x.c?.unit != null ? `${x.l.toUpperCase()}: ${x.c.unit}${x.c.unitTitle ? ' ' + x.c.unitTitle : ''}` : x.c?.levelComplete ? `${x.l.toUpperCase()}: level done` : '').filter(Boolean).join(' | '), curs.map(x => x.c?.lesson ? `${x.l.toUpperCase()}: ${x.c.lesson}` : '').filter(Boolean).join(' | '),
        { v: tot ? done / tot : null, t: 'pct' }, { v: r.xp, t: 'int' }, { v: r.lessons, t: 'int' }, exQ.all(r.id).map(e => `${e.lang.toUpperCase()} ${e.level} ${e.overall}% ${e.passed ? 'passed' : 'not passed'}`).join('; ') || '-', st === 'active' ? 'نشط / Active' : st === 'suspended' ? 'موقوف / Suspended' : 'مؤرشف / Archived', r.plan]);
    }
    const desc = [...['q', 'filter', 'lang', 'level', 'status', 'plan', 'from', 'to'].filter(k => q.get(k)).map(k => `${k}=${q.get(k)}`)].join(', ') || 'all users';
    const info = [['', ''], ['Export / التصدير', 'Lingua Academy users'], ['Rows / الصفوف', total], ['Filters / الفلاتر', desc], ['Exported at (Cairo) / وقت التصدير', fmt(Date.now())], ['Note / ملاحظة', 'No passwords or tokens are included. Progress = lessons done / all published lessons in the learned languages.']]; info[0] = ['Field / الحقل', 'Value / القيمة'];
    const buf = buildWorkbook([{ name: 'Users', rows: out, widths: [10, 22, 30, 17, 14, 18, 16, 14, 14, 14, 26, 34, 12, 10, 12, 44, 16, 10], rtl: ar, filter: true }, { name: 'Info', rows: info, widths: [32, 70] }], { offsetMin: off });
    audit(o, 'export_users', null, { rows: total, filters: desc }); res.writeHead(200, { 'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'content-disposition': `attachment; filename="lingua-users-${dayOf()}.xlsx"`, 'content-length': buf.length, 'cache-control': 'no-store' }); res.end(buf);
  });
}
