// Notification decision logic + playful message pools. Pure functions, unit tested.
export const POOLS = {
  practice: {
    ar: ['وقت الإنجليزي/الألماني يا بطل! 10 دقايق بس وتكسب نقاط 💪', 'الدروس مستنياك. نص ساعة النهارده تفرق كتير!', 'كلمة النهارده بتقول: "ابدأ". يلا نتعلم؟', 'المدرس جاهز وأنت فين؟ 😄'],
    en: ["Hey champ! 10 minutes today keeps your progress alive.", "Your lessons are waiting. Just one quick lesson?", "Knock knock! Time to practice 😄", "Small steps, big results. Ready?"],
    de: ['Hallo! Heute 10 Minuten üben und Punkte sammeln 💪', 'Deine Lektion wartet auf dich.', 'Klopf, klopf! Zeit zum Lernen 😄', 'Kleine Schritte, große Wirkung. Bereit?']
  },
  streak: {
    ar: ['سلسلتك ({n} يوم) في خطر! 🔥 درس صغير ينقذها.', '{n} يوم ورا بعض... متضيعهاش دلوقتي! 🔥', 'لسه مذاكرتش النهارده. سلسلة الـ{n} يوم محتاجاك!'],
    en: ["Your {n}-day streak is in danger! 🔥 One quick lesson saves it.", "{n} days in a row... don't lose it now! 🔥", "You haven't practiced today. Your {n}-day streak needs you!"],
    de: ['Deine {n}-Tage-Serie ist in Gefahr! 🔥 Eine kurze Lektion rettet sie.', '{n} Tage in Folge... verlier sie jetzt nicht! 🔥', 'Heute noch nicht geübt. Deine {n}-Tage-Serie braucht dich!']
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
const fill = (s, n) => s.replace('{n}', n);
export function localParts(ts, tz) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(ts));
  const g = t => f.find(p => p.type === t).value; return { day: `${g('year')}-${g('month')}-${g('day')}`, hour: +g('hour') % 24, minute: +g('minute') };
}
/** state: {enabled, reminderTime 'HH:MM', tz, uiLang, practicedToday, streak, dueWords, daysInactive, sentToday:[kinds], now}
 *  returns {kind,title,body} or null. Max 2 pushes/day, one per kind/day, never after 22:30 or before 08:00 local. */
export function decide(s) {
  if (!s.enabled) return null;
  const { day, hour, minute } = localParts(s.now, s.tz); const mins = hour * 60 + minute;
  if (mins < 8 * 60 || mins > 22 * 60 + 30) return null;
  if (s.sentToday.length >= 2) return null;
  const [rh, rm] = (s.reminderTime || '19:00').split(':').map(Number); const rmin = rh * 60 + rm; const lang = POOLS.practice[s.uiLang] ? s.uiLang : 'ar';
  const seed = Number(day.replace(/-/g, '')); const has = k => s.sentToday.includes(k);
  const msg = (kind, n) => ({ kind, title: 'Lingua Academy', body: fill(pick(POOLS[kind][lang], seed + n), n) });
  if (s.practicedToday) return null; // never nag someone who already practiced today
  if (s.daysInactive >= 3 && mins >= rmin && !has('comeback') && s.daysInactive % 2 === 1) return msg('comeback', s.daysInactive);
  if (s.daysInactive < 3 && mins >= rmin && !has('practice') && !has('comeback')) return msg('practice', 0);
  if (s.streak > 0 && mins >= Math.max(rmin + 60, 20 * 60) && !has('streak')) return msg('streak', s.streak);
  if (s.dueWords >= 5 && mins >= rmin && !has('due') && has('practice')) return msg('due', s.dueWords);
  return null;
}
