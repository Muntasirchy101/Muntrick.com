/* ==========================================================
   pages/home.js — Vocabulary কোর্সের ড্যাশবোর্ড (#home)
   ----------------------------------------------------------
   ওপরে: শেখা শব্দ · আজকের রুটিন · যাচাই পরীক্ষা · রিভিশন শব্দ
   তারপর লেভেল অনুযায়ী (বিগিনার / ইন্টারমিডিয়েট / অ্যাডভান্সড)
   লেসন প্যাক-কার্ড:
     🏆 পাস করা  → "রিভিশন"
     🏆 (ফাঁকা)  → চলতি লেসন, "শুরু করুন" / "চালিয়ে যান"
     🔒 লক       → আগের লেসনের পরীক্ষায় PASS_MARK (৬০%) পেলে খোলে
   ========================================================== */
import { esc, bnNum, toast } from '../core/utils.js';
import { render } from '../core/ui.js';
import { state, save, lessonProgress, dueReviews } from '../core/store.js';
import { content, allWords, findWord, chapterNumbers, courses } from '../core/data.js';
import { userName } from '../core/auth.js';
import { LEVEL_ICON } from './lesson.js';
import { todaysNewLesson } from './daily.js';
import { isLessonOpen, stepsDone, needsPurchase, isPreview, lockMessage } from '../core/access.js';
import { stageCard, stageRange, stageLevelNames } from './stage.js';
import { pendingStage, stageNumbers, stageLessons, stageLevels } from '../core/stage.js';
import { myGoal, packTitle, packName, goalLabel, dailyPlan, TOTAL_PACKS } from '../core/goals.js';
import { goalPrompt } from './goal.js';
import { registerActions } from '../core/actions.js';
import { go } from '../core/router.js';
import { CONFIG } from '../config.js';
import { isEn } from '../core/lang.js';
import { searchBox } from '../core/search.js';

/** Learned = words of passed lessons that are not in the revision list. */
export function learningStats() {
  const words = allWords();
  const total = words.length;
  const review = Object.keys(state.wrong).filter(findWord).length;
  const learned = words.filter(w => lessonProgress(w._n).passed && !state.wrong[w.word]).length;
  return { total, review, learned, left: Math.max(0, total - learned - review) };
}

/** পাস করা লেসনের শব্দ — "যা শিখেছেন যাচাই করুন" পরীক্ষার জন্য */
export const learnedWords = () => allWords().filter(w => lessonProgress(w._n).passed);

const TROPHY = (on) => `<svg class="trophy ${on ? 'on' : ''}" viewBox="0 0 48 48" aria-hidden="true">
  <path d="M14 6h20v12a10 10 0 0 1-20 0z" class="tf"/><path d="M14 10H7a7 7 0 0 0 9 9M34 10h7a7 7 0 0 1-9 9" fill="none" class="ts" stroke-width="3"/>
  <path d="M21 28h6v6h-6z" class="tf"/><rect x="15" y="34" width="18" height="6" rx="2" class="tf"/>
  ${on ? '<path d="M24 9l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6z" fill="#fff" opacity=".85"/>' : ''}</svg>`;
const LOCK = `<svg class="lockic" viewBox="0 0 48 48" aria-hidden="true"><rect x="11" y="21" width="26" height="20" rx="4"/><path d="M16 21v-5a8 8 0 0 1 16 0v5" fill="none" stroke-width="4"/><circle cx="24" cy="31" r="3" fill="#fff"/></svg>`;

function recalcNote() {
  if (!state.pointsRecalc) return;
  delete state.pointsRecalc; save();
  setTimeout(() => toast('⭐ পয়েন্ট এখন নতুন, ন্যায্য নিয়মে — শেষ করা লেসন আর ঝালাই অনুযায়ী নতুন করে হিসাব হয়েছে।'), 600);
}

