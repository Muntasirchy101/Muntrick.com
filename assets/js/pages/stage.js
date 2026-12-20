/* ==========================================================
   pages/stage.js — ধাপের ফাইনাল পরীক্ষার পাতা (#stage-N)
   ----------------------------------------------------------
   ধাপের সব লেসন পাস করলে খোলে। ৫০টি কঠিন প্রশ্ন — এই ধাপের শব্দ থেকে,
   যেগুলোতে বেশি ভুল হয়েছে আর যেগুলো কঠিন সেগুলো আগে।
   পাস (৬০%) করলে পরের ধাপের প্রথম লেসন খোলে।
   ========================================================== */
import { esc, bnNum } from '../core/utils.js';
import { render } from '../core/ui.js';
import { content } from '../core/data.js';
import { lessonProgress } from '../core/store.js';
import { stageLessons, stageProgress, nextChapter, firstLessonOf, weakness, stageWordList, stageLevels } from '../core/stage.js';
import { isStageExamOpen } from '../core/access.js';
import { LEVEL_ICON } from './lesson.js';
import { CONFIG } from '../config.js';
import { tr } from '../core/lang.js';
import { packTitle } from '../core/goals.js';

const levelOf = ch => (content.chapters[ch] || '').split('—')[0].trim();
/** "লেসন ১১–২০ · বিগিনার → ইন্টারমিডিয়েট" */
export const stageRange = s => { const ls = stageLessons(s); return ls.length ? tr(`লেসন ${bnNum(ls[0].n)}–${bnNum(ls[ls.length - 1].n)}`, `Lessons ${ls[0].n}–${ls[ls.length - 1].n}`) : ''; };
export const stageLevelNames = s => stageLevels(s).map(levelOf).filter(Boolean).join(' → ');
const nameOf = s => stageRange(s);

/** ড্যাশবোর্ডে প্রতিটা ধাপের শেষে বড় কার্ড */
export function stageCard(ch) {
  const ls = stageLessons(ch);
  const done = ls.filter(l => lessonProgress(l.n).passed).length;
  const S = stageProgress(ch);
  const open = isStageExamOpen(ch);
  const C = CONFIG.STAGE_EXAM;
  const state_ = S.passed ? 'done' : open ? 'now' : 'locked';
  return `<div class="stage-card ${state_}" data-action="nav.go" data-to="stage-${ch}">
    <div class="sg-ic">${S.passed ? '🏆' : open ? '🏁' : '🔒'}</div>
    <div class="sg-tx">
      <div class="sg-k">WordPack ${bnNum(ch)} · ${tr('ফাইনাল পরীক্ষা', 'Final exam')}</div>
      <b>${esc(packTitle(ch).replace(/^WordPack \d+ · /, ''))} ${tr('— বড় পরীক্ষা', '— big exam')}</b>
      <small>${S.passed ? tr(`পাস করেছ · সেরা নম্বর ${bnNum(S.best)}%`, `Passed · best ${S.best}%`)
        : open ? tr(`${bnNum(C.QUESTIONS)}টি কঠিন প্রশ্ন · ${bnNum(Math.round(C.PASS * 100))}% পেলে পরের ধাপ খুলবে`, `${C.QUESTIONS} tough questions · ${Math.round(C.PASS * 100)}% opens the next stage`)
        : tr(`সব লেসন পাস করলে খুলবে · ${bnNum(done)}/${bnNum(ls.length)} সম্পন্ন`, `Opens after all lessons · ${done}/${ls.length} done`)}</small>
    </div>
    <span class="sg-go">${S.passed ? tr('আবার দিন', 'Retake') : open ? tr('শুরু →', 'Start →') : ''}</span>
  </div>`;
}

