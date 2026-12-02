// Minimal mail sender (no dependencies). Two transports:
// 1) Mailjet HTTPS API (port 443) when MAILJET_API_KEY + MAILJET_API_SECRET are set - works on hosts that block SMTP ports.
// 2) Plain SMTP: SMTP_HOST, SMTP_PORT (465 = TLS, 587/25 = STARTTLS when offered), SMTP_USER, SMTP_PASS, SMTP_FROM.
// Without either, nothing is sent and the caller logs the message instead.
import net from 'node:net'; import tls from 'node:tls';
export const smtpConfigured = env => !!(env.MAILJET_API_KEY || env.SMTP_HOST);
async function sendViaMailjet(env, { to, subject, text, attachments = [] }) {
  const from = (/<([^>]+)>/.exec(env.SMTP_FROM || '') || [, env.SMTP_FROM || 'no-reply@localhost'])[1];
  const msg = { From: { Email: from }, To: [{ Email: to }], Subject: clean(subject), TextPart: String(text) };
  if (attachments.length) msg.Attachments = attachments.map(a => ({ ContentType: a.type || 'application/octet-stream', Filename: clean(a.filename), Base64Content: Buffer.from(a.content).toString('base64') }));
  const auth = Buffer.from(`${env.MAILJET_API_KEY}:${env.MAILJET_API_SECRET || ''}`).toString('base64');
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(new Error('mailjet timeout')), 20000);
  try {
    const r = await fetch('https://api.mailjet.com/v3.1/send', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth}` }, body: JSON.stringify({ Messages: [msg] }), signal: ctrl.signal });
    if (!r.ok) throw new Error(`mailjet ${r.status} ${(await r.text().catch(() => '')).slice(0, 120)}`);
    const out = await r.json().catch(() => ({})); const st = out.Messages?.[0]?.Status;
    if (st && st !== 'success') throw new Error(`mailjet status ${st}`);
    return true;
  } finally { clearTimeout(timer); }
}
const clean = s => String(s).replace(/[\r\n]+/g, ' ').trim();
export function buildMessage({ from, to, subject, text, attachments = [] }) {
  const head = [`From: ${clean(from)}`, `To: ${clean(to)}`, `Subject: =?UTF-8?B?${Buffer.from(clean(subject)).toString('base64')}?=`, 'MIME-Version: 1.0', `Date: ${new Date().toUTCString()}`];
  const b64 = buf => Buffer.from(buf).toString('base64').replace(/(.{76})/g, '$1\r\n');
  if (!attachments.length) return [...head, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64(String(text))].join('\r\n') + '\r\n.\r\n';
  const bd = '=_lingua_' + Math.random().toString(36).slice(2);
  const parts = [`--${bd}`, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64(String(text))];
  for (const a of attachments) parts.push(`--${bd}`, `Content-Type: ${a.type || 'application/octet-stream'}; name="${clean(a.filename)}"`, 'Content-Transfer-Encoding: base64', `Content-Disposition: attachment; filename="${clean(a.filename)}"`, '', b64(a.content));
  parts.push(`--${bd}--`);
  return [...head, `Content-Type: multipart/mixed; boundary="${bd}"`, '', ...parts].join('\r\n') + '\r\n.\r\n';
}
export function sendMail(env, { to, subject, text, attachments }) {
  const host = env.SMTP_HOST, port = +env.SMTP_PORT || 587, from = env.SMTP_FROM || env.SMTP_USER || 'no-reply@localhost';
  if (!/^[^\s@<>]+@[^\s@<>]+$/.test(to)) return Promise.reject(new Error('bad recipient'));
  if (env.MAILJET_API_KEY) return sendViaMailjet(env, { to, subject, text, attachments });
  return new Promise((resolve, reject) => {
    let sock = port === 465 ? tls.connect({ host, port, servername: host }) : net.connect({ host, port }); let buf = '', step = 0, started = false, done = false; const timer = setTimeout(() => fail(new Error('smtp timeout')), 20000);
    const fail = e => { if (done) return; done = true; clearTimeout(timer); sock.destroy(); reject(e); }; const ok = () => { if (done) return; done = true; clearTimeout(timer); sock.end(); resolve(true); };
    const send = l => sock.write(l + '\r\n'); const addr = a => (/<([^>]+)>/.exec(a) || [, a])[1];
    const queue = []; const plan = () => { queue.length = 0; if (env.SMTP_USER) { queue.push(['AUTH LOGIN', 334], [Buffer.from(env.SMTP_USER).toString('base64'), 334], [Buffer.from(env.SMTP_PASS || '').toString('base64'), 235]); } queue.push([`MAIL FROM:<${addr(from)}>`, 250], [`RCPT TO:<${to}>`, 250], ['DATA', 354], [buildMessage({ from, to, subject, text, attachments }).replace(/\r\n\.\r\n$/, '\r\n.'), 250], ['QUIT', 221]); };
    const handle = async (code, lines) => {
      if (step === 0) { if (code !== 220) return fail(new Error('smtp greeting ' + code)); step = 1; return send('EHLO lingua.local'); }
      if (step === 1) { if (code !== 250) return fail(new Error('EHLO ' + code)); if (port !== 465 && !(sock instanceof tls.TLSSocket) && /STARTTLS/i.test(lines.join(' '))) { step = 2; return send('STARTTLS'); } plan(); step = 4; return next(code); }
      if (step === 2) { if (code !== 220) return fail(new Error('STARTTLS ' + code)); sock.removeAllListeners('data'); sock = tls.connect({ socket: sock, servername: host }, () => { step = 3; buf = ''; send('EHLO lingua.local'); }); sock.on('data', onData); sock.on('error', fail); return; }
      if (step === 3) { if (code !== 250) return fail(new Error('EHLO2 ' + code)); plan(); step = 4; return next(code); }
      if (step === 4) { const want = queue.shift()[1]; if (code !== want) { return fail(new Error('smtp ' + code + ' ' + lines.join(' ').slice(0, 80))); } if (!queue.length) return ok(); const [cmd] = queue[0]; return send(cmd); }
    };
    const next = () => { send(queue[0][0]); };
    const onData = d => { buf += d.toString(); let m; while ((m = /^(?:\d{3}-.*\r?\n)*\d{3} .*\r?\n/.exec(buf))) { const blk = m[0]; buf = buf.slice(blk.length); const ls = blk.trim().split(/\r?\n/); handle(+ls[ls.length - 1].slice(0, 3), ls); } };
    sock.on('data', onData); sock.on('error', fail); sock.on('close', () => { if (!done) fail(new Error('smtp closed')); });
  });
}
