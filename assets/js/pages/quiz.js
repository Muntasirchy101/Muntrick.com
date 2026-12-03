/* ==========================================================
   pages/quiz.js — কুইজ ইঞ্জিন (একটাই ইঞ্জিন তিন জায়গায়)
   ----------------------------------------------------------
   mode 'sentence' : বাক্যে খালি জায়গা (#lesson-N-sentence)
   mode 'exam'     : সময় বাঁধা পরীক্ষা, ৪ ধরনের প্রশ্ন (#lesson-N-exam)
   mode 'review'   : রিভিশন কুইজ (#review-quiz)
   প্রশ্নের ধরন: w2bn (শব্দ→বাংলা), bn2w (বাংলা→শব্দ),
                 sentence (খালি জায়গা), kw2w (Keyword→শব্দ)
   ========================================================== */
import { esc, shuffle, fmtTime, toast, blankify, memoryLinkHtml, $, $$ } from '../core/utils.js';
import { render, addPoints, confetti, scoreRing } from '../core/ui.js';
import { state, save, lessonProgress, markWrong, markRight, srsStart, srsDone, markDayActive } from '../core/store.js';
import { lessonByNo, nextLesson, allWords, findWord, content } from '../core/data.js';
import { hash } from '../core/utils.js';
import { registerActions } from '../core/actions.js';
import { go } from '../core/router.js';
import { CONFIG } from '../config.js';
import { submitScore } from '../core/leaderboard.js';
import { tr } from '../core/lang.js';

/** Boss per level (also used by games.js) */
const BOSS = { 1: ['👾', 'শব্দ-শিকারি গাবলু'], 2: ['🐉', 'ভুল-বানানের ড্রাগন'], 3: ['👹', 'ভুলে-যাওয়ার দানব'], 4: ['🦑', 'পরীক্ষার অক্টোপাস'], 5: ['💀', 'শেষ বস: ব্ল্যাঙ্ক-মাইন্ড'] };

const QUESTION_TYPES = ['w2bn', 'bn2w', 'sentence', 'kw2w'];
let quiz = {};
let timerId = null;

/** আগের লেসনের শব্দ এই লেসনে আবার আসে:
 *  ১) আগে ভুল করা শব্দ (max CARRY_OVER_MAX)
 *  ২) "ঝালাই" শব্দ — ১, ৩, ৭ ও ১৫ লেসন আগের লেসন থেকে (max RECALL_PER_LESSON)
 *  ঝালাই শব্দগুলো প্রতি লেসনে নির্দিষ্ট (একই লেসনে ফ্লাশকার্ড/কুইজ/পরীক্ষায় একই থাকে)। */
export function carryOverWords(n) {
  const wrong = shuffle(Object.keys(state.wrong).map(findWord).filter(w => w && w._n < n))
    .slice(0, CONFIG.CARRY_OVER_MAX)
    .map(w => ({ ...w, _carry: true }));
  const taken = new Set(wrong.map(w => w.word));
  const recall = [];
  for (const back of [1, 3, 7, 15]) {
    if (recall.length >= (CONFIG.RECALL_PER_LESSON ?? 4)) break;
    const l = content.lessons.find(x => x.n === n - back);
    if (!l || !l.words.length) continue;
    const w = l.words[hash(l.n + ':' + n) % l.words.length];
    if (taken.has(w.word)) continue;
    taken.add(w.word);
    recall.push({ ...w, _n: l.n, _ch: l.ch, _recall: true });
  }
  return [...wrong, ...recall];
}

export function stopTimer() {
  clearInterval(timerId);
  timerId = null;
}

/* ---------- Question builder ---------- */
function makeQuestion(w, type, pool) {
  const source = pool.length > 4 ? pool : allWords();
  const options = shuffle([w, ...shuffle(source.filter(x => x.word !== w.word)).slice(0, 3)]);
  const opt = field => options.map(o => ({ text: o[field], correct: o.word === w.word, isWord: field === 'word' }));

  switch (type) {
    case 'sentence': {
      const b = blankify(w.ex, w.word);
      return { w, type, fill: b.answer, options: opt('word'),
        prompt: `<div class="lbl">খালি জায়গায় সঠিক শব্দ বসান</div><div class="qs">${b.html}</div>
                 <div class="tbn">বাংলা: ${esc(w.ex_bn)}</div>` };
    }
    case 'w2bn':
      return { w, type, options: opt('bn'),
        prompt: `<div class="lbl">এই শব্দের বাংলা অর্থ কী?</div>
                 <div class="qs xl">${esc(w.word)} <button class="vbl" data-action="voice.say" data-word="${esc(w.word)}">🔊</button></div>` };
    case 'bn2w':
      return { w, type, options: opt('word'),
        prompt: `<div class="lbl">কোন শব্দের অর্থ এটি?</div><div class="qs">${esc(w.bn)}</div><div class="tbn">${esc(w.en)}</div>` };
    default: // kw2w
      return { w, type, options: opt('word'),
        prompt: `<div class="lbl">এই Keyword ও Memory Link কোন শব্দের?</div>
                 <div class="qs"><span class="kw">${esc(w.trigger)}</span></div>
                 <div class="serif">${memoryLinkHtml(w.link).replace(/<u>.*?<\/u>/, '<u>……</u>')}</div>` };
  }
}

