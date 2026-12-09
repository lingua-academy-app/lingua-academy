import { matchAnswer, canon } from '../server/answers.mjs';
const cases = [
  ['私はアリアです', ['私はアリアです。'], true],
  ['私 は アリア です', ['私はアリアです。'], true],
  ['私はアリです', ['私はアリアです。'], true],   // near: one kana missing in a name -> should we accept? see result
  ['私はボブです', ['私はアリアです。'], false],
  ["I'm Sara, nice to meet you.", ["I'm Sara, nice to meet you."], true],
  ['I am Sara, nice to meet you.', ["I'm Sara, nice to meet you."], true],
  ["I'm fine, thank you. And you?", ['I am fine, thank you. And you?'], true],
  ["don't worry", ['do not worry'], true],
  ["it's a book", ['it is a book'], true],
  ['Er heißt Ali.', ['Er heisst Ali.'], true],
  ['Ich heiße Ali.', ['Ich heiße Ali.'], true],
  ['أنا من مصر', ['أنا من مصر.'], true],
  ['انا من مصر', ['أنا من مصر.'], true],
  ['هو من مصر', ['أنا من مصر.'], false],
];
let bad = 0;
for (const [i, a, want] of cases) {
  const m = matchAnswer(i, a);
  const line = `${m.ok === want ? 'ok  ' : 'FAIL'} ${m.ok ? 'PASS ' : 'REJECT'} ${JSON.stringify(i)} -> ${JSON.stringify(a)}${m.near ? ' (near)' : m.order ? ' (order)' : ''}`;
  if (m.ok !== want) bad++;
  console.log(line);
}
console.log('canon ja:', JSON.stringify(canon('私 は アリアです。')));
console.log(bad ? 'FAILURES ' + bad : 'ALL GOOD');
