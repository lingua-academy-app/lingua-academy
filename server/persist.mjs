// Durable storage for hosts with an ephemeral disk (Render Free). Encrypted snapshot of the SQLite DB is kept in a PRIVATE GitHub repo
// (or a local dir for tests). Restore happens at boot when the DB file is missing; pushes happen when data changed (every 5 min) and on SIGTERM.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const MAGIC = Buffer.from('LNG1');
export function seal(buf, secret) {
  const key = crypto.createHash('sha256').update('lingua-persist|' + secret).digest(); const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv); const enc = Buffer.concat([c.update(zlib.gzipSync(buf, { level: 9 })), c.final()]);
  return Buffer.concat([MAGIC, iv, c.getAuthTag(), enc]);
}
export function unseal(buf, secret) {
  if (buf.subarray(0, 4).compare(MAGIC) !== 0) throw new Error('not a Lingua snapshot');
  const key = crypto.createHash('sha256').update('lingua-persist|' + secret).digest();
  const d = crypto.createDecipheriv('aes-256-gcm', key, buf.subarray(4, 16)); d.setAuthTag(buf.subarray(16, 32));
  return zlib.gunzipSync(Buffer.concat([d.update(buf.subarray(32)), d.final()]));
}

const _be = new WeakMap();
export function makeBackend(env) { if (!_be.has(env)) _be.set(env, build(env)); return _be.get(env); }
function build(env) {
  if (env.PERSIST_DIR) {
    const f = path.join(env.PERSIST_DIR, 'lingua-db.enc'); fs.mkdirSync(env.PERSIST_DIR, { recursive: true });
    let known = null; const sg = () => fs.existsSync(f) ? fs.statSync(f).mtimeMs + ':' + fs.statSync(f).size : null;
    return { name: 'dir', async remoteSha() { return sg(); }, knownSha() { return known; }, async get() { known = sg(); return fs.existsSync(f) ? fs.readFileSync(f) : null; }, async put(buf) { fs.writeFileSync(f + '.tmp', buf); fs.renameSync(f + '.tmp', f); known = sg(); return 'ok'; } };
  }
  if (env.PERSIST_GITHUB_REPO && env.PERSIST_GITHUB_TOKEN) {
    const api = (env.PERSIST_GITHUB_API || 'https://api.github.com') + '/repos/' + env.PERSIST_GITHUB_REPO + '/contents/lingua-db.enc';
    const branch = env.PERSIST_GITHUB_BRANCH || 'main';
    const H = { authorization: 'Bearer ' + env.PERSIST_GITHUB_TOKEN, accept: 'application/vnd.github+json', 'user-agent': 'lingua-persist', 'x-github-api-version': '2022-11-28' };
    let sha = null;
    return {
      name: 'github',
      async get() {
        const r = await fetch(`${api}?ref=${branch}`, { headers: H }); if (r.status === 404) return null; if (!r.ok) throw new Error('github get ' + r.status);
        const j = await r.json(); sha = j.sha;
        if (j.content) return Buffer.from(j.content, 'base64');
        const raw = await fetch(j.download_url || `${api}?ref=${branch}`, { headers: { ...H, accept: 'application/vnd.github.raw+json' } }); if (!raw.ok) throw new Error('github raw ' + raw.status); return Buffer.from(await raw.arrayBuffer());
      },
      async remoteSha() { const r = await fetch(`${api}?ref=${branch}`, { headers: H }); if (r.status === 404) return null; if (!r.ok) throw new Error('github head ' + r.status); return (await r.json()).sha; },
      knownSha() { return sha; },
      async put(buf) {
        const r = await fetch(api, { method: 'PUT', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify({ message: 'db snapshot ' + new Date().toISOString(), content: buf.toString('base64'), branch, ...(sha ? { sha } : {}) }) });
        if (r.ok) { sha = (await r.json()).content.sha; return 'ok'; }
        if (r.status === 409 || r.status === 422) return 'conflict'; // the remote changed since we last read/wrote it: another instance wrote newer data
        throw new Error('github put ' + r.status);
      },
    };
  }
  return null;
}