/* ---------- Start ---------- */
/**
 * @param {object} o  { mode: 'sentence'|'exam'|'review', n?: lessonNo, list: words[], minutes?: number }
 */
export function startQuiz(o) {
  stopTimer();
  if (!o.list.length) {
    render(`<button class="bk" data-action="nav.go" data-to="review">← ফিরে যান</button>
      <div class="done"><div class="emoji-xl">🎉</div><h2>রিভিশনে কোনো শব্দ নেই!</h2></div>`);
    return;
  }
  const pool = o.n ? lessonByNo(o.n).words : o.list;
  let questions;
  if (o.mode === 'sentence') questions = o.list.map(w => makeQuestion(w, 'sentence', pool));
  else if (o.mode === 'review') questions = shuffle(o.list).slice(0, CONFIG.REVIEW_QUIZ_SIZE)
    .map(w => makeQuestion(w, QUESTION_TYPES[Math.floor(Math.random() * 4)], allWords()));
  else questions = o.list.map((w, i) => makeQuestion(w, QUESTION_TYPES[i % 4], pool));

  quiz = { ...o, questions: shuffle(questions), i: 0, score: 0, answered: false, wrongs: [] };
  if (o.mode === 'exam') {
    quiz.total = o.minutes * 60;
    quiz.left = quiz.total;
    timerId = setInterval(tick, 1000);
  }
  if (o.boss) {
    quiz.hearts = quiz.maxHearts = Math.floor(questions.length * (1 - CONFIG.PASS_MARK)) + 1;
    quiz.bossIc = (BOSS[lessonByNo(o.n)?.ch] || BOSS[1]);
  }
  draw();
}

function tick() {
  quiz.left--;
  const t = $('#timer-text');
  if (t) {
    t.textContent = fmtTime(quiz.left);
    t.classList.toggle('low', quiz.left <= 30);
    $('#timer-bar').style.width = (quiz.left / quiz.total * 100) + '%';
  }
  if (quiz.left <= 0) {
    stopTimer();
    toast('⏰ সময় শেষ!');
    for (let j = quiz.i; j < quiz.questions.length; j++) {
      quiz.wrongs.push(quiz.questions[j].w);
      markWrong(quiz.questions[j].w.word);
    }
    quiz.i = quiz.questions.length;
    draw();
  }
}

const backRoute = () => quiz.srsLesson ? 'daily' : quiz.n ? 'lesson-' + quiz.n : 'review';
const TITLES = { sentence: 'Use in a Sentence', exam: 'পরীক্ষা', review: 'রিভিশন কুইজ' };

function draw() {
  const q = quiz.questions[quiz.i];
  if (!q) return finished();
  const title = quiz.mode === 'exam' ? `Lesson ${quiz.n} · পরীক্ষা` : TITLES[quiz.mode];
  const N = quiz.questions.length;
  render(`<button class="bk" data-action="quiz.leave">← ফিরে যান</button>
  ${quiz.boss ? `<div class="boss-arena">
      <div class="boss-ava sm" id="boss-ava">${quiz.bossIc[0]}</div>
      <div class="boss-info"><b>${quiz.bossIc[1]}</b>
        <div class="boss-hp"><i style="width:${(1 - quiz.score / N) * 100}%"></i></div>
        <div class="boss-hearts">${'❤️'.repeat(quiz.hearts)}${'🖤'.repeat(quiz.maxHearts - quiz.hearts)}</div></div>
    </div>` : `<h1 class="center">${title}</h1>`}
  ${quiz.mode === 'exam' ? `<div class="timer">⏱ <span class="t" id="timer-text">${fmtTime(quiz.left)}</span></div>
     <div class="tbar"><i id="timer-bar" style="width:${quiz.left / quiz.total * 100}%"></i></div>` : ''}
  <div class="cnt">প্রশ্ন ${quiz.i + 1} / ${quiz.questions.length} · সঠিক ${quiz.score}</div>
  <div class="qcard">
    ${q.w._carry ? '<span class="carry-tag">🔁 আগের ভুল শব্দ</span>' : ''}
    ${q.prompt}
    <div class="opts">${q.options.map((o, i) =>
      `<button class="opt ${o.isWord ? '' : 'bn'}" data-action="quiz.answer" data-i="${i}">${esc(o.text)}</button>`).join('')}</div>
    <div class="fb" id="feedback"></div>
  </div>`);
}