export function homePage() {
  recalcNote();
  const s = learningStats();
  const pct = s.total ? Math.round(s.learned / s.total * 100) : 0;
  const course = courses.find(c => c.id === 'vocab') || {};
  const due = dueReviews().length;
  const nl = todaysNewLesson();
  const passedAny = learnedWords().length > 0;
  const name = userName();

  let html = `<button class="bk" data-action="nav.go" data-to="courses">← সব কোর্স</button>
  <div class="dash-head">
    <div><p class="hello">স্বাগতম${name ? ', <b>' + esc(name) + '</b>' : ''}</p>
    <h1>${esc(course.title || 'ইংরেজি ভোকাবুলারি')} <span class="sub-en">${esc(course.en || '')}</span></h1></div>
    <a class="pts" href="#daily" title="পয়েন্টের নিয়ম দেখুন">⭐ ${bnNum(state.points)} পয়েন্ট</a>
  </div>

  <div class="dash-cards">
    <div class="dc learned">
      <div class="dc-t">শেখা শব্দ</div>
      <div class="dc-row"><div class="big">${bnNum(s.learned)}<small> / ${bnNum(s.total)}</small></div><div class="dc-emo">🎓</div></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <button class="dc-btn" data-action="nav.go" data-to="review">রিভিশন →</button>
    </div>
    <div class="dc today" data-action="nav.go" data-to="daily">
      <div class="dc-t">📅 আজকের রুটিন</div>
      <div class="dc-row"><div class="mid">${nl ? 'নতুন: Lesson ' + bnNum(nl.n) : pendingStage() != null ? '🏁 WordPack ' + bnNum(pendingStage()) + ' পরীক্ষা' : 'সব লেসন শেষ 🏆'}</div></div>
      <div class="dc-sm">${due ? '🔁 ' + bnNum(Math.min(due, CONFIG.MAX_REVIEWS_PER_DAY)) + 'টি লেসন রিভিশন বাকি' : '✅ আজ রিভিশন নেই'}${state.daily?.streak ? ' · 🔥 ' + bnNum(state.daily.streak) + ' দিন' : ''}</div>
      <button class="dc-btn">দেখুন →</button>
    </div>
    <div class="dc check">
      <div class="dc-t">যা শিখেছেন যাচাই করুন</div>
      <div class="dc-row"><div class="mid">${passedAny ? 'মিশ্র পরীক্ষা' : 'প্রথম লেসন পাস করলে খুলবে'}</div><div class="dc-emo">📝</div></div>
      <button class="dc-btn" data-action="${passedAny ? 'nav.go' : 'dash.nocheck'}" data-to="checkup">পরীক্ষা দিন →</button>
    </div>
    <div class="dc wrong">
      <div class="dc-t">ভুল করা শব্দ</div>
      <div class="dc-row"><div class="big">${bnNum(s.review)}</div><div class="dc-emo">🔖</div></div>
      <button class="dc-btn" data-action="nav.go" data-to="review">দেখুন →</button>
    </div>
  </div>`;

  if (isPreview()) html += `<div class="notice ok">🙏 এটি পরীক্ষামূলক সংস্করণ — সব লেসন খোলা। কয়েকটি লেসন ব্যবহার করে <a href="#feedback"><b>মতামত দিন</b></a>।</div>`;
  if (content.notices[0]) html += `<div class="notice">🔔 <b>সর্বশেষ আপডেট:</b> ${esc(isEn() && content.notices[0].text_en ? content.notices[0].text_en : content.notices[0].text)}</div>`;

  // 🎯 লক্ষ্য: কোন পরীক্ষার জন্য শিখছে (WordPack-এর নাম এর ওপর নির্ভর করে)
  const goal = myGoal();
  if (goal) {
    const left = content.lessons.filter(l => !lessonProgress(l.n).passed).length;
    const plan = dailyPlan(left);
    html += `<button class="goal-chip" data-action="goal.open" title="লক্ষ্য বদলাও">
      <span class="gc-ic">${goal.icon}</span><span class="gc-tx"><b>🎯 লক্ষ্য: ${esc(goalLabel(goal))}</b>
      <small>${plan.fixed ? `দিনে ${bnNum(plan.perDay)}টি লেসন · ${bnNum(plan.days)} দিন বাকি` : 'দিনে ১টি লেসন + দৈনিক ঝালাই'}</small></span><span class="gc-ch">বদলাও ✎</span></button>`;
  }

  html += searchBox();

  // WordPack (ধাপ) = ১০টি করে লেসন; প্রতিটার শেষে বড় ফাইনাল পরীক্ষা
  stageNumbers().forEach(st => {
    const ls = stageLessons(st);
    const lv = stageLevels(st), ch = lv[lv.length - 1];
    const passed = ls.filter(l => lessonProgress(l.n).passed).length;
    const anyPaid = ls.some(l => needsPurchase(l.ch));
    html += `<section class="lvl-sec">
      <div class="lvl-head lvl${ch}"><div class="lvl-ic">${LEVEL_ICON[ch] || '📘'}</div><div class="lvl-tx">
        <div class="lvl-step">📦 WordPack ${bnNum(st)} · ${esc(stageRange(st))} · ${bnNum(ls.reduce((a, l) => a + l.words.length, 0))}টি শব্দ</div>
        <h2>${esc(packTitle(st).replace(/^WordPack \d+ · /, ''))} ${anyPaid ? '<span class="paid-tag">💳 পেইড</span>' : ''}</h2></div>
        <div class="lvl-count"><b>${bnNum(passed)}/${bnNum(ls.length)}</b><span>সম্পন্ন</span></div></div>
      <div class="packs">${ls.map(l => packCard(l, needsPurchase(l.ch))).join('')}</div>
      ${anyPaid ? '' : stageCard(st)}
    </section>`;
  });
  // 🔜 আসছে: পরিকল্পনার বাকি WordPack (মোট ২০টা)
  const live = stageNumbers().length;
  if (live < TOTAL_PACKS) html += `<section class="lvl-sec soon-sec"><div class="lvl-head"><div class="lvl-ic">🔜</div><div class="lvl-tx">
      <div class="lvl-step">📦 WordPack ${bnNum(live + 1)}–${bnNum(TOTAL_PACKS)} · প্রতিটায় ১০টি লেসন</div><h2>শিগগিরই আসছে</h2>
      <p>মোট ${bnNum(TOTAL_PACKS)}টা WordPack — নতুন প্যাক যোগ হলে এখানেই খুলে যাবে।</p></div></div>
    <div class="soon-list">${Array.from({ length: TOTAL_PACKS - live }, (_, i) => live + i + 1).map(s => `<div class="soon-pk"><span>📦 ${bnNum(s)}</span><b>${esc(packName(s))}</b></div>`).join('')}</div></section>`;

  render(html);
  if (!goal && !isPreview()) setTimeout(() => goalPrompt(), 350);   // প্রথমবার: শুরুর প্রশ্ন
}

