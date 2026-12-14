/* ==========================================================
   pages/lesson.js — একটি লেসনের ৫টি ধাপ (#lesson-N)
   Flash Cards → Story → 📖 Fill-in → 🔤 Spelling War → ⏱️ Storm → 👹 Boss Battle
   + ⚔️ Duel (যেকোনো সময়) + 🏆 লিডারবোর্ড
   ========================================================== */
import { preloadWords } from '../core/images.js';
import { videoSlot } from '../core/video.js';
import { esc, bnNum, toast } from '../core/utils.js';
import { render } from '../core/ui.js';
import { lessonProgress } from '../core/store.js';
import { lessonByNo, nextLesson, content } from '../core/data.js';
import { stepsDone, isStepOpen } from '../core/access.js';
import { carryOverWords } from './quiz.js';
import { bossOf } from './games.js';
import { LESSON_GAMES } from './arcade.js';
import { exampleCount } from './examples.js';
import { tr } from '../core/lang.js';
import { registerActions } from '../core/actions.js';
import { CONFIG } from '../config.js';

export const LEVEL_ICON = { 1: '🌱', 2: '🌿', 3: '🌳', 4: '🎯', 5: '🏆' };
export const levelName = ch => (content.chapters[ch] || '').split('—')[0].trim() || 'লেভেল ' + ch;

export function lessonPage(n) {
  const l = lessonByNo(n);
  if (l) preloadWords(l.words); // start fetching pictures while the student reads the lesson page
  const p = lessonProgress(n);
  const N = l.words.length;
  const done = stepsDone(n);
  const carryList = carryOverWords(n);
  const carry = carryList.length, carryWrong = carryList.filter(w => w._carry).length;
  const next = nextLesson(n);
  // when the browser is idle, also fetch the NEXT lesson's pictures (so it opens instantly too)
  if (next) (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => preloadWords(next.words));

  // ---- মিনিমাল লেসন পেজ: শুধু দরকারি জিনিস ----
  const STEPS = [
    ['flash', '📇', 'Flash Cards', tr('সব শব্দ কার্ডে শিখুন', 'Learn every word on cards'), p.flash ? tr('সম্পন্ন', 'Done') : ''],
    ['story', '📚', tr('গল্প', 'Story'), esc(l.stitle), p.story ? tr('পড়া হয়েছে', 'Read') : ''],
    ...['fill', 'spell', 'storm'].map(k => { const g = LESSON_GAMES[k], v = Number(p[k]) || 0;
      return [k, g.ic, tr(g.bn, g.en), tr(g.sbn, g.sen), v ? (v > 3 ? '🏅' : ['🥉', '🥈', '🥇'][v - 1] + ' ' + tr(['বিগিনার', 'ইন্টারমিডিয়েট', 'অ্যাডভান্সড'][v - 1], ['Beginner', 'Intermediate', 'Advanced'][v - 1])) : '']; }),
    ['boss', bossOf(l)[0], tr('বস ব্যাটল', 'Boss Battle'), tr(`${bnNum(Math.round(CONFIG.PASS_MARK * 100))}% পেলে পরের লেসন খোলে`, `${Math.round(CONFIG.PASS_MARK * 100)}% unlocks the next lesson`), p.exam ? p.exam + '%' : ''],
  ];
  const okOf = i => i < 5 ? !!done[i] : !!p.passed;
  const doneCount = STEPS.filter((_, i) => okOf(i)).length;
  const nextI = STEPS.findIndex((_, i) => !okOf(i) && isStepOpen(n, i));
  const row = ([route, icon, title, sub, right], i) => {
    const locked = !isStepOpen(n, i), ok = okOf(i), cur = i === nextI;
    return `<li class="lm-row ${ok ? 'ok' : ''} ${locked ? 'lock' : ''} ${cur ? 'cur' : ''}" data-action="${locked ? 'lesson.locked' : 'nav.go'}" data-to="lesson-${n}-${route}">
      <span class="lm-n">${ok ? '✓' : locked ? '🔒' : bnNum(i + 1)}</span>
      <span class="lm-t"><b>${icon} ${title}</b><small>${sub}</small></span>
      <span class="lm-s">${right || (cur ? tr('শুরু →', 'Start →') : '')}</span></li>`;
  };
  const hasVid = l.video || l.video_file;

  render(`<div class="lm">
  <div class="lm-top"><button class="bk" data-action="nav.go" data-to="home">← ${tr('সব লেসন', 'All lessons')}</button><span class="lm-lvl">${LEVEL_ICON[l.ch] || ''} ${esc(levelName(l.ch))}</span></div>
  <h1 class="lm-h">${esc(l.title)}<small>Lesson ${n} · ${tr(bnNum(N) + 'টি শব্দ', N + ' words')}</small></h1>
  <div class="lm-prog"><div class="bar"><i style="width:${Math.round(doneCount / 6 * 100)}%"></i></div><span>${bnNum(doneCount)}/${bnNum(6)}</span></div>
  ${hasVid ? `<div class="lm-vid">${videoSlot(l.video, 'Lesson ' + n + ' — ' + l.title, 'big', l.video_lock, l.video_poster, l.video_file)}</div>` : ''}
  <ol class="lm-steps">${STEPS.slice(0, 2).map((s, i) => row(s, i)).join('')}
  <li class="lm-ex-li"><button class="lm-ex" data-action="nav.go" data-to="lesson-${n}-examples">
    <span class="lm-ex-ic">🌍</span>
    <span class="lm-ex-t"><b>${tr('বাস্তব জীবনে শব্দগুলো দেখো', 'See the words in real life')}</b><small id="lm-ex-c">${tr(`প্রতিটা শব্দ ১০টা উদাহরণে · সোয়াইপ করে পড়ো`, 'Each word in 10 examples · swipe to read')}</small></span>
    <span class="lm-ex-go">→</span>
  </button></li>
  ${STEPS.slice(2).map((s, i) => row(s, i + 2)).join('')}</ol>
  ${carry ? `<p class="lm-note">🔁 ${tr(`আগের ${bnNum(carry)}টি শব্দও এই লেসনে ঝালাই হবে`, `${carry} earlier words will be revised here too`)}</p>` : ''}
  <div class="lm-extra">
    <button class="lm-link" data-action="${isStepOpen(n, 1) ? 'nav.go' : 'lesson.locked'}" data-to="lesson-${n}-duel">⚔️ ${tr('বন্ধুর সাথে ডুয়েল', 'Duel a friend')}</button>
    ${p.passed && next ? `<button class="btn p" data-action="nav.go" data-to="lesson-${next.n}">${tr('পরের লেসন', 'Next lesson')} →</button>` : ''}
  </div></div>`);
  // কতগুলো শব্দের ১০টা উদাহরণ লেখা আছে — কার্ডের ছোট লেখায় দেখানো
  exampleCount(n).then(c => {
    const el = document.getElementById('lm-ex-c');
    if (!el) return;
    el.textContent = c >= l.words.length ? tr(`${bnNum(c)}টি শব্দ × ১০টি বাস্তব উদাহরণ · সোয়াইপ করে পড়ো`, `${c} words × 10 real examples · swipe to read`)
      : c ? tr(`${bnNum(c)}টি শব্দের ১০টা করে উদাহরণ · বাকিগুলো শিগগিরই`, `${c} words have 10 examples · more coming soon`)
      : tr('প্রতিটা শব্দ উদাহরণসহ · ১০টা করে উদাহরণ শিগগিরই আসছে', 'Each word with an example · 10 examples coming soon');
  });
}

registerActions({
  'lesson.locked': () => toast('🔒 আগের ধাপ শেষ করুন')
});