function answer(el, ev) {
  if (quiz.answered) return;
  quiz.answered = true;
  const q = quiz.questions[quiz.i];
  const w = q.w;
  const correct = q.options[el.dataset.i].correct;
  $$('.opt').forEach((b, j) => { if (q.options[j].correct) b.classList.add('ok'); });
  const blank = $('[data-blank]');
  if (q.fill && blank) blank.textContent = q.fill;

  const fb = $('#feedback');
  if (correct) {
    quiz.score++;
    const pts = { exam: CONFIG.POINTS.EXAM, review: CONFIG.POINTS.REVIEW, sentence: CONFIG.POINTS.SENTENCE }[quiz.mode];
    addPoints(pts, ev);
    if (quiz.mode === 'review' || w._carry) markRight(w.word);
    fb.innerHTML = `✅ সঠিক! <b class="serif">${esc(w.word)}</b> = ${esc(w.bn)}`;
    if (quiz.boss) { const a = $('#boss-ava'); a?.classList.add('hit'); const hp = $('.boss-hp i'); if (hp) hp.style.width = (1 - quiz.score / quiz.questions.length) * 100 + '%'; }
  } else {
    el.classList.add('bad');
    quiz.wrongs.push(w);
    markWrong(w.word);
    if (quiz.boss) { quiz.hearts--; const h = $('.boss-hearts'); if (h) h.innerHTML = '❤️'.repeat(quiz.hearts) + '🖤'.repeat(quiz.maxHearts - quiz.hearts); document.querySelector('.qcard')?.classList.add('hurt'); }
    fb.innerHTML = `❌ সঠিক উত্তর: <b class="serif">${esc(w.word)}</b> (${esc(w.bn)}) — 🔑 <span class="kw">${esc(w.trigger)}</span>`;
  }

  if (quiz.boss && quiz.hearts <= 0) {
    stopTimer();
    for (let j = quiz.i + 1; j < quiz.questions.length; j++) quiz.wrongs.push(quiz.questions[j].w);
    setTimeout(() => { toast('💔 ' + tr('সব ❤️ শেষ — বস জিতে গেল!', 'Out of hearts — the boss won!')); quiz.i = quiz.questions.length; draw(); }, 1500);
    return;
  }
  if (quiz.mode === 'exam') setTimeout(next, correct ? 700 : 1800);
  else fb.insertAdjacentHTML('beforeend', ' <button class="btn p" data-action="quiz.next">পরেরটি →</button>');
}

function next() {
  quiz.i++;
  quiz.answered = false;
  draw();
}

