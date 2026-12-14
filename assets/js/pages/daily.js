/* ==========================================================
   pages/daily.js — আজকের রুটিন (#daily) ও দৈনিক রিভিশন (#daily-N)
   ----------------------------------------------------------
   Spaced Repetition: লেসন পাস করার ১, ২, ৪, ৭, ১৫ ও ৩০ দিন পর
   লেসনটা আবার রিভিশনে আসে। তাই প্রতিদিন = ১টি নতুন লেসন +
   আগের কয়েকটি লেসনের ছোট রিভিশন (ফ্লাশকার্ড → ছোট কুইজ)।
   ========================================================== */
import { esc, bnNum } from '../core/utils.js';
import { render } from '../core/ui.js';
import { state, dueReviews, upcomingReviews, todayStr, lessonProgress, reviewsDoneToday } from '../core/store.js';
import { content, lessonByNo } from '../core/data.js';
import { isLessonOpen, needsPurchase, isOwner, isPreview } from '../core/access.js';
import { CONFIG } from '../config.js';
import { startFlashcards } from './flashcards.js';
import { startQuiz } from './quiz.js';
import { go } from '../core/router.js';

const BN_ORD = ['১ম', '২য়', '৩য়', '৪র্থ', '৫ম', '৬ষ্ঠ', '৭ম'];
const DAY_NAMES = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

/** আজকের নতুন লেসন: প্রথম খোলা কিন্তু পাস না করা লেসন */
export function todaysNewLesson() {
  return content.lessons.find(l => !lessonProgress(l.n).passed && isLessonOpen(l.n) && !needsPurchase(l.ch)) || null;
}
/** আজকের বাধ্যতামূলক রিভিশন: দিনে সর্বোচ্চ MAX_REVIEWS_PER_DAY টি; আজ যতগুলো হয়ে গেছে ততগুলো কম */
export function todaysReviews() {
  const done = reviewsDoneToday();
  const left = Math.max(0, CONFIG.MAX_REVIEWS_PER_DAY - done.length);
  return dueReviews().filter(r => !done.includes(r.n)).slice(0, left);
}
/** নতুন লেসনের তালা: আজকের রিভিশন বাকি থাকলে নতুন (পাস না করা) লেসনে ঢোকা যাবে না। মালিকের জন্য তালা নেই। */
export const reviewGate = () => (isOwner() || isPreview() ? [] : todaysReviews());

/** হোমপেজের ছোট কার্ড */
export function dailyCard() {
  const due = todaysReviews();
  const nl = todaysNewLesson();
  const st = state.daily?.streak || 0;
  const doneToday = state.daily?.last === todayStr();
  return `<div class="daily-card" data-action="nav.go" data-to="daily">
    <div class="dc-ic">📅</div>
    <div class="dc-b"><b>আজকের রুটিন</b>
      <span>${nl ? `নতুন: Lesson ${bnNum(nl.n)}` : 'সব লেসন শেষ 🏆'} · রিভিশন: ${due.length && !isOwner() ? '🔒 ' + bnNum(due.length) + 'টি বাকি (আগে করুন)' : due.length ? bnNum(due.length) + 'টি লেসন' : 'আজ শেষ ✅'}</span></div>
    <div class="dc-st">${st ? `🔥 ${bnNum(st)} দিন` : ''}${doneToday ? ' ✅' : ''}</div>
  </div>`;
}

