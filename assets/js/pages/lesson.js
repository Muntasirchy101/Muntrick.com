/* ==========================================================
   pages/lesson.js — একটি লেসনের ৫টি ধাপ (#lesson-N)
   Flash Cards → Story → 📖 Fill-in → 🔤 Spelling War → ⏱️ Storm → 👹 Boss Battle
   + ⚔️ Duel (যেকোনো সময়) + 🏆 লিডারবোর্ড
   ========================================================== */
import { preloadWords } from '../core/images.js';
import { videoSlot } from '../core/video.js';
import { methodMini } from '../core/method.js';
import { esc, bnNum, toast } from '../core/utils.js';
import { render } from '../core/ui.js';
import { lessonProgress } from '../core/store.js';
import { lessonByNo, nextLesson, content } from '../core/data.js';
import { stepsDone, isStepOpen } from '../core/access.js';
import { carryOverWords } from './quiz.js';
import { boardMini, bossOf } from './games.js';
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

  const tile = (i, color, route, title, icon, sub, big, bar) => {
    const locked = !isStepOpen(n, i === 6 ? 1 : i);
    const ok = i < 5 ? done[i] : i === 5 ? p.passed : (p.duel || 0) > 0;
    return `<div class="tile ${locked ? 'lock' : ''}" style="--tc:var(${color})"
        data-action="${locked ? 'lesson.locked' : 'nav.go'}" data-to="lesson-${n}-${route}">
      ${ok ? '<div class="chk">✅</div>' : locked ? '<div class="chk">🔒</div>' : ''}
      <div class="step">${i < 6 ? 'STEP ' + (i + 1) : tr('বোনাস', 'BONUS')}</div><h3>${title}</h3><div class="small">${sub}</div>
      <div class="ic">${icon}</div><div class="big">${big}</div>
      ${bar != null ? `<div class="bar"><i style="width:${bar}%"></i></div>` : ''}
    </div>`;
  };

  render(`<button class="bk" data-action="nav.go" data-to="home">← সব লেসন</button>
  <div class="lvl-chip lvl${l.ch}">${LEVEL_ICON[l.ch] || ''} ${esc(levelName(l.ch))} · গল্পের পর্ব ${bnNum(n)}</div>
  <h1>Lesson ${n} <span class="sub">· ${esc(l.title)}</span></h1>
  ${methodMini(l)}
  <section class="lvideo">
    <h2>🎬 এই লেসনের ভিডিও</h2>
    ${videoSlot(l.video, 'Lesson ' + n + ' — ' + l.title, 'big', l.video_lock, l.video_poster, l.video_file)}
  </section>
  ${carry ? `<div class="notice">🔁 আগের লেসনগুলোর <b>${bnNum(carry)}টি শব্দ</b> (ঝালাই${carryWrong ? ` + ${bnNum(carryWrong)}টি ভুল শব্দ` : ''}) এই লেসনের ফ্লাশকার্ড, কুইজ আর পরীক্ষায় আবার আসবে — যেন বারবার দেখে মাথায় গেঁথে যায়।</div>` : ''}
  <div class="grid">
    ${tile(0, '--c1', 'flash', 'Flash Cards', '📇', 'শব্দগুলো শিখুন — সব কার্ড দেখুন', p.flash ? 'সম্পন্ন' : 'শুরু করুন', null)}
    ${tile(1, '--c4', 'story', 'Story', '📚', esc(l.stitle), p.story ? 'পড়া হয়েছে' : 'গল্পে শিখি', null)}
    ${tile(2, '--c2', 'fill', tr('গল্পের খালি ঘর', 'Story Fill-in'), '📖', tr('গল্পের ফাঁকা জায়গায় সঠিক শব্দ', 'Put the right word in each gap'), p.fill ? '🏅 ' + bnNum(p.fill) : tr('খেলুন', 'Play'), null)}
    ${tile(3, '--c3', 'spell', tr('বানান যুদ্ধ', 'Spelling War'), '🔤', tr('শুনে ইংরেজি বানান লিখুন', 'Listen & type the spelling'), p.spell ? '🏅 ' + bnNum(p.spell) : tr('খেলুন', 'Play'), p.spell)}
    ${tile(4, '--c5', 'storm', tr('৬০ সেকেন্ড ঝড়', '60-second Storm'), '⏱️', tr('৬০ সেকেন্ডে যত বেশি · কম্বো 🔥', 'As many as you can in 60s · combos 🔥'), p.storm ? '🏅 ' + bnNum(p.storm) : tr('খেলুন', 'Play'), null)}
    ${tile(5, '--c6', 'boss', tr('বস ব্যাটল', 'Boss Battle'), bossOf(l)[0], tr(`ফাইনাল লড়াই · ${bnNum(Math.round(CONFIG.PASS_MARK * 100))}% পেলে পরের লেসন খোলে`, `Final fight · ${Math.round(CONFIG.PASS_MARK * 100)}% unlocks the next lesson`), p.exam ? p.exam + '%' : tr('লড়াই করুন', 'Fight'), p.exam)}
    ${tile(6, '--c1', 'duel', tr('বন্ধুর সাথে ডুয়েল', 'Duel with a friend'), '⚔️', tr('একই ফোনে দুইজন — কে জেতে?', 'Two players, one phone — who wins?'), p.duel ? bnNum(p.duel) + ' ' + tr('বার খেলা', 'played') : tr('চ্যালেঞ্জ', 'Challenge'), null)}
  </div>
  ${boardMini(n)}
  <section class="wvideos">
    <h2>🎥 প্রতিটি শব্দের ভিডিও</h2>
    <div class="wvgrid">${l.words.map(w => `<div class="wv"><div class="wvw">${esc(w.word)} <span>${esc(w.bn.split(/[,;]/)[0])}</span></div>${videoSlot(w.video, w.word, '', w.video_lock, w.video_poster, w.video_file)}</div>`).join('')}</div>
  </section>
  ${p.passed && next ? `<div class="ctrl"><button class="btn p" data-action="nav.go" data-to="lesson-${next.n}">পরের লেসন →</button></div>` : ''}`);
}

registerActions({
  'lesson.locked': () => toast('🔒 আগের ধাপ শেষ করুন')
});
