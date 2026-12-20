/* ==========================================================
   pages/daily.js — আজকের রুটিন (#daily) ও দৈনিক রিভিশন (#daily-N)
   ----------------------------------------------------------
   স্মার্ট রিভিশন: লেসন পাস করার ১, ৩, ৭, ১৪, ৩০, ৬০ ও ১২০ দিন পর
   আবার আসে (ফলাফল অনুযায়ী বিরতি ছোট-বড় হয়)। প্রতিদিন একটাই
   মিশ্র "ঝালাই সেশন" (সর্বোচ্চ ৬ লেসন, প্রতি লেসনে ৩টি প্রশ্ন,
   দুর্বল শব্দ আগে) — ৫–৭ মিনিট। সেশন শেষ হলে নতুন লেসন খোলে।
   ========================================================== */
import { esc, bnNum } from '../core/utils.js';
import { render } from '../core/ui.js';
import { state, dueReviews, upcomingReviews, todayStr, lessonProgress, reviewsDoneToday, sessionsToday, memoryStrength } from '../core/store.js';
import { shuffle } from '../core/utils.js';
import { content, lessonByNo } from '../core/data.js';
import { isLessonOpen, needsPurchase, isOwner, isPreview } from '../core/access.js';
import { pendingStage } from '../core/stage.js';
import { CONFIG } from '../config.js';
import { startFlashcards } from './flashcards.js';
import { startQuiz } from './quiz.js';
import { go } from '../core/router.js';

const DAY_NAMES = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];
const ORD = ['১ম', '২য়', '৩য়', '৪র্থ', '৫ম', '৬ষ্ঠ', '৭ম'];

/** আজকের নতুন লেসন: প্রথম খোলা কিন্তু পাস না করা লেসন */
export function todaysNewLesson() {
  return content.lessons.find(l => !lessonProgress(l.n).passed && isLessonOpen(l.n) && !needsPurchase(l.ch)) || null;
}
/** আজকের সেশনের লেসন: বাকি থাকা রিভিশন থেকে ঝুঁকি অনুযায়ী সর্বোচ্চ MAX_REVIEWS_PER_DAY টি */
export function todaysReviews() {
  const done = reviewsDoneToday();
  return dueReviews().filter(r => !done.includes(r.n)).slice(0, CONFIG.MAX_REVIEWS_PER_DAY);
}
/** জমে থাকা মোট রিভিশন (আজ যা হয়নি) */
const backlog = () => { const done = reviewsDoneToday(); return dueReviews().filter(r => !done.includes(r.n)).length; };

/** নতুন লেসনের তালা:
 *  • আজ একটাও ঝালাই সেশন না হলে আর রিভিশন বাকি থাকলে — আগে সেশন
 *  • অনেক রিভিশন জমে গেলে (সীমার বেশি) — আগে জমে থাকাগুলো
 *  মালিকের জন্য তালা নেই। */
export function reviewGate() {
  if (isOwner() || isPreview()) return [];
  const due = todaysReviews();
  if (!due.length) return [];
  if (sessionsToday() === 0 || backlog() > CONFIG.REVIEW_BACKLOG_LIMIT) return due;
  return [];
}

/** সেশনের শব্দ: প্রতি লেসন থেকে ৩টি — আগে যেগুলো ভুল হয়েছিল, তারপর এলোমেলো */
function sessionWords(due) {
  const out = [];
  for (const r of due) {
    const l = lessonByNo(r.n);
    if (!l) continue;
    const ws = [...l.words].sort((a, b) => (state.wrong[b.word] || 0) - (state.wrong[a.word] || 0) || Math.random() - 0.5);
    ws.slice(0, CONFIG.REVIEW_Q_PER_LESSON).forEach(w => out.push({ ...w, _n: l.n, _ch: l.ch, _rn: l.n }));
  }
  return shuffle(out);   // লেসনগুলো মিশিয়ে (interleaving) — মস্তিষ্ককে বেশি খাটায়, মনে থাকে বেশি
}