/** পরীক্ষার আগের পাতা: নিয়ম, দুর্বল শব্দের সংখ্যা, আগের ফল */
export function stagePage(ch) {
  ch = Number(ch);
  const ls = stageLessons(ch);
  const C = CONFIG.STAGE_EXAM;
  const S = stageProgress(ch);
  const open = isStageExamOpen(ch);
  const done = ls.filter(l => lessonProgress(l.n).passed).length;
  const words = stageWordList(ch);
  const weak = words.filter(w => weakness(w) >= 3).length;
  const nc = nextChapter(ch), first = nc != null ? firstLessonOf(nc) : null;
  const mins = Math.ceil(C.QUESTIONS * C.SECS / 60);
  render(`<button class="bk" data-action="nav.go" data-to="home">← ${tr('সব লেসন', 'All lessons')}</button>
  <div class="qcard center g-intro stage-intro">
    <div class="emoji-xl">${LEVEL_ICON[stageLevels(ch).slice(-1)[0]] || '🏁'}</div>
    <h1>🏁 ${esc(packTitle(ch))}<br><small>${tr('ফাইনাল পরীক্ষা', 'Final Exam')}</small></h1>
    <p class="sub-en">${esc(nameOf(ch))} · ${bnNum(words.length)}${tr('টি শব্দ', ' words')}</p>
    <ul class="sg-rules">
      <li>📝 <b>${bnNum(C.QUESTIONS)}${tr('টি প্রশ্ন', ' questions')}</b> — ${tr('শুধু এই প্যাকের ১০টি লেসনের শব্দ থেকে', 'only from this pack’s 10 lessons')}</li>
      <li>🎯 ${tr('তোমার <b>বেশি ভুল করা</b> আর <b>কঠিন শব্দগুলো</b> আগে আসবে', 'Your <b>most-missed</b> and <b>hardest</b> words come first')}${weak ? tr(` — এখন তোমার দুর্বল শব্দ <b>${bnNum(weak)}টি</b>`, ` — you have <b>${weak}</b> weak words now`) : ''}</li>
      <li>⚡ ${tr(`রাউন্ড ১: ${bnNum(C.QUESTIONS - C.TYPED)}টি কঠিন অপশনের প্রশ্ন (বাক্যে সমার্থক, সঠিক ব্যবহার, সমার্থক/বিপরীত, সংজ্ঞা)`, `Round 1: ${C.QUESTIONS - C.TYPED} hard multiple-choice questions`)}</li>
      <li>⌨️ ${tr(`রাউন্ড ২: ${bnNum(C.TYPED)}টি — কোনো অপশন নেই, নিজে টাইপ করতে হবে`, `Round 2: ${C.TYPED} — no options, type the word`)}</li>
      <li>⏱ ${tr(`প্রতি প্রশ্নে ${bnNum(C.SECS)} সেকেন্ড · মোট সর্বোচ্চ ~${bnNum(mins)} মিনিট`, `${C.SECS} seconds per question · up to ~${mins} minutes`)}</li>
      <li>✅ ${tr(`<b>${bnNum(Math.round(C.PASS * 100))}%</b> পেলে পাস`, `<b>${Math.round(C.PASS * 100)}%</b> to pass`)}${first ? tr(` — পরের প্যাক (<b>${esc(packTitle(nc))}</b>) খুলে যাবে`, ` — opens the next stage`) : ''}</li>
    </ul>
    ${S.tries ? `<p class="tbn">${tr(`আগে ${bnNum(S.tries)} বার দিয়েছ · সেরা নম্বর ${bnNum(S.best)}%${S.passed ? ' · ✅ পাস' : ''}`, `Tried ${S.tries} times · best ${S.best}%${S.passed ? ' · ✅ passed' : ''}`)}</p>` : ''}
    <div class="ctrl">${open
      ? `<button class="btn g lg" data-action="nav.go" data-to="stage-${ch}-go">🏁 ${S.passed ? tr('আবার পরীক্ষা দিন', 'Take it again') : tr('পরীক্ষা শুরু করুন', 'Start the exam')}</button>`
      : `<p class="notice">🔒 ${tr(`এই ধাপের সব লেসন পাস করলে পরীক্ষা খুলবে — এখন ${bnNum(done)}/${bnNum(ls.length)} সম্পন্ন।`, `Pass all lessons of this stage first — ${done}/${ls.length} done.`)}</p>`}</div>
  </div>`);
}
