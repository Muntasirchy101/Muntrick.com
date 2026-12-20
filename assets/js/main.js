/* ==========================================================
   main.js — অ্যাপ চালু করা (entry point)
   ----------------------------------------------------------
   ১) অগ্রগতি লোড  ২) ডেটাবেস (থাকলে)  ৩) data.json লোড
   ৪) সব পেজের রুট রেজিস্টার  ৫) প্রথম পেজ দেখানো
   নতুন পেজ যোগ করতে: pages/ ফোল্ডারে ফাইল বানিয়ে এখানে addRoute() দিন।
   ========================================================== */
import './core/points.js';   // পয়েন্টের নিয়ম + পুরনো পয়েন্টের নতুন হিসাব (লোডের আগে)
import { CONFIG } from './config.js';
import { $, toast, hash } from './core/utils.js';
import { initStore, state, lessonProgress } from './core/store.js';
import { loadContent, lessonByNo, content } from './core/data.js';
import { initActions } from './core/actions.js';
import { initRouter, addRoute, setFallback, setBeforeEach, route, go } from './core/router.js';
import { updatePointsBadge } from './core/ui.js';
import { initAuth, onAuthChange, auth, userName } from './core/auth.js';
import { markAccentButtons } from './core/voice.js';
import { mode, isOwner, isPreview, tryOwnerKey, leaveOwnerMode, isLessonOpen, isStepOpen, needsPurchase, STEP_INDEX, isNewBoss, lockMessage, isStageExamOpen } from './core/access.js';
import { stagePage } from './pages/stage.js';
import { stageLessons } from './core/stage.js';

import { introPage } from './pages/intro.js';
import { homePage, learnedWords } from './pages/home.js';
import { welcomePage } from './pages/welcome.js';
import { coursesPage } from './pages/courses.js';
import { lessonPage } from './pages/lesson.js';
import { startFlashcards } from './pages/flashcards.js';
import { startQuiz, stopTimer, carryOverWords, startSynAnt, startStageExam } from './pages/quiz.js';
import { bossPage, duelPage, boardPage, stopGameTimer } from './pages/games.js';
import { storyPage } from './pages/story.js';
import { reviewPage, reviewWords } from './pages/review.js';
import { adminPage } from './pages/admin.js';
import { accountPage, buyPage, paymentResultPage } from './pages/account.js';
import { feedbackPage } from './pages/feedback.js';
import { dailyPage, dailyReview, dailySession, reviewGate } from './pages/daily.js';
import { shuffle } from './core/utils.js';
import { initProtect } from './core/protect.js';
import { tr, isEn, setLang, getTheme, setTheme } from './core/lang.js';
import { translateDom, watchDom } from './core/i18n.js';
import { isEnrolled } from './core/enroll.js';
import { initFx, initSmoothScroll } from './core/fx.js';
import { checkoutPage } from './pages/checkout.js';
import { arcadeHub, arcadeGame, lessonGame } from './pages/arcade.js';
import { examplesPage } from './pages/examples.js';
import { registerActions } from './core/actions.js';

/* ---------- Header (menu changes with mode / login) ---------- */
function renderHeader() {
  const inside = Boolean(auth.user) || !CONFIG.REQUIRE_LOGIN;
  const nav = inside ? [
    ['courses', '🎓', tr('কোর্স', 'Courses')], ['home', '📚', tr('লেসন', 'Lessons')], ['daily', '📅', tr('আজকের রুটিন', 'Today')],
    ['review', '🔁', tr('রিভিশন', 'Revision')], ['games', '🎮', tr('গেম', 'Games')], ['intro', '💡', tr('পদ্ধতি', 'Method')],
    isPreview() && ['feedback', '💬', tr('মতামত দিন', 'Feedback')],
    isOwner() && ['admin', '👑', tr('এডমিন', 'Admin')],
    auth.user ? ['account', '👤', (userName().split(' ')[0] || tr('অ্যাকাউন্ট', 'Account'))] : ['welcome', '🔑', tr('সাইন ইন', 'Sign in')]
  ].filter(Boolean) : [['intro', '💡', tr('পদ্ধতি', 'Method')], ['welcome', '🔑', tr('সাইন ইন / সাইন আপ', 'Sign in / Sign up')]];
  // আইকন + লেখা: ডেস্কটপে পাশাপাশি, মোবাইলে নিচের ট্যাব-বারে ওপর-নিচে
  $('#nav').innerHTML = nav.map(([r, ic, t]) => `<a href="#${r}" data-route="${r}"><i class="nv-ic" aria-hidden="true">${ic}</i><span class="nv-t">${t}</span></a>`).join('');
  const logo = document.querySelector('header .logo');
  if (logo) logo.setAttribute('href', inside ? '#courses' : '#welcome');
  const badge = $('#mode-badge');
  if (isOwner()) badge.innerHTML = tr('👑 মালিক মোড <a href="#student-mode">শিক্ষার্থী হিসেবে দেখুন</a>', '👑 Owner mode <a href="#student-mode">View as student</a>');
  else if (isPreview()) badge.innerHTML = tr('🔓 প্রিভিউ · সব লেসন খোলা', '🔓 Preview · all lessons open');
  badge.hidden = !(isOwner() || isPreview());
  const lb = $('#lang-btn'); if (lb) { lb.textContent = isEn() ? 'বাংলা' : 'EN'; lb.title = isEn() ? 'বাংলায় দেখুন' : 'View in English'; }
  const tb = $('#theme-btn'); if (tb) { tb.textContent = getTheme() === 'dark' ? '☀️' : '🌙'; tb.title = tr(getTheme() === 'dark' ? 'লাইট থিম' : 'ডার্ক থিম', getTheme() === 'dark' ? 'Light theme' : 'Dark theme'); }
  markAccentButtons();
  translateDom(document.querySelector('header'));
}