export function dailyPage() {
  const t = todayStr();
  const due = todaysReviews();
  const doneT = reviewsDoneToday();
  const more = Math.max(0, dueReviews().filter(r => !doneT.includes(r.n)).length - due.length);
  const locked = reviewGate().length > 0;
  const nl = todaysNewLesson();
  const st = state.daily?.streak || 0;
  const D = CONFIG.REVIEW_DAYS;
  const passedCount = Object.keys(state.srs || {}).length;

  const reviewRows = due.map(r => {
    const l = lessonByNo(r.n);
    return `<div class="rv-row">
      <div><b>Lesson ${bnNum(r.n)}</b> · ${esc(l?.title || '')}
        <div class="small">${BN_ORD[r.stage] || (r.stage + 1) + 'তম'} রিভিশন${r.late > 0 ? ` · ${bnNum(r.late)} দিন বাকি পড়ে আছে` : ''}</div></div>
      <button class="btn p" data-action="nav.go" data-to="daily-${r.n}">রিভিশন শুরু →</button>
    </div>`;
  }).join('');

  const up = upcomingReviews(7).map(u => {
    const d = new Date(u.day + 'T00:00:00');
    return `<tr><td>${DAY_NAMES[d.getDay()]}, ${bnNum(u.day.slice(8))}/${bnNum(u.day.slice(5, 7))}</td>
      <td>${u.lessons.length ? u.lessons.map(n => 'L' + bnNum(n)).join(', ') : '—'}</td><td>+ ১টি নতুন লেসন</td></tr>`;
  }).join('');

  render(`<button class="bk" data-action="nav.go" data-to="home">← সব লেসন</button>
  <h1>📅 আজকের রুটিন</h1>
  <div class="stats">
    <div class="stat" style="background:#FFE3C2"><b>🔥 ${bnNum(st)}</b><span>দিন টানা শেখা</span></div>
    <div class="stat" style="background:#DFF3E3"><b>${bnNum(passedCount)}</b><span>লেসন রিভিশন সূচিতে</span></div>
    <div class="stat" style="background:#E3DDF0"><b>${bnNum(due.length)}</b><span>আজ রিভিশন বাকি</span></div>
  </div>

  <h2>① আজকের রিভিশন (বাধ্যতামূলক)</h2>
  ${due.length ? `<div class="notice">🔒 আজকের রিভিশনগুলো শেষ না করা পর্যন্ত নতুন লেসন খুলবে না। প্রতিটা রিভিশনে আগে ফ্লাশকার্ড, তারপর কঠিন টাইমড কুইজ — ${bnNum(Math.round(CONFIG.REVIEW_PASS * 100))}% পেলে সম্পন্ন।</div><div class="rv-list">${reviewRows}</div>${more > 0 ? `<p class="small">আরও ${bnNum(more)}টি লেসন কাল আসবে — একদিনে বেশি চাপ নয়।</p>` : ''}`
    : `<div class="notice ok">✅ ${doneT.length ? `আজকের ${bnNum(doneT.length)}টি রিভিশন শেষ — নতুন লেসন খোলা!` : 'আজ কোনো রিভিশন বাকি নেই।'} ${passedCount ? '' : 'প্রথম লেসনের পরীক্ষায় পাস করলে কাল থেকে রিভিশন শুরু হবে।'}</div>`}

  <h2>② আজকের নতুন লেসন</h2>
  ${nl ? `<div class="rv-row new"><div><b>Lesson ${bnNum(nl.n)}</b> · ${esc(nl.title)}<div class="small">${esc(nl.words.slice(0, 5).map(w => w.word).join(', '))} …</div></div>
      ${locked ? `<button class="btn" disabled>🔒 আগে রিভিশন</button>` : `<button class="btn g" data-action="nav.go" data-to="lesson-${nl.n}">শুরু করুন →</button>`}</div>`
    : '<div class="notice ok">🏆 সব লেসন শেষ! এখন শুধু রিভিশন চালিয়ে যান।</div>'}

  <h2>🗓 সামনের ৭ দিনের রিভিশন সূচি</h2>
  <table class="wl"><tr><th>দিন</th><th>রিভিশনে আসবে</th><th>নতুন</th></tr>${up}</table>

  <details class="how"><summary>এই রুটিন কীভাবে কাজ করে?</summary>
    <p>একটা লেসন পাস করার পর সেটা <b>${D.map(x => bnNum(x)).join(', ')}</b> দিন পর পর আবার আসে। যেমন:</p>
    <table class="wl"><tr><th>দিন</th><th>নতুন লেসন</th><th>রিভিশন</th></tr>
      <tr><td>দিন ১</td><td>Lesson ১</td><td>—</td></tr>
      <tr><td>দিন ২</td><td>Lesson ২</td><td>L১</td></tr>
      <tr><td>দিন ৩</td><td>Lesson ৩</td><td>L১, L২</td></tr>
      <tr><td>দিন ৪</td><td>Lesson ৪</td><td>L২, L৩</td></tr>
      <tr><td>দিন ৫</td><td>Lesson ৫</td><td>L১, L৩, L৪</td></tr>
    </table>
    <p>প্রতিবার ভুলে যাওয়ার ঠিক আগে শব্দটা আবার দেখা হয় — তাই অল্প সময়ে শব্দ স্থায়ীভাবে মাথায় গেঁথে যায়। এছাড়া প্রতিটি নতুন লেসনেও আগের লেসনের কয়েকটি <b>🧠 ঝালাই শব্দ</b> আর ভুল করা শব্দ আবার আসে।</p>
  </details>`);
}

/** #daily-N — একটি লেসনের রিভিশন: আগে ফ্লাশকার্ড, তারপর ছোট কুইজ */
export function dailyReview(n, step) {
  const l = lessonByNo(n);
  if (!l) return go('daily');
  if (step === 'quiz') return startQuiz({ mode: 'review', list: l.words, srsLesson: n });   // কঠিন, টাইমড (quiz.js)
  startFlashcards(l.words.map(w => ({ ...w, _n: l.n, _ch: l.ch })), {
    back: 'daily', title: `রিভিশন · Lesson ${n} · ${l.title}`,
    nextTo: `daily-${n}-quiz`, nextLabel: 'এবার ছোট কুইজ →'
  });
}