// Call before opening the DB. Returns a status string.
export async function restoreIfMissing({ dbPath, secret, env, log = console.log }) {
  const be = makeBackend(env); if (!be) return 'off';
  if (fs.existsSync(dbPath) && fs.statSync(dbPath).size > 0) return 'db-present';
  let err;
  for (let i = 0; i < 4; i++) {
    try {
      const blob = await be.get(); if (!blob) { log('persist: no remote snapshot yet, starting fresh'); return 'fresh'; }
      fs.mkdirSync(path.dirname(dbPath), { recursive: true }); fs.writeFileSync(dbPath + '.restore', unseal(blob, secret)); fs.renameSync(dbPath + '.restore', dbPath);
      log(`persist: restored database from ${be.name} (${blob.length} bytes)`); return 'restored';
    } catch (e) { err = e; log('persist: restore attempt failed: ' + e.message); await new Promise(r => setTimeout(r, 2000 * (i + 1))); }
  }
  // Never start empty and then overwrite a good remote copy: stop so the deploy visibly fails.
  throw new Error('persist: could not restore the remote snapshot (' + err.message + '); refusing to start with an empty database');
}

export function startPersist({ db, dbPath, secret, env, status = 'fresh', onConflict = () => process.exit(3), log = console.log }) {
  const be = makeBackend(env); if (!be) return { enabled: false, flush: async () => 'off' };
  const tmp = dbPath + '.snap'; let busy = false, lastOk = 0, lastErr = '', conflict = false;
  const sigOf = () => ['', '-wal'].map(s => { try { return fs.statSync(dbPath + s).mtimeMs; } catch { return 0; } }).join('|');
  // After a restore nothing is pushed until data really changes (otherwise a new instance would overwrite newer data written by the old one during a restart overlap).
  let lastSig = status === 'restored' ? null : '';
  setTimeout(() => { if (lastSig === null) lastSig = baseSig; }, 0);
  const baseSig = sigOf();
  async function flush(force = false) {
    if (conflict) return 'conflict'; if (busy) return 'busy'; const sig = sigOf(); if (lastSig === null) lastSig = baseSig;
    if (!force && sig === lastSig) return 'unchanged'; if (force && sig === lastSig && status === 'restored') return 'unchanged'; busy = true;
    try {
      try { fs.unlinkSync(tmp); } catch { }
      db.exec(`VACUUM INTO '${tmp.replace(/'/g, "''")}'`); const blob = seal(fs.readFileSync(tmp), secret); fs.unlinkSync(tmp);
      const r = await be.put(blob);
      if (r === 'conflict') { conflict = true; log('persist: remote has newer data from another instance; not overwriting, restarting to re-restore'); setTimeout(onConflict, 200); return 'conflict'; }
      lastSig = sig; lastOk = Date.now(); lastErr = ''; return 'pushed';
    } catch (e) { lastErr = e.message; log('persist: push failed: ' + e.message); return 'error'; } finally { busy = false; }
  }
  // During a restart overlap the old instance may push its final data after this instance restored. Re-check the remote version a few times
  // after boot; if it moved, exit so the platform restarts us and we restore the newest data (instead of serving stale data).
  if (status === 'restored') for (const sec of [30, 75, 150]) setTimeout(async () => {
    try { if (conflict) return; const r = await be.remoteSha(); if (r && be.knownSha() && r !== be.knownSha()) { conflict = true; log('persist: remote moved after restore (restart overlap); restarting to load the newest data'); setTimeout(onConflict, 200); } } catch { }
  }, (+env.PERSIST_RECHECK_SEC || sec) * 1000).unref();
  const t = setInterval(() => flush().catch(() => { }), (+env.PERSIST_INTERVAL_SEC || 300) * 1000); t.unref();
  setTimeout(() => flush().catch(() => { }), 20000).unref();
  return { enabled: true, backend: be.name, flush, status: () => ({ backend: be.name, lastOk, lastErr, conflict }) };
}