/** লগইন ছাড়া যে পাতাগুলো খোলা যায় */
const PUBLIC = /^(welcome|intro|owner-.+|student-mode|payment-success|payment-failed)?$/;
/** কোর্সের ভেতরের পাতা — কোর্স কেনা না থাকলে চেকআউটে পাঠায় */
const IN_COURSE = /^(home|lesson-.+|daily.*|review.*|checkup|stage-.+|games.*)$/;

registerActions({
  'ui.lang': () => { setLang(isEn() ? 'bn' : 'en'); renderHeader(); route(); },
  'ui.theme': () => { setTheme(getTheme() === 'dark' ? 'light' : 'dark'); renderHeader(); }
});

/* ---------- Routes ---------- */
function lessonRoute(nStr, step) {
  const n = Number(nStr);
  const l = lessonByNo(n);
  if (!l) return go('home');
  if (needsPurchase(l.ch)) return go('buy');
  if (!isLessonOpen(n)) { toast(lockMessage(n)); return go('home'); }
  // দৈনিক রিভিশন বাধ্যতামূলক: আজকের রিভিশন বাকি থাকলে নতুন (পাস না করা) লেসনে ঢোকা যাবে না
  if (!lessonProgress(n).passed && reviewGate().length) { toast('🧠 আগে আজকের ঝালাই সেশনটা শেষ করো (৫–৭ মিনিট) — তারপর নতুন লেসন খুলবে'); return go('daily'); }
  if (step && !isStepOpen(n, STEP_INDEX[step])) { toast('🔒 আগের ধাপ শেষ করুন'); return go('lesson-' + n); }

  switch (step) {
    case 'flash': return startFlashcards([...carryOverWords(n), ...l.words], { back: 'lesson-' + n, title: 'Flash Cards · Lesson ' + n, lessonNo: n });
    case 'story': return storyPage(n);
    case 'examples': return examplesPage(n);   // 🌍 বাস্তব জীবনের ১০টা উদাহরণ
    // ধাপ ৩–৫: নতুন লেভেল-আপ গেম (বেলুন, ব্রিজ, বোমা) — পুরনো fill/spell/storm গেম আর দেখানো হয় না
    case 'storm': if (isNewBoss(n)) return go(`lesson-${n}-boss`); return lessonGame(n, step);
    case 'synant': return startSynAnt(n);   // ⇄ অপশনাল সমার্থক/বিপরীতার্থক পরীক্ষা (সব লেসন)
    case 'fill': case 'spell': return lessonGame(n, step);
    case 'boss': case 'exam': return bossPage(n);
    case 'duel': return duelPage(n);
    case 'board': return boardPage(n);
    default: return lessonPage(n);
  }
}