/** হোমপেজের ছোট কার্ড */
export function dailyCard() {
  const due = todaysReviews();
  const nl = todaysNewLesson();
  const st = state.daily?.streak || 0;
  const doneToday = state.daily?.last === todayStr();
  return `<div class="daily-card" data-action="nav.go" data-to="daily">
    <div class="dc-ic">📅</div>
    <div class="dc-b"><b>আজকের রুটিন</b>
      <span>${nl ? `নতুন: Lesson ${bnNum(nl.n)}` : pendingStage() != null ? `🏁 WordPack ${bnNum(pendingStage())}-এর ফাইনাল পরীক্ষা` : 'সব লেসন শেষ 🏆'} · ${due.length ? `🧠 ঝালাই: ${bnNum(due.length)}টি লেসন · ~${bnNum(Math.ceil(due.length * CONFIG.REVIEW_Q_PER_LESSON * 0.4))} মিনিট` : 'ঝালাই: আজ শেষ ✅'}</span></div>
    <div class="dc-st">${st ? `🔥 ${bnNum(st)} দিন` : ''}${doneToday ? ' ✅' : ''}</div>
  </div>`;
}

export function dailyPage() {
  const due = todaysReviews();
  const doneT = reviewsDoneToday();
  const sess = sessionsToday();
  const left = backlog();
  const more = Math.max(0, left - due.length);
  const gate = reviewGate();
  const locked = gate.length > 0;
  const nl = todaysNewLesson();
  const st = state.daily?.streak || 0;
  const D = CONFIG.REVIEW_DAYS;
  const all = Object.values(state.srs || {});
  const longTerm = all.filter(r => r.stage >= D.length).length;
  const avgStrength = all.length ? Math.round(all.reduce((a, r) => a + memoryStrength(r), 0) / all.length) : 0;
  const qN = due.length * CONFIG.REVIEW_Q_PER_LESSON;
  const mins = Math.max(2, Math.ceil(qN * 0.4));

  const chips = due.map(r => {
    const l = lessonByNo(r.n);
    const s = memoryStrength(r);
    return `<div class="sr-chip" title="${esc(l?.title || '')}">
      <b>L${bnNum(r.n)}</b><span>${esc(l?.title || '')}</span>
      <i class="sr-bar"><i style="width:${Math.max(6, s)}%"></i></i>
      <small>${ORD[r.stage] || ''} ঝালাই${r.late > 0 ? ` · ${bnNum(r.late)} দিন দেরি` : ''}</small></div>`;
  }).join('');

  const up = upcomingReviews(7).map(u => {
    const d = new Date(u.day + 'T00:00:00');
    const k = u.lessons.length;
    return `<div class="sr-day"><b>${DAY_NAMES[d.getDay()]}</b><small>${bnNum(u.day.slice(8))}/${bnNum(u.day.slice(5, 7))}</small>
      <i class="sr-col"><i style="height:${Math.min(100, k / CONFIG.MAX_REVIEWS_PER_DAY * 100)}%"></i></i><span>${k ? bnNum(k) + 'টি' : '—'}</span></div>`;
  }).join('');

  let session;
  if (due.length) {
    session = `<div class="sr-hero">
      <div class="sr-hero-t"><span class="sr-ic">🧠</span><div>
        <h3>${sess ? 'আরও একটা ঝালাই সেশন' : 'আজকের ঝালাই সেশন'}</h3>
        <p>${bnNum(due.length)}টি লেসন মিশিয়ে · ${bnNum(qN)}টি প্রশ্ন · প্রায় ${bnNum(mins)} মিনিট</p></div></div>
      <div class="sr-chips">${chips}</div>
      <button class="btn p sr-go" data-action="nav.go" data-to="daily-go">ঝালাই শুরু করো →</button>
      ${more > 0 ? `<p class="small">আরও ${bnNum(more)}টি লেসন জমে আছে — ${left > CONFIG.REVIEW_BACKLOG_LIMIT ? 'অনেক জমে গেছে — আগে এগুলো কমাও, তারপর নতুন লেসন।' : 'এই সেশনের পর চাইলে আরেকটা করো, নইলে কাল আসবে।'}</p>` : ''}
    </div>`;
  } else {
    session = `<div class="notice ok">✅ ${sess ? `আজকের ঝালাই শেষ (${bnNum(doneT.length)}টি লেসন) — দারুণ! নতুন লেসন খোলা।` : 'আজ কোনো ঝালাই বাকি নেই।'} ${all.length ? '' : 'প্রথম লেসনের বস ব্যাটলে পাস করলে কাল থেকে ঝালাই শুরু হবে।'}</div>`;
  }

  render(`<button class="bk" data-action="nav.go" data-to="home">← সব লেসন</button>
  <h1>📅 আজকের রুটিন</h1>
  <div class="stats">
    <div class="stat"><b>🔥 ${bnNum(st)}</b><span>দিন টানা শেখা</span></div>
    <div class="stat"><b>${bnNum(avgStrength)}%</b><span>গড় স্মৃতি-শক্তি</span></div>
    <div class="stat"><b>${bnNum(longTerm)}</b><span>লেসন স্থায়ী স্মৃতিতে 🏆</span></div>
  </div>

  <h2>① আজকের ঝালাই</h2>
  ${locked ? `<div class="notice">🔒 ${sess && left > CONFIG.REVIEW_BACKLOG_LIMIT ? `অনেক ঝালাই জমে গেছে (${bnNum(left)}টি) — এগুলো আগে কমাও, তারপর নতুন লেসন।` : 'দিনের প্রথম কাজ: একটা ঝালাই সেশন। শেষ হলেই নতুন লেসন খুলবে।'}</div>` : ''}
  ${session}

  <h2>② আজকের নতুন লেসন</h2>
  ${nl ? `<div class="rv-row new"><div><b>Lesson ${bnNum(nl.n)}</b> · ${esc(nl.title)}<div class="small">${esc(nl.words.slice(0, 5).map(w => w.word).join(', '))} …</div></div>
      ${locked ? `<button class="btn" disabled>🔒 আগে ঝালাই</button>` : `<button class="btn g" data-action="nav.go" data-to="lesson-${nl.n}">শুরু করো →</button>`}</div>`
    : pendingStage() != null ? `<div class="rv-row new"><div><b>🏁 WordPack ${bnNum(pendingStage())} · ফাইনাল পরীক্ষা</b><div class="small">${bnNum(CONFIG.STAGE_EXAM.QUESTIONS)}টি কঠিন প্রশ্ন · ${bnNum(Math.round(CONFIG.STAGE_EXAM.PASS * 100))}% পেলে পরের ধাপ খুলবে</div></div>
      <button class="btn g" data-action="nav.go" data-to="stage-${pendingStage()}">পরীক্ষা দাও →</button></div>`
    : '<div class="notice ok">🏆 সব লেসন শেষ! এখন শুধু ঝালাই চালিয়ে যাও।</div>'}

  <h2>🗓 সামনের ৭ দিন</h2>
  <div class="sr-week">${up}</div>
  <p class="small">প্রতিদিন + ১টি নতুন লেসন। সূচি নিজে থেকেই সমান ভাগ হয়, যাতে কোনো দিন অতিরিক্ত চাপ না পড়ে।</p>

  <details class="how" id="points-rules"><summary>⭐ পয়েন্ট কীভাবে পাবে?</summary>
    <p>পয়েন্ট আসে <b>শেখার মাইলফলকে</b> — একই কাজ বারবার করে পয়েন্ট বাড়ানো যায় না, শুধু উন্নতি করলে বাড়ে। ভুল উত্তরে পয়েন্ট কাটা হয় না।</p>
    <table class="wl"><tr><th>কাজ</th><th>পয়েন্ট</th></tr>
      <tr><td>📇 লেসনের ফ্লাশকার্ড শেষ</td><td>+${bnNum(CONFIG.POINTS.FLASH_DONE)} (একবার)</td></tr>
      <tr><td>📚 গল্প পড়া</td><td>+${bnNum(CONFIG.POINTS.STORY)} (একবার)</td></tr>
      <tr><td>🌍 বাস্তব উদাহরণ দেখা</td><td>+${bnNum(CONFIG.POINTS.EXAMPLES)} (একবার)</td></tr>
      <tr><td>🎈🌉💣 প্রতিটা গেম — বিগিনার / ইন্টার / অ্যাডভান্সড লেভেল পাস</td><td>+${CONFIG.POINTS.GAME_LEVEL.map(bnNum).join(' / +')}</td></tr>
      <tr><td>👹 বস ব্যাটলে পাস</td><td>+${bnNum(CONFIG.POINTS.BOSS_PASS)}</td></tr>
      <tr><td>🎯 বস ব্যাটলে ৭৫%+ / ৯০%+</td><td>বোনাস +${bnNum(10)} / +${bnNum(20)}</td></tr>
      <tr><td>🧠 দৈনিক ঝালাই — প্রতিটা সঠিক উত্তর</td><td>+${bnNum(CONFIG.POINTS.REVIEW_CORRECT)}</td></tr>
      <tr><td>✅ দৈনিক ঝালাই সেশন শেষ</td><td>+${bnNum(CONFIG.POINTS.DAILY_REVIEW)}</td></tr>
      <tr><td>🔥 টানা ৩ / ৭ / ১৪ / ৩০ দিন</td><td>+১০ / +২৫ / +৪০ / +১০০</td></tr>
      <tr><td>🎮 গেম জোন ও অনুশীলন — প্রতিটা সঠিক উত্তর</td><td>+১ (দিনে সর্বোচ্চ ${bnNum(CONFIG.POINTS.PRACTICE_DAY_CAP)})</td></tr>
    </table>
    <p class="small">একটা লেসন পুরোপুরি শেষ করলে মোটামুটি ১০০–১২০ পয়েন্ট।</p>
  </details>

  <details class="how" open><summary>🔬 এই পদ্ধতি কেন কাজ করে?</summary>
    <p>নতুন শেখা জিনিস আমরা এক দিনেই প্রায় অর্ধেক ভুলে যাই (<b>ভুলে যাওয়ার রেখা</b>)। কিন্তু ভুলে যাওয়ার <b>ঠিক আগে</b> আবার মনে করলে স্মৃতি আরও শক্ত হয়, আর পরের বার অনেক দিন টিকে থাকে।</p>
    <table class="wl"><tr><th>ঝালাই</th><th>কখন</th><th>কেন</th></tr>
      <tr><td>১ম</td><td>পাসের ১ দিন পর</td><td>সবচেয়ে বেশি ভুলে যাওয়ার সময়</td></tr>
      <tr><td>২য়</td><td>৩ দিন পর</td><td>ছোট স্মৃতিকে মজবুত করা</td></tr>
      <tr><td>৩য়</td><td>১ সপ্তাহ পর</td><td>সাপ্তাহিক পাকা করা</td></tr>
      <tr><td>৪র্থ</td><td>২ সপ্তাহ পর</td><td>মাঝারি মেয়াদি স্মৃতি</td></tr>
      <tr><td>৫ম</td><td>১ মাস পর</td><td>দীর্ঘ মেয়াদের দিকে</td></tr>
      <tr><td>৬ষ্ঠ</td><td>২ মাস পর</td><td>প্রায় স্থায়ী</td></tr>
      <tr><td>৭ম</td><td>৪ মাস পর</td><td>🏆 স্থায়ী স্মৃতি</td></tr>
    </table>
    <ul>
      <li><b>অ্যাডাপটিভ:</b> ৮৫%+ পেলে বিরতি আরও লম্বা হয়; ৬০% এর কম পেলে এক ধাপ পিছিয়ে কাল আবার আসে।</li>
      <li><b>মিশ্র প্রশ্ন:</b> কয়েকটা লেসন একসাথে মিশিয়ে প্রশ্ন আসে — আলাদা আলাদা করার চেয়ে এতে বেশি মনে থাকে।</li>
      <li><b>দুর্বল শব্দ আগে:</b> যে শব্দে আগে ভুল হয়েছিল, সেটাই প্রথমে আসে।</li>
      <li><b>ছোট সেশন:</b> দিনে একটা ৫–৭ মিনিটের সেশনই যথেষ্ট — লম্বা পড়ার চেয়ে রোজ অল্প অনেক বেশি কাজের।</li>
    </ul>
  </details>`);
}

