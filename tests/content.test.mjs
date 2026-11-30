// Structural check of every shipped lesson (not a language-quality check: see reviewed.humanReviewed).
import fs from 'node:fs'; import { validate } from '../tools/gen-content.mjs';
let n = 0, bad = 0; const ids = new Set(); const per = {};
for (const f of fs.readdirSync('content').filter(f => f.endsWith('.json'))) for (const l of JSON.parse(fs.readFileSync('content/' + f))) {
  n++; if (ids.has(l.id)) { bad++; console.log('DUP', l.id); } ids.add(l.id); per[l.lang + '-' + l.level] = (per[l.lang + '-' + l.level] || 0) + 1;
  if (!f.startsWith(l.lang + '-' + l.level.toLowerCase())) { bad++; console.log('WRONG FILE', f, l.id); }
  if (!l.reviewed) continue; // the 6 original hand-written A1 lessons use a looser older format and are covered by the API tests
  const e = validate(l, { id: l.id, lang: l.lang, level: l.level, unit: l.unit, order: l.order }); if (e.length) { bad++; console.log('BAD', l.id, e.join('; ')); }
}
console.log(JSON.stringify(per), n, 'lessons;', bad ? bad + ' problems' : 'all structurally valid'); process.exit(bad ? 1 : 0);
