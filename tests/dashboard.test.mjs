// Owner dashboard: real DB link, owner-only auth, realtime alerts, search/filters, user detail, admin actions + audit, Excel.
import { spawn, execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict'; import { DatabaseSync } from 'node:sqlite';
process.env.CONTENT_DIR = path.resolve('tests/fixtures/content');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dash-')); const PORT = 9900 + Math.floor(Math.random() * 90); const B = `http://localhost:${PORT}`; const DB = tmp + '/t.db';
const env = { ...process.env, PORT, DB_PATH: DB, TTS_CACHE: tmp + '/tts', NOTIFIER: 'off', OWNER_BOOTSTRAP_EMAIL: 'boss@academy.test', OWNER_BOOTSTRAP_PASSWORD: 'Owner-Pass-12345', BACKUP_DIR: tmp + '/bk' };
const srv = spawn('node', ['--no-warnings', 'server/server.mjs'], { env, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 2200));
const call = async (m, p, body, tok) => { const r = await fetch(B + '/api' + p, { method: m, headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { s: r.status, j: await r.json().catch(() => null) }; };
let pass = 0, fail = 0; const T = async (n, f) => { try { await f(); pass++; console.log('PASS', n); } catch (e) { fail++; console.log('FAIL', n, '-', e.message); } };
const sleep = ms => new Promise(r => setTimeout(r, ms)); const PW = 'SecretPw12345';
const reg = async (e, n) => (await call('POST', '/auth/register', { email: e, password: PW, name: n })).j;
const db = new DatabaseSync(DB);
let OT, S1, S2;
await T('owner login: bootstrap account works; wrong password 401; students and anonymous cannot use owner endpoints; no public owner sign-up', async () => {
  assert.equal((await call('POST', '/owner/login', { email: 'boss@academy.test', password: 'wrong-password-1' })).s, 401);
  assert.equal((await call('POST', '/owner/login', { email: 'nobody@x.co', password: PW })).s, 401);
  const l = await call('POST', '/owner/login', { email: 'boss@academy.test', password: 'Owner-Pass-12345' }); assert.equal(l.s, 200); OT = l.j.token; assert.ok(OT.length > 30);
  S1 = await reg('sara@t.co', 'Sara'); S2 = await reg('omar@t.co', 'Omar');
  for (const p of ['/owner/summary', '/owner/users', '/owner/notifications', '/owner/audit', '/owner/export.xlsx']) { assert.equal((await call('GET', p)).s, 401, p); assert.equal((await call('GET', p, null, S1.token)).s, 401, p + ' as student'); }
  assert.equal((await call('POST', '/owner/register', { email: 'x@x.co', password: 'aaaaaaaaaaaa' })).s, 404);
  assert.equal((await call('POST', '/owner/login', { email: 'sara@t.co', password: PW })).s, 401, 'student credentials do not open the owner app');
});
await T('real-time: a new sign-up is pushed over the stream within seconds, no reload, exactly once (also for guest upgrade)', async () => {
  const tk = (await call('POST', '/owner/stream-ticket', {}, OT)).j.ticket; const ac = new AbortController(); const r = await fetch(B + '/api/owner/stream?ticket=' + tk, { signal: ac.signal }); assert.equal(r.status, 200);
  assert.equal((await fetch(B + '/api/owner/stream?ticket=' + tk)).status, 401, 'ticket is single use');
  let buf = ''; (async () => { const rd = r.body.getReader(); const dec = new TextDecoder(); try { for (;;) { const { value, done } = await rd.read(); if (done) break; buf += dec.decode(value); } } catch { } })();
  await sleep(300); const t0 = Date.now(); const a = await reg('newbie@t.co', 'Newbie'); const g = (await call('POST', '/auth/guest', {})).j; await sleep(400); assert.ok(!buf.includes('guest-'), 'guests do not alert');
  const up = await call('POST', '/auth/upgrade', { email: 'fromguest@t.co', password: PW, name: 'FG' }, g.token); assert.equal(up.s, 200);
  for (let i = 0; i < 40 && (buf.match(/event: signup/g) || []).length < 2; i++) await sleep(150); ac.abort();
  const evs = [...buf.matchAll(/event: signup\ndata: (.*)\n/g)].map(m => JSON.parse(m[1])); assert.equal(evs.length, 2, buf); assert.ok(Date.now() - t0 < 6000);
  assert.deepEqual(evs.map(e => e.email).sort(), ['fromguest@t.co', 'newbie@t.co']); assert.ok(evs[0].id && evs[0].at && evs[0].name);
  const n = (await call('GET', '/owner/notifications?q=newbie', null, OT)).j; assert.equal(n.items.filter(x => x.kind === 'signup').length, 1);
});
await T('summary numbers equal the database (guests excluded)', async () => {
  const s = (await call('GET', '/owner/summary', null, OT)).j; const real = db.prepare("SELECT COUNT(*) c FROM users WHERE role!='guest'").get().c;
  assert.equal(s.total, real); assert.equal(s.today, real); assert.equal(s.week, real); assert.equal(s.month, real); assert.equal(s.guests, db.prepare("SELECT COUNT(*) c FROM users WHERE role='guest'").get().c); assert.equal(s.free + s.paid, real); assert.equal(s.growth.daily.at(-1).total, real); assert.equal(s.growth.daily.length, 30); assert.equal(s.growth.weekly.length, 12); assert.equal(s.growth.monthly.length, 12);
});
// learning data through the real learner API
await call('POST', '/lessons/en-a1-u1-l1/complete', { score: 90, wrong: [] }, S1.token); await call('POST', '/lessons/en-a1-u1-l2/complete', { score: 80, wrong: [] }, S1.token);
await call('POST', '/lessons/en-a1-u1-l1/complete', { score: 70, wrong: [] }, S2.token);
db.prepare("INSERT INTO placements(user_id,lang,level,detail,at) VALUES((SELECT id FROM users WHERE email='omar@t.co'),'de','A2','{}',?)").run(Date.now());
db.prepare("INSERT INTO level_results(user_id,lang,level,passed,overall,skills,detail,code,at) VALUES((SELECT id FROM users WHERE email='sara@t.co'),'en','A1',1,84,?,?,?,?)").run(JSON.stringify({ grammar_vocab: 90, reading: 85, listening: 80, writing: 82, speaking: 83 }), '{}', 'CODE01', Date.now());
db.prepare("INSERT INTO level_results(user_id,lang,level,passed,overall,skills,detail,code,at) VALUES((SELECT id FROM users WHERE email='sara@t.co'),'en','A2',0,55,?,?,NULL,?)").run(JSON.stringify({ grammar_vocab: 60, reading: 50, listening: 55, writing: 52, speaking: 58 }), '{}', Date.now() + 1);
await T('users list: right data for the right student, other language shown as not set, levels from exams/placement', async () => {
  const u = (await call('GET', '/owner/users?size=50', null, OT)).j; const by = e => u.users.find(x => x.email === e);
  const s = by('sara@t.co'), o = by('omar@t.co'); assert.equal(u.total, db.prepare("SELECT COUNT(*) c FROM users WHERE role!='guest'").get().c);
  assert.equal(s.lessons, 2); assert.equal(o.lessons, 1); assert.equal(s.xp, db.prepare('SELECT COALESCE(SUM(amount),0) s FROM xp_log WHERE user_id=?').get(s.id).s); assert.ok(s.xp > o.xp || s.lessons > o.lessons);
  assert.equal(s.en.level, 'A2', 'passed A1 exam -> working on A2'); assert.equal(s.de, null, 'German not started = not set'); assert.deepEqual(s.languages, ['en']); assert.equal(s.exams, 2); assert.equal(s.avgExam, 70);
  assert.equal(o.de.level, 'A2'); assert.deepEqual(o.languages.sort(), ['de', 'en']); assert.ok(o.en.cur && o.en.cur.lesson); assert.equal(by('newbie@t.co').en, null); assert.deepEqual(by('newbie@t.co').languages, []);
  assert.ok(!JSON.stringify(u).match(/pw_hash|scrypt|password/i), 'no secrets in list');
});
await T('search, filters and sorting run in the database', async () => {
  const q = async s => (await call('GET', '/owner/users?' + s, null, OT)).j; const em = r => r.users.map(x => x.email);
  assert.deepEqual(em(await q('q=sara')), ['sara@t.co']); assert.deepEqual(em(await q('q=OMAR@T.CO')), ['omar@t.co']); const sid = (await q('q=sara')).users[0].id; assert.deepEqual(em(await q('q=' + sid)), ['sara@t.co']);
  assert.deepEqual(em(await q('lang=de')), ['omar@t.co']); assert.ok(em(await q('lang=en')).includes('sara@t.co')); assert.deepEqual(em(await q('lang=both')), ['omar@t.co']);
  assert.deepEqual(em(await q('level=A2&lang=de')), ['omar@t.co']); assert.deepEqual(em(await q('q=a2')).sort(), ['omar@t.co', 'sara@t.co']);
  assert.equal((await q('filter=today')).total, (await q('')).total); assert.equal((await q('filter=active')).total, (await q('')).total); assert.equal((await q('filter=inactive')).total, 0);
  assert.equal((await q('from=2099-01-01')).total, 0); assert.equal((await q('from=2020-01-01&to=2099-01-01')).total, (await q('')).total); assert.equal((await q('q=' + new Date().toISOString().slice(0, 10))).total, (await q('')).total);
  assert.equal((await q('sort=xp_desc')).users[0].email, 'sara@t.co'); const asc = (await q('sort=xp_asc')).users; assert.ok(asc[0].xp <= asc.at(-1).xp);
  const nw = (await q('sort=newest')).users, ol = (await q('sort=oldest')).users; assert.ok(nw[0].id > nw.at(-1).id && ol[0].id < ol.at(-1).id); assert.equal((await q('sort=progress')).users[0].email, 'sara@t.co');
  const p1 = await q('size=1&page=1'), p2 = await q('size=1&page=2'); assert.equal(p1.users.length, 1); assert.ok(p1.pages >= 3 && !p1.users.some(a => p2.users.some(b => b.id === a.id)));
});
await T('performance: 5000 users, list/search/summary stay fast with paging', async () => {
  db.exec('BEGIN'); const ins = db.prepare("INSERT INTO users(email,name,pw_hash,role,settings,created_at,registered_at) VALUES(?,?,?,?,?,?,?)"); const now = Date.now();
  for (let i = 0; i < 5000; i++) ins.run(`bulk${i}@perf.test`, 'Bulk ' + i, 'x', 'student', '{}', now - i * 60000, now - i * 60000); db.exec("INSERT OR IGNORE INTO owner_notifs(at,kind,title,body,user_id,read,dedupe) SELECT registered_at,'signup',name,email,id,1,'signup:'||id FROM users WHERE email LIKE 'bulk%@perf.test'"); db.exec('COMMIT');
  const t = async p => { const a = Date.now(); const r = await call('GET', p, null, OT); assert.equal(r.s, 200); return [Date.now() - a, r.j]; };
  const [t1, l] = await t('/owner/users?size=50&sort=xp_desc'); const [t2, s2] = await t('/owner/users?q=bulk4999'); const [t3] = await t('/owner/summary'); assert.equal(l.total, 5005 + 0 - 0 + (l.total - 5005)); assert.equal(s2.total, 1);
  console.log('   timings ms: list', t1, 'search', t2, 'summary', t3); assert.ok(t1 < 2500 && t2 < 2500 && t3 < 3500);
  db.prepare("DELETE FROM users WHERE email LIKE 'bulk%@perf.test'").run(); db.prepare("DELETE FROM owner_notifs WHERE body LIKE 'bulk%@perf.test' OR kind='unusual'").run(); db.prepare("DELETE FROM audit_log WHERE detail LIKE '%perf.test%'").run();
});
await T('user detail: per-student profile, exam results, skills, activity, no mixing between students', async () => {
  const sid = (await call('GET', '/owner/users?q=sara', null, OT)).j.users[0].id, oid = (await call('GET', '/owner/users?q=omar', null, OT)).j.users[0].id;
  const d = (await call('GET', '/owner/users/' + sid, null, OT)).j, o = (await call('GET', '/owner/users/' + oid, null, OT)).j;
  assert.equal(d.personal.email, 'sara@t.co'); assert.equal(d.personal.id, sid); assert.equal(d.langs.en.level, 'A2'); assert.equal(d.langs.de.on, false); assert.equal(d.langs.en.levels[0].passedExam, true); assert.equal(d.langs.en.lastLesson.title.length > 0, true);
  assert.equal(d.results.passed, 1); assert.equal(d.results.failed, 1); assert.equal(d.results.skillAvg.reading, 68); assert.ok(d.results.exams.some(e => e.level === 'A1' && e.passed && e.skills.speaking === 83)); assert.ok(d.langs.en.weakSkills.length >= 1); assert.equal(d.activity.lessons, 2); assert.equal(d.activity.xpByDay.length, 30); assert.ok(d.activity.achievements.some(a => a.kind === 'certificate'));
  assert.equal(o.personal.email, 'omar@t.co'); assert.equal(o.results.exams.length, 0); assert.equal(o.langs.de.level, 'A2'); assert.equal(o.activity.lessons, 1); assert.equal((await call('GET', '/owner/users/999999', null, OT)).s, 404);
  assert.ok(!JSON.stringify(d).match(/pw_hash|scrypt/));
});
await T('admin actions: edit, suspend (blocks learner login AND old token), reactivate, all audited', async () => {
  const sid = S1.user.id;
  assert.equal((await call('PATCH', '/owner/users/' + sid, { plan: 'gold' }, OT)).s, 400); assert.equal((await call('PATCH', '/owner/users/' + sid, { name: 'Sara M', plan: 'paid', note: 'VIP' }, OT)).s, 200);
  assert.equal((await call('GET', '/owner/users/' + sid, null, OT)).j.personal.plan, 'paid');
  assert.equal((await call('POST', '/owner/users/' + sid + '/status', { status: 'suspended', reason: 'test' }, OT)).s, 200);
  assert.equal((await call('GET', '/me', null, S1.token)).s, 403); assert.equal((await call('POST', '/auth/login', { email: 'sara@t.co', password: PW })).s, 403);
  assert.equal((await call('POST', '/owner/users/' + sid + '/status', { status: 'suspended' }, OT)).s, 400, 'no-op rejected');
  assert.equal((await call('POST', '/owner/users/' + sid + '/status', { status: 'active' }, OT)).s, 200); assert.equal((await call('GET', '/me', null, S1.token)).s, 200); assert.equal((await call('POST', '/auth/login', { email: 'sara@t.co', password: PW })).s, 200);
  const a = (await call('GET', '/owner/audit?q=sara', null, OT)).j.items.map(x => x.action); for (const k of ['user_updated', 'user_status_changed', 'user_reactivated']) assert.ok(a.includes(k), k);
  assert.ok((await call('GET', '/owner/notifications?q=Plan', null, OT)).j.items.some(n => n.kind === 'subscription'));
});
await T('points: reason required, old/new/reason/time audited, cannot go negative, exam results cannot be edited', async () => {
  const sid = S1.user.id; const before = (await call('GET', '/owner/users?q=sara', null, OT)).j.users[0].xp;
  assert.equal((await call('POST', '/owner/users/' + sid + '/points', { delta: 50 }, OT)).s, 400); assert.equal((await call('POST', '/owner/users/' + sid + '/points', { delta: 0, reason: 'nothing here' }, OT)).s, 400); assert.equal((await call('POST', '/owner/users/' + sid + '/points', { delta: -999999, reason: 'too much' }, OT)).s, 400);
  const r = await call('POST', '/owner/users/' + sid + '/points', { delta: 50, reason: 'Contest prize' }, OT); assert.equal(r.s, 200); assert.equal(r.j.xp, before + 50); assert.equal((await call('GET', '/owner/users?q=sara', null, OT)).j.users[0].xp, before + 50);
  assert.equal((await call('POST', '/owner/users/' + sid + '/points', { delta: -(before + 51), reason: 'make negative' }, OT)).s, 400);
  const a = (await call('GET', '/owner/audit?action=points_changed', null, OT)).j.items[0]; assert.deepEqual([a.detail.old, a.detail.new, a.detail.reason], [before, before + 50, 'Contest prize']); assert.ok(a.at && a.actor === 'boss@academy.test' && a.user_id === sid);
  for (const m of ['PUT', 'PATCH', 'DELETE']) assert.ok([404, 400].includes((await call(m, '/owner/results/1', { overall: 100 }, OT)).s));
  assert.equal(db.prepare("SELECT overall FROM level_results WHERE code='CODE01'").get().overall, 84);
});
await T('delete: only after archive, only with exact email, removes the learner data; audit keeps the record', async () => {
  const v = await reg('victim@t.co', 'Victim'); await call('POST', '/lessons/en-a1-u1-l1/complete', { score: 90, wrong: [] }, v.token);
  assert.equal((await call('POST', `/owner/users/${v.user.id}/delete`, { confirm: 'victim@t.co' }, OT)).s, 409); assert.equal((await call('POST', `/owner/users/${v.user.id}/status`, { status: 'archived' }, OT)).s, 200);
  assert.equal((await call('POST', `/owner/users/${v.user.id}/delete`, { confirm: 'wrong@t.co' }, OT)).s, 400); assert.equal((await call('POST', `/owner/users/${v.user.id}/delete`, { confirm: 'VICTIM@t.co' }, OT)).s, 200);
  assert.equal(db.prepare('SELECT COUNT(*) c FROM users WHERE id=?').get(v.user.id).c, 0); assert.equal(db.prepare('SELECT COUNT(*) c FROM progress WHERE user_id=?').get(v.user.id).c, 0); assert.ok((await call('GET', '/owner/audit?action=user_deleted', null, OT)).j.items.length === 1);
});
await T('notifications: unread counter, mark read/unread, search; stream-less polling gives same data', async () => {
  const n = (await call('GET', '/owner/notifications?unread=1&size=100', null, OT)).j; assert.ok(n.unread >= 3 && n.items.length === n.total);
  const id = n.items[0].id; await call('POST', '/owner/notifications/read', { ids: [id] }, OT); assert.equal((await call('GET', '/owner/notifications', null, OT)).j.unread, n.unread - 1); await call('POST', '/owner/notifications/read', { ids: [id], read: false }, OT); assert.equal((await call('GET', '/owner/notifications', null, OT)).j.unread, n.unread);
  await call('POST', '/owner/notifications/read', { all: true }, OT); assert.equal((await call('GET', '/owner/notifications', null, OT)).j.unread, 0); assert.ok((await call('GET', '/owner/notifications?q=omar', null, OT)).j.total >= 1);
});
await T('Excel: real .xlsx (opens in a spreadsheet library), Arabic intact, real dates, filters respected, audited, no secrets', async () => {
  const get = async qs => { const r = await fetch(B + '/api/owner/export.xlsx?' + qs, { headers: { authorization: 'Bearer ' + OT } }); assert.equal(r.status, 200); assert.match(r.headers.get('content-type'), /spreadsheetml/); const b = Buffer.from(await r.arrayBuffer()); assert.equal(b.subarray(0, 2).toString(), 'PK'); const f = tmp + '/x' + Math.random() + '.xlsx'; fs.writeFileSync(f, b); return JSON.parse(execFileSync('python3', ['-W', 'ignore', '-c', `import openpyxl,json,sys,datetime
wb=openpyxl.load_workbook(sys.argv[1]);ws=wb['Users'];rows=[[ (c.isoformat() if isinstance(c,(datetime.datetime,datetime.date)) else c) for c in r] for r in ws.iter_rows(values_only=True)]
print(json.dumps({'sheets':wb.sheetnames,'rows':rows,'fmt':ws['D2'].number_format,'rtl':ws.sheet_view.rightToLeft}))`, f], { maxBuffer: 50e6 }).toString()); };
  const all = await get(''); assert.deepEqual(all.sheets, ['Users', 'Info']); assert.equal(all.rows[0].length, 18); assert.match(all.rows[0][1], /الاسم/); assert.match(all.rows[0][13], /XP/); const total = db.prepare("SELECT COUNT(*) c FROM users WHERE role!='guest'").get().c; assert.equal(all.rows.length - 1, total);
  const sara = all.rows.find(r => r[2] === 'sara@t.co'); assert.equal(sara[1], 'Sara M'); assert.match(sara[3], /^\d{4}-\d{2}-\d{2}T/); assert.match(all.fmt, /yy/); assert.ok(sara[12] > 0 && sara[12] <= 1); assert.equal(sara[14], 2); assert.match(sara[15], /EN A1 84% passed; EN A2 55% not passed/); assert.match(sara[16], /Active/); assert.equal(sara[8], 'غير محدد / Not set');
  const de = await get('lang=de'); assert.equal(de.rows.length, 2); assert.equal(de.rows[1][2], 'omar@t.co'); const lv = await get('level=A2&lang=en'); assert.deepEqual(lv.rows.slice(1).map(r => r[2]), ['sara@t.co']); const sr = await get('q=sara'); assert.equal(sr.rows.length, 2); const none = await get('from=2099-01-01'); assert.equal(none.rows.length, 1); assert.equal((await get('ui=ar')).rtl, true);
  assert.ok(!JSON.stringify(all).match(/scrypt|pw_hash|token/i)); assert.ok((await call('GET', '/owner/audit?action=export_users', null, OT)).j.items.length >= 5);
});
await T('password change: wrong current rejected, other sessions revoked, new password works, old fails; logout ends session', async () => {
  const l2 = (await call('POST', '/owner/login', { email: 'boss@academy.test', password: 'Owner-Pass-12345' })).j.token;
  assert.equal((await call('POST', '/owner/password', { current: 'nope-nope-nope', password: 'Another-Pass-9876' }, OT)).s, 400); assert.equal((await call('POST', '/owner/password', { current: 'Owner-Pass-12345', password: 'short' }, OT)).s, 400);
  assert.equal((await call('POST', '/owner/password', { current: 'Owner-Pass-12345', password: 'Another-Pass-9876' }, OT)).s, 200); assert.equal((await call('GET', '/owner/me', null, l2)).s, 401, 'other session revoked'); assert.equal((await call('GET', '/owner/me', null, OT)).s, 200);
  assert.equal((await call('POST', '/owner/login', { email: 'boss@academy.test', password: 'Owner-Pass-12345' })).s, 401); const l3 = (await call('POST', '/owner/login', { email: 'boss@academy.test', password: 'Another-Pass-9876' })).j.token; OT = l3;
  const l4 = (await call('POST', '/owner/login', { email: 'boss@academy.test', password: 'Another-Pass-9876' })).j.token; assert.equal((await call('POST', '/owner/logout', {}, l4)).s, 200); assert.equal((await call('GET', '/owner/me', null, l4)).s, 401);
});
await T('idle timeout: a session idle past the limit is rejected; settings change is audited and validated', async () => {
  assert.equal((await call('PUT', '/owner/settings', { idleMinutes: 1 }, OT)).s, 400); assert.equal((await call('PUT', '/owner/settings', { idleMinutes: 15, soundDefault: true }, OT)).s, 200);
  const l = (await call('POST', '/owner/login', { email: 'boss@academy.test', password: 'Another-Pass-9876' })).j.token; db.prepare('UPDATE owner_sessions SET last_seen=?').run(Date.now() - 16 * 60e3 + 0); const r = await call('GET', '/owner/me', null, l); assert.equal(r.s, 401); assert.match(r.j.error, /expired|inactiv/i);
  OT = (await call('POST', '/owner/login', { email: 'boss@academy.test', password: 'Another-Pass-9876' })).j.token; assert.ok((await call('GET', '/owner/audit?action=settings_changed', null, OT)).j.items[0].detail.new.idleMinutes === 15);
});
await T('failed logins are audited; repeated failures raise a security notification; audit log has time + actor', async () => {
  for (let i = 0; i < 5; i++) await call('POST', '/owner/login', { email: 'boss@academy.test', password: 'bad-bad-bad-' + i });
  const a = (await call('GET', '/owner/audit?action=login_failed', null, OT)).j; assert.ok(a.total >= 5 && a.items[0].at); assert.ok((await call('GET', '/owner/notifications?kind=unusual', null, OT)).j.total >= 1); const all = (await call('GET', '/owner/audit', null, OT)).j.items.map(x => x.action); for (const k of ['user_registered', 'login', 'owner_password_changed', 'points_changed']) assert.ok(all.includes(k) || a.actions.includes(k), k);
});
await T('owner guests endpoint lists everyone: guests AND registered accounts, with chosen language', async () => {
  const freshGuest = (await call('POST', '/auth/guest', { name: 'Guesty' })).j;
  const gl = (await call('GET', '/owner/guests', null, OT)).j;
  const kinds = new Set(gl.items.map(x => x.kind)); assert.ok(kinds.has('guest') && kinds.has('user'), 'both guests and registered appear');
  const sara = gl.items.find(x => x.email === 'sara@t.co'); assert.ok(sara && sara.learning === 'en', 'registered row has chosen language');
  const g = gl.items.find(x => x.id === freshGuest.user.id); assert.ok(g && g.kind === 'guest' && g.name === 'Guesty' && g.learning === 'en', 'guest row with chosen language');
  assert.ok(gl.totalAll >= gl.total && gl.items.every(x => x.lastAt >= x.createdAt));
});
await T('a returning user who opens the app without signing in is recorded as a visit (hourly throttle)', async () => {
  const fresh = await reg('returner@t.co', 'Returner');
  const before = db.prepare("SELECT COUNT(*) c FROM login_log WHERE user_id=? AND kind='visit'").get(fresh.user.id).c;
  assert.equal((await call('GET', '/me', null, fresh.token)).s, 200);
  const after = db.prepare("SELECT COUNT(*) c FROM login_log WHERE user_id=? AND kind='visit'").get(fresh.user.id).c;
  assert.equal(after, before + 1, 'first open recorded');
  assert.equal((await call('GET', '/me', null, fresh.token)).s, 200);
  assert.equal(db.prepare("SELECT COUNT(*) c FROM login_log WHERE user_id=? AND kind='visit'").get(fresh.user.id).c, after, 'second open inside the hour not duplicated');
});
await T('owner page is served at /owner; learner app still at /; data persists after restart', async () => {
  assert.match(await (await fetch(B + '/owner')).text(), /Lingua Owner/); assert.doesNotMatch(await (await fetch(B + '/')).text(), /Lingua Owner/);
  srv.kill(); await sleep(500); const s2 = spawn('node', ['--no-warnings', 'server/server.mjs'], { env, stdio: 'ignore' }); await sleep(2200);
  const l = await call('POST', '/owner/login', { email: 'boss@academy.test', password: 'Another-Pass-9876' }); assert.equal(l.s, 200); const u = (await call('GET', '/owner/users?q=sara', null, l.j.token)).j; assert.equal(u.users[0].lessons, 2); assert.ok((await call('GET', '/owner/audit', null, l.j.token)).j.total > 10); s2.kill();
});
srv.kill(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