function registerRoutes() {
  addRoute(/^intro$/, introPage);
  addRoute(/^welcome$/, welcomePage);
  addRoute(/^courses$/, coursesPage);
  addRoute(/^checkout-([\w-]+)$/, checkoutPage);
  addRoute(/^home$/, homePage);
  addRoute(/^checkup$/, () => {
    const list = learnedWords();
    if (!list.length) { toast('প্রথম লেসনের পরীক্ষায় পাস করলে এই পরীক্ষা খুলবে'); return go('home'); }
    startQuiz({ mode: 'review', list: shuffle(list).slice(0, 20) });
  });
  addRoute(/^review$/, reviewPage);
  // 🏁 ধাপের ফাইনাল পরীক্ষা: #stage-2 (নিয়ম) → #stage-2-go (পরীক্ষা)
  addRoute(/^stage-(\d+)(?:-(go))?$/, (chS, start) => {
    const ch = Number(chS);
    const ls = stageLessons(ch);
    if (!ls.length) return go('home');
    if (ls.some(l => needsPurchase(l.ch))) return go('buy');
    if (start && !isStageExamOpen(ch)) { toast('🔒 এই ধাপের সব লেসন পাস করলে পরীক্ষা খুলবে'); return go('stage-' + ch); }
    return start ? startStageExam(ch) : stagePage(ch);
  });
  addRoute(/^games$/, arcadeHub);
  addRoute(/^games-(levelup|brain)$/, arcadeGame);
  addRoute(/^daily$/, dailyPage);
  addRoute(/^daily-go(?:-(quiz))?$/, step => dailySession(step));
  addRoute(/^daily-(\d+)(?:-(quiz))?$/, (n, step) => dailyReview(Number(n), step));
  addRoute(/^review-cards$/, () => startFlashcards(reviewWords(), { back: 'review', title: 'রিভিশন ফ্লাশকার্ড' }));
  addRoute(/^review-quiz$/, () => startQuiz({ mode: 'review', list: reviewWords() }));
  addRoute(/^lesson-(\d+)(?:-(flash|story|fill|spell|storm|boss|exam|duel|board|match|sentence|examples|synant))?$/, lessonRoute);
  addRoute(/^account$/, accountPage);
  addRoute(/^buy$/, buyPage);
  addRoute(/^payment-success$/, () => paymentResultPage(true));
  addRoute(/^payment-failed$/, () => paymentResultPage(false));
  addRoute(/^feedback$/, feedbackPage);
  addRoute(/^admin$/, () => (isOwner() ? adminPage() : (toast('🔒 এই পাতা শুধু মালিকের জন্য'), go('home'))));
  addRoute(/^owner-(.+)$/, key => {
    toast(tryOwnerKey(key) ? '👑 মালিক মোড চালু — সব লেসন খোলা' : '❌ ভুল মালিক-কোড');
    renderHeader();
    history.replaceState(null, '', location.pathname + location.search + '#courses');
    route();
  });
  addRoute(/^student-mode$/, () => { leaveOwnerMode(); renderHeader(); toast('🎓 শিক্ষার্থী মোড'); go('courses'); });
  setFallback(() => go(auth.user || !CONFIG.REQUIRE_LOGIN ? 'courses' : 'welcome'));
  setBeforeEach(h => {
    stopGameTimer();
    if (!h.endsWith('-boss')) stopTimer();
    const old = h.match(/^(lesson-\d+)-(match|sentence)$/);   // পুরোনো লিংক → লেসন পাতা
    if (old) { go(old[1]); return false; }
    if (CONFIG.REQUIRE_LOGIN && !auth.user && !PUBLIC.test(h)) { go('welcome'); return false; }
    if (IN_COURSE.test(h) && !isEnrolled('vocab')) {
      toast(tr('🛒 আগে কোর্সটি কিনুন', '🛒 Please buy the course first'));
      go('checkout-vocab'); return false;
    }
    return true;
  });
}

/* ---------- Boot ---------- */
async function boot() {
  watchDom();
  initFx();
  initSmoothScroll();
  initStore(mode);
  initActions();
  initProtect(isOwner());
  initRouter();
  registerRoutes();
  updatePointsBadge(false);
  renderHeader();

  try {
    await Promise.all([initAuth(), loadContent()]);
  } catch (err) {
    console.error(err);
    $('#app').innerHTML = '<p class="center">ডেটা লোড করা যায়নি। ইন্টারনেট সংযোগ দেখে পেজটি রিফ্রেশ করুন।</p>';
    return;
  }
  onAuthChange(() => { renderHeader(); updatePointsBadge(false); route(); });
  renderHeader();
  updatePointsBadge(false);
  route();
}

/* Handy for developers in the browser console */
window.MunTrick = window.WordSmith = { hash, CONFIG, state: () => state };

boot();
