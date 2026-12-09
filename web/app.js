// Lingua Academy web client. No secrets here: all AI/TTS calls go through the backend.
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I18N = {
  ar: { progress:'تقدمي',curLevel:'المستوى الحالي',unitL:'الوحدة',lessonL:'الدرس',lastDone:'آخر درس خلصته',left:'دروس متبقية',levelPct:'تقدم المستوى',wordsLearned:'كلمات متعلمة',wordsMastered:'كلمات متقنة',grammarStudied:'قواعد اتدرست',grammarNot:'قواعد لسه',examsH:'نتايج الاختبارات',skillsH:'المهارات',strong:'الأقوى',weak:'تحتاج شغل',studyTime:'وقت التعلم',map:'خريطة التقدم',contin:'كمّل من حيث وقفت',noExams:'مفيش اختبارات لسه',cmp:'مكتمل',inp:'جاري',nst:'لم يبدأ',rev:'يحتاج مراجعة',fld:'لم ينجح',lvlExam:'امتحان المستوى النهائي لسه مش متاح، فمفيش مستوى اتعلّم عليه نجاح.',notAssessed:'لم يتم تقييمها بعد',min:'د',hr:'س',unitWord:'وحدة',levelWord:'المستوى',allDone:'خلصت كل الدروس المتاحة', home: 'الرئيسية', learn: 'الدروس', words: 'الكلمات', me: 'حسابي', admin: 'الإدارة', login: 'تسجيل الدخول', register: 'إنشاء حساب', email: 'البريد الإلكتروني', password: 'كلمة المرور', name: 'الاسم', forgot: 'نسيت كلمة المرور؟', continue: 'متابعة', start: 'ابدأ', next: 'التالي', check: 'تحقق', xp: 'نقاط', streak: 'أيام متتالية', lessons: 'دروس', due: 'كلمات للمراجعة', teacher: 'المدرس', female: 'صوت بنت', male: 'صوت رجل', speed: 'السرعة', slow: 'بطيء', normal: 'عادي', fast: 'سريع', theme: 'المظهر', uiLang: 'لغة الواجهة', learning: 'لغة التعلم', logout: 'تسجيل الخروج', correct: 'صحيح!', wrong: 'غير صحيح', answer: 'الإجابة الصحيحة', vocab: 'الكلمات', grammar: 'القاعدة', dialogue: 'المحادثة', practice: 'تدريب', quiz: 'اختبار الدرس', finish: 'إنهاء', score: 'درجتك', passed: 'نجحت! تم فتح الدرس التالي', failed: 'محتاج 70% على الأقل. حاول تاني', retry: 'إعادة', addWord: 'أضف للقاموس', saved: 'تم الحفظ', again: 'مرة تانية', hard: 'صعب', good: 'جيد', easy: 'سهل', noDue: 'مفيش كلمات للمراجعة دلوقتي. أضف كلمات من الدروس.', daily: 'هدف اليوم', explain: 'الشرح', offline: 'أنت غير متصل. المحتوى المحفوظ فقط متاح.', hear: 'استمع', type: 'اكتب إجابتك', ordHint: 'رتّب الكلمات', reset: 'إعادة تعيين', send: 'إرسال', newpw: 'كلمة مرور جديدة', sent: 'لو البريد موجود، هيوصلك رابط الاستعادة خلال ثواني. مش لاقيه في الوارد؟ بص على مجلد السبام (Spam).', show: 'إظهار الترجمة', hide: 'إخفاء الترجمة', fav: 'مفضلة', locked: 'مقفول' , chat:'المدرس',placement:'اختبار تحديد المستوى',plan:'خطتك',planTitle:'خطة التعلم',goal:'هدفك',minutes:'دقائق يوميا',g_travel:'السفر',g_study:'الدراسة',g_work:'العمل',g_conversation:'المحادثة',make:'أنشئ الخطة',yourLevel:'مستواك',testResult:'نتيجة اختبار تحديد المستوى',commonForm:'الصيغة الأشهر',checking:'بنتأكد من إجابتك…',pathLevel:'مستواك في المسار دلوقتي',pathNote:'المسار بيمشي درس ورا درس من أول درس لسه مخلصتوش، فالسطر اللي فوق هو مكانك الحقيقي. نتيجة الاختبار بتفتح مستويات للمراجعة، والمستوى اللي بعده بيتفتح باختبار نهاية المستوى.',belowA1:'نتيجة الاختبار أقل من A1 تقريبا، فهنبدأ من الأول.',notif:'الإشعارات',notifTime:'وقت التذكير',enableNotif:'تفعيل التذكيرات',notifOn:'مفعّلة',notifBlocked:'المتصفح رافض الإشعارات',notifUnsupported:'المتصفح مش بيدعم الإشعارات هنا',typeMsg:'اكتب رسالتك...',aiOff:'المدرس الذكي غير مفعّل على الخادم لسه (محتاج مفتاح Gemini).',scenario:'الموقف',clear:'مسح المحادثة',corr:'تصحيح',better:'أنسب',notes:'ملاحظة',placementIntro:'اختبار قصير (قراءة، قواعد، استماع) لتحديد مستواك. الإجابة بالتخمين ممكن تبوّظ النتيجة، فأجب بصدق.',submit:'تسليم',daily2:'اليوم',tip:'تقييم التحدث والكتابة هيتضاف لاحقا',remaining:'متبقي اليوم', connFail:'تعذر الاتصال بالسيرفر. اتأكد إن النت شغال وجرّب تاني.', tryAgain:'جرّب تاني', connecting:'بيتم الاتصال…' },
  en: { progress:'Progress',curLevel:'Current level',unitL:'Unit',lessonL:'Lesson',lastDone:'Last completed lesson',left:'Lessons left',levelPct:'Level progress',wordsLearned:'Words learned',wordsMastered:'Words mastered',grammarStudied:'Grammar studied',grammarNot:'Grammar not yet studied',examsH:'Exam results',skillsH:'Skills',strong:'Strongest',weak:'Needs work',studyTime:'Study time',map:'Progress map',contin:'Continue where you left off',noExams:'No exams yet',cmp:'Completed',inp:'In progress',nst:'Not started',rev:'Needs review',fld:'Not passed',lvlExam:'The final level exam is not available yet, so no level is marked as passed.',notAssessed:'Not assessed yet',min:'min',hr:'h',unitWord:'Unit',levelWord:'Level',allDone:'All available lessons are done', home: 'Home', learn: 'Learn', words: 'Words', me: 'Me', admin: 'Admin', login: 'Sign in', register: 'Create account', email: 'Email', password: 'Password', name: 'Name', forgot: 'Forgot password?', continue: 'Continue', start: 'Start', next: 'Next', check: 'Check', xp: 'XP', streak: 'Day streak', lessons: 'Lessons', due: 'Words due', teacher: 'Teacher', female: 'Female voice', male: 'Male voice', speed: 'Speed', slow: 'Slow', normal: 'Normal', fast: 'Fast', theme: 'Theme', uiLang: 'Interface language', learning: 'Learning', logout: 'Sign out', correct: 'Correct!', wrong: 'Not quite', answer: 'Correct answer', vocab: 'Vocabulary', grammar: 'Grammar', dialogue: 'Dialogue', practice: 'Practice', quiz: 'Lesson quiz', finish: 'Finish', score: 'Your score', passed: 'Passed! Next lesson unlocked', failed: 'You need at least 70%. Try again', retry: 'Retry', addWord: 'Add to dictionary', saved: 'Saved', again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy', noDue: 'No words due. Add words from lessons.', daily: 'Today', explain: 'Explanation', offline: 'You are offline. Only saved content is available.', hear: 'Listen', type: 'Type your answer', ordHint: 'Arrange the words', reset: 'Reset', send: 'Send', newpw: 'New password', sent: 'If the email exists, a reset link was sent. Not in your inbox? Check your Spam/Junk folder.', show: 'Show translation', hide: 'Hide translation', fav: 'Favorite', locked: 'Locked' , chat:'Teacher',placement:'Placement test',plan:'Your plan',planTitle:'Learning plan',goal:'Your goal',minutes:'Minutes per day',g_travel:'Travel',g_study:'Study',g_work:'Work',g_conversation:'Conversation',make:'Create plan',yourLevel:'Your level',testResult:'Placement test result',commonForm:'Most common form',checking:'Checking your answer…',pathLevel:'Your level on the path right now',pathNote:'The path moves lesson by lesson from the first lesson you have not finished, so the line above is where you really are. The test result opens levels for review; the next level unlocks with its final exam.',belowA1:'The test result is below A1, so we start from the beginning.',notif:'Notifications',notifTime:'Reminder time',enableNotif:'Enable reminders',notifOn:'On',notifBlocked:'Notifications are blocked in this browser',notifUnsupported:'Notifications are not supported here',typeMsg:'Type your message...',aiOff:'The AI teacher is not configured on the server yet (Gemini key needed).',scenario:'Scenario',clear:'Clear chat',corr:'Correction',better:'More natural',notes:'Note',placementIntro:'A short test (reading, grammar, listening) to find your level. Guessing can skew the result, so answer honestly.',submit:'Submit',daily2:'Today',tip:'Speaking and writing assessment will be added later',remaining:'left today', connFail:'Could not reach the server. Check your connection and try again.', tryAgain:'Try again', connecting:'Connecting…' },
  de: { progress:'Fortschritt',curLevel:'Aktuelles Niveau',unitL:'Einheit',lessonL:'Lektion',lastDone:'Zuletzt abgeschlossen',left:'Verbleibende Lektionen',levelPct:'Niveau-Fortschritt',wordsLearned:'Gelernte Wörter',wordsMastered:'Beherrschte Wörter',grammarStudied:'Grammatik gelernt',grammarNot:'Grammatik offen',examsH:'Prüfungsergebnisse',skillsH:'Fertigkeiten',strong:'Am stärksten',weak:'Übungsbedarf',studyTime:'Lernzeit',map:'Fortschrittskarte',contin:'Dort weitermachen, wo du aufgehört hast',noExams:'Noch keine Prüfungen',cmp:'Abgeschlossen',inp:'Begonnen',nst:'Nicht begonnen',rev:'Wiederholen',fld:'Nicht bestanden',lvlExam:'Die Abschlussprüfung des Niveaus gibt es noch nicht, daher gilt kein Niveau als bestanden.',notAssessed:'Noch nicht bewertet',min:'Min',hr:'Std',unitWord:'Einheit',levelWord:'Niveau',allDone:'Alle verfügbaren Lektionen sind erledigt', home: 'Start', learn: 'Lernen', words: 'Wörter', me: 'Ich', admin: 'Admin', login: 'Anmelden', register: 'Konto erstellen', email: 'E-Mail', password: 'Passwort', name: 'Name', forgot: 'Passwort vergessen?', continue: 'Weiter', start: 'Start', next: 'Weiter', check: 'Prüfen', xp: 'XP', streak: 'Tage in Folge', lessons: 'Lektionen', due: 'Fällige Wörter', teacher: 'Lehrer', female: 'Weibliche Stimme', male: 'Männliche Stimme', speed: 'Tempo', slow: 'Langsam', normal: 'Normal', fast: 'Schnell', theme: 'Design', uiLang: 'Oberflächensprache', learning: 'Lernsprache', logout: 'Abmelden', correct: 'Richtig!', wrong: 'Nicht ganz', answer: 'Richtige Antwort', vocab: 'Wortschatz', grammar: 'Grammatik', dialogue: 'Dialog', practice: 'Übung', quiz: 'Lektionstest', finish: 'Fertig', score: 'Dein Ergebnis', passed: 'Bestanden! Nächste Lektion frei', failed: 'Mindestens 70 % nötig. Nochmal', retry: 'Wiederholen', addWord: 'Zum Wörterbuch', saved: 'Gespeichert', again: 'Nochmal', hard: 'Schwer', good: 'Gut', easy: 'Leicht', noDue: 'Keine fälligen Wörter.', daily: 'Heute', explain: 'Erklärung', offline: 'Offline. Nur gespeicherte Inhalte.', hear: 'Anhören', type: 'Antwort eingeben', ordHint: 'Wörter ordnen', reset: 'Zurücksetzen', send: 'Senden', newpw: 'Neues Passwort', sent: 'Falls die E-Mail existiert, wurde ein Link gesendet.', show: 'Übersetzung zeigen', hide: 'Übersetzung verbergen', fav: 'Favorit', locked: 'Gesperrt' , chat:'Lehrer',placement:'Einstufungstest',plan:'Dein Plan',planTitle:'Lernplan',goal:'Dein Ziel',minutes:'Minuten pro Tag',g_travel:'Reisen',g_study:'Studium',g_work:'Beruf',g_conversation:'Gespräch',make:'Plan erstellen',yourLevel:'Dein Niveau',testResult:'Ergebnis des Einstufungstests',commonForm:'Übliche Form',checking:'Antwort wird geprüft…',pathLevel:'Dein aktuelles Niveau im Lernpfad',pathNote:'Der Lernpfad läuft Lektion für Lektion ab der ersten nicht abgeschlossenen Lektion, deshalb steht oben, wo du wirklich bist. Das Testergebnis öffnet Niveaus zum Wiederholen; das nächste Niveau wird mit der Abschlussprüfung freigeschaltet.',belowA1:'Das Testergebnis liegt unter A1, wir beginnen von vorn.',notif:'Benachrichtigungen',notifTime:'Erinnerungszeit',enableNotif:'Erinnerungen aktivieren',notifOn:'An',notifBlocked:'Benachrichtigungen sind blockiert',notifUnsupported:'Hier nicht unterstützt',typeMsg:'Nachricht eingeben...',aiOff:'Der KI-Lehrer ist auf dem Server noch nicht eingerichtet (Gemini-Schlüssel nötig).',scenario:'Situation',clear:'Chat löschen',corr:'Korrektur',better:'Natürlicher',notes:'Hinweis',placementIntro:'Ein kurzer Test (Lesen, Grammatik, Hören). Raten verfälscht das Ergebnis, antworte ehrlich.',submit:'Abgeben',daily2:'Heute',tip:'Sprechen und Schreiben werden später bewertet',remaining:'heute übrig', connFail:'Server nicht erreichbar. Prüfe die Verbindung und versuch es erneut.', tryAgain:'Nochmal versuchen', connecting:'Verbinden…' }
};
const ICON = { home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', learn: 'M12 3L1 9l11 6 9-4.9V17h2V9zM5 13.2v4L12 21l7-3.8v-4L12 17z', chat: 'M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', words: 'M4 4h12a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2zM20 7v13H8', me: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-5 0-9 2.5-9 6v2h18v-2c0-3.5-4-6-9-6z', admin: 'M22.7 19l-9.1-9.1a6 6 0 0 0-7.5-7.5l3.5 3.5-2.8 2.8L3.3 5.2a6 6 0 0 0 7.5 7.5l9.1 9.1z', sound: 'M3 9v6h4l5 4V5L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z', slow: 'M4 14c0-4 3-7 7-7s7 3 7 7zM2 17h20M19 9l2-2', plus: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z', fire: 'M12 2c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-9z', star: 'M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.5 5.7 21l1.5-7L2 9.3l7-.8z', book: 'M4 4h12a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2zM8 8h6', mic: 'M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11z', bell: 'M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6V11a6 6 0 0 0-5-5.9V4a1 1 0 0 0-2 0v1.1A6 6 0 0 0 6 11v5l-2 2v1h16v-1z', female: 'M12 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm-1 11v3H8v2h3v4h2v-4h3v-2h-3v-3z', male: 'M14 2v2h4.6l-5.1 5.1a6 6 0 1 0 1.4 1.4L20 5.4V10h2V2zM9 20a4 4 0 1 1 0-8 4 4 0 0 1 0 8z' };
const ic = (n, sz = 20) => n === 'slow' ? `<span class="slowt">${t('slow')}</span>` : `<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="currentColor" stroke="none" aria-hidden="true" style="vertical-align:middle"><path d="${ICON[n]}"/></svg>`;
const S = { token: localStorage.getItem('tok'), user: null, stats: null, ui: localStorage.getItem('ui') || 'ar', offline: false, flushing: false, netDown: false };
const t = k => (I18N[S.ui] || I18N.en)[k] ?? I18N.en[k] ?? k;
function applyUi() { document.documentElement.lang = S.ui; document.documentElement.dir = S.ui === 'ar' ? 'rtl' : 'ltr'; const th = localStorage.getItem('theme') || S.user?.settings.theme || 'auto'; document.documentElement.dataset.theme = th === 'auto' ? (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light') : th; renderTop(); const tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.content = document.documentElement.dataset.theme === 'dark' ? '#12132a' : '#4f46e5'; }

const SUN = 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2v3h-2zM11 20h2v3h-2zM1 11h3v2H1zM20 11h3v2h-3zM4.2 5.6l1.4-1.4 2.1 2.1-1.4 1.4zM16.3 17.7l1.4-1.4 2.1 2.1-1.4 1.4zM4.2 18.4l2.1-2.1 1.4 1.4-2.1 2.1zM16.3 6.3l2.1-2.1 1.4 1.4-2.1 2.1z', MOON = 'M21 13.2A9 9 0 0 1 10.8 3 9 9 0 1 0 21 13.2z';
const curTheme = () => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
function renderTop() {
  let el = document.getElementById('top'); if (!el) { el = document.createElement('div'); el.id = 'top'; document.body.prepend(el); }
  const d = curTheme() === 'dark';
  el.innerHTML = `<b class="brand">Lingua</b><div class="tgl" role="group" aria-label="theme"><button type="button" data-th="light" class="${d ? '' : 'on'}" aria-label="Light" aria-pressed="${!d}"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="${SUN}"/></svg></button><button type="button" data-th="dark" class="${d ? 'on' : ''}" aria-label="Dark" aria-pressed="${d}"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="${MOON}"/></svg></button></div>`;
  el.querySelectorAll('[data-th]').forEach(b => b.onclick = () => setTheme(b.dataset.th));
}
async function setTheme(v) {
  localStorage.setItem('theme', v); if (S.user) S.user.settings.theme = v; applyUi();
  if (S.token) { try { await api('/me', { method: 'PUT', body: { settings: { theme: v } } }); } catch { } }
}

// Haram, the pyramid kid. Moods: idle, happy, celebrate, sad, think, wave, wow. Animated with CSS (see .mascot rules); unknown moods fall back to idle.
const MOODS = ['idle', 'happy', 'celebrate', 'sad', 'think', 'wave', 'wow'];
const HE = m => {
  const ink = '#2a1d1a', br = '#4a2f27';
  const eye = (x, d) => m === 'happy' || m === 'celebrate' ? `<path d="M${x - 5} 47 Q${x} 40 ${x + 5} 47" stroke="${ink}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`
    : `<g class="eye"><circle cx="${x + (m === 'think' ? 1.2 : 0)}" cy="${46 + (m === 'think' ? -1.6 : 0)}" r="${m === 'wow' ? 5.6 : 4.6}" fill="${ink}"/><circle cx="${x + 1.5 + (m === 'think' ? 1.2 : 0)}" cy="${44.4 + (m === 'think' ? -1.6 : 0)}" r="1.6" fill="#fff"/></g>`;
  const brows = m === 'sad' ? `<path d="M24 38 L36 35 M56 38 L44 35" stroke="${br}" stroke-width="2.4" stroke-linecap="round"/>`
    : m === 'think' ? `<path d="M25 38 L36 37 M44 33 Q50 31 56 34" stroke="${br}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
    : m === 'wow' ? `<path d="M25 35 Q31 31 37 35 M43 35 Q49 31 55 35" stroke="${br}" stroke-width="2.4" fill="none" stroke-linecap="round"/>` : '';
  return eye(31) + eye(49) + brows;
};
const HM = m => ({
  sad: '<path d="M35 59 Q40 53 45 59" stroke="#4a2f27" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
  happy: '<path d="M34 55 Q40 66 46 55Z" fill="#fff" stroke="#4a2f27" stroke-width="2.4" stroke-linejoin="round"/>',
  celebrate: '<path d="M33 54 Q40 70 47 54Z" fill="#7a2e2e" stroke="#4a2f27" stroke-width="2.4" stroke-linejoin="round"/><path d="M36 61 Q40 65 44 61 Q40 59 36 61Z" fill="#e9877d"/>',
  think: '<path d="M37 58 Q41 56 46 58" stroke="#4a2f27" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
  wow: '<ellipse cx="40" cy="59" rx="3.6" ry="4.4" fill="#7a2e2e" stroke="#4a2f27" stroke-width="2"/>',
}[m] || '<path d="M35 56 Q40 62 45 56" stroke="#4a2f27" stroke-width="2.6" fill="none" stroke-linecap="round"/>');
const HX = m => ({
  sad: '<path class="tear" d="M54 49 Q57 54 54 57 Q51 54 54 49Z" fill="#7ea6cf"/>',
  think: '<g class="dots"><circle cx="64" cy="14" r="2.2" fill="#8b8fb5"/><circle cx="70" cy="9" r="3" fill="#8b8fb5"/><circle cx="74" cy="2.5" r="3.8" fill="#8b8fb5"/></g>',
  celebrate: '<g class="spk"><path d="M10 18 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#fbbf24"/><path d="M68 22 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z" fill="#7c3aed"/><path d="M62 4 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2z" fill="#4f46e5"/></g><path class="arm l" d="M13 60 L4 44" stroke="#cf9a52" stroke-width="4.5" stroke-linecap="round"/><path class="arm r" d="M67 60 L76 44" stroke="#cf9a52" stroke-width="4.5" stroke-linecap="round"/>',
  wave: '<path class="arm wv" d="M67 60 L75 46" stroke="#cf9a52" stroke-width="4.5" stroke-linecap="round"/>',
  happy: '<g class="spk"><path d="M68 24 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z" fill="#fbbf24"/></g>',
}[m] || '');
const OWL = m => { m = MOODS.includes(m) ? m : 'idle'; return `<svg viewBox="0 0 80 80" aria-hidden="true" class="hm-${m}"><g class="body">
<circle cx="40" cy="14" r="9" fill="#f2cf7a" opacity=".9"/><circle cx="40" cy="14" r="5.5" fill="#e0a93f"/>
<path d="M40 14 L74 72 L6 72Z" fill="#e3b46a"/><path d="M40 14 L74 72 L40 72Z" fill="#cf9a52"/>
<path d="M18 52 L62 52 M26 38 L54 38 M10 66 L70 66" stroke="#b98443" stroke-width="1.6" opacity=".7"/>
${HE(m)}${HM(m)}<ellipse cx="25" cy="54" rx="4" ry="2.6" fill="#e9877d" opacity=".55"/><ellipse cx="55" cy="54" rx="4" ry="2.6" fill="#e9877d" opacity=".55"/>
<rect x="58" y="60" width="14" height="16" rx="2" fill="#4e7fa8" transform="rotate(8 65 68)"/><path d="M61 65 L69 66 M61 69 L69 70" stroke="#fff" stroke-width="1.4" transform="rotate(8 65 68)"/></g>${HX(m)}</svg>`; };
const mascot = (m, txt) => `<div class="mascot ${m}">${OWL(m)}<div class="say">${esc(txt)}</div></div>`;
function confetti(n = 36) { try { LinguaFX.play('win'); } catch { } if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const cols = ['#d9a441', '#7fae8f', '#7ea6cf', '#d98782', '#b9a6d9']; for (let i = 0; i < n; i++) { const e = document.createElement('i'); e.className = 'cf'; e.style.left = Math.random() * 100 + 'vw'; e.style.background = cols[i % cols.length]; e.style.animationDelay = Math.random() * .4 + 's'; document.body.appendChild(e); setTimeout(() => e.remove(), 2600); } }
function xpPop(x) { const e = document.createElement('div'); e.className = 'xpfloat'; e.textContent = '+' + x + ' XP'; document.body.appendChild(e); setTimeout(() => e.remove(), 1300); }
const CHEER = { ar: ['برافو! كمّل كده 👏', 'ممتاز، إجابة صح!', 'جامد! استمر'], en: ['Nice one!', 'Correct, keep going!', 'You got it!'] };
const OOPS = { ar: ['ولا يهمك، نتعلم من الغلطة 💪', 'قريب! بص على الإجابة الصح', 'محاولة حلوة، جرب اللي بعده'], en: ['No worries, mistakes teach us.', 'So close! Check the answer.', 'Good try, next one!'] };
const pick = a => a[Math.floor(Math.random() * a.length)];
function toast(m) { const e = $('#toast'); e.textContent = m; e.className = 'show'; clearTimeout(toast.t); toast.t = setTimeout(() => e.className = '', 2800); }
const inflight = new Map();
// ---- offline support: cached profile, queued writes, idempotent replay ----
// Writes that are safe to replay later go through the queue with a uuid (x-idem). The server stores the first
// response per uuid, so a retry after a lost response never counts twice (lesson XP, study minutes).
const QUEUEABLE = /^\/(lessons\/[^/]+\/complete|time|vocab\/add|vocab\/mistake|vocab\/\d+\/review|vocab\/\d+\/favorite|review\/cumulative\/answer|push\/settings)$/;
function cachedMe() { try { const raw = localStorage.getItem('me:last'); return raw ? JSON.parse(raw) : null; } catch { return null; } }
function saveMe(r) { try { const o = { user: r.user, stats: r.stats, at: Date.now() }; localStorage.setItem('me:' + r.user.id, JSON.stringify(o)); localStorage.setItem('me:last', JSON.stringify(o)); } catch { } }
function qKey() { return 'q:' + ((S.user && S.user.id) || 'anon'); }
function qRead() { try { return JSON.parse(localStorage.getItem(qKey()) || '[]'); } catch { return []; } }
function qWrite(a) { try { localStorage.setItem(qKey(), JSON.stringify(a)); } catch { } mirrorQueue(a); }
function mirrorQueue(items) {
  try { const BR = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.BackgroundRunner;
    if (!BR || !S.token || !S.user) return;
    BR.dispatchEvent({ label: 'lingualearn', event: 'queue', details: { uid: S.user.id, tok: S.token, items: items || qRead() } }).catch(() => { });
  } catch { }
}
function enqueue(method, path, body, idem) { const a = qRead(); a.push({ id: idem, m: method, p: path, b: body || null, at: Date.now() }); qWrite(a); return a.length; }
async function flushQueue() {
  if (S.flushing || !S.token) return; const a = qRead(); if (!a.length) { mirrorQueue(a); return; }
  S.flushing = true; let changed = false;
  try {
    while (a.length) {
      const it = a[0]; let r;
      try { r = await fetch('/api' + it.p, { method: it.m, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + S.token, 'x-idem': it.id }, body: it.b ? JSON.stringify(it.b) : undefined }); }
      catch { break; }
      if (r.status === 401) { break; }
      if (r.status >= 500) break;
      a.shift(); changed = true; qWrite(a);
    }
  } finally { S.flushing = false; }
  if (changed) { try { const r = await fetch('/api/me', { headers: { authorization: 'Bearer ' + S.token } }); if (r.ok) { const j = await r.json(); S.user = j.user; S.stats = j.stats; saveMe(j); S.offline = false; } } catch { } }
}
addEventListener('online', () => { S.offline = false; flushQueue(); healthCheck(); });
addEventListener('offline', () => { S.offline = true; });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { flushQueue(); healthCheck(); } });
// A real answer from the server is the only thing that clears a failed-request state (navigator.onLine alone is not trusted).
async function healthCheck() {
  try { const r = await fetch('/api/health', { cache: 'no-store' }); if (r.ok) { S.netDown = false; if (!S.token && S.retryAuth) S.retryAuth(); } } catch { }
}

async function api(path, opts = {}) {
  const key = (opts.method || 'GET') + path; // block duplicate in-flight identical requests (double taps)
  if (opts.method && opts.method !== 'GET' && inflight.has(key)) return inflight.get(key);
  const mut = !!opts.method && opts.method !== 'GET';
  // Sign-in calls carry no idempotency key: there is nothing to replay, and every extra header is one more thing a
  // cross-origin preflight can refuse (that is exactly what blocked login in 2.2.6). Queued offline writes keep it.
  const idem = mut && !/^\/auth\//.test(path) ? (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)) : '';
  const p = (async () => {
    let r;
    // A request that hangs must not leave the screen stuck: give up after 45s and let the caller offer a retry.
    const ac = typeof AbortController === 'function' ? new AbortController() : null;
    const tid = ac ? setTimeout(() => { try { ac.abort(); } catch { } }, 45000) : 0;
    try { r = await fetch('/api' + path, { method: opts.method || 'GET', headers: { 'content-type': 'application/json', ...(S.token ? { authorization: 'Bearer ' + S.token } : {}), ...(idem ? { 'x-idem': idem } : {}) }, body: opts.body ? JSON.stringify(opts.body) : undefined, ...(ac ? { signal: ac.signal } : {}) }); }
    catch (e) {
      S.netDown = true;
      // Never claim "you are offline" for a request that failed: it may be blocked, or the server may be slow. Say what happened.
      const er = new Error(t('connFail')); er.offline = true; er.net = true;
      if (mut && QUEUEABLE.test(path) && S.token) { enqueue(opts.method, path, opts.body, idem); er.queued = true; er.message = TX({ ar: 'اتحفظ على الجهاز وهيتزامن لما النت يرجع', en: 'Saved on this device - it will sync when you are online', de: 'Auf dem Geraet gespeichert - wird synchronisiert, sobald du online bist' }); }
      throw er;
    } finally { if (tid) clearTimeout(tid); }
    S.netDown = (r.status === 502 || r.status === 503 || r.status === 504); // server reachable but restarting: retryable, not offline
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && S.token) { S.token = null; localStorage.removeItem('tok'); S.user = null; S.offline = false; try { localStorage.removeItem('me:last'); } catch { } location.hash = '#/auth'; }
    if (!r.ok) throw new Error(j.error || 'Error ' + r.status);
    return j;
  })().finally(() => inflight.delete(key));
  if (mut) inflight.set(key, p); return p;
}
// ---------- audio ----------
let curAudio = null; const audioCache = new Map();
async function speak(text, lang, opts = {}, btn) {
  if (lang === 'ja') text = String(text).replace(/[（(][^）)]*[）)]/g, '');
  const st = S.user.settings; const voice = opts.voice || st.teacher; const speed = opts.speed || st.speed;
  const q = new URLSearchParams({ text, lang, voice, speed }).toString();
  btn?.classList.add('busy');
  try {
    let url = audioCache.get(q);
    if (!url) { const r = await fetch('/api/tts?' + q, { headers: { authorization: 'Bearer ' + S.token } }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Audio error'); url = URL.createObjectURL(await r.blob()); audioCache.set(q, url); }
    curAudio?.pause(); curAudio = new Audio(url); await curAudio.play();
  } catch (e) { toast(e.message); } finally { btn?.classList.remove('busy'); }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) { e.preventDefault(); speak(b.dataset.say, b.dataset.lang, { voice: b.dataset.voice, speed: b.dataset.speed }, b.classList.contains('play') ? b : null); } });
const playBtn = (text, lang, extra = '') => `<button class="play" aria-label="${t('hear')}" data-say="${esc(text)}" data-lang="${lang}" ${extra}>${ic('sound')}</button>`;
const slowBtn = (text, lang, voice = '') => `<button class="play slow" aria-label="${t('slow')}" data-say="${esc(text)}" data-lang="${lang}"${voice ? ` data-voice="${voice}"` : ''} data-speed="slow">${ic('slow')}</button>`;
const sentBtn = (text, lang, voice = '') => playBtn(text, lang, voice ? `data-voice="${voice}"` : '') + slowBtn(text, lang, voice);
const wordsSpan = (txt, lang) => esc(txt).split(/(\s+)/).map(w => /\S/.test(w) ? `<span class="tw" data-say="${w.replace(/[.,!?;:]/g, '')}" data-lang="${lang}" data-speed="slow">${w}</span>` : w).join('');
// ---------- layout ----------
const G = {
  ar: { guest: 'تجربة كضيف', guestWarn: 'أنت ضيف: تقدمك محفوظ على هذا الجهاز فقط وهيضيع لو مسحت بيانات التطبيق أو سجّلت دخول من جهاز تاني.', save: 'أنشئ حساب عشان تحفظ تقدمك', saveBtn: 'حفظ التقدم بحساب', guestIntro: 'جرّب بدون حساب', guestLogout: 'لو خرجت كضيف تقدمك هيضيع نهائيا. تكمل؟', guestAi: 'الضيف له عدد محدود من رسائل المدرس يوميا.', upTitle: 'احفظ تقدمك', themeAsk: 'اختار شكل التطبيق (تقدر تغيره في أي وقت من فوق)', light: 'فاتح', dark: 'داكن' },
  en: { guest: 'Try as guest', guestWarn: 'You are a guest: progress is tied to this device and is lost if you clear app data or sign in on another device.', save: 'Create an account to keep your progress', saveBtn: 'Save progress with an account', guestIntro: 'Try without an account', guestLogout: 'If you sign out as a guest your progress is lost for good. Continue?', guestAi: 'Guests get a smaller daily AI chat allowance.', upTitle: 'Keep your progress', themeAsk: 'Choose your look (change it any time at the top)', light: 'Light', dark: 'Dark' },
  de: { guest: 'Als Gast testen', guestWarn: 'Du bist Gast: Der Fortschritt hängt an diesem Gerät und geht verloren, wenn du App-Daten löschst oder dich woanders anmeldest.', save: 'Konto erstellen, um den Fortschritt zu behalten', saveBtn: 'Fortschritt mit Konto sichern', guestIntro: 'Ohne Konto ausprobieren', guestLogout: 'Beim Abmelden als Gast geht der Fortschritt endgültig verloren. Fortfahren?', guestAi: 'Gäste haben weniger KI-Chat pro Tag.', upTitle: 'Fortschritt behalten', themeAsk: 'Wähle dein Design (jederzeit oben änderbar)', light: 'Hell', dark: 'Dunkel' }
};
const g = k => (G[S.ui] || G.en)[k];
const app = $('#app');
function langBar() {
  const cur = S.user?.settings?.learning || 'en';
  return `<div class="langbar" role="tablist" aria-label="Language">${LANGS.map(l => `<button type="button" role="tab" aria-selected="${cur === l}" data-top="${l}" class="${cur === l ? 'on' : ''}"><span aria-hidden="true">${FLAG[l]}</span> ${LANGN[l]}</button>`).join('')}</div>`;
}
async function switchLang(l) {
  if (!S.user || S.user.settings.learning === l) return;
  try { await api('/me', { method: 'PUT', body: { settings: { learning: l } } }); } catch (e) { toast(e.message); return; }
  S.user.settings.learning = l; try { LinguaFX.play('tap'); } catch { }
  if (/^#\/(lesson|exam|progress|grammar|stories|story|plan|placement)/.test(location.hash)) location.hash = '#/'; else route();
  try { window.__lnSync && window.__lnSync(false); } catch { }
}
function shell(inner, tab) {
  const a = S.user.role === 'admin' ? `<a href="#/admin" class="${tab === 'admin' ? 'on' : ''}"><b>${ic('admin',22)}</b>${t('admin')}</a>` : '';
  app.innerHTML = `${langBar()}${S.netDown ? `<div class="offline">${t('offline')}</div>` : ''}${S.user.guest ? `<div class="banner"><div class="sp">${g('guestWarn')}</div><a class="btn" href="#/upgrade">${g('saveBtn')}</a></div>` : ''}${inner}<nav class="tabs"><a href="#/" class="${tab === 'home' ? 'on' : ''}"><b>${ic('home',22)}</b>${t('home')}</a><a href="#/learn" class="${tab === 'learn' ? 'on' : ''}"><b>${ic('learn',22)}</b>${t('learn')}</a><a href="#/chat" class="${tab === 'chat' ? 'on' : ''}"><b>${ic('chat',22)}</b>${t('chat')}</a><a href="#/words" class="${tab === 'words' ? 'on' : ''}"><b>${ic('words',22)}</b>${t('words')}</a><a href="#/me" class="${tab === 'me' ? 'on' : ''}"><b>${ic('me',22)}</b>${t('me')}</a>${a}</nav>`;
  app.querySelectorAll('[data-top]').forEach(b => b.onclick = () => switchLang(b.dataset.top));
  app.querySelectorAll('[data-pl],[data-gl],[data-sl]').forEach(b => b.closest('.seg')?.remove());
}

// active study time: counts only while the tab is visible and the user touched the screen in the last 45 s
let lastTouch = Date.now(); ['pointerdown', 'keydown', 'scroll'].forEach(ev => addEventListener(ev, () => { lastTouch = Date.now(); }, { passive: true }));
setInterval(() => { if (!S.token || !S.user || document.hidden || Date.now() - lastTouch > 45000) return; if (!/^#\/(lesson|review|chat|words|placement|learn|progress)/.test(location.hash)) return; api('/time', { method: 'POST', body: { lang: S.user.settings.learning, seconds: 15 } }).catch(() => { }); }, 15000);
const loading = () => app.innerHTML = '<div class="card row"><span class="spin"></span></div>';
const LANGN = { en: 'English', de: 'Deutsch', ja: '日本語' };
const LANGS = ['en', 'de', 'ja'], FLAG = { en: '🇬🇧', de: '🇩🇪', ja: '🇯🇵' };
// ---------- pages ----------
async function pAuth(mode = 'login') {
  applyUi();
  app.innerHTML = `<div style="padding-top:8vh"><div class="hero"><h1>Lingua Academy</h1><p>English · Deutsch · CEFR A1 → C1</p></div><div class="card"><div class="seg"><button class="${mode === 'login' ? 'on' : ''}" id="m1">${t('login')}</button><button class="${mode === 'register' ? 'on' : ''}" id="m2">${t('register')}</button></div>
  <form id="f">${mode === 'register' ? `<label>${t('name')}</label><input name="name" autocomplete="name">` : ''}<label>${t('email')}</label><input name="email" type="email" required autocomplete="email" class="ltr"><label>${t('password')}</label><input name="password" type="password" required minlength="8" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" class="ltr"><div class="err" id="e"></div><button type="submit" style="width:100%;margin-top:8px">${mode === 'login' ? t('login') : t('register')}</button><button type="button" class="ghost" id="rt" style="display:none;width:100%;margin-top:8px">↻ ${t('tryAgain')}</button></form>
  ${mode === 'register' ? `<p class="mut" style="font-size:.82rem">🔒 بالتسجيل، اسمك وبريدك وتاريخ التسجيل ومستواك ونقاطك وآخر نشاط ليك بتكون ظاهرة لمالك التطبيق. كلمة المرور مش بتظهر لحد. <a href="#/privacy">سياسة الخصوصية</a><br><span class="ltr">By registering, your name, email, sign-up date, level, XP and last activity are visible to the app owner. Your password is never visible.</span></p>` : ''}<p><a href="#/forgot">${t('forgot')}</a> · <a href="#/privacy">الخصوصية · Privacy</a></p><input id="gname" maxlength="60" autocomplete="name" placeholder="اسمك (مطلوب للدخول كضيف) · Your name (required for guest)" style="width:100%;margin-bottom:8px"><button type="button" class="ghost" id="gst" style="width:100%;margin-bottom:10px">${g('guest')}</button><p class="mut" style="font-size:.85rem">${g('guestIntro')}. ${g('guestWarn')}</p><div class="seg">${['ar', 'en', 'de'].map(l => `<button type="button" class="${S.ui === l ? 'on' : ''}" data-ui="${l}">${{ ar: 'العربية', en: 'English', de: 'Deutsch' }[l]}</button>`).join('')}</div></div></div>`;
  if (!localStorage.getItem('theme')) { const c = document.createElement('div'); c.className = 'card'; c.innerHTML = `<b>${g('themeAsk')}</b><div class="seg" style="margin-top:8px"><button type="button" data-th2="light">${g('light')}</button><button type="button" data-th2="dark">${g('dark')}</button></div>`; app.firstElementChild.insertBefore(c, app.querySelector('.card')); c.querySelectorAll('[data-th2]').forEach(b => b.onclick = () => { setTheme(b.dataset.th2); c.remove(); }); }
  $('#gst').onclick = async () => { const gn = ($('#gname').value || '').trim(); if (gn.length < 2) { toast('اكتب اسمك الأول عشان تدخل كضيف · Enter your name first'); $('#gname').focus(); return; } try { const r = await api('/auth/guest', { method: 'POST', body: { name: gn } }); S.token = r.token; localStorage.setItem('tok', r.token); S.user = r.user; location.hash = '#/'; route(); } catch (e) { toast(e.message); } };
  $('#m1').onclick = () => pAuth('login'); $('#m2').onclick = () => pAuth('register');
  app.querySelectorAll('[data-ui]').forEach(b => b.onclick = () => { S.ui = b.dataset.ui; localStorage.setItem('ui', S.ui); pAuth(mode); });
  // Sign-in always tries. A failed request keeps what he typed, says what actually happened, offers a retry, and retries
  // by itself when the connection is back (never a permanent "offline" state on the sign-in screen).
  let authTries = 0;
  const submitAuth = async e => {
    if (e && e.preventDefault) e.preventDefault();
    const form = $('#f'); if (!form) return;
    const f = Object.fromEntries(new FormData(form)); const btn = form.querySelector('button[type=submit]'); const err = $('#e'); const rt = $('#rt');
    if (rt) rt.style.display = 'none';
    if (btn) { btn.disabled = true; btn.textContent = t('connecting'); }
    try { const r = await api('/auth/' + mode, { method: 'POST', body: f }); S.retryAuth = null; authTries = 0; S.token = r.token; localStorage.setItem('tok', r.token); S.user = r.user; S.ui = r.user.settings.uiLang || S.ui; location.hash = '#/'; route(); }
    catch (er) {
      if (btn) { btn.disabled = false; btn.textContent = mode === 'login' ? t('login') : t('register'); }
      if (err) err.textContent = er.message;
      if (er.net) { if (rt) rt.style.display = 'block'; S.retryAuth = () => { if (authTries < 3) { authTries++; submitAuth(null); } }; }
    }
  };
  $('#f').onsubmit = submitAuth;
  $('#rt') && ($('#rt').onclick = () => submitAuth(null));
}
function pForgot() {
  app.innerHTML = `<div class="card" style="margin-top:10vh"><h2>${t('forgot')}</h2><form id="f"><label>${t('email')}</label><input name="email" type="email" required class="ltr"><button style="margin-top:10px">${t('send')}</button></form><p id="m"></p><a href="#/auth">←</a></div>`;
  $('#f').onsubmit = async e => {
    e.preventDefault();
    const btn = e.target.querySelector('button'), m = $('#m'), data = Object.fromEntries(new FormData(e.target));
    e.target.querySelector('input').blur(); // close the keyboard so the feedback below the button is visible
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; m.className = ''; m.textContent = '';
    try { await api('/auth/forgot', { method: 'POST', body: data }); m.className = 'fb ok'; m.textContent = t('sent'); }
    catch (er) { m.className = 'fb bad'; m.textContent = er.message; }
    btn.disabled = false; btn.textContent = t('send');
  };
}
function pReset(tok) {
  app.innerHTML = `<div class="card" style="margin-top:10vh"><h2>${t('newpw')}</h2><form id="f"><input name="password" type="password" minlength="8" required class="ltr"><button style="margin-top:10px">${t('continue')}</button></form><p id="m" class="err"></p></div>`;
  $('#f').onsubmit = async e => { e.preventDefault(); try { await api('/auth/reset', { method: 'POST', body: { token: tok, password: e.target.password.value } }); toast('OK'); location.hash = '#/auth'; } catch (er) { $('#m').textContent = er.message; } };
}
async function loadMe() {
  try { const r = await api('/me'); S.user = r.user; S.stats = r.stats; S.ui = r.user.settings.uiLang; localStorage.setItem('ui', S.ui); applyUi(); S.offline = false; saveMe(r); flushQueue(); prefetchOffline(); }
  catch (e) {
    const c = e.offline ? cachedMe() : null; // only a network failure may fall back; 401/403 must sign out
    if (!c || !c.user) throw e;
    S.user = c.user; S.stats = c.stats || null; S.ui = S.user.settings.uiLang || S.ui; localStorage.setItem('ui', S.ui); applyUi(); S.offline = true;
  }
}
// Keep the lessons of the current language on the device so the app opens and teaches offline.
function prefetchOffline() {
  try {
    if (!S.user || S.netDown) return;
    const lang = S.user.settings.learning, day = new Date().toISOString().slice(0, 10), k = 'prefetch:' + lang + ':' + day;
    if (localStorage.getItem(k)) return; localStorage.setItem(k, '1');
    const h = { authorization: 'Bearer ' + S.token };
    (async () => {
      try {
        const cur = await (await fetch('/api/curriculum', { headers: h })).json();
        const ids = []; const walk = o => { if (!o) return; if (Array.isArray(o)) return o.forEach(walk); if (typeof o === 'object') { if (o.id && o.lang === lang) ids.push(o.id); Object.values(o).forEach(walk); } };
        walk(cur);
        for (const id of [...new Set(ids)].slice(0, 60)) { try { await fetch('/api/lessons/' + id, { headers: h }); } catch { break; } }
      } catch { }
    })();
  } catch { }
}

const fmtT = s => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} ${t('hr')} ${m % 60} ${t('min')}` : `${m} ${t('min')}`; };
const ST = { completed: ['cmp', '#2f8a5b'], in_progress: ['inp', '#e39a1c'], not_started: ['nst', '#9a9cb8'], needs_review: ['rev', '#d97a2b'], failed: ['fld', '#c0504d'] };
const curLine = c => c ? `${t('levelWord')} ${c.level}${c.unit ? ` · ${t('unitL')} ${c.unit} · ${t('lessonL')} ${c.lessonOrder}` : ''}` : '';
async function langCards() {
  const o = await api('/progress');
  return o.languages.filter(x => x.lang === S.user.settings.learning).map(x => `<div class="card pcard"><div class="row"><h3 class="sp ltr">${LANGN[x.lang]}</h3><span class="chip">${x.current ? x.current.level : '-'}</span></div>
    <div class="mut">${x.totals.lessons ? (x.continue ? curLine(x.current) : t('allDone')) : ''}</div>
    <div class="bar" style="margin:10px 0"><i style="width:${x.current ? x.current.levelPct : 0}%"></i></div>
    <div class="row"><span class="mut sp">${t('levelPct')}: <b>${x.current ? x.current.levelPct : 0}%</b> · ${x.totals.done}/${x.totals.lessons}</span><a class="btn sm ghost" href="#/progress/${x.lang}">${t('progress')}</a></div>
    ${x.continue ? `<a class="btn" style="width:100%;margin-top:10px;text-decoration:none" href="#/lesson/${x.continue.id}" data-cont="${x.lang}">${t('contin')}</a>` : ''}</div>`).join('');
}
async function pProgress(langArg) {
  loading(); await loadMe(); const lang = S.user.settings.learning; const p = await api('/progress/' + lang); const wk = await api('/report/weekly').catch(() => null);
  const wkCard = !wk ? '' : (() => { const T = wk.thisWeek, L = wk.lastWeek, d = (a, b) => a === b ? '' : ` <span style="color:var(--${a > b ? 'ok' : 'bad'})">(${a > b ? '+' : '-'}${Math.abs(a - b)})</span>`; const mx = Math.max(1, ...wk.daily.map(x => x.xp)); return `<div class="card"><h3>📅 التقرير الأسبوعي · Weekly report</h3><div class="mut" style="font-size:.8rem">${wk.from} → ${wk.to}</div><div style="display:flex;align-items:flex-end;gap:6px;height:64px;margin:10px 0">${wk.daily.map(x => `<div style="flex:1;text-align:center"><div style="height:${Math.max(3, Math.round(x.xp / mx * 52))}px;background:linear-gradient(var(--pri),#7c3aed);border-radius:6px"></div><div class="mut" style="font-size:.65rem">${x.day.slice(8)}</div></div>`).join('')}</div>${[['⭐ XP', T.xp, L.xp], ['📘 دروس · Lessons', T.lessons, L.lessons], ['⏱ دقائق · Minutes', T.minutes, L.minutes], ['🧠 مراجعات · Reviews', T.reviews, L.reviews], ['📆 أيام نشطة · Active days', T.activeDays, L.activeDays]].map(([k, a, b]) => `<div class="row" style="padding:5px 0;border-bottom:1px solid var(--line)"><span class="sp">${k}</span><b>${a}${d(a, b)}</b></div>`).join('')}${T.avgScore !== null ? `<div class="row" style="padding:5px 0"><span class="sp">متوسط الدرجات · Avg score</span><b>${T.avgScore}%</b></div>` : ''}${wk.topMistakes.length ? `<div class="mut" style="margin-top:6px">أكثر أخطائك: ${wk.topMistakes.map(m => esc(m.item)).join(' · ')}</div>` : ''}${wk.tips.map(x => `<p class="mut ltr">💡 ${esc(x)}</p>`).join('')}</div>`; })();
  const kv = (k, v) => `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)"><span class="sp mut">${k}</span><b>${v}</b></div>`;
  const lv = p.levels.map(L => `<div class="card"><div class="row"><h3 class="sp">${t('levelWord')} ${L.level}</h3><span class="chip">${L.pct}%</span></div>${L.status === 'lessons_done_exam_pending' ? `<div class="mut" style="font-size:.85rem">${t('lvlExam')}</div><a class="btn" style="width:100%;text-decoration:none;margin-top:8px" href="#/exam/${lang}/${L.level}">📝 اختبار نهاية المستوى · Final exam ${L.level}</a>` : ''}${L.passed ? `<div class="row" style="margin-top:6px"><b style="color:var(--ok)">✔ ${L.certificate.overall}%</b><a href="/api/cert/${L.certificate.code}" target="_blank" rel="noopener">🎓 الشهادة · Certificate</a></div>` : ''}
    ${L.units.map(U => `<div style="margin-top:10px"><div class="row"><b class="sp">${t('unitWord')} ${U.unit}${U.title ? ` · <span class="ltr">${esc(U.title)}</span>` : ''}</b><span class="mut">${U.pct}%</span></div><div class="row" style="margin-top:6px">${U.lessons.map(l => `<a href="#/lesson/${l.id}" title="${esc(l.title)}" aria-label="${esc(l.title)}: ${t(ST[l.state][0])}" style="width:42px;height:42px;border-radius:50%;display:grid;place-items:center;color:#fff;text-decoration:none;font-weight:700;background:${ST[l.state][1]}">${l.order}</a>`).join('')}</div></div>`).join('')}</div>`).join('');
  const legend = Object.entries(ST).map(([k, [n, c]]) => `<span class="row" style="gap:6px"><i style="width:12px;height:12px;border-radius:50%;background:${c};display:inline-block"></i>${t(n)}</span>`).join('');
  const sk = p.skills.available;
  shell(`<div class="row" style="padding-top:10px"><h2 class="sp">${t('progress')}</h2><div class="seg" style="min-width:180px">${LANGS.map(l => `<button data-pl="${l}" class="${lang === l ? 'on' : ''}">${LANGN[l]}</button>`).join('')}</div></div>
  ${p.continue ? `<a class="btn" style="width:100%;text-decoration:none" href="#/lesson/${p.continue.id}">${t('contin')}</a>` : ''}
  <div class="card">${kv(t('curLevel'), p.current ? p.current.level : '-')}${kv(t('unitL'), p.current && p.current.unit ? `${p.current.unit} · ${esc(p.current.unitTitle || '')}` : '-')}${kv(t('lessonL'), p.current && p.current.lessonOrder ? `${p.current.lessonOrder} · ${esc(p.current.lessonTitle || '')}` : '-')}${kv(t('lastDone'), p.lastCompleted ? `${esc(p.lastCompleted.title)} (${p.lastCompleted.score}%)` : '-')}${kv(t('left'), p.totals.remaining)}${kv(t('levelPct'), (p.current ? p.current.levelPct : 0) + '%')}${kv(t('wordsLearned'), p.words.learned)}${kv(t('wordsMastered'), p.words.mastered)}${kv(t('grammarStudied'), `${p.grammar.studied}/${p.grammar.total}`)}${kv(t('grammarNot'), p.grammar.notStudied)}${kv(t('studyTime'), fmtT(p.time.totalSeconds))}${kv(t('streak'), S.stats.streak + (S.stats.streakFreezes > 0 ? ' ❄️' : ''))}
  <div class="mut" style="font-size:.8rem;margin-top:8px">${esc(p.words.masteredRule)}. ${esc(p.grammar.note)} ${esc(p.time.note)}</div></div>
  <div class="card"><h3>${t('skillsH')}</h3>${sk && sk.length ? `${sk.map(s => `<div class="row"><span class="sp">${esc(s.skill)}</span><b>${s.pct}%</b></div><div class="bar" style="margin:4px 0 8px"><i style="width:${s.pct}%"></i></div>`).join('')}<div class="mut" style="font-size:.85rem">${t('strong')}: <b>${esc(sk[0].skill)}</b> · ${t('weak')}: <b>${esc(sk[sk.length - 1].skill)}</b></div>` : ''}<div class="mut" style="font-size:.85rem">${p.skills.notAssessed.map(s => `${esc(s)}: ${t('notAssessed')}`).join(' · ')}<br>${esc(p.skills.note)}</div></div>
  <h3>${t('map')}</h3><div class="card row" style="font-size:.85rem">${legend}</div>${lv}
  ${wkCard}${p.levelHistory.length ? `<div class="card"><h3>سجل المستويات · Level history</h3>${p.levelHistory.map(h => `<div class="row" style="padding:5px 0;border-bottom:1px solid var(--line)"><span class="sp">${h.level} <span class="mut" style="font-size:.8rem">${new Date(h.at).toLocaleDateString()}</span></span><b style="color:${h.passed ? 'var(--ok)' : 'var(--bad)'}">${h.overall}% ${h.passed ? '✔' : '✘'}</b>${h.code ? `<a href="/api/cert/${h.code}" target="_blank" rel="noopener">🎓</a>` : ''}</div>`).join('')}</div>` : ''}<div class="card"><h3>${t('examsH')}</h3>${p.exams.length ? p.exams.slice(0, 30).map(e => `<div class="row" style="padding:5px 0;border-bottom:1px solid var(--line)"><span class="sp">${esc(e.title)} <span class="mut" style="font-size:.8rem">${new Date(e.at).toLocaleDateString()}</span></span><b style="color:${e.kind === 'placement' ? 'var(--pri)' : e.passed ? 'var(--ok)' : 'var(--bad)'}">${e.kind === 'placement' ? e.level : e.score + '%'}</b></div>`).join('') : `<div class="mut">${t('noExams')}</div>`}</div>`, 'home');
  app.querySelectorAll('[data-pl]').forEach(b => b.onclick = () => pProgress(b.dataset.pl));
}
async function pHome() {
  loading(); await loadMe(); const s = S.stats, st = S.user.settings; const lang = st.learning;
  const goal = Math.min(100, Math.round(s.todayXp / (st.dailyGoalMin || 30) * 100 * 3));
  let cards = ''; try { cards = await langCards(); } catch { }
  let mistN = 0; try { mistN = (await api('/vocab?mistakes=1&lang=' + lang)).words.length; } catch { }
  shell(`<div class="hero"><div class="row"><div><h2>${esc(S.user.name || '')} 👋</h2><div>${LANGN[lang]} · Lv ${s.level}</div></div><div class="sp"></div><div class="mascot wave" style="margin:0">${OWL('wave')}</div></div>
  <div class="row" style="margin-top:12px"><div class="stat sp">${ic('fire',22)}<b>${s.streak}</b>${t('streak')}${s.streakFreezes > 0 ? ' ❄️' : ''}</div><div class="stat sp">${ic('star',22)}<b>${s.xp}</b>${t('xp')}</div><div class="stat sp">${ic('book',22)}<b>${s.lessonsDone}/${s.lessonsTotal}</b>${t('lessons')}</div></div></div>
  ${cards}
  <div class="card"><b>${t('daily')}</b><div class="bar" style="margin:8px 0"><i style="width:${goal}%"></i></div></div>
  <div class="card row"><div class="sp"><b>${s.dueWords}</b> ${t('due')}</div><a class="btn" href="#/review">${t('start')}</a></div>
  <div class="card row"><div class="sp"><b>${TX(CUML('h'))}</b><div class="mut" style="font-size:.85rem">${TX(CUML('sub'))}</div></div><a class="btn" href="#/cum">${t('start')}</a></div>
  ${mistN ? `<div class="card row"><div class="sp"><b>${mistN}</b> ${TX({ ar: 'كلمة من غلطاتك للمراجعة', en: 'words from your mistakes', de: 'Wörter aus deinen Fehlern' })}</div><a class="btn" href="#/mistakes">${TX({ ar: 'راجع غلطاتي', en: 'Review my mistakes', de: 'Meine Fehler wiederholen' })}</a></div>` : ''}
  <div class="card row"><div class="sp"><b>${t('learning')}</b></div><div class="seg" style="min-width:200px">${LANGS.map(l => `<button data-l="${l}" class="${lang === l ? 'on' : ''}">${LANGN[l]}</button>`).join('')}</div></div>
  <div class="card row"><a class="btn sp" style="text-align:center;text-decoration:none" href="#/placement">${t('placement')}</a><a class="btn ghost sp" style="text-align:center;text-decoration:none;background:transparent;color:var(--pri);border:1.5px solid var(--pri)" href="#/plan">${t('plan')}</a></div><a class="btn" style="display:block;text-align:center;text-decoration:none" href="#/learn">${t('continue')}</a>`, 'home');
  app.querySelectorAll('[data-l]').forEach(b => b.onclick = async () => { await api('/me', { method: 'PUT', body: { settings: { learning: b.dataset.l } } }); pHome(); });
}
async function pLearn() {
  loading(); const c = await api('/curriculum'); await loadMe();
  shell(`<h2>${LANGN[c.lang]}</h2><a class="btn" style="display:block;text-align:center;text-decoration:none;margin-bottom:8px" href="#/grammar/${c.lang}">📘 القواعد · Grammar</a><a class="btn" style="display:block;text-align:center;text-decoration:none;margin-bottom:8px" href="#/stories/${c.lang}">📖 القصص · Stories</a><a class="btn" style="display:block;text-align:center;text-decoration:none;margin-bottom:8px" href="#/play">🎯 التحديات والمتصدرون · Challenges & leaderboard</a>` + (c.levels.length ? c.levels.map(l => `<div class="card"><h3><span class="chip">${l.level}</span></h3>${l.units[0]?.lessons[0]?.levelLocked ? `<p class="mut" style="background:var(--soft,#eef);border-radius:14px;padding:10px 12px">🔒 المستوى مقفول. انجح في اختبار نهاية المستوى السابق عشان يتفتح، أو اعمل <a href="#/placement">اختبار تحديد المستوى</a>.<br><span class="ltr">Locked: pass the previous level's final exam, or take the placement test.</span></p>` : ''}${l.units.map(u => `<h4 class="mut">${esc(u.title)}</h4>${u.lessons.map(x => `<a class="lesson ${x.locked ? 'locked' : ''}" href="#/lesson/${x.id}"><div class="dot ${x.done ? 'done' : ''}">${x.done ? '✓' : x.locked ? '🔒' : x.order}</div><div class="sp"><b class="ltr">${esc(x.title)}</b><div class="mut">${esc(x.goal)}</div></div>${x.score != null ? `<span class="chip">${x.score}%</span>` : ''}</a>`).join('')}`).join('')}</div>`).join('') : '<div class="card">—</div>'), 'learn');
}
// ---- lesson player ----
const norm = s => { let t = String(s).toLowerCase().normalize('NFC').replace(/[.,!?;:"“”¿]/g, '').replace(/\s+/g, ' ').trim(); if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(t)) t = t.replace(/[。、！？「」・，．\s]/g, ''); return t; };
// ---- tolerant answer matching (same rule as server/answers.mjs, used for lesson fill/translate) ----
const AR_MAP = [['أ', 'ا'], ['إ', 'ا'], ['آ', 'ا'], ['ٱ', 'ا'], ['ى', 'ي'], ['ة', 'ه'], ['ؤ', 'و'], ['ئ', 'ي']];
const CONTR = [
  [/\bcannot\b/g, 'can not'], [/\bcan not\b/g, 'can not'],
  [/\bi['’`]m\b/g, 'i am'], [/\byou['’`]re\b/g, 'you are'], [/\bwe['’`]re\b/g, 'we are'], [/\bthey['’`]re\b/g, 'they are'],
  [/\bhe['’`]s\b/g, 'he is'], [/\bshe['’`]s\b/g, 'she is'], [/\bit['’`]s\b/g, 'it is'], [/\bthat['’`]s\b/g, 'that is'],
  [/\bwhat['’`]s\b/g, 'what is'], [/\bwho['’`]s\b/g, 'who is'], [/\bwhere['’`]s\b/g, 'where is'], [/\bhow['’`]s\b/g, 'how is'],
  [/\bhere['’`]s\b/g, 'here is'], [/\bthere['’`]s\b/g, 'there is'], [/\bwhen['’`]s\b/g, 'when is'], [/\bwhy['’`]s\b/g, 'why is'],
  [/\bi['’`]ve\b/g, 'i have'], [/\byou['’`]ve\b/g, 'you have'], [/\bwe['’`]ve\b/g, 'we have'], [/\bthey['’`]ve\b/g, 'they have'],
  [/\bi['’`]ll\b/g, 'i will'], [/\byou['’`]ll\b/g, 'you will'], [/\bhe['’`]ll\b/g, 'he will'], [/\bshe['’`]ll\b/g, 'she will'], [/\bwe['’`]ll\b/g, 'we will'], [/\bthey['’`]ll\b/g, 'they will'], [/\bit['’`]ll\b/g, 'it will'],
  [/\bi['’`]d\b/g, 'i would'], [/\byou['’`]d\b/g, 'you would'], [/\bhe['’`]d\b/g, 'he would'], [/\bshe['’`]d\b/g, 'she would'], [/\bwe['’`]d\b/g, 'we would'], [/\bthey['’`]d\b/g, 'they would'],
  [/\bwon['’`]t\b/g, 'will not'], [/\bshan['’`]t\b/g, 'shall not'], [/\blet['’`]s\b/g, 'let us'], [/\b(\w+)n['’`]t\b/g, '$1 not'],
  [/\bgonna\b/g, 'going to'], [/\bwanna\b/g, 'want to'], [/\bgotta\b/g, 'got to'], [/\bkinda\b/g, 'kind of'], [/\boutta\b/g, 'out of'],
  [/\b(gibt|geht|ist|war|hat|hatte|macht|kommt|wird|kann|will|soll|weiß|hab|hast|wie|was|wer|da|dann)['’`]s\b/g, '$1 es'],
  [/\bim\b/g, 'in dem'], [/\bins\b/g, 'in das'], [/\bam\b/g, 'an dem'], [/\bans\b/g, 'an das'], [/\baufm\b/g, 'auf dem'], [/\baufs\b/g, 'auf das'],
  [/\bbeim\b/g, 'bei dem'], [/\bvom\b/g, 'von dem'], [/\bzum\b/g, 'zu dem'], [/\bzur\b/g, 'zu der'], [/\bdurchs\b/g, 'durch das'], [/\bfürs\b/g, 'für das'], [/\bums\b/g, 'um das']
];
const CJK = /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/;
const canon = s => { let t = String(s ?? '').normalize('NFKC').toLowerCase().replace(/[\u064b-\u0652\u0640\u200f\u200e]/g, ''); for (const [a, b] of AR_MAP) t = t.split(a).join(b); t = ' ' + t.replace(/\s+/g, ' ') + ' '; for (const [re, rep] of CONTR) t = t.replace(re, rep); t = t.replace(/ß/g, 'ss').replace(/['’`´"“”]/g, '').replace(/[.,!?;:،؛…()\[\]{}<>«»„¿¡~\-–—]/g, ' ').replace(/\s+/g, ' ').trim(); if (CJK.test(t)) t = t.replace(/[\s。、！？「」・，．　]/g, ''); return t; };
const bag = t => t.split(' ').filter(Boolean).sort().join(' ');
const lev = (a, b) => { if (a === b) return 0; const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let prev = Array.from({ length: n + 1 }, (_, j) => j), cur = new Array(n + 1); for (let i = 1; i <= m; i++) { cur[0] = i; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); const sw = prev; prev = cur; cur = sw; } return prev[n]; };
function matchAnswer(input, answers) {
  const got = canon(input); const list = (Array.isArray(answers) ? answers : [answers]).map(canon).filter(Boolean);
  const shown = (Array.isArray(answers) ? answers : [answers]).filter(x => String(x ?? '').trim())[0] || '';
  if (!got) return { ok: false, suggest: shown };
  if (list.includes(got)) return { ok: true, exact: true, suggest: shown };
  const gb = bag(got); for (const a of list) if (bag(a) === gb) return { ok: true, order: true, suggest: shown };
  let best = { d: Infinity, a: list[0] || '' }; for (const a of list) { const d = lev(got, a); if (d < best.d) best = { d, a }; }
  const L = Math.max(got.length, best.a.length);
  if (L >= 8 && best.d / L <= 0.12) return { ok: true, near: true, suggest: shown };
  return { ok: false, suggest: shown };
}

// Duolingo-style leave sheet: shown when leaving a lesson midway. Quit = lesson discarded.
function leaveSheet(go) {
  const L = { ar: ['هتخرج فعلًا؟ لازم تخلّص الدرس كله عشان يتحسب مكتمل. لو خرجت دلوقتي، تقدّم الدرس ده مش هيتحفظ وهتبدأه من الأول (دروسك اللي خلصتها قبل كده زي ما هي).', 'كمّل الدرس', 'خروج'], en: ["Leave for real? You have to finish the whole lesson for it to count as completed. If you leave now, this lesson's progress is not saved and you will start it again from the beginning (lessons you already finished stay as they are).", 'Continue lesson', 'Exit'], de: ['Wirklich beenden? Du musst die ganze Lektion abschließen, damit sie als erledigt zählt. Wenn du jetzt gehst, wird der Fortschritt dieser Lektion nicht gespeichert und du beginnst sie von vorn (bereits abgeschlossene Lektionen bleiben erhalten).', 'Lektion fortsetzen', 'Beenden'] }[S.ui] || {};
  const d = document.createElement('div'); d.id = 'leave'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  d.innerHTML = `<div class="sheet-bg"></div><div class="sheet">${mascot('sad', L[0])}<button id="lk" style="width:100%;margin-top:14px">${esc(L[1])}</button><button id="lq" class="ghost" style="width:100%;margin-top:8px;color:var(--bad);border-color:var(--bad)">${esc(L[2])}</button></div>`;
  document.body.appendChild(d); $('#lk').focus();
  const close = () => d.remove(); $('#lk').onclick = close; d.querySelector('.sheet-bg').onclick = close;
  $('#lq').onclick = () => { close(); S.leaveGuard = null; api('/lessons/' + (location.hash.split('/')[2] || '') + '/state', { method: 'DELETE' }).catch(() => { }); go(); };
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#/"]'); if (!a || !S.leaveGuard || !/^#\/lesson\//.test(location.hash)) return;
  if (!S.leaveGuard()) return; if (a.getAttribute('href') === location.hash) return;
  e.preventDefault(); e.stopPropagation(); leaveSheet(() => { location.hash = a.getAttribute('href'); });
}, true);
addEventListener('beforeunload', e => { if (S.leaveGuard && S.leaveGuard() && /^#\/lesson\//.test(location.hash)) { e.preventDefault(); e.returnValue = ''; } });
// Say-the-sentence practice (English and Japanese for now). Practice only: it never changes the lesson score and can always be skipped.
// Meaning pictures (web/vis.js). A word with no good picture simply has none.
const picOf = (lang, w) => { const n = ((window.VIS || {})[lang] || {})[String(w).split('（')[0].trim()]; return n === undefined ? '' : '/pic/' + n + '.webp'; };
const picImg = (u, c = '') => u ? `<img class="pimg ${c}" src="${u}" alt="" draggable="false" decoding="async">` : '';
// Picture practice: picture -> word, word -> picture, sound -> picture. Practice only (never changes the lesson score); wrong answers come back and go to mistake review. Japanese gets more of it.
function picSteps(L, lang) {
  const withPic = (L.vocab || []).filter(v => picOf(lang, v.w)); if (withPic.length < 2) return [];
  const pool = Object.keys((window.VIS || {})[lang] || {}); const shuf = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  const maxN = lang === 'ja' ? 5 : 3; const kinds = ['A', 'B', 'C', 'B', 'A']; const out = [];
  shuf(withPic).slice(0, maxN).forEach((v, n) => {
    const k = kinds[n % kinds.length], pic = picOf(lang, v.w), baseK = String(v.w).split('（')[0].trim();
    let others = shuf(withPic.filter(x => x !== v).map(x => x.w)); if (others.length < 3) others = others.concat(shuf(pool.filter(w => w !== baseK && !others.includes(w)))); others = others.slice(0, 3);
    const wl = w => { const lv = (L.vocab || []).find(x => x.w === w); const pr = lv ? lv.pron : ''; return lang === 'ja' ? `${String(w).split('（')[0]}${pr ? ' · ' + pr : ''}` : String(w); };
    const ws = shuf([v.w, ...others]); const ps = shuf([v.w, ...others]);
    let e;
    if (k === 'A') e = { type: 'mcq', q: pic, bigq: true, options: ws.map(wl), answer: ws.indexOf(v.w), why: `${v.w} = ${v.ar}`, vref: v };
    else e = { type: 'mcq', q: k === 'B' ? v.w : '🔊', say: k === 'C' ? v.w : '', options: ps.map(w => picOf(lang, w) || '❔'), answer: ps.indexOf(v.w), big: true, why: `${v.w} = ${v.ar}`, vref: v, sound: k === 'C' };
    out.push({ k: 'ex', e, quiz: false, noscore: true });
  });
  return out;
}
const SPEAK_LANGS = ['en', 'ja', 'de'];
function speakSteps(L, lang) {
  if (!SPEAK_LANGS.includes(lang)) return [];
  const c = (L.vocab || []).filter(v => v.ex && String(v.ex).length >= 3 && String(v.ex).length <= 90);
  if (!c.length) return [];
  const pickIdx = c.length <= 3 ? c.map((_, n) => n) : [0, Math.floor(c.length / 2), c.length - 1];
  return pickIdx.map(n => ({ k: 'speak', v: c[n], text: c[n].ex }));
}
const speakHtml = (s, lang) => `<div class="card"><span class="chip">🎤 ${S.ui === 'ar' ? 'قول الجملة' : 'Say it'}</span>${s.again ? ' <span class="chip">🔁 ' + (S.ui === 'ar' ? 'محاولة تانية' : 'Try again') + '</span>' : ''}<p class="mut">${S.ui === 'ar' ? 'اسمع الجملة وبعدين قولها بصوتك. اضغط الميكروفون، اتكلم، واضغط تاني.' : 'Listen, then say the sentence. Tap the mic, speak, tap again.'}</p>${picOf(lang, s.v.w) ? `<div class="vbig">${picImg(picOf(lang, s.v.w), 'bigimg')}</div>` : ''}<h3 class="ltr" style="direction:ltr">${esc(s.text)}</h3><p class="mut">${esc(s.v.ar || '')}${s.v.ex_ar ? ' · ' + esc(s.v.ex_ar) : ''}</p><div class="row">${sentBtn(s.text, lang, 'ava')}<button id="mic" class="mic" aria-label="mic">🎤</button></div><div id="micst" class="mut"></div><div id="spres"></div><div class="row" style="margin-top:10px"><button class="ghost" id="skp">${S.ui === 'ar' ? 'تخطي' : 'Skip'}</button><button id="spnx" style="display:none">${t('next')}</button></div></div>`;
async function pLesson(id) {
  loading(); const { lesson: L } = await api('/lessons/' + id); await loadMe(); const lang = L.lang;
  const steps = [{ k: 'explain' }, { k: 'vocab' }, ...(L.grammar ? [{ k: 'grammar' }] : []), ...(L.dialogue ? [{ k: 'dialogue' }] : []), ...picSteps(L, lang), ...L.exercises.map((e, i) => ({ k: 'ex', e, quiz: false })), ...(L.quiz || []).map(e => ({ k: 'ex', e, quiz: true })), ...speakSteps(L, lang), { k: 'result' }];
  let i = 0, right = 0, total = 0, showAr = true; const wrong = []; const missed = new Map();
  const baseW = w => String(w).split('（')[0].trim();
  // Which lesson word did this exercise test? (used to put mistakes into the word review)
  const matchVocab = e => { const ca = e.type === 'mcq' ? e.options[e.answer] : (e.answers ? e.answers[0] : e.answer); const q = String(e.q || e.prompt || ''); return L.vocab.find(v => { const b = baseW(v.w); return ca === v.ar || ca === v.w || ca === b || (b.length >= 3 && q.includes(b)); }); };
  // Ammar's rule (2:30 PM): leaving a lesson midway discards it. Nothing is saved mid-lesson; any old saved step is cleared on entry.
  api('/lessons/' + id + '/state', { method: 'DELETE' }).catch(() => { });
  const midLesson = () => i > 0 && steps[i].k !== 'result';
  S.leaveGuard = () => midLesson();
  const saveState = () => { };
  const head = () => `<div class="row" style="padding-top:12px"><a class="x" href="#/learn" aria-label="close">✕</a><div class="bar sp"><i style="width:${Math.round(i / (steps.length - 1) * 100)}%"></i></div></div>`;
  function render() {
    const s = steps[i]; let h = ''; saveState();
    if (s.k === 'explain') h = `<div class="card"><h2 class="ltr">${esc(L.title)}</h2><p class="mut">${esc(L.goal)}</p><h3>${t('explain')}</h3><p style="line-height:1.9">${esc(L.explain_ar)}</p><button id="nx">${t('next')}</button></div>`;
    if (s.k === 'vocab') h = `<div class="card"><h3>${t('vocab')}</h3>${L.vocab.map((v, n) => `<div class="vw">${picImg(picOf(lang, v.w), 'vpic')}${playBtn(v.w, lang)}<div class="sp"><div class="t ltr">${esc(v.w)} <span class="mut" style="font-weight:400;font-size:.8em">${esc(v.pos)}</span></div><div>${esc(v.ar)} · <span class="mut">${esc(v.pron)}</span></div>${(v.ipa || v.rel || v.ant || v.use || v.ex2) ? `<div class="mut" style="font-size:.78em">${v.ipa ? `<span class="ltr">${esc(v.ipa)}</span>` : ''}${v.rel ? `${v.ipa ? ' · ' : ''}${esc(v.rel)}` : ''}${v.ant ? `${(v.ipa || v.rel) ? ' · ' : ''}${esc(v.ant)}` : ''}${v.use ? `<br>${esc(v.use)}` : ''}${v.ex2 ? `<br><span class="ltr">${esc(v.ex2)}</span>${v.ex2_ar ? ` · ${esc(v.ex2_ar)}` : ''}` : ''}</div>` : ''}</div><button class="sm ghost" data-add="${n}">${ic('plus',16)}</button><button class="sm ghost" data-say="${esc(v.w)}" data-lang="${lang}" data-speed="slow">${ic('slow')}</button><div class="ltr mut vex">${sentBtn(v.ex, lang, 'ava')} ${wordsSpan(v.ex, lang)}${showAr ? `<br><span class="mut">${esc(v.ex_ar)}</span>` : ''}</div></div>`).join('')}<button id="nx" style="margin-top:10px">${t('next')}</button></div>`;
    if (s.k === 'grammar') h = `<div class="card"><h3>${t('grammar')}: <span class="ltr">${esc(L.grammar.title)}</span></h3><p style="line-height:1.9">${esc(L.grammar.ar)}</p>${L.grammar.examples.map(([a, b]) => `<div class="vw">${playBtn(a, lang) + slowBtn(a, lang, 'ava')}<div><div class="ltr"><b>${wordsSpan(a, lang)}</b></div><div class="mut">${esc(b)}</div></div></div>`).join('')}<button id="nx" style="margin-top:10px">${t('next')}</button></div>`;
    if (s.k === 'dialogue') h = `<div class="card"><div class="row"><h3 class="sp">${t('dialogue')}</h3><button class="sm ghost" id="tg">${showAr ? t('hide') : t('show')}</button></div>${L.dialogue.map(d => `<div class="bubble ${d.spk === 'B' ? 'b' : ''}"><div class="row"><button class="play sm" data-say="${esc(d.text)}" data-lang="${lang}" data-voice="${d.spk === 'B' ? 'male' : 'female'}">${ic('sound')}</button><div class="ltr">${wordsSpan(d.text, lang)}</div></div>${showAr ? `<div class="mut" style="margin-top:4px">${esc(d.ar)}</div>` : ''}</div>`).join('')}<p class="mut">A = ${t('female')} · B = ${t('male')}</p><button id="nx">${t('next')}</button></div>`;
    if (s.k === 'ex') h = exHtml(s.e, s.quiz, s.retry);
    if (s.k === 'speak') h = speakHtml(s, lang);
    if (s.k === 'result') { const sc = total ? Math.round(right / total * 100) : 100; h = `<div class="card" id="res"><span class="spin"></span></div>`; finish(sc); }
    app.innerHTML = head() + h + `<div style="height:20px"></div>`;
    if (s.k === 'ex') bindEx(s);
    if (s.k === 'speak') bindSpeak(s, lang);
    $('#nx') && ($('#nx').onclick = () => { i++; render(); window.scrollTo(0, 0); });
    $('#tg') && ($('#tg').onclick = () => { showAr = !showAr; render(); });
    app.querySelectorAll('[data-add]').forEach(b => b.onclick = async () => { const v = L.vocab[+b.dataset.add]; try { await api('/vocab/add', { method: 'POST', body: { lang, word: v.w, ar: v.ar, pron: v.pron, pos: v.pos, ex: v.ex, ex_ar: v.ex_ar } }); b.textContent = '✓'; b.disabled = true; toast(t('saved')); } catch (e) { toast(e.message); } });
  }
  function bindSpeak(s, lang) {
    let rec = null, stream = null, chunks = [], timer = null; const st = $('#micst'), mic = $('#mic');
    $('#skp').onclick = () => { i++; render(); window.scrollTo(0, 0); };
    $('#spnx').onclick = () => { i++; render(); window.scrollTo(0, 0); };
    mic.onclick = async () => {
      if (rec && rec.state === 'recording') { clearTimeout(timer); return rec.stop(); }
      if (!navigator.onLine) { st.textContent = TX({ ar: 'التحدث محتاج نت. تقدر تكمل الدرس وتضغط تخطي.', en: 'Speaking needs internet. You can continue and tap Skip.', de: 'Sprechen braucht Internet. Du kannst weiter und ueberspringen.' }); return; }
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { st.textContent = S.ui === 'ar' ? 'الجهاز ده مش بيسجل صوت. اضغط تخطي.' : 'This device cannot record audio. Tap Skip.'; return; }
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { st.textContent = S.ui === 'ar' ? 'الميكروفون مقفول. فعّله من إعدادات الإذن أو اضغط تخطي.' : 'Microphone blocked. Allow it in settings or tap Skip.'; return; }
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(m => MediaRecorder.isTypeSupported?.(m)) || ''; chunks = [];
      rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined); rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach(x => x.stop()); mic.textContent = '🎤'; mic.classList.remove('rec');
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        if (blob.size < 1500) { st.textContent = S.ui === 'ar' ? 'التسجيل قصير جدًا، جرّب تاني.' : 'Too short, try again.'; return; }
        const buf = new Uint8Array(await blob.arrayBuffer()); let bin = ''; for (let k = 0; k < buf.length; k += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(k, k + 0x8000));
        st.innerHTML = '<span class="spin"></span>'; mic.disabled = true;
        try {
          const r = await api('/speak/check', { method: 'POST', body: { lang, target: s.text, audio: btoa(bin), mime: blob.type || 'audio/webm' } });
          if (r.unclear) { st.textContent = r.message; mic.disabled = false; return; }
          st.textContent = '';
          if (!s.tried) { s.tried = true; if (!r.pass) missed.set(s.v.w, s.v); }
          const ar = S.ui === 'ar';
          const band = r.band || (r.pass ? 'correct' : 'close');
        const bandTxt = band === 'correct' ? (ar ? 'الجملة صح ✓' : 'Sentence correct ✓') : band === 'close' ? (ar ? 'قربت — راجع الكلمات' : 'Close — check the words') : (ar ? 'الجملة مختلفة' : 'Different sentence');
        $('#spres').innerHTML = mascot(r.pass ? 'happy' : 'sad', pick((r.pass ? CHEER : OOPS)[ar ? 'ar' : 'en'])) + `<div class="fb ${r.pass ? 'ok' : 'bad'}"><b>${bandTxt} · ${ar ? 'مطابقة الكلام' : 'word match'} ${r.score}%</b><div class="ltr mut" style="direction:ltr">${ar ? 'سمعتك: ' : 'Heard: '}${esc(r.transcript)}</div>${r.wrong_words.length ? `<div class="ltr">${ar ? 'راجع: ' : 'Check: '}${r.wrong_words.map(esc).join(' · ')}</div>` : ''}${r.tip_ar ? `<div>${esc(r.tip_ar)}</div>` : ''}</div>`;
          try { LinguaFX.play(r.pass ? 'ok' : 'bad'); } catch { }
          if (r.pass) { $('#spnx').style.display = ''; $('#skp').style.display = 'none'; $('#spnx').focus(); }
          mic.disabled = false;
        } catch (e) { st.textContent = e.message + (S.ui === 'ar' ? ' (تقدر تضغط تخطي)' : ' (you can tap Skip)'); mic.disabled = false; }
      };
      rec.start(); mic.textContent = '⏹'; mic.classList.add('rec'); st.textContent = S.ui === 'ar' ? 'بسجّل... اضغط تاني لما تخلّص' : 'Recording... tap again when done'; timer = setTimeout(() => rec.state === 'recording' && rec.stop(), 15000);
    };
  }
  const isTarget = x => { x = String(x || ''); return x.length > 1 && !/[\u0600-\u06FF]/.test(x) && /[A-Za-z\u00C0-\u024F\u3040-\u30FF\u4E00-\u9FFF]/.test(x); };
  // Listen-first: sentences in the target language always have a play button (before the answer for questions, after the answer for the full correct sentence).
  const saySrc = e => e.say ? e.say : e.vref && e.bigq ? '' : e.type === 'mcq' || e.type === 'tf' ? (isTarget(e.q) ? String(e.q).replace(/_{2,}/g, ' ') : '') : e.type === 'translate' && e.dir !== 'ar2t' ? (isTarget(e.prompt) ? e.prompt : '') : '';
  const fullSentence = e => e.vref ? '' : e.type === 'order' ? e.answer : e.type === 'fill' ? String(e.q).replace(/_{2,}/, e.answers[0]) : e.type === 'translate' && e.dir === 'ar2t' ? e.answers[0] : e.type === 'mcq' && isTarget(e.options[e.answer]) && String(e.options[e.answer]).length > 8 ? e.options[e.answer] : '';
  const exPic = e => { if (e.vref) return null; const mv = matchVocab(e); const u = mv && picOf(lang, mv.w); return u ? { u, viaQ: (() => { const b = baseW(mv.w); return b.length >= 3 && String(e.q || e.prompt || '').includes(b); })() } : null; };
  function exHtml(e, quiz, retryNow) {
    const xp = exPic(e); const qpic = xp && xp.viaQ ? `<div class="vbig sm">${picImg(xp.u, 'bigimg')}</div>` : '';
    const tag = `<span class="chip">${quiz ? t('quiz') : t('practice')}</span>` + (saySrc(e) ? ' ' + sentBtn(saySrc(e), lang, 'ava') : '') + (retryNow ? ` <span class="chip">🔁 ${S.ui === 'ar' ? 'محاولة تانية' : S.ui === 'de' ? 'Nochmal' : 'Try again'}</span>` : '');
    if (e.type === 'mcq') return `<div class="card">${tag}${qpic}${e.sound ? `<p class="mut">${S.ui === 'ar' ? 'اسمع واختار الصورة الصح' : 'Listen and pick the picture'}</p>` : e.vref && e.bigq ? `<p class="mut">${S.ui === 'ar' ? 'إيه الكلمة المناسبة للصورة؟' : 'Which word matches the picture?'}</p>` : e.vref ? `<p class="mut">${S.ui === 'ar' ? 'اختار الصورة المناسبة للكلمة' : 'Pick the picture for this word'}</p>` : ''}${e.bigq ? `<div class="vbig">${picImg(e.q, 'bigimg')}</div>` : e.sound ? '' : `<h3 class="ltr" style="direction:auto">${esc(e.q)}</h3>`}<div class="${e.big ? 'optgrid' : ''}">${e.options.map((o, n) => `<button class="opt ${e.big ? 'big' : ''}" data-o="${n}">${e.big ? picImg(o, 'optimg') : esc(o)}</button>`).join('')}</div><div id="fb"></div></div>`;
    if (e.type === 'tf') return `<div class="card">${tag}${qpic}<h3>${esc(e.q)}</h3><button class="opt" data-o="1">✔ True / صح</button><button class="opt" data-o="0">✘ False / خطأ</button><div id="fb"></div></div>`;
    if (e.type === 'fill') return `<div class="card">${tag}${qpic}<h3 class="ltr">${esc(e.q)}</h3><input id="in" class="ltr" autocomplete="off" autocapitalize="off" placeholder="${t('type')}"><button id="ck" style="margin-top:10px">${t('check')}</button><div id="fb"></div></div>`;
    if (e.type === 'translate') return `<div class="card">${tag}${qpic}<h3 style="direction:auto">${esc(e.prompt)}</h3><input id="in" ${e.dir === 'ar2t' ? 'class="ltr"' : ''} autocomplete="off" autocapitalize="off" placeholder="${t('type')}"><button id="ck" style="margin-top:10px">${t('check')}</button><div id="fb"></div></div>`;
    if (e.type === 'order') return `<div class="card">${tag}${qpic}<h3>${t('ordHint')}</h3><p class="mut">${esc(e.hint || '')}</p><div class="words ltr" id="ans"></div><div class="words ltr" id="bank"></div><div class="row"><button id="ck">${t('check')}</button><button class="ghost" id="rs">${t('reset')}</button></div><div id="fb"></div></div>`;
  }
  function bindEx(s) {
    const e = s.e; let done = false;
    const grade = (ok, ans, note) => {
      if (done) return; done = true;
      // First try decides the score. A wrong item comes back a few steps later (and again) until it is answered right; retries never change the score.
      if (!s.retry && s.noscore) { if (!ok && e.vref) missed.set(e.vref.w, e.vref); } else if (!s.retry) { total++; if (ok) right++; else { wrong.push(e.q || e.prompt || e.answer); const mv = matchVocab(e); if (mv) missed.set(mv.w, mv); } }
      if (!ok) { const at = Math.min(i + 4, steps.length - 1); steps.splice(at, 0, { k: 'ex', e, quiz: s.quiz, retry: true, noscore: s.noscore }); }
      try { LinguaFX.play(ok ? 'ok' : 'bad'); } catch { }
      $('#fb').innerHTML = mascot(ok ? 'happy' : 'sad', pick((ok ? CHEER : OOPS)[S.ui === 'ar' ? 'ar' : 'en'])) + `<div class="fb ${ok ? 'ok' : 'bad'}"><b>${ok ? t('correct') : t('wrong')}</b>${ok ? '' : `<div>${t('answer')}: <span class="ltr">${esc(ans)}</span></div>`}${note ? `<div class="mut">${esc(note)}</div>` : ''}${exPic(e) ? `<div class="vbig sm">${picImg(exPic(e).u, 'bigimg')}</div>` : ''}<div>${esc(e.why || '')}</div>${fullSentence(e) ? `<div class="row" style="margin-top:6px">${sentBtn(fullSentence(e), lang, 'ava')}<span class="ltr" style="direction:ltr">${esc(fullSentence(e))}</span></div>` : ''}</div><button id="nx2" style="margin-top:10px">${t('next')}</button>`;
      $('#nx2').onclick = () => { i++; render(); window.scrollTo(0, 0); }; $('#nx2').focus();
      if (lang && (e.type === 'order' || e.type === 'fill' || e.type === 'mcq') && ok) { /* audio of full correct sentence on demand via word taps */ }
    };
    if (e.type === 'mcq' || e.type === 'tf') app.querySelectorAll('.opt').forEach(b => b.onclick = () => { if (done) return; const n = +b.dataset.o; const correct = e.type === 'mcq' ? e.answer : (e.answer ? 1 : 0); app.querySelectorAll('.opt').forEach(x => { if (+x.dataset.o === correct) x.classList.add('right'); }); if (n !== correct) b.classList.add('wrong'); grade(n === correct, e.type === 'mcq' ? e.options[e.answer] : (e.answer ? 'True' : 'False')); });
    if (e.type === 'fill' || e.type === 'translate') {
      const go = async () => {
        const raw = $('#in').value; if (!canon(raw)) return;
        $('#ck').disabled = true;
        const m = matchAnswer(raw, e.answers); let ok = m.ok; let note = m.ok && !m.exact ? `${t('commonForm')}: ${m.suggest}` : '';
        // A translation that says the same thing in other words still counts. Only ask when the text check is not sure.
        if (!ok && e.type === 'translate') {
          $('#fb').innerHTML = `<p class="mut">${t('checking')}</p>`;
          try { const r = await api('/answer/check', { method: 'POST', body: { lang, prompt: e.prompt, answers: e.answers, input: raw } }); if (r && r.same) { ok = true; note = `${t('commonForm')}: ${m.suggest}`; } } catch { }
        }
        grade(ok, e.answers[0], note);
      };
      $('#ck').onclick = go; $('#in').onkeydown = k => { if (k.key === 'Enter') go(); }; $('#in').focus();
    }
    if (e.type === 'order') {
      const words = [...e.words].sort(() => Math.random() - .5); const chosen = [];
      const draw = () => { $('#ans').innerHTML = chosen.map((w, n) => `<span class="wchip" data-c="${n}">${esc(w)}</span>`).join(''); $('#bank').innerHTML = words.filter((_, n) => !chosen.includes(n + ':')).map((w, n) => `<span class="wchip" data-w="${n}" style="${used.has(n) ? 'opacity:.25;pointer-events:none' : ''}">${esc(w)}</span>`).join(''); };
      const used = new Set(); const order = [];
      const paint = () => { $('#ans').innerHTML = order.map(n => `<span class="wchip" data-c="${n}">${esc(words[n])}</span>`).join(''); $('#bank').innerHTML = words.map((w, n) => `<span class="wchip" data-w="${n}" style="${order.includes(n) ? 'opacity:.25;pointer-events:none' : ''}">${esc(w)}</span>`).join(''); app.querySelectorAll('[data-w]').forEach(x => x.onclick = () => { if (!done) { order.push(+x.dataset.w); paint(); } }); app.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { if (!done) { order.splice(order.indexOf(+x.dataset.c), 1); paint(); } }); };
      paint(); $('#rs').onclick = () => { if (!done) { order.length = 0; paint(); } };
      $('#ck').onclick = () => { if (!order.length) return; grade(norm(order.map(n => words[n]).join(' ')) === norm(e.answer), e.answer); $('#ck').disabled = true; };
    }
  }
  async function finish(sc) {
    try {
      const r = await api('/lessons/' + id + '/complete', { method: 'POST', body: { score: sc, wrong } });
      if (missed.size) { try { await api('/vocab/mistake', { method: 'POST', body: { lang, words: [...missed.values()].map(v => ({ word: v.w, ar: v.ar, pron: v.pron, pos: v.pos, ex: v.ex, ex_ar: v.ex_ar })) } }); } catch { } }
      if (r.passed) { confetti(); if (r.xp) xpPop(r.xp); }
      $('#res').innerHTML = mascot(r.passed ? 'celebrate' : 'sad', r.passed ? pick(CHEER[S.ui === 'ar' ? 'ar' : 'en']) : pick(OOPS[S.ui === 'ar' ? 'ar' : 'en'])) + `<h2>${t('score')}: ${sc}%</h2><div class="bar"><i style="width:${sc}%"></i></div><p>${r.passed ? '🎉 ' + t('passed') : '😕 ' + t('failed')}</p>${r.xp ? `<p>⭐ +${r.xp} ${t('xp')}</p>` : ''}<div class="row"><a class="btn" href="#/learn">${t('continue')}</a>${r.passed ? '' : `<button class="ghost" onclick="location.reload()">${t('retry')}</button>`}</div>`;
    } catch (e) {
      if (e.queued) { $('#res').innerHTML = mascot('happy', TX({ ar: 'تمام! اتحفظ على الجهاز', en: 'Saved on this device', de: 'Auf dem Geraet gespeichert' })) + `<h2>${t('score')}: ${sc}%</h2><div class="bar"><i style="width:${sc}%"></i></div><p>${TX({ ar: 'هيتزامن مع حسابك وأستاذك أول ما النت يرجع.', en: 'It will sync to your account and your teacher as soon as you are online.', de: 'Es wird mit deinem Konto synchronisiert, sobald du online bist.' })}</p><div class="row"><a class="btn" href="#/learn">${t('continue')}</a></div>`; return; }
      $('#res').innerHTML = `<p class="err">${esc(e.message)}</p><button onclick="location.reload()">${t('retry')}</button>`;
    }
  }
  render();
}
async function pWords() {
  loading(); const { words } = await api('/vocab?lang=' + (S.user.settings.learning)); const lang = S.user.settings.learning;
  shell(`<div class="row"><h2 class="sp">${t('words')}</h2><a class="btn" href="#/review">${t('start')}</a></div>` + (words.length ? `<div class="card">${words.map(w => `<div class="vw">${playBtn(w.word, lang)}<div class="sp"><div class="t ltr">${esc(w.word)}</div><div>${esc(w.data.ar)} · <span class="mut">${esc(w.data.pron)}</span></div></div><button class="sm ghost" data-fav="${w.id}" data-f="${w.favorite}">${w.favorite ? '★' : '☆'}</button></div>`).join('')}</div>` : `<div class="card">${t('noDue')}</div>`), 'words');
  app.querySelectorAll('[data-fav]').forEach(b => b.onclick = async () => { const f = b.dataset.f === '1' ? 0 : 1; await api('/vocab/' + b.dataset.fav + '/favorite', { method: 'POST', body: { favorite: !!f } }); b.dataset.f = f; b.textContent = f ? '★' : '☆'; });
}
async function pReview(mist) {
  loading(); const lang = S.user.settings.learning; const { words } = await api((mist ? '/vocab?mistakes=1&lang=' : '/vocab?due=1&lang=') + lang); let n = 0, flipped = false;
  const draw = () => {
    if (n >= words.length) return shell(`<div class="card"><h2>${words.length ? '🎉' : ''}</h2><p>${mist ? TX({ ar: words.length ? 'خلصت مراجعة غلطاتك 🎉' : 'مفيش غلطات للمراجعة دلوقتي 👏', en: words.length ? 'Mistake review done 🎉' : 'No mistakes to review right now 👏', de: words.length ? 'Fehler-Wiederholung fertig 🎉' : 'Keine Fehler zu wiederholen 👏' }) : t('noDue')}</p><a class="btn" href="#/">${t('home')}</a></div>`, 'words');
    const w = words[n]; const d = w.data;
    shell(`<div class="card flash" id="fc"><div>${!flipped ? `<div class="ltr">${esc(w.word)}</div><div style="margin-top:12px">${playBtn(w.word, lang)}</div>` : `<div class="ltr">${esc(w.word)}</div><div>${esc(d.ar)}</div><div class="mut" style="font-size:.6em">${esc(d.pron)}</div><div class="ltr mut" style="font-size:.55em">${esc(d.ex)}</div>`}</div></div>${flipped ? `<div class="row"><button class="bad sp" data-q="0">${t('again')}</button><button class="ghost sp" data-q="1">${t('hard')}</button><button class="ok sp" data-q="2">${t('good')}</button><button class="sp" data-q="3">${t('easy')}</button></div>` : ''}<p class="mut">${n + 1}/${words.length}</p>`, 'words');
    $('#fc').onclick = e => { if (e.target.closest('button')) return; flipped = true; draw(); };
    app.querySelectorAll('[data-q]').forEach(b => b.onclick = async () => { b.disabled = true; try { await api('/vocab/' + w.id + '/review', { method: 'POST', body: { quality: +b.dataset.q } }); n++; flipped = false; draw(); } catch (e) { toast(e.message); b.disabled = false; } });
  };
  draw();
}
async function pUpgrade() {
  if (!S.user.guest) { location.hash = '#/'; return; }
  shell(`<div class="card"><h2>${g('upTitle')}</h2><p class="mut">${g('save')}</p><form id="f"><label>${t('name')}</label><input name="name" autocomplete="name"><label>${t('email')}</label><input name="email" type="email" required class="ltr" autocomplete="email"><label>${t('password')}</label><input name="password" type="password" required minlength="8" class="ltr" autocomplete="new-password"><div class="err" id="e"></div><button style="width:100%;margin-top:8px">${t('register')}</button></form></div>`, 'me');
  $('#f').onsubmit = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); try { const r = await api('/auth/upgrade', { method: 'POST', body: f }); S.token = r.token; localStorage.setItem('tok', r.token); S.user = r.user; toast(t('saved')); location.hash = '#/'; route(); } catch (x) { $('#e').textContent = x.message; } };
}
async function pMe() {
  loading(); await loadMe(); const s = S.user.settings; let tts = null; try { tts = await api('/tts/status'); } catch { }
  const seg = (k, vals) => `<div class="seg">${vals.map(([v, l]) => `<button data-k="${k}" data-v="${v}" class="${s[k] === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  shell(`<h2>${esc(S.user.name || S.user.email)}</h2><div class="mut">${esc(S.user.email)}</div>
  <div class="card"><label>${t('teacher')}</label>${seg('teacher', [['female', t('female')], ['male', t('male')]])}<label>${t('speed')}</label>${seg('speed', [['slow', t('slow')], ['normal', t('normal')], ['fast', t('fast')]])}<div style="margin-top:10px" class="row"><button class="ghost" id="tst">${ic('sound')} ${t('hear')} EN</button><button class="ghost" id="tsd">${ic('sound')} ${t('hear')} DE</button><button class="ghost" id="tsj">${ic('sound')} ${t('hear')} JA</button></div><p class="mut">${tts ? (tts.geminiKeyConfigured ? 'Voice engine: Gemini TTS (' + esc(tts.model) + ')' : 'Voice engine: fallback voices. Gemini key not configured on the server.') : ''}</p></div>
  <div class="card"><label>${t('theme')}</label>${seg('theme', [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']])}<label>${t('uiLang')}</label>${seg('uiLang', [['ar', 'العربية'], ['en', 'English'], ['de', 'Deutsch']])}<label>${t('learning')}</label>${seg('learning', [['en', 'English'], ['de', 'Deutsch']])}</div>
  <div class="card"><label>${LinguaFX.label(S.ui).title}</label><label style="display:flex;gap:10px;align-items:center;margin:8px 0"><input type="checkbox" id="fxs" ${LinguaFX.isOn('fx_sound') ? 'checked' : ''}> ${LinguaFX.label(S.ui).snd}</label><label style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="fxv" ${LinguaFX.isOn('fx_vib') ? 'checked' : ''}> ${LinguaFX.label(S.ui).vib}</label></div>
  <div class="card"><label>بلاغ / Report a problem</label><textarea id="rpm" rows="3" maxlength="1000" placeholder="اكتب المشكلة / Describe the problem" style="width:100%"></textarea><div class="row" style="margin-top:8px"><select id="rpk"><option value="bug">Bug / مشكلة</option><option value="content">Content / محتوى</option><option value="other">Other / أخرى</option></select><button id="rps">Send / إرسال</button></div></div>
  <div class="card"><label>${t('notif')}</label><div class="row"><button id="np">${ic('bell')} ${t('enableNotif')}</button><button class="ghost" id="nf">Off</button></div><div id="nts" style="margin-top:8px">${((s.reminderTimes && s.reminderTimes.length) ? s.reminderTimes : (s.reminderTime ? [s.reminderTime] : ['09:00', '13:30', '17:00', '20:30'])).map((x, i) => `<div class="row" style="margin-top:6px"><input class="ntime" data-i="${i}" type="time" value="${x}" style="width:auto" aria-label="${t('notifTime')}"><span class="mut">${TX({ ar: ['التذكير الأول', 'التذكير التاني', 'التذكير التالت', 'التذكير الرابع'][i] || '', en: ['First reminder', 'Second reminder', 'Third reminder', 'Fourth reminder'][i] || '', de: ['Erste Erinnerung', 'Zweite Erinnerung', 'Dritte Erinnerung', 'Vierte Erinnerung'][i] || '' })}</span></div>`).join('')}</div><div class="row" style="margin-top:8px"><button class="sm ghost" id="ntadd">+ ${TX({ ar: 'وقت تاني', en: 'Another time', de: 'Weitere Zeit' })}</button></div><p class="mut">${TX({ ar: 'الإشعارات شغالة تلقائي على مواعيد متنوعة طول اليوم، وتقدر تغيرها لحد ٤ مواعيد.', en: 'Reminders are on by default at varied times across the day; you can change them, up to 4 a day.', de: 'Erinnerungen sind standardmaessig zu wechselnden Zeiten an; bis zu 4 Zeiten pro Tag.' })}</p></div><button class="bad" id="lo">${t('logout')}</button>`, 'me');
  const notifTimes = () => [...app.querySelectorAll('.ntime')].map(x => x.value).filter(Boolean);
  const saveTimes = () => api('/push/settings', { method: 'PUT', body: { enabled: true, times: notifTimes() } }).then(() => toast(t('saved'))).catch(e => toast(e.message));
  app.querySelectorAll('.ntime').forEach(x => x.onchange = saveTimes);
  $('#ntadd') && ($('#ntadd').onclick = () => { const v = notifTimes(); if (v.length >= 4) return; const add = ['13:30', '17:00', '20:30'][v.length - 1] || '21:00'; const nts = $('#nts'); const i = v.length; const row = document.createElement('div'); row.className = 'row'; row.style.marginTop = '6px'; row.innerHTML = `<input class="ntime" data-i="${i}" type="time" value="${add}" style="width:auto" aria-label="${t('notifTime')}"><span class="mut"></span>`; nts.appendChild(row); row.querySelector('.ntime').onchange = saveTimes; saveTimes(); });
  $('#np').onclick = async () => { try { await enablePush(); await api('/push/settings', { method: 'PUT', body: { enabled: true, times: notifTimes() } }); toast(t('notifOn')); } catch (e) { toast(e.message); } };
  $('#fxs').onchange = e => { LinguaFX.set('fx_sound', e.target.checked); if (e.target.checked) LinguaFX.sound('ok'); };
  $('#fxv').onchange = e => { LinguaFX.set('fx_vib', e.target.checked); if (e.target.checked) LinguaFX.haptic('ok'); };
  $('#rps').onclick = async () => { const b = $('#rps'); b.disabled = true; try { await api('/reports', { method: 'POST', body: { message: $('#rpm').value, kind: $('#rpk').value } }); $('#rpm').value = ''; toast('تم الإرسال ✓ Sent'); } catch (e) { toast(e.message); } b.disabled = false; };
  $('#nf').onclick = async () => { await api('/push/settings', { method: 'PUT', body: { enabled: false } }); toast('OK'); };
  app.querySelectorAll('[data-k]').forEach(b => b.onclick = async () => { await api('/me', { method: 'PUT', body: { settings: { [b.dataset.k]: b.dataset.v } } }); if (b.dataset.k === 'theme') { b.dataset.v === 'auto' ? localStorage.removeItem('theme') : localStorage.setItem('theme', b.dataset.v); } await loadMe(); pMe(); });
  $('#tst').onclick = () => speak('Hello! I am your English teacher. Let us start.', 'en'); $('#tsd').onclick = () => speak('Hallo! Ich bin dein Deutschlehrer. Wir fangen an.', 'de'); $('#tsj') && ($('#tsj').onclick = () => speak('こんにちは。わたしは あなたの にほんごの せんせい です。', 'ja'));
  $('#lo').onclick = () => { if (S.user.guest && !confirm(g('guestLogout'))) return; const uid = S.user.id; caches.keys().then(k => k.filter(x => x.startsWith('lingua-data')).forEach(x => caches.delete(x))); try { localStorage.removeItem('q:' + uid); localStorage.removeItem('me:' + uid); localStorage.removeItem('me:last'); } catch { } mirrorQueue([]); localStorage.removeItem('tok'); S.token = null; S.user = null; location.hash = '#/auth'; };
}
async function pAdmin(id) {
  if (S.user?.role !== 'admin') { location.hash = '#/'; return; }
  if (id) { loading(); const { lesson } = id === 'new' ? { lesson: { id: 'en-a1-u9-l1', lang: 'en', level: 'A1', unit: 9, unit_title: '', order: 99, title: 'New lesson', goal: '', explain_ar: '', vocab: [], exercises: [{ type: 'mcq', q: '', options: ['', ''], answer: 0, why: '' }] } } : await api('/admin/lessons/' + id);
    shell(`<h2>${esc(lesson.id)}</h2><textarea id="js" spellcheck="false">${esc(JSON.stringify(lesson, null, 2))}</textarea><div class="row" style="margin-top:10px"><button id="sv">${t('saved').replace(/.*/, 'Save')}</button><button class="bad" id="dl">Delete</button><a href="#/admin">←</a></div><div class="err" id="e"></div>`, 'admin');
    $('#sv').onclick = async () => { try { await api('/admin/lessons', { method: 'PUT', body: { lesson: JSON.parse($('#js').value) } }); toast('Saved'); location.hash = '#/admin'; } catch (e) { $('#e').textContent = e.message; } };
    $('#dl').onclick = async () => { if (confirm('Delete lesson?')) { await api('/admin/lessons/' + lesson.id, { method: 'DELETE' }); location.hash = '#/admin'; } }; return; }
  loading(); const [{ lessons }, st, { users }] = await Promise.all([api('/admin/lessons'), api('/admin/stats'), api('/admin/users')]);
  shell(`<h2>${t('admin')}</h2><div class="card row"><span class="sp">📊 المسجلين · Registered users (Excel)</span><button id="xl">⬇ .xlsx</button></div><div class="card row"><span class="sp">Users ${st.users} · Lessons ${st.lessons} · Attempts ${st.attempts} · Audio cached ${st.ttsCached}</span><a class="btn" href="#/admin/new">+ Lesson</a></div><div class="card">${lessons.map(l => `<a class="lesson" href="#/admin/${l.id}"><span class="chip">${l.lang} ${l.level}</span><b class="sp ltr">${esc(l.title)}</b><span class="mut">${esc(l.id)}</span></a>`).join('')}</div><div class="card"><h3>Users</h3>${users.map(u => `<div class="ltr">${esc(u.email)} <span class="chip">${u.role}</span> <span class="chip">${u.plan}</span></div>`).join('')}</div>`, 'admin');
  $('#xl').onclick = async () => { try { const r = await fetch('/api/admin/users.xlsx', { headers: { authorization: 'Bearer ' + S.token } }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.status); const b = await r.blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'lingua-users.xlsx'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } catch (e) { toast(e.message); } };
}

// ---------- Phase 2 pages ----------

async function pPrivacy() {
  applyUi(); const back = S.user ? '#/me' : '#/';
  app.innerHTML = `<div style="padding-top:4vh"><a href="${back}">←</a><div class="card" style="line-height:1.9"><h2>الخصوصية · Privacy</h2>
  <h3>إيه اللي بنحفظه</h3><p>عند التسجيل: الاسم، البريد الإلكتروني، تاريخ التسجيل. وبعدين: مستواك، نقاطك (XP)، دروسك ودرجاتك، كلماتك المحفوظة، وقت آخر نشاط، ومحادثاتك مع المدرس الذكي.</p>
  <h3>مين يشوفها</h3><p><b>مالك التطبيق</b> يقدر يشوف بيانات التسجيل ومستواك ونقاطك وآخر نشاط (ممكن تتصدر في ملف Excel). كلمة المرور بتتخزن مشفرة ومحدش يقدر يشوفها. أصدقاؤك ما بيشوفوا غير اسمك الأول أو لقبك ونقاطك الأسبوعية، والمتصدرين العام بيحتاج موافقتك.</p>
  <h3>الذكاء الاصطناعي</h3><p>رسائل المدرس الذكي وتسجيلات الصوت واختبارات الكتابة والتحدث بتتبعت لخدمة Google Gemini عشان تتصحح وتتردّ. النسخة المجانية من Gemini ممكن تستخدم المحتوى لتحسين منتجات Google. ما تكتبش بيانات حساسة (أرقام بطاقات، كلمات مرور).</p>
  <h3>الضيف</h3><p>حساب الضيف بيتحذف بعد 30 يوم من عدم الاستخدام. سجّل لتحتفظ بتقدمك.</p>
  <h3>حذف بياناتك</h3><p>اطلب من مالك التطبيق حذف حسابك وبياناتك.</p>
  <hr><div class="ltr"><b>In short:</b> we store your name, email, sign-up date, level, XP, lesson results, saved words, last activity and teacher chats. The <b>app owner</b> can see your sign-up details, level, XP and last activity (and may export them to a spreadsheet). Your password is stored hashed and nobody can read it. Friends only see your first name or nickname and weekly XP. AI features send your messages, voice and writing to Google Gemini; the free tier may use content to improve Google products, so do not share sensitive data. Guest accounts are deleted after 30 days of inactivity. Ask the owner to delete your account and data.</div>
  <p class="mut" style="font-size:.8rem">This is a plain-language note, not a legal review.</p></div></div>`;
}
async function pPlacement() {
  loading(); const lang = S.user.settings.learning; let sess; try { sess = await api('/placement/' + lang + '/session', { method: 'POST', body: {} }); } catch (e) { toast(e.message); location.hash = '#/'; return; }
  let questions = sess.questions, i = 0, ans = {}, shown = 0;
  const draw = () => {
    if (i >= questions.length) return submitRound();
    const q = questions[i];
    shell(`<div class="row" style="padding-top:12px"><div class="bar sp"><i style="width:${Math.round(i / questions.length * 100)}%"></i></div><span class="chip">${i + 1}/${questions.length}</span></div>${shown === 0 && i === 0 ? `<p class="mut">${t('placementIntro')}</p><p class="mut">اختبار متكيّف: الأسئلة بتصعب أو تسهل حسب إجاباتك · Adaptive test</p>` : ''}
    <div class="card"><span class="chip">${q.skill}</span>${q.text ? `<p class="ltr" style="line-height:1.8">${esc(q.text)}</p>` : ''}${q.say ? `<p>${playBtn(q.say, lang)} <button class="sm ghost" data-say="${esc(q.say)}" data-lang="${lang}" data-speed="slow">${ic('slow')}</button></p>` : ''}<h3 class="ltr">${esc(q.q)}</h3>${q.options.map((o, n) => `<button class="opt ltr" data-o="${n}">${esc(o)}</button>`).join('')}</div>`, 'learn');
    app.querySelectorAll('.opt').forEach(b => b.onclick = () => { ans[q.id] = +b.dataset.o; i++; draw(); window.scrollTo(0, 0); });
  };
  async function submitRound() {
    shown += questions.length; loading();
    try { const r = await api('/placement/' + lang + '/session/' + sess.id + '/answers', { method: 'POST', body: { answers: ans } });
      if (!r.done) { questions = r.questions; i = 0; ans = {}; return draw(); }
      showResult(r);
    } catch (e) { toast(e.message); location.hash = '#/'; }
  }
  async function showResult(r) {
    let cur = null; try { cur = (await api('/progress/' + lang)).current; } catch { }
    const where = cur ? `${t('pathLevel')}: <b>${cur.level}${cur.unit ? ' · ' + t('unitL') + ' ' + cur.unit : ''}${cur.lessonOrder ? ' · ' + t('lessonL') + ' ' + cur.lessonOrder : ''}</b>` : '';
    shell(`<div class="card"><h2>${t('testResult')}: <span class="chip" style="font-size:1.2em">${r.level}</span></h2>${r.belowA1 ? `<p class="mut">${t('belowA1')}</p>` : ''}${where ? `<p>${where}</p>` : ''}${Object.entries(r.skills).map(([k, v]) => `<div class="row"><span class="sp">${k}</span><b>${v.right}/${v.total}</b></div>`).join('')}<p class="mut">${esc(r.confidence)}</p><p class="mut">${t('pathNote')}</p></div>
    <div class="card"><h3>✍️ ${lang === 'de' ? 'Schreibprobe' : lang === 'ja' ? '書く練習 Writing sample' : 'Writing sample'} (${'اختياري'})</h3><p class="mut">اكتب 3-4 جمل عن نفسك. ده تقدير استشاري بس ومش بيغيّر مستواك.</p><textarea id="wr" class="ltr" rows="4" style="width:100%"></textarea><button class="btn" id="wrb" style="margin-top:8px">${t('submit')}</button><div id="wro"></div></div><a class="btn" href="#/plan">${t('make')}</a>`, 'learn');
    $('#wrb').onclick = async () => { const text = $('#wr').value; $('#wrb').disabled = true; try { const w = await api('/placement/' + lang + '/session/' + sess.id + '/writing', { method: 'POST', body: { text } }); const a = w.writingAdvisory; $('#wro').innerHTML = `<p><span class="chip">${a.level || '?'}</span> ${esc(a.feedback_ar)}</p>${(a.errors || []).map(e => `<div class="ltr">✗ ${esc(e.original)} → ✓ ${esc(e.corrected)}</div>`).join('')}`; } catch (e) { toast(e.message); $('#wrb').disabled = false; } };
  }
  draw();
}
async function pPlan() {
  loading(); await loadMe(); const lang = S.user.settings.learning; const cur = (await api('/plan/' + lang)).plan; const st = S.user.settings;
  const showPlan = p => `<div class="card"><h3>${t('planTitle')}</h3>${p.daily.map(d => `<div class="row"><span class="sp">${esc(d.skill)}</span><b>${d.minutes} min</b></div><div class="bar" style="margin:4px 0 8px"><i style="width:${Math.round(d.minutes / p.minutes * 100)}%"></i></div>`).join('')}${p.adjustments.map(a => `<p class="mut">${esc(a)}</p>`).join('')}<div class="mut">${p.weekly.map(w => `${w.day}: ${esc(w.focus)}`).join(' · ')}</div></div>`;
  shell(`<h2>${t('planTitle')}</h2><div class="card"><label>${t('goal')}</label><div class="seg">${['travel', 'study', 'work', 'conversation'].map(g => `<button data-g="${g}" class="${(cur?.goal || st.goal || 'work') === g ? 'on' : ''}">${t('g_' + g)}</button>`).join('')}</div><label>${t('minutes')}</label><input id="mins" type="number" min="10" max="240" step="5" value="${cur?.minutes || st.dailyGoalMin || 30}"><button id="mk" style="margin-top:12px;width:100%">${t('make')}</button></div><div id="pl">${cur ? showPlan(cur) : ''}</div>`, 'home');
  let goal = cur?.goal || st.goal || 'work'; app.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { goal = b.dataset.g; app.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === b)); });
  $('#mk').onclick = async () => { try { const r = await api('/plan', { method: 'PUT', body: { lang, goal, minutes: +$('#mins').value } }); $('#pl').innerHTML = showPlan(r.plan); toast(t('saved')); } catch (e) { toast(e.message); } };
}

// Final level exam: five skills, graded on the server. Writing and speaking are AI-graded.
const SKN = { grammar_vocab: 'القواعد والمفردات · Grammar & vocabulary', reading: 'القراءة · Reading', listening: 'الاستماع · Listening', writing: 'الكتابة · Writing (AI)', speaking: 'التحدث · Speaking (AI)' };
async function pExam(lang, level) {
  if (!LANGS.includes(lang) || !level) { location.hash = '#/progress'; return; }
  if (S.user.guest) { shell(`<div class="card"><h3>📝 ${level}</h3><p>أنشئ حساباً مجانياً أولاً لحفظ نتيجتك وشهادتك.<br><span class="mut">Create a free account first so your result and certificate are saved.</span></p><a class="btn" href="#/upgrade">${t('save') || 'Sign up'}</a></div>`, 'home'); return; }
  loading(); let ex; try { ex = (await api('/exam/status/' + lang)).levels.find(l => l.level === level); } catch (e) { toast(e.message); location.hash = '#/progress'; return; }
  if (!ex || !ex.ready) { shell(`<div class="card"><h3>📝 ${level}</h3><p>أكمل كل دروس المستوى أولاً (${ex ? ex.done + '/' + ex.total : '-'}).<br><span class="mut">Finish all lessons of this level first.</span></p><a class="btn" href="#/progress/${lang}">${t('progress')}</a></div>`, 'home'); return; }
  shell(`<div class="card"><h2>📝 ${LANGN[lang]} · ${level}</h2><p>اختبار نهاية المستوى يغطي خمس مهارات: القواعد والمفردات، القراءة، الاستماع، الكتابة، التحدث. للنجاح: ٨٠٪ على الأقل في كل مهارة و٨٠٪ إجمالاً. المدة ٩٠ دقيقة. تقييم الكتابة والتحدث بالذكاء الاصطناعي وقد يخطئ. تحتاج ميكروفوناً.</p><p class="mut">Five skills. Pass = at least 80% in every skill and 80% overall. 90 minutes. Writing and speaking are graded by AI and can be wrong. You need a microphone.</p><button id="go" style="width:100%">ابدأ · Start</button></div>`, 'home');
  $('#go').onclick = async () => { loading(); try { runExam(await api('/exam/start', { method: 'POST', body: { lang, level } })); } catch (e) { toast(e.message); location.hash = '#/progress/' + lang; } };
}
function runExam(ex) {
  const { items, lang } = ex; const ans = {}; let writing = '', speaking = null, i = 0;
  const draw = () => {
    const it = items[i]; const last = i === items.length - 1; let inner = '';
    if (it.type === 'mcq') inner = `<h3 class="ltr">${esc(it.qLabel ? it.qLabel : it.q)}</h3>${it.qLabel ? `<p class="ltr sp" style="font-size:1.2rem">${esc(it.q)}</p>` : ''}${it.hasAudio ? `<p><button class="sm" id="pa">▶ ${ic('sound')} Play</button> <span class="mut" id="pas"></span></p>` : ''}${it.options.map((o, n) => `<button class="opt ltr ${ans[i] === n ? 'sel' : ''}" data-o="${n}">${esc(o)}</button>`).join('')}`;
    else if (it.type === 'tf') inner = `<h3 class="ltr">${esc(it.q)}</h3><button class="opt ${ans[i] === true ? 'sel' : ''}" data-b="1">True · صح</button><button class="opt ${ans[i] === false ? 'sel' : ''}" data-b="0">False · خطأ</button>`;
    else if (it.type === 'order') inner = `<h3>رتّب الكلمات · Put in order</h3><p class="ltr sp" style="font-size:1.2rem">${it.words.map(esc).join(' / ')}</p><p class="mut">${esc(it.hint || '')}</p><input id="tx" class="ltr" value="${esc(ans[i] || '')}" autocomplete="off">`;
    else if (it.type === 'fill' || it.type === 'translate') inner = `<h3 class="${it.dir === 't2ar' ? '' : 'ltr'}">${it.type === 'translate' ? (it.dir === 't2ar' ? 'ترجم للعربية · ' : 'Translate to ' + LANGN[lang] + ' · ') : ''}${esc(it.q)}</h3><input id="tx" class="${it.dir === 't2ar' ? '' : 'ltr'}" value="${esc(ans[i] || '')}" autocomplete="off">`;
    else if (it.type === 'write') inner = `<h3 class="ltr">${esc(it.q)}</h3><p class="mut">${it.minWords}+ words. Graded by AI.</p><textarea id="wr" class="ltr" rows="8" style="width:100%">${esc(writing)}</textarea>`;
    else inner = `<h3 class="ltr">${esc(it.q)}</h3><p class="mut">اضغط الميكروفون وتحدث ثم اضغط مرة أخرى. حتى ٦٠ ثانية. · Tap, speak, tap again (max 60 s). Graded by AI.</p><button id="mic" class="ghost" style="width:100%">🎤</button><div id="micst" class="mut">${speaking ? '✔ تم التسجيل · recorded (you can re-record)' : ''}</div>`;
    shell(`<div class="row" style="padding-top:12px"><div class="bar sp"><i style="width:${Math.round(i / items.length * 100)}%"></i></div><span class="chip">${i + 1}/${items.length}</span></div><div class="card"><span class="chip">${SKN[it.skill]}</span>${inner}</div><div class="row"><button class="ghost" id="pv" ${i ? '' : 'disabled'}>←</button><button id="nx" class="sp">${last ? 'تسليم · Submit' : '→'}</button></div>`, 'home');
    if (it.hasAudio) $('#pa').onclick = async () => { const b = $('#pa'); b.disabled = true; try { const r = await fetch(`/api/exam/${ex.id}/audio/${i}`, { headers: { authorization: 'Bearer ' + S.token } }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Audio error'); const a = new Audio(URL.createObjectURL(await r.blob())); await a.play(); } catch (e) { $('#pas').textContent = e.message; } b.disabled = false; };
    app.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { ans[i] = +b.dataset.o; app.querySelectorAll('[data-o]').forEach(x => x.classList.toggle('sel', x === b)); });
    app.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { ans[i] = b.dataset.b === '1'; app.querySelectorAll('[data-b]').forEach(x => x.classList.toggle('sel', x === b)); });
    if ($('#mic')) setupExamMic();
    const keep = () => { if ($('#tx')) ans[i] = $('#tx').value; if ($('#wr')) writing = $('#wr').value; };
    $('#pv').onclick = () => { keep(); i--; draw(); window.scrollTo(0, 0); };
    $('#nx').onclick = () => { keep(); if (!last) { i++; draw(); window.scrollTo(0, 0); } else if (confirm('تسليم الاختبار؟ لا يمكن التعديل بعد ذلك. · Submit? You cannot change answers afterwards.')) submit(); };
  };
  function setupExamMic() {
    let rec = null, stream = null, chunks = [], timer = null; const st = $('#micst');
    $('#mic').onclick = async () => {
      if (rec && rec.state === 'recording') { clearTimeout(timer); return rec.stop(); }
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { st.textContent = 'This browser cannot record audio.'; return; }
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { st.textContent = 'Microphone blocked. Allow it in the browser settings. / فعّل الميكروفون.'; return; }
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(m => MediaRecorder.isTypeSupported?.(m)) || ''; chunks = [];
      rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined); rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = async () => { stream.getTracks().forEach(x => x.stop()); $('#mic').textContent = '🎤'; const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }); if (blob.size < 1500) { st.textContent = 'Too short / قصير جدا'; return; } const buf = new Uint8Array(await blob.arrayBuffer()); let bin = ''; for (let k = 0; k < buf.length; k += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(k, k + 0x8000)); speaking = { audio: btoa(bin), mime: blob.type }; st.textContent = '✔ تم التسجيل · recorded (you can re-record)'; };
      rec.start(); $('#mic').textContent = '⏹'; st.textContent = '... جاري التسجيل · recording'; timer = setTimeout(() => rec.state === 'recording' && rec.stop(), 60000);
    };
  }
  async function submit() {
    loading();
    try {
      const r = await api('/exam/' + ex.id + '/submit', { method: 'POST', body: { answers: ans, writing, speaking } });
      if (r.passed) confetti(60);
      shell(`<div class="card" style="text-align:center">${r.passed ? '<div style="font-size:3rem">🎓</div>' : ''}<h2 style="color:${r.passed ? 'var(--ok)' : 'var(--bad)'}">${r.passed ? 'نجحت! · Passed' : 'لم تنجح هذه المرة · Not passed yet'} ${r.level}</h2><p><b style="font-size:1.6rem">${r.overall}%</b></p></div>
      <div class="card">${Object.entries(r.skills).map(([k, v]) => `<div class="row"><span class="sp">${SKN[k]}</span><b style="color:${v >= 60 ? 'var(--ok)' : 'var(--bad)'}">${v}%</b></div><div class="bar" style="margin:4px 0 8px"><i style="width:${v}%"></i></div>`).join('')}
      ${r.failedSkills.length ? `<p>راجع: ${r.failedSkills.map(k => SKN[k]).join('، ')}</p>` : ''}<p class="mut">${esc(r.aiNote)}</p></div>
      ${['writing', 'speaking'].map(k => r.notes[k] ? `<div class="card"><h3>${SKN[k]}</h3>${r.notes[k].transcript ? `<p class="ltr mut">“${esc(r.notes[k].transcript)}”</p>` : ''}<p>${esc(r.notes[k].feedback_ar || '')}</p>${(r.notes[k].errors || []).map(e => `<div class="ltr" style="margin:6px 0"><s>${esc(e.original)}</s> → <b>${esc(e.corrected)}</b><div class="mut">${esc(e.why_ar || '')}</div></div>`).join('')}</div>` : '').join('')}
      ${r.code ? `<a class="btn" style="width:100%;text-decoration:none" target="_blank" rel="noopener" href="/api/cert/${r.code}">🎓 الشهادة · Certificate</a>` : `<a class="btn" style="width:100%;text-decoration:none" href="#/progress/${lang}">${t('progress')}</a>`}`, 'home');
    } catch (e) { toast(e.message); if (/busy|again|مشغول/i.test(e.message)) { shell(`<div class="card err">${esc(e.message)}</div><button id="rt" style="width:100%">↻ Submit again</button>`, 'home'); $('#rt').onclick = submit; } else { location.hash = '#/progress/' + lang; } }
  }
  draw();
}
async function pCerts() { location.hash = '#/progress'; }

async function pGrammar(langArg) {
  loading(); await loadMe(); const lang = S.user.settings.learning; const d = await api('/grammar/' + lang);
  shell(`<div class="row" style="padding-top:10px"><h2 class="sp">القواعد · Grammar</h2><div class="seg" style="min-width:180px">${LANGS.map(l => `<button data-gl="${l}" class="${lang === l ? 'on' : ''}">${LANGN[l]}</button>`).join('')}</div></div>
  ${d.levels.map(L => `<div class="card"><div class="row"><h3 class="sp">${L.level}</h3><span class="chip">${L.studied}/${L.total}</span></div>${L.topics.map(tp => `<details style="padding:8px 0;border-top:1px solid var(--line)"><summary class="ltr" style="cursor:pointer"><b>${esc(tp.title)}</b> ${tp.studied ? '<span style="color:var(--ok)">✔</span>' : '<span class="mut">○</span>'}</summary><p style="line-height:1.9">${esc(tp.ar)}</p>${tp.examples.map(([a, b]) => `<div class="vw">${playBtn(a, lang)}<div><div class="ltr"><b>${esc(a)}</b></div><div class="mut">${esc(b)}</div></div></div>`).join('')}<a href="#/lesson/${tp.lessonId}" class="mut">${esc(tp.lessonTitle)} →</a></details>`).join('')}</div>`).join('')}`, 'learn');
  app.querySelectorAll('[data-gl]').forEach(b => b.onclick = () => pGrammar(b.dataset.gl));
}

async function pStories(langArg) {
  loading(); await loadMe(); const lang = S.user.settings.learning; const d = await api('/stories/' + lang); const lv = [...new Set(d.stories.map(s => s.level))];
  shell(`<div class="row" style="padding-top:10px"><h2 class="sp">القصص · Stories</h2><div class="seg" style="min-width:180px">${LANGS.map(l => `<button data-sl="${l}" class="${lang === l ? 'on' : ''}">${LANGN[l]}</button>`).join('')}</div></div>
  ${lv.map(L => `<div class="card"><h3>${L}</h3>${d.stories.filter(s => s.level === L).map(s => `<a class="lesson" href="#/story/${s.id}"><div class="sp"><b class="ltr">${esc(s.title)}</b><div class="mut">${esc(s.title_ar)} · ${s.words} words</div></div>${s.read ? `<span class="chip">${s.best}%</span>` : ''}</a>`).join('')}</div>`).join('')}`, 'learn');
  app.querySelectorAll('[data-sl]').forEach(b => b.onclick = () => pStories(b.dataset.sl));
}
async function pStory(id) {
  loading(); const { story: s } = await api('/story/' + id); await loadMe(); const lang = s.lang; let showAr = false; const ans = [];
  const draw = () => shell(`<div class="row" style="padding-top:10px"><a class="x" href="#/stories/${lang}" aria-label="back">←</a><h2 class="sp ltr">${esc(s.title)}</h2></div><p class="mut">${esc(s.title_ar)} · ${s.level}</p>
  <div class="card"><div class="row"><span class="mut">🔊 لكل فقرة · per paragraph</span><button class="sm ghost" id="tg">${showAr ? t('hide') : t('show')} AR</button></div>
  ${s.paragraphs.map(p => `<p class="ltr" style="line-height:2"><button class="play sm" data-say="${esc(p.text)}" data-lang="${lang}" aria-label="listen" style="margin-inline-end:8px;vertical-align:middle">${ic('sound')}</button>${wordsSpan(p.text, lang)}${showAr ? `<br><span class="mut" style="direction:rtl;display:block">${esc(p.ar)}</span>` : ''}</p>`).join('')}</div>
  <div class="card"><h3>${t('vocab')}</h3>${s.vocab.map(v => `<div class="row"><b class="ltr">${esc(v.w)}</b><span>${esc(v.ar)}</span></div>`).join('')}</div>
  <div class="card" id="qs"><h3>أسئلة الفهم · Questions</h3>${s.questions.map((q, i) => `<div style="margin:12px 0"><b class="ltr">${esc(q.q)}</b>${q.options.map((o, n) => `<button class="opt ltr ${ans[i] === n ? 'sel' : ''}" data-q="${i}" data-o="${n}">${esc(o)}</button>`).join('')}<div class="mut" id="why${i}"></div></div>`).join('')}<button id="ck" style="width:100%">${t('check')}</button><div id="rs"></div></div>`, 'learn');
  const bind = () => { $('#tg').onclick = () => { showAr = !showAr; draw(); bind(); }; app.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { ans[+b.dataset.q] = +b.dataset.o; app.querySelectorAll(`[data-q="${b.dataset.q}"]`).forEach(x => x.classList.toggle('sel', x === b)); });
    $('#ck').onclick = async () => { if (ans.filter(x => x != null).length < s.questions.length) { toast('أجب عن كل الأسئلة · Answer all questions'); return; } try { const r = await api('/story/' + id + '/check', { method: 'POST', body: { answers: ans } }); r.detail.forEach((d, i) => { $('#why' + i).innerHTML = `<span style="color:${d.ok ? 'var(--ok)' : 'var(--bad)'}">${d.ok ? '✔' : '✘'}</span> ${esc(d.why)}`; }); $('#ck').disabled = true; $('#rs').innerHTML = `<h3>${r.score}%${r.xp ? ` · +${r.xp} XP` : ''}</h3>`; if (r.score >= 60) confetti(); if (r.xp) xpPop(r.xp); } catch (e) { toast(e.message); } }; };
  draw(); bind();
}

// Play hub: daily challenges, badges, friends and leaderboard
async function pPlay() {
  loading(); await loadMe(); const guest = S.user.guest; const [ch, bd] = await Promise.all([api('/challenges'), api('/badges')]); let soc = null, lb = null;
  if (!guest) { try { soc = await api('/social/me'); lb = await api('/leaderboard?scope=friends'); } catch { } }
  const draw = (scope) => shell(`<h2 style="padding-top:10px">🎯 التحديات · Challenges</h2>
  <div class="card">${ch.challenges.map(c => `<div style="padding:8px 0;border-top:1px solid var(--line)"><div class="row"><span class="sp">${esc(c.title_ar)}<br><span class="mut ltr">${esc(c.title)}</span></span>${c.claimed ? '<span class="chip">✔ +' + ch.bonusXp + '</span>' : c.done ? `<button class="sm" data-claim="${c.key}">+${ch.bonusXp} XP</button>` : `<span class="mut">${c.value}/${c.target}</span>`}</div><div class="bar" style="margin-top:6px"><i style="width:${Math.round(c.value / c.target * 100)}%"></i></div></div>`).join('')}</div>
  <h3>🏅 الشارات · Badges (${bd.earned}/${bd.total})</h3><div class="card" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">${bd.badges.map(b => `<div style="text-align:center;opacity:${b.earned ? 1 : .45}"><div style="font-size:2rem">${b.earned ? '🏅' : '🔒'}</div><div style="font-size:.8rem">${esc(S.ui === 'ar' ? b.title_ar : b.title)}</div>${b.earned ? '' : `<div class="mut" style="font-size:.7rem">${b.value}/${b.target}</div>`}</div>`).join('')}</div>
  <h3>🏆 المتصدرون · Leaderboard</h3>${guest ? `<div class="card"><p>أنشئ حسابا مجانيا لاستخدام الأصدقاء والمتصدرين.<br><span class="mut">Create a free account to use friends and leaderboards.</span></p><a class="btn" href="#/upgrade">Sign up</a></div>` : `<div class="card"><div class="seg"><button data-sc="friends" class="${scope === 'friends' ? 'on' : ''}">الأصدقاء · Friends</button><button data-sc="global" class="${scope === 'global' ? 'on' : ''}">عالمي · Global</button></div>
  <p class="mut" style="font-size:.85rem">XP آخر ٧ أيام · XP, last 7 days</p>${lb.rows.length ? lb.rows.map(r => `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line);${r.me ? 'font-weight:700' : ''}"><span>${r.rank}. ${esc(r.name)}${r.me ? ' (أنت)' : ''} <span class="mut">🔥${r.streak}</span></span><b>${r.weekXp}</b></div>`).join('') : '<div class="mut">—</div>'}
  ${scope === 'global' && !soc.globalOptIn ? `<p class="mut">لوحة المتصدرين العالمية مغلقة لك. فعّلها لتظهر باسمك الأول أو لقبك.<br>Global board is off for you.</p><button id="optin">تفعيل · Join global board</button>` : ''}</div>
  <div class="card"><h3>👥 أصدقائي · Friends</h3><p>كودك · Your code: <b style="font-size:1.3rem;letter-spacing:2px">${esc(soc.code)}</b></p><p class="mut" style="font-size:.85rem">${esc(soc.note)}</p><div class="row"><input id="fc" class="ltr" placeholder="CODE" maxlength="8" style="text-transform:uppercase"><button id="fa">إضافة · Add</button></div>
  <div class="row" style="margin-top:8px"><input id="nn" placeholder="لقب · Nickname" value="${esc(soc.nickname || '')}" maxlength="20"><button id="ns" class="ghost">حفظ · Save</button></div></div>`}`, 'home');
  const bind = (scope) => {
    app.querySelectorAll('[data-claim]').forEach(b => b.onclick = async () => { try { const r = await api('/challenges/' + b.dataset.claim + '/claim', { method: 'POST', body: {} }); confetti(30); xpPop(r.xp); pPlay(); } catch (e) { toast(e.message); } });
    app.querySelectorAll('[data-sc]').forEach(b => b.onclick = async () => { lb = await api('/leaderboard?scope=' + b.dataset.sc); draw(b.dataset.sc); bind(b.dataset.sc); });
    if ($('#optin')) $('#optin').onclick = async () => { await api('/social/settings', { method: 'PUT', body: { nickname: soc.nickname, globalOptIn: true } }); soc.globalOptIn = true; lb = await api('/leaderboard?scope=global'); draw('global'); bind('global'); };
    if ($('#fa')) $('#fa').onclick = async () => { try { await api('/social/friends', { method: 'POST', body: { code: $('#fc').value } }); toast('✔'); pPlay(); } catch (e) { toast(e.message); } };
    if ($('#ns')) $('#ns').onclick = async () => { try { await api('/social/settings', { method: 'PUT', body: { nickname: $('#nn').value, globalOptIn: soc.globalOptIn } }); toast('✔'); } catch (e) { toast(e.message); } };
  };
  draw('friends'); bind('friends');
}
async function pChat() {
  if (S.netDown) { shell(`<div class="card"><h2>${t('chat')}</h2><p class="mut">${TX({ ar: 'المدرس الذكي محتاج نت. الدروس والكلمات شغالة من غير نت.', en: 'The AI teacher needs internet. Lessons and words work offline.', de: 'Der KI-Lehrer braucht Internet. Lektionen und Woerter gehen offline.' })}</p><a class="btn" href="#/learn">${t('learn')}</a></div>`, 'chat'); return; }
  loading(); await loadMe(); const lang = S.user.settings.learning; const [st, h] = await Promise.all([api('/ai/status'), api('/ai/history?lang=' + lang)]); let scenario = 'free'; let busy = false;
  const bubble = m => m.role === 'user' ? `<div class="bubble b ltr">${esc(m.text)}</div>` : `<div class="bubble"><div class="row"><button class="play sm" data-say="${esc(m.text)}" data-lang="${lang}">${ic('sound')}</button><div class="ltr sp">${wordsSpan(m.text, lang)}</div></div>${m.meta?.reply_ar ? `<div class="mut">${esc(m.meta.reply_ar)}</div>` : ''}${(m.meta?.corrections || []).map(c => `<div class="fb bad"><b>${t('corr')}:</b> <span class="ltr">${esc(c.original)} → <b>${esc(c.corrected)}</b></span><div>${esc(c.explanation_ar)}</div></div>`).join('')}${m.meta?.natural_alternative ? `<div class="fb ok"><b>${t('better')}:</b> <span class="ltr">${esc(m.meta.natural_alternative)}</span></div>` : ''}${m.meta?.note_ar ? `<div class="mut">${t('notes')}: ${esc(m.meta.note_ar)}</div>` : ''}</div>`;
  shell(`<div class="row" style="padding-top:12px"><h2 class="sp">${t('chat')}</h2><div class="seg" style="min-width:170px">${['female', 'male'].map(v => `<button data-v="${v}" class="${S.user.settings.teacher === v ? 'on' : ''}">${ic(v, 16)}</button>`).join('')}</div></div>
  ${st.configured ? '' : `<div class="card err">${t('aiOff')}</div>`}
  <select id="sc">${Object.entries({ free: 'Free', intro: 'Meeting someone', friends: 'Friends', restaurant: 'Restaurant', shopping: 'Shopping', travel: 'Travel', airport: 'Airport', hotel: 'Hotel', hospital: 'Hospital', study: 'Study', work: 'Work', interview: 'Job interview', phone: 'Phone call', daily: 'Daily life' }).map(([k, v]) => `<option value="${k}">${t('scenario')}: ${v}</option>`).join('')}</select>
  <div id="msgs">${h.messages.map(bubble).join('')}</div><div id="typing"></div>
  <div class="row" style="position:sticky;bottom:70px;background:var(--bg);padding:8px 0"><input id="in" class="sp ltr" placeholder="${t('typeMsg')}" ${st.configured ? '' : 'disabled'} maxlength="800"><button id="mic" class="ghost" aria-label="Speak" ${st.configured ? '' : 'disabled'}>🎤</button><button id="sd" ${st.configured ? '' : 'disabled'}>${t('send')}</button></div><div id="micst" class="mut"></div><button class="sm ghost" id="cl">${t('clear')}</button>`, 'chat');
  $('#sc').onchange = e => scenario = e.target.value;
  app.querySelectorAll('[data-v]').forEach(b => b.onclick = async () => { await api('/me', { method: 'PUT', body: { settings: { teacher: b.dataset.v } } }); S.user.settings.teacher = b.dataset.v; app.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('on', x === b)); }); // history is kept: same thread, new voice
  const send = async () => {
    const v = $('#in').value.trim(); if (!v || busy) return; busy = true; $('#sd').disabled = true; $('#in').value = '';
    $('#msgs').insertAdjacentHTML('beforeend', bubble({ role: 'user', text: v })); $('#typing').innerHTML = '<div class="mascot think">' + OWL('think') + '<div class="say">…</div></div>'; window.scrollTo(0, document.body.scrollHeight);
    try { const r = await api('/ai/chat', { method: 'POST', body: { lang, message: v, scenario, teacher: S.user.settings.teacher } }); $('#typing').innerHTML = ''; $('#msgs').insertAdjacentHTML('beforeend', bubble({ role: 'teacher', text: r.reply, meta: r })); speak(r.reply, lang); }
    catch (e) { $('#typing').innerHTML = `<div class="err">${esc(e.message)}</div>`; $('#in').value = v; }
    busy = false; $('#sd').disabled = false; window.scrollTo(0, document.body.scrollHeight);
  };
  // Voice: record with MediaRecorder, server transcribes (Gemini), teacher answers and speaks. Tap to start, tap to stop (60 s max).
  let rec = null, stream = null, chunks = [], timer = null;
  const stopRec = () => { if (rec && rec.state === 'recording') rec.stop(); clearTimeout(timer); };
  $('#mic').onclick = async () => {
    if (rec && rec.state === 'recording') return stopRec();
    if (busy) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { $('#micst').textContent = 'This browser cannot record audio. Type instead.'; return; }
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { $('#micst').textContent = 'Microphone blocked. Allow it in the browser settings, or type instead. / تم منع الميكروفون، فعّله من إعدادات المتصفح أو اكتب.'; return; }
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(m => MediaRecorder.isTypeSupported?.(m)) || '';
    chunks = []; rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    rec.onstop = async () => {
      stream.getTracks().forEach(t => t.stop()); $('#mic').textContent = '🎤'; $('#mic').classList.remove('rec');
      const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }); if (blob.size < 1500) { $('#micst').textContent = 'Too short. Hold on a bit longer. / التسجيل قصير جدا.'; return; }
      busy = true; $('#sd').disabled = true; $('#micst').textContent = ''; $('#typing').innerHTML = '<div class="mascot think">' + OWL('think') + '<div class="say">…</div></div>';
      try {
        const buf = new Uint8Array(await blob.arrayBuffer()); let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
        const r = await api('/ai/voice', { method: 'POST', body: { lang, audio: btoa(bin), mime: blob.type, scenario, teacher: S.user.settings.teacher } });
        $('#typing').innerHTML = '';
        if (r.unclear) $('#micst').textContent = r.message;
        else {
          $('#msgs').insertAdjacentHTML('beforeend', bubble({ role: 'user', text: r.transcript }));
          const pn = (r.pronunciation_notes_ar || []).map(x => `<div class="mut">🎧 ${esc(x)}</div>`).join('');
          $('#msgs').insertAdjacentHTML('beforeend', bubble({ role: 'teacher', text: r.reply, meta: r }) + (pn ? `<div class="card">${pn}<div class="mut">AI listening notes can be wrong. / ملاحظات النطق من الذكاء الاصطناعي وقد تخطئ.</div></div>` : '')); speak(r.reply, lang);
        }
      } catch (e) { $('#typing').innerHTML = `<div class="err">${esc(e.message)}</div>`; }
      busy = false; $('#sd').disabled = false; window.scrollTo(0, document.body.scrollHeight);
    };
    rec.start(); $('#mic').textContent = '⏹'; $('#mic').classList.add('rec'); $('#micst').textContent = 'Listening... tap again to send / جاري التسجيل'; timer = setTimeout(stopRec, 60000);
  };
  $('#sd').onclick = send; $('#in').onkeydown = e => { if (e.key === 'Enter') send(); };
  $('#cl').onclick = async () => { if (confirm('?')) { await api('/ai/history?lang=' + lang, { method: 'DELETE' }); pChat(); } };
}
// notifications (Web Push)
const b64uToU8 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function enablePush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) throw new Error(t('notifUnsupported'));
  const perm = await Notification.requestPermission(); if (perm !== 'granted') throw new Error(t('notifBlocked'));
  const reg = await navigator.serviceWorker.ready; const { publicKey } = await api('/push/key');
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToU8(publicKey) });
  await api('/push/subscribe', { method: 'POST', body: { subscription: sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone } });
  await api('/push/settings', { method: 'PUT', body: { enabled: true } });
}
// If reminders are already on, keep the browser subscription in line with the server's current VAPID key.
// A key that changed (new deployment) leaves the old subscription unusable, and the browser would stay silent.
async function ensurePush() {
  try {
    if (window.__NATIVE_APP__) {
      // Native app: reminders are on by default. The first open asks Android for the notification permission once.
      try {
        if (!S.user || (S.user.settings && S.user.settings.notifications === false)) return;
        if (localStorage.getItem('notifAuto') === '1') return;
        localStorage.setItem('notifAuto', '1');
        if (window.__lnEnable) await window.__lnEnable();
        await api('/push/settings', { method: 'PUT', body: { enabled: true } });
      } catch { }
      return;
    }
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    const st = S.user && S.user.settings; if (!st || st.notifications === false) return;
    const reg = await navigator.serviceWorker.ready; const existing = await reg.pushManager.getSubscription();
    const { publicKey } = await api('/push/key'); const want = b64uToU8(publicKey);
    const cur = existing && existing.options && existing.options.applicationServerKey;
    const same = cur && (() => { const a = new Uint8Array(cur); return a.length === want.length && a.every((v, i) => v === want[i]); })();
    if (existing && same) return;
    if (existing) await existing.unsubscribe();
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: want });
    await api('/push/subscribe', { method: 'POST', body: { subscription: sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone } });
  } catch { }
}

async function route() {
  const h = location.hash.replace(/^#/, '') || '/'; const [, a, b, c2] = h.split('/');
  try {
    if (a === 'reset') return pReset(b);
    if (a === 'forgot') return pForgot();
    if (!S.token) return location.hash.startsWith('#/privacy') ? pPrivacy() : pAuth();
    if (!S.user) await loadMe(); applyUi();
    ({ '': pHome, placement: pPlacement, privacy: pPrivacy, plan: pPlan, chat: pChat, learn: pLearn, lesson: () => pLesson(b), words: pWords, review: () => pReview(false), mistakes: () => pReview(true), cum: () => (b === 'run' ? pCumRun(S.user.settings.learning) : pCumulative()), me: pMe, progress: () => pProgress(b), exam: () => pExam(b, c2), grammar: () => pGrammar(b), stories: () => pStories(b), play: pPlay, friends: pPlay, story: () => pStory(b), cert: () => pCerts(), upgrade: pUpgrade, admin: () => pAdmin(b), auth: pHome }[a || ''] || pHome)();
  } catch (e) { app.innerHTML = `<div class="card"><p class="err">${esc(e.message)}</p><button onclick="location.reload()">↻</button></div>`; }
}
// Cumulative review: words and questions from every lesson already finished, spaced so old material keeps coming back.
// Review only. It never changes lesson progress, scores or unlock state.
const CUML = k => ({
  h: { ar: 'مراجعة شاملة', en: 'Cumulative review', de: 'Gesamtwiederholung' },
  sub: { ar: 'كلمات وأسئلة من كل الدروس اللي خلصتها، بترجعلك على فترات عشان اللي اتعلمته من زمان ميتنسيش.', en: 'Words and questions from every lesson you have finished, brought back in spaced rounds so early material keeps coming back.', de: 'Wörter und Fragen aus allen abgeschlossenen Lektionen, in Abständen wiederholt.' },
  lessons: { ar: 'درس مكتمل', en: 'lessons done' },
  pool: { ar: 'عنصر متاح', en: 'items in pool' },
  due: { ar: 'مستحق النهاردة', en: 'due now' },
  start: { ar: 'ابدأ ١٢ عنصر', en: 'Start 12 items' },
  none: { ar: 'لازم تخلّص درس واحد على الأقل الأول، وبعدها المراجعة الشاملة بتتبني لوحدها.', en: 'Finish at least one lesson first. Cumulative review builds itself from there.' },
  show: { ar: 'شوف المعنى', en: 'Show the meaning' },
  from: { ar: 'من درس', en: 'from' },
  done: { ar: 'خلصت المراجعة', en: 'Review finished' },
  again: { ar: 'جولة تانية', en: 'Another round' },
  empty: { ar: 'مفيش عناصر مستحقة دلوقتي. ارجع بعد شوية أو خلّص درس جديد.', en: 'Nothing is due right now. Come back later or finish a new lesson.' }
}[k]);
async function pCumulative() {
  loading(); const lang = S.user.settings.learning;
  let st = { lessons: 0, pool: 0, dueNow: 0 };
  try { st = await api('/review/cumulative/stats?lang=' + lang); } catch { }
  shell(`<div class="card"><h2>${TX(CUML('h'))}</h2><p class="mut">${TX(CUML('sub'))}</p>
  <div class="row" style="margin-top:10px"><div class="stat sp"><b>${st.lessons}</b> ${TX(CUML('lessons'))}</div><div class="stat sp"><b>${st.pool}</b> ${TX(CUML('pool'))}</div><div class="stat sp"><b>${st.dueNow}</b> ${TX(CUML('due'))}</div></div>
  ${st.lessons ? `<a class="btn" style="display:block;text-align:center;text-decoration:none;margin-top:12px" href="#/cum/run">${TX(CUML('start'))}</a>` : `<p class="mut">${TX(CUML('none'))}</p>`}</div>`, 'words');
}
async function pCumRun(lang) {
  loading();
  let d; try { d = await api('/review/cumulative?lang=' + lang + '&n=12'); } catch (e) { toast(e.message); return pCumulative(); }
  if (!d.items || !d.items.length) { shell(`<div class="card"><p>${TX(CUML('empty'))}</p><a class="btn" href="#/cum">${t('home')}</a></div>`, 'words'); return; }
  const items = d.items; let i = 0, right = 0;
  const head = () => `<div class="row" style="padding-top:12px"><a class="x" href="#/cum" aria-label="close">✕</a><div class="bar sp"><i style="width:${Math.round(i / items.length * 100)}%"></i></div></div>`;
  const rate = async (ref, q) => { try { await api('/review/cumulative/answer', { method: 'POST', body: { lang, ref, quality: q } }); } catch { } };
  const next = () => { i++; render(); window.scrollTo(0, 0); };
  function render() {
    if (i >= items.length) {
      const sc = items.length ? Math.round(right / items.length * 100) : 0;
      shell(head() + `<div class="card">${mascot('celebrate', pick(CHEER[S.ui === 'ar' ? 'ar' : 'en']))}<h2>${TX(CUML('done'))}: ${sc}%</h2><div class="bar"><i style="width:${sc}%"></i></div><p class="mut">${right}/${items.length}</p><div class="row"><a class="btn sp" style="text-align:center;text-decoration:none" href="#/cum/run">${TX(CUML('again'))}</a><a class="btn ghost sp" style="text-align:center;text-decoration:none" href="#/">${t('home')}</a></div></div>`, 'words');
      return;
    }
    const it = items[i], tag = `<span class="chip">${TX(CUML('from'))} ${esc(it.title || it.lesson)}</span>`;
    if (it.kind === 'vocab') {
      const pic = picOf(lang, it.w);
      app.innerHTML = head() + `<div class="card">${tag}${pic ? `<div class="vbig">${picImg(pic, 'bigimg')}</div>` : ''}<h3 class="ltr" style="direction:auto">${esc(it.w)}</h3>${it.pron ? `<p class="mut ltr">${esc(it.pron)}</p>` : ''}${playBtn(it.w, lang, 'data-voice="ava"')}<div id="rev"></div></div>`;
      const rev = $('#rev');
      rev.innerHTML = `<button id="sh" style="width:100%;margin-top:10px">${TX(CUML('show'))}</button>`;
      $('#sh').onclick = () => {
        rev.innerHTML = `<div class="fb ok"><b>${esc(it.ar)}</b>${it.ex ? `<div class="ltr" style="margin-top:6px">${esc(it.ex)}</div>` : ''}${it.ex_ar ? `<div class="mut">${esc(it.ex_ar)}</div>` : ''}</div><div class="row" style="margin-top:8px"><button class="ghost sp" data-q="0">${t('again')}</button><button class="ghost sp" data-q="1">${t('hard')}</button></div><div class="row" style="margin-top:6px"><button class="sp" data-q="2">${t('good')}</button><button class="sp" data-q="3">${t('easy')}</button></div>`;
        rev.querySelectorAll('[data-q]').forEach(b => b.onclick = async () => { const q = +b.dataset.q; rev.querySelectorAll('[data-q]').forEach(x => x.disabled = true); await rate(it.ref, q); if (q > 1) right++; next(); });
      };
      return;
    }
    const e = it.e, say = e.say ? e.say : (e.type === 'mcq' || e.type === 'tf') ? String(e.q || '') : (e.type === 'translate' && e.dir !== 'ar2t') ? String(e.prompt || '') : '';
    let body = '';
    if (e.type === 'mcq') body = `<h3 class="ltr" style="direction:auto">${esc(e.q)}</h3><div>${e.options.map((o, n) => `<button class="opt" data-o="${n}">${esc(o)}</button>`).join('')}</div>`;
    else if (e.type === 'tf') body = `<h3>${esc(e.q)}</h3><button class="opt" data-o="1">✔ True / صح</button><button class="opt" data-o="0">✘ False / خطأ</button>`;
    else if (e.type === 'fill') body = `<h3 class="ltr">${esc(e.q)}</h3><input id="in" class="ltr" autocomplete="off" autocapitalize="off" placeholder="${t('type')}"><button id="ck" style="margin-top:10px">${t('check')}</button>`;
    else if (e.type === 'translate') body = `<h3 style="direction:auto">${esc(e.prompt)}</h3><input id="in" ${e.dir === 'ar2t' ? 'class="ltr"' : ''} autocomplete="off" autocapitalize="off" placeholder="${t('type')}"><button id="ck" style="margin-top:10px">${t('check')}</button>`;
    else body = `<h3>${t('ordHint')}</h3><p class="mut">${esc(e.hint || '')}</p><div class="words ltr" id="ans"></div><div class="words ltr" id="bank"></div><button id="ck">${t('check')}</button>`;
    app.innerHTML = head() + `<div class="card">${tag}${say ? ' ' + sentBtn(say, lang, 'ava') : ''}${body}<div id="fb"></div></div>`;
    let done = false;
    const grade = async (ok, ansText, note) => {
      if (done) return; done = true; if (ok) right++;
      await rate(it.ref, ok ? 2 : 0);
      try { LinguaFX.play(ok ? 'ok' : 'bad'); } catch { }
      $('#fb').innerHTML = `<div class="fb ${ok ? 'ok' : 'bad'}"><b>${ok ? t('correct') : t('wrong')}</b>${ok ? '' : `<div>${t('answer')}: <span class="ltr">${esc(ansText)}</span></div>`}${note ? `<div class="mut">${esc(note)}</div>` : ''}<div>${esc(e.why || '')}</div></div><button id="nx2" style="margin-top:10px">${t('next')}</button>`;
      $('#nx2').onclick = next; $('#nx2').focus();
    };
    if (e.type === 'mcq' || e.type === 'tf') {
      app.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        if (done) return; const n = +b.dataset.o, correct = e.type === 'mcq' ? e.answer : (e.answer ? 1 : 0);
        app.querySelectorAll('.opt').forEach(x => { if (+x.dataset.o === correct) x.classList.add('right'); });
        if (n !== correct) b.classList.add('wrong');
        grade(n === correct, e.type === 'mcq' ? e.options[e.answer] : (e.answer ? 'True' : 'False'));
      });
    } else if (e.type === 'fill' || e.type === 'translate') {
      const go = async () => {
        const raw = $('#in').value; if (!canon(raw)) return;
        $('#ck').disabled = true;
        const m = matchAnswer(raw, e.answers || []); let ok = m.ok; let note = m.ok && !m.exact ? `${t('commonForm')}: ${m.suggest}` : '';
        if (!ok && e.type === 'translate') {
          $('#fb').innerHTML = `<p class="mut">${t('checking')}</p>`;
          try { const r = await api('/answer/check', { method: 'POST', body: { lang, prompt: e.prompt, answers: e.answers || [], input: raw } }); if (r && r.same) { ok = true; note = `${t('commonForm')}: ${m.suggest}`; } } catch { }
        }
        grade(ok, (e.answers || [])[0], note);
      };
      $('#ck').onclick = go; $('#in').onkeydown = k => { if (k.key === 'Enter') go(); }; $('#in').focus();
    } else {
      const words = [...(e.words || [])].sort(() => Math.random() - .5); const order = [];
      const paint = () => {
        $('#ans').innerHTML = order.map(n => `<span class="wchip" data-c="${n}">${esc(words[n])}</span>`).join('');
        $('#bank').innerHTML = words.map((w, n) => `<span class="wchip" data-w="${n}" style="${order.includes(n) ? 'opacity:.25;pointer-events:none' : ''}">${esc(w)}</span>`).join('');
        app.querySelectorAll('[data-w]').forEach(x => x.onclick = () => { if (!done) { order.push(+x.dataset.w); paint(); } });
        app.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { if (!done) { order.splice(order.indexOf(+x.dataset.c), 1); paint(); } });
      };
      paint();
      $('#ck').onclick = () => { if (!order.length) return; grade(norm(order.map(n => words[n]).join(' ')) === norm(e.answer), e.answer); $('#ck').disabled = true; };
    }
  }
  render();
}
// ---- Back button on every screen, and sensible Android hardware back ----
// In-app history index: 0 = first screen of this session. Back goes one step back, or Home when there is nothing behind.
S.idx = 0; try { history.replaceState({ i: 0 }, '', location.href); } catch { }
const TX = (o) => o[S.ui] || o.en;
function goBack() {
  if (document.getElementById('leave')) { document.getElementById('leave').remove(); return; }
  if (S.leaveGuard && S.leaveGuard() && /^#\/lesson\//.test(location.hash)) { leaveSheet(() => { if (S.idx > 0) history.back(); else location.hash = '#/'; }); return; }
  if (S.idx > 0) history.back(); else location.hash = '#/';
}
let skipRoute = 0;
addEventListener('hashchange', e => {
  const st = history.state;
  if (st && typeof st.i === 'number') S.idx = st.i; else { S.idx++; try { history.replaceState({ i: S.idx }, '', location.href); } catch { } }
  // Hardware/browser back while a lesson is in progress: stay in the lesson and ask first (a lesson left midway is discarded).
  if (e.oldURL && /#\/lesson\//.test(e.oldURL) && !/^#\/lesson\//.test(location.hash) && S.leaveGuard && S.leaveGuard()) {
    skipRoute = 2; const target = location.hash; history.forward();
    if (!document.getElementById('leave')) leaveSheet(() => { location.hash = target; });
    return;
  }
  if (!/^#\/lesson\//.test(location.hash)) S.leaveGuard = null;
});
addEventListener('hashchange', () => { if (skipRoute > 0) { skipRoute--; return; } route(); });
addEventListener('offline', () => { healthCheck(); });

// Adds a visible "رجوع / Back" button to every screen except the first one of a signed-in session (Home) and the sign-in page.
new MutationObserver(() => {
  const h = location.hash.replace(/^#/, '') || '/'; const isRoot = h === '/' || h === ''; const el = document.getElementById('app'); if (!el || isRoot) return;
  if (el.querySelector('.backbtn')) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'backbtn'; b.id = 'bk'; const rtl = document.documentElement.dir === 'rtl';
  b.setAttribute('aria-label', TX({ ar: 'رجوع', en: 'Back', de: 'Zurück' })); b.innerHTML = `<span aria-hidden="true">${rtl ? '→' : '←'}</span> ${TX({ ar: 'رجوع', en: 'Back', de: 'Zurück' })}`;
  b.onclick = goBack; const lb = el.querySelector('.langbar'); if (lb) lb.after(b); else el.prepend(b);
}).observe(document.getElementById('app'), { childList: true });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { });
applyUi();
route();
setTimeout(() => { ensurePush(); }, 4000);
