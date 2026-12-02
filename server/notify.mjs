// Notification decision logic + playful message pools. Pure functions, unit tested.
export const POOLS = {
  practice: {
    ar: ['وقت {L} يا بطل! 10 دقايق بس وتكسب نقاط 💪', 'الدروس مستنياك. درس {L} واحد سريع؟', 'تق تق! وقت مذاكرة {L} 😄', 'خطوة صغيرة كل يوم = نتيجة كبيرة. نكمل {L}؟', 'عشر دقايق {L} النهارده تفرق معاك بكرة ✨', 'يلا نشوف جديد في {L} النهارده 🚀'],
    en: ['Hey champ! 10 minutes of {L} today keeps your progress alive.', 'Your {L} lessons are waiting. Just one quick lesson?', 'Knock knock! Time for some {L} 😄', 'Small steps, big results. Ready for {L}?', 'A little {L} today makes tomorrow easier ✨', "Let's learn something new in {L} today 🚀"],
    de: ['Hallo! Heute 10 Minuten {L} üben und Punkte sammeln 💪', 'Deine {L}-Lektion wartet auf dich.', 'Klopf, klopf! Zeit für {L} 😄', 'Kleine Schritte, große Wirkung. Bereit für {L}?', 'Ein bisschen {L} heute macht morgen leichter ✨', 'Lass uns heute etwas Neues in {L} lernen 🚀']
  },
  streak: {
    ar: ['سلسلتك ({n} يوم) في خطر! 🔥 درس صغير ينقذها.', '{n} يوم ورا بعض... متضيعهاش دلوقتي! 🔥', 'لسه مذاكرتش النهارده. سلسلة الـ{n} يوم محتاجاك!'],
    en: ["Your {n}-day streak is in danger! 🔥 One quick lesson saves it.", "{n} days in a row... don't lose it now! 🔥", "You haven't practiced today. Your {n}-day streak needs you!"],
    de: ['Deine {n}-Tage-Serie ist in Gefahr! 🔥 Eine kurze Lektion rettet sie.', '{n} Tage in Folge... verlier sie jetzt nicht! 🔥', 'Heute noch nicht geübt. Deine {n}-Tage-Serie braucht dich!']
  },
  freeze: {
    ar: ['الـfreeze أنقذ سلسلتك ❄️🔥 يوم فات من غير ما تخسر الـ{n} يوم. يلا نكمل النهارده!', 'يوم عدى والـfreeze حمى سلسلة الـ{n} يوم ❄️ مفيش freeze تاني دلوقتي، فدرس صغير النهارده يطمننا.'],
    en: ['Your streak freeze saved the day ❄️🔥 Your {n}-day streak survived a missed day. Keep it going today!', 'A missed day, but your freeze protected your {n}-day streak ❄️ No freeze left now, so one quick lesson today?'],
    de: ['Dein Serien-Frost hat deine {n}-Tage-Serie gerettet ❄️🔥 Ein verpasster Tag, aber die Serie lebt! Heute weitermachen?', 'Ein Tag verpasst, aber dein Serien-Frost hat die {n}-Tage-Serie geschützt ❄️ Jetzt ist keiner mehr übrig, also heute eine kurze Lektion?']
  },
  due: {
    ar: ['عندك {n} كلمة محتاجة مراجعة. دقيقتين وتخلص! 🧠', '{n} كلمة هتنسى لو متراجعتهاش. يلا نراجع؟'],
    en: ['{n} words are ready for review. Two minutes and done! 🧠', "{n} words will fade if you don't review them. Quick review?"],
    de: ['{n} Wörter warten auf die Wiederholung. Zwei Minuten! 🧠', '{n} Wörter geraten in Vergessenheit. Kurz wiederholen?']
  },
  comeback: {
    ar: ['وحشتنا! 🥺 ارجع نكمل من مكان ما وقفت. حتى درس واحد يكفي.', 'بقالك {n} أيام مش بتذاكر. نبدأ من جديد بدرس صغير؟'],
    en: ['We miss you! 🥺 Come back for one small lesson.', "It's been {n} days. Let's restart with something small?"],
    de: ['Wir vermissen dich! 🥺 Komm für eine kleine Lektion zurück.', 'Seit {n} Tagen nichts gelernt. Starten wir klein neu?']
  }
};
const pick = (arr, seed) => arr[Math.abs(seed) % arr.length];
export const LNAME = { ar: { en: 'الإنجليزي', de: 'الألماني', ja: 'اليابانية' }, en: { en: 'English', de: 'German', ja: 'Japanese' }, de: { en: 'Englisch', de: 'Deutsch', ja: 'Japanisch' } };
const fill = (s, n, L) => s.replace('{n}', n).replace(/\{L\}/g, L || '');
// Render one notification message. Falls back to English when a pool has no strings for the UI language.
export function formatMsg(kind, n, uiLang, learning, seed = 1) {
  const lang = POOLS.practice[uiLang] ? uiLang : 'ar'; const pool = POOLS[kind][lang] || POOLS[kind].en;
  return { kind, title: 'Lingua Academy', body: fill(pick(pool, seed + n), n, (LNAME[lang] || LNAME.ar)[learning || 'en']) };
}
// Reminder time is shifted a little every day (about -20..+25 minutes), so it never lands on the same minute two days in a row.
export const jitter = seed => ((Math.abs(seed) * 7919 + 13) % 46) - 20;
export function localParts(ts, tz) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(ts));
  const g = t => f.find(p => p.type === t).value; return { day: `${g('year')}-${g('month')}-${g('day')}`, hour: +g('hour') % 24, minute: +g('minute') };
}
/** state: {enabled, reminderTime 'HH:MM', tz, uiLang, practicedToday, lessonToday, streak, dueWords, daysInactive, sentToday:[kinds], now}
 *  practicedToday = any XP today; lessonToday = a PASSED lesson today (only lessons save the streak).
 *  returns {kind,title,body} or null. Max 2 pushes/day, one per kind/day, never after 22:30 or before 08:00 local. */
