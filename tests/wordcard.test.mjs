// Word card: IPA, related words and daily-use note must be shown for every rebuilt lesson,
// and the card must stay safe when an older lesson has no such fields.
import fs from 'node:fs';

let bad = 0;
const fail = m => { bad++; console.log('FAIL', m); };

const app = fs.readFileSync('web/app.js', 'utf8');
if (!/font-size:\.78em">\$\{v\.ipa \?/.test(app)) fail('word card does not render the IPA line');
if (!app.includes('${esc(v.rel)}')) fail('word card does not render related words');
if (!app.includes('${esc(v.use)}')) fail('word card does not render the daily-use note');
if (!/\$\{\(v\.ipa \|\| v\.rel \|\| v\.ant \|\| v\.use \|\| v\.ex2\) \?/.test(app)) fail('word card line is not guarded for lessons without those fields');
if (!app.includes('${esc(v.ant)}')) fail('word card does not render antonyms');
if (!app.includes('${esc(v.ex2)}')) fail('word card does not render the second example sentence');

for (const f of ['content/en-a1.json', 'content/en-a2.json']) {
  const lessons = JSON.parse(fs.readFileSync(f));
  let words = 0;
  for (const l of lessons) for (const v of l.vocab || []) {
    words++;
    if (!String(v.ipa || '').startsWith('/')) fail(`${l.id}: ${v.w} has no IPA`);
    if (!String(v.rel || '').trim()) fail(`${l.id}: ${v.w} has no related words`);
    if (!String(v.use || '').trim()) fail(`${l.id}: ${v.w} has no daily-use note`);
  }
  if (!words) fail(`${f} has no words`);
  console.log(f, words, 'words');
}

console.log(bad ? bad + ' problems' : 'word card OK');
process.exit(bad ? 1 : 0);
