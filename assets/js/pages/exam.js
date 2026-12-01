/* ==========================================================
   pages/exam.js — পরীক্ষা শুরুর পাতা (#lesson-N-exam)
   সময় বেছে নেওয়া, তারপর quiz.js-এর 'exam' মোড চালু।
   ========================================================== */
import { bnNum, shuffle } from '../core/utils.js';
import { render } from '../core/ui.js';
import { state, save } from '../core/store.js';
import { lessonByNo } from '../core/data.js';
import { startQuiz, carryOverWords } from './quiz.js';
import { registerActions } from '../core/actions.js';
import { CONFIG } from '../config.js';

let current = null;

export function examPage(n) {
  current = n;
  const l = lessonByNo(n);
  const carry = carryOverWords(n);
  const count = l.words.length + carry.length;
  render(`<button class="bk" data-action="nav.go" data-to="lesson-${n}">← Lesson ${n}</button>
  <div class="qcard center">
    <div class="emoji-xl">🎓</div><h1>Lesson ${n} পরীক্ষা</h1>
    <p>মোট <b>${bnNum(count)}টি প্রশ্ন</b> (এই লেসনের ${bnNum(l.words.length)}টি${carry.length ? ` + আগের লেসনের ${bnNum(carry.length)}টি ঝালাই/ভুল শব্দ` : ''})।
       প্রশ্নের ধরন: অর্থ নির্বাচন, শব্দ নির্বাচন, বাক্যে খালি জায়গা, Keyword চেনা।</p>
    <p>পাস নম্বর: <b>${bnNum(Math.round(CONFIG.PASS_MARK * 100))}%</b> · প্রতি সঠিক উত্তরে +${CONFIG.POINTS.EXAM} ⭐ · পাস করলে বোনাস +${CONFIG.POINTS.EXAM_PASS_BONUS} ⭐</p>
    <div class="lbl">সময় নির্ধারণ করুন</div>
    <div class="tog">${CONFIG.EXAM_MINUTE_OPTIONS.map(m =>
      `<button class="btn ${state.examMin === m ? 'p' : ''}" data-action="exam.minutes" data-m="${m}">${bnNum(m)} মিনিট</button>`).join('')}</div>
    <div class="ctrl"><button class="btn g lg" data-action="exam.start">পরীক্ষা শুরু ▶</button></div>
  </div>`);
}

registerActions({
  'exam.minutes': el => { state.examMin = Number(el.dataset.m); save(); examPage(current); },
  'exam.start': () => startQuiz({
    mode: 'exam', n: current, minutes: state.examMin,
    list: shuffle([...lessonByNo(current).words, ...carryOverWords(current)])
  })
});