export function decide(s) {
  if (!s.enabled) return null;
  const { day, hour, minute } = localParts(s.now, s.tz); const mins = hour * 60 + minute;
  if (mins < 8 * 60 || mins > 22 * 60 + 30) return null;
  if (s.sentToday.length >= 2) return null;
  const seed0 = Number(day.replace(/-/g, '')); const jt = jitter(seed0);
  // Up to three reminder times per day; each one anchors a different reminder kind.
  const times = (Array.isArray(s.reminderTimes) && s.reminderTimes.length ? s.reminderTimes : [s.reminderTime || '19:00']).map(x => { const [h, m] = String(x).split(':').map(Number); return Math.min(21 * 60, Math.max(8 * 60, (h || 0) * 60 + (m || 0) + jt)); }).sort((a, b) => a - b);
  const rmin = times[0], streakAt = times[1] ?? Math.max(rmin + 60, 20 * 60), dueAt = times[2] ?? rmin;
  const seed = Number(day.replace(/-/g, '')); const has = k => s.sentToday.includes(k);
  const msg = (kind, n) => formatMsg(kind, n, s.uiLang, s.learning, seed);
  // Streak warning comes first: only a passed lesson saves the streak, so even a learner who did
  // other practice today (reviews, chat) still needs this nudge until they finish a lesson.
  if (s.streak > 0 && !s.lessonToday && mins >= streakAt && !has('streak')) return msg('streak', s.streak);
  if (s.practicedToday) return null; // never nag someone who already practiced today
  if (s.daysInactive >= 3 && mins >= rmin && !has('comeback') && s.daysInactive % 2 === 1) return msg('comeback', s.daysInactive);
  if (s.daysInactive < 3 && mins >= rmin && !has('practice') && !has('comeback')) return msg('practice', 0);
  if (s.dueWords >= 5 && mins >= dueAt && !has('due') && has('practice')) return msg('due', s.dueWords);
  return null;
}