function finished() {
  stopTimer();
  const N = quiz.questions.length;
  const pct = Math.round(quiz.score / N * 100);
  let extra = '';
  let buttons = '';

  if (quiz.mode === 'sentence') {
    const own = lessonByNo(quiz.n).words.filter(w => !quiz.wrongs.some(x => x.word === w.word)).length;
    const p = lessonProgress(quiz.n);
    if (own > p.sent) { p.sent = own; save(); }
    buttons = `<button class="btn" data-action="quiz.retry">আবার খেলুন</button>
               <button class="btn p" data-action="nav.go" data-to="lesson-${quiz.n}-story">পরের ধাপ: গল্প →</button>`;
  }

  if (quiz.mode === 'review' && quiz.srsLesson) {
    const n = quiz.srsLesson;
    if (pct >= CONFIG.REVIEW_PASS * 100) {
      const first = srsDone(n);
      if (first) { confetti(); addPoints(CONFIG.POINTS.DAILY_REVIEW || 15); }
      extra = `<h2>✅ Lesson ${n}-এর আজকের রিভিশন সম্পন্ন!</h2><p>পরের রিভিশনের তারিখ: <b>${state.srs[n].next === '9999-12-31' ? 'সব রিভিশন শেষ 🏆' : state.srs[n].next}</b></p>`;
      buttons = `<button class="btn p" data-action="nav.go" data-to="daily">আজকের রুটিনে ফিরুন →</button>`;
    } else {
      extra = `<h2>আরেকবার! রিভিশন সম্পন্ন হতে ${Math.round(CONFIG.REVIEW_PASS * 100)}% লাগবে।</h2>`;
      buttons = `<button class="btn" data-action="nav.go" data-to="daily-${n}">আবার রিভিশন করুন</button>`;
    }
  }

  if (quiz.mode === 'exam') {
    markDayActive();
    const p = lessonProgress(quiz.n);
    if (pct > p.exam) p.exam = pct;
    const won = pct >= CONFIG.PASS_MARK * 100;
    let bossLine = '';
    if (quiz.boss) {
      const sc = Math.round(pct * 8 + (won ? Math.max(0, quiz.left) / quiz.total * 200 : 0));
      const r = submitScore(quiz.n, 'boss', sc);
      bossLine = `<div class="g-score"><span>👹 ${tr('বস ব্যাটল', 'Boss Battle')}</span><b>${sc}</b><small>${tr('পয়েন্ট', 'points')} · #${r.rank}${r.best ? ' 🏅' : ''}</small></div>`;
    }
    if (won) {
      const first = !p.passed;
      p.passed = true;
      srsStart(quiz.n);   // কাল থেকে এই লেসন দৈনিক রিভিশনে আসবে
      save();
      confetti();
      if (first) addPoints(CONFIG.POINTS.EXAM_PASS_BONUS);
      const nx = nextLesson(quiz.n);
      extra = bossLine + `<h2>${quiz.boss ? quiz.bossIc[0] + ' ' + tr('বস পরাজিত!', 'Boss defeated!') : '🎉'} অভিনন্দন! আপনি পাস করেছেন${first ? ` — বোনাস +${CONFIG.POINTS.EXAM_PASS_BONUS} ⭐` : ''}</h2>
               ${nx ? `<p>🔓 Lesson ${nx.n} এখন খুলে গেছে!</p>` : ''}
               ${first ? `<p>🔁 কাল এই লেসনটা আবার রিভিশনে আসবে (তারপর ২, ৪, ৭, ১৫, ৩০ দিন পর) — <a href="#daily">আজকের রুটিন</a> দেখুন।</p>` : ''}`;
      buttons = `<button class="btn" data-action="nav.go" data-to="lesson-${quiz.n}-board">🏆 ${tr('লিডারবোর্ড', 'Leaderboard')}</button>
                 <button class="btn" data-action="nav.go" data-to="lesson-${quiz.n}-duel">⚔️ ${tr('বন্ধুকে চ্যালেঞ্জ', 'Challenge a friend')}</button>`
        + (nx ? `<button class="btn p" data-action="nav.go" data-to="lesson-${nx.n}">Lesson ${nx.n} শুরু করুন →</button>` : '');
    } else {
      save();
      extra = bossLine + `<h2>${quiz.boss ? quiz.bossIc[0] + ' ' + tr('বস এবার জিতে গেল।', 'The boss won this time.') + ' ' : ''}আরেকটু চেষ্টা! পাস করতে ${Math.round(CONFIG.PASS_MARK * 100)}% লাগবে।</h2>
               <p>ভুল শব্দগুলো রিভিশনে যোগ হয়েছে। ফ্লাশকার্ডে একবার দেখে আবার পরীক্ষা দিন।</p>`;
      buttons = `<button class="btn" data-action="nav.go" data-to="lesson-${quiz.n}-flash">ফ্লাশকার্ড দেখুন</button>
                 <button class="btn p" data-action="nav.go" data-to="lesson-${quiz.n}-boss">👹 আবার লড়াই করুন</button>`;
    }
  }

  if (quiz.mode === 'review' && !quiz.srsLesson) buttons = `<button class="btn p" data-action="nav.go" data-to="review">রিভিশন পাতায় ফিরুন</button>`;

  const wrongList = [...new Map(quiz.wrongs.map(w => [w.word, w])).values()];
  render(`<div class="done">${scoreRing(pct, `${quiz.score} / ${N} সঠিক`)}${extra}
    ${wrongList.length ? `<h2 class="left">ভুল হওয়া শব্দ (রিভিশনে গেছে)</h2>
      <table class="wl"><tr><th>Word</th><th>বাংলা</th><th>Keyword</th></tr>
      ${wrongList.map(w => `<tr><td class="serif"><b>${esc(w.word)}</b></td><td>${esc(w.bn)}</td><td class="kw">${esc(w.trigger)}</td></tr>`).join('')}
      </table>` : ''}
    <div class="ctrl">${buttons}</div></div>`);
}

registerActions({
  'quiz.answer': answer,
  'quiz.next': next,
  'quiz.retry': () => go(`lesson-${quiz.n}-sentence`),
  'quiz.leave': () => { stopTimer(); go(backRoute()); }
});