/** তালা দেওয়া কার্ডের ছোট লেখা: আগের লেসন, নাকি ধাপের পরীক্ষা */
const lockHint = n => /WordPack/.test(lockMessage(n)) ? lockMessage(n).replace('🔒 ', '').replace('আগে ', '') : `আগের লেসনে ${bnNum(Math.round(CONFIG.PASS_MARK * 100))}% পেলে খুলবে`;

function packCard(l, paid) {
  const p = lessonProgress(l.n);
  const open = !paid && isLessonOpen(l.n);
  const steps = stepsDone(l.n).filter(Boolean).length + (p.passed ? 1 : 0);
  const no = String(l.n).padStart(2, '0');
  let state_ = p.passed ? 'done' : paid ? 'paid' : open ? 'now' : 'locked';
  const btn = {
    done: `<button class="pk-btn rev" data-action="home.open" data-n="${l.n}">রিভিশন</button>`,
    now: `<button class="pk-btn go" data-action="home.open" data-n="${l.n}">${steps > 0 ? 'চালিয়ে যান' : 'শুরু করুন'}</button>`,
    paid: `<button class="pk-btn" data-action="nav.go" data-to="buy">💳 কিনুন</button>`,
    locked: `<div class="pk-lock">${LOCK}</div>`
  }[state_];
  const art = (l.words || []).find(w => w.img);
  return `<div class="pack ${state_}${art ? ' has-art' : ''}" data-action="home.open" data-n="${l.n}" data-paid="${paid ? 1 : ''}" title="${esc(l.title)}">
    ${art ? `<img class="pk-art" src="${esc(art.img)}-480.webp" alt="" width="88" height="88" loading="lazy" decoding="async">` : ''}
    <div class="pk-top"><span class="pk-no">Lesson ${no}</span>${p.exam ? `<span class="pk-score">${bnNum(p.exam)}%</span>` : ''}</div>
    <div class="pk-title">${esc(l.title)}</div>
    <div class="pk-mid">${state_ === 'locked' ? LOCK : TROPHY(p.passed)}${btn && state_ !== 'locked' ? btn : `<span class="pk-hint">${lockHint(l.n)}</span>`}</div>
    <div class="bar"><i style="width:${steps / 6 * 100}%"></i></div>
  </div>`;
}

registerActions({
  'home.open': (el, e) => {
    e?.stopPropagation?.();
    const n = Number(el.dataset.n);
    if (el.dataset.paid) { go('buy'); return; }
    if (!isLessonOpen(n)) {
      const card = el.closest('.pack') || el;
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      toast(lockMessage(n));
      return;
    }
    go('lesson-' + n);
  },
  'dash.nocheck': () => toast('প্রথম লেসনের পরীক্ষায় পাস করলে এই পরীক্ষা খুলবে')
});