/** #daily-go — আজকের মিশ্র ঝালাই সেশন: আগে দুর্বল শব্দের ফ্লাশকার্ড (থাকলে), তারপর টাইমড কুইজ */
export function dailySession(step) {
  const due = todaysReviews();
  if (!due.length) return go('daily');
  const words = sessionWords(due);
  const batch = due.map(r => r.n);
  if (step === 'quiz') return startQuiz({ mode: 'review', list: sessionWords(due), srsBatch: batch });
  const weak = words.filter(w => state.wrong[w.word]);
  if (!weak.length) return startQuiz({ mode: 'review', list: words, srsBatch: batch });
  startFlashcards(weak, {
    back: 'daily', title: `🧠 ঝালাই · আগে ভুল হওয়া ${bnNum(weak.length)}টি শব্দ একবার দেখে নাও`,
    nextTo: 'daily-go-quiz', nextLabel: 'এবার মিশ্র কুইজ →'
  });
}

/** #daily-N — একটি লেসনের আলাদা রিভিশন (পুরনো লিংকের জন্য) */
export function dailyReview(n, step) {
  const l = lessonByNo(n);
  if (!l) return go('daily');
  if (step === 'quiz') return startQuiz({ mode: 'review', list: l.words, srsLesson: n });
  startFlashcards(l.words.map(w => ({ ...w, _n: l.n, _ch: l.ch })), {
    back: 'daily', title: `রিভিশন · Lesson ${n} · ${l.title}`,
    nextTo: `daily-${n}-quiz`, nextLabel: 'এবার ছোট কুইজ →'
  });
}
