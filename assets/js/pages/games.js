/* ==========================================================
   pages/games.js — প্রতি লেসনের ৫টি খেলা-পরীক্ষা + লিডারবোর্ড
   ----------------------------------------------------------
   #lesson-N-fill   📖 গল্পের খালি ঘর  (Story Fill-in)
   #lesson-N-spell  🔤 বানান যুদ্ধ      (Spelling War)
   #lesson-N-storm  ⏱️ ৬০ সেকেন্ড ঝড়    (60-second Storm)
   #lesson-N-boss   👹 বস ব্যাটল        (পাস ≥ PASS_MARK → পরের লেসন খোলে)
   #lesson-N-duel   ⚔️ বন্ধুর সাথে ডুয়েল (একই ফোনে পালা করে)
   #lesson-N-board  🏆 লিডারবোর্ড
   ========================================================== */
import { earnPractice } from '../core/points.js';
import { similarWords } from '../core/similar.js';
import { esc, shuffle, bnNum, fmtTime, toast, $, $$ } from '../core/utils.js';
import { render, addPoints, confetti, scoreRing } from '../core/ui.js';
import { state, save, lessonProgress, markWrong, markRight, markDayActive } from '../core/store.js';
import { lessonByNo, allWords } from '../core/data.js';
import { registerActions } from '../core/actions.js';
import { go } from '../core/router.js';
import { sayWord } from '../core/voice.js';
import { tr } from '../core/lang.js';
import { CONFIG } from '../config.js';
import { carryOverWords, startQuiz } from './quiz.js';
import { GAMES, submitScore, localBoard, globalBoard, playerName, setPlayerName, BOTS } from '../core/leaderboard.js';

let timer = null;
export const stopGameTimer = () => { clearInterval(timer); timer = null; };

const back = n => `<button class="bk" data-action="game.leave" data-n="${n}">← Lesson ${n}</button>`;
const gname = g => tr(GAMES[g].bn, GAMES[g].en);
const pool = n => { const l = lessonByNo(n); return l.words.length > 4 ? l.words : allWords(); };
const first = s => String(s).split(/[,;]/)[0].trim();

/** 4 options question: w2bn (word → meaning) or bn2w (meaning → word) */
function mcq(w, type, src) {
  const others = similarWords(w, 3, [...src, ...allWords()]);   // কাছাকাছি অর্থের ভুল অপশন
  const opts = shuffle([w, ...others]);
  return type === 'w2bn'
    ? { w, q: `<div class="g-q serif">${esc(w.word)}</div>`, opts: opts.map(o => ({ t: first(o.bn), ok: o === w, bn: 1 })) }
    : { w, q: `<div class="g-q">${esc(first(w.bn))}</div>`, opts: opts.map(o => ({ t: o.word, ok: o === w })) };
}

/** Shared result screen: score ring + leaderboard rank + buttons */
function resultScreen(n, game, { pct, score, line, wrongs = [], nextStep, retry }) {
  const r = submitScore(n, game, score);
  const wl = [...new Map(wrongs.map(w => [w.word, w])).values()];
  render(`<div class="done g-done">
    ${scoreRing(pct, line)}
    <div class="g-score"><span>${GAMES[game].icon} ${gname(game)}</span><b>${bnNum(Math.round(score))}</b><small>${tr('পয়েন্ট', 'points')}</small></div>
    ${r.best ? `<div class="g-best">🏅 ${tr('নতুন ব্যক্তিগত রেকর্ড!', 'New personal best!')}</div>` : ''}
    <p>${tr('এই ডিভাইসের লিডারবোর্ডে অবস্থান', 'Rank on this device')}: <b>#${bnNum(r.rank)}</b></p>
    ${wl.length ? `<h2 class="left">${tr('ভুল হওয়া শব্দ (রিভিশনে গেছে)', 'Missed words (added to revision)')}</h2>
      <table class="wl"><tr><th>Word</th><th>বাংলা</th><th>Keyword</th></tr>
      ${wl.map(w => `<tr><td class="serif"><b>${esc(w.word)}</b></td><td>${esc(w.bn)}</td><td class="kw">${esc(w.trigger)}</td></tr>`).join('')}</table>` : ''}
    <div class="ctrl">
      <button class="btn" data-action="nav.go" data-to="lesson-${n}-${retry || game}">🔁 ${tr('আবার খেলুন', 'Play again')}</button>
      <button class="btn" data-action="nav.go" data-to="lesson-${n}-board">🏆 ${tr('লিডারবোর্ড', 'Leaderboard')}</button>
      ${nextStep ? `<button class="btn p" data-action="nav.go" data-to="lesson-${n}-${nextStep[0]}">${nextStep[1]} →</button>` : ''}
    </div></div>`);
}

/* =====================================================================
   📖 Story Fill-in — লেসনের গল্প, এই লেসনের শব্দগুলো ফাঁকা
   ===================================================================== */
let F = null;

export function fillPage(n) {
  stopGameTimer();
  const l = lessonByNo(n);
  const own = w => l.words.find(x => x.word.toLowerCase() === w.toLowerCase())
    || l.words.find(x => w.toLowerCase().startsWith(x.word.toLowerCase().slice(0, Math.max(4, x.word.length - 3))));
  const blanks = [];
  const html = l.story.map(p => '<p>' + esc(p).replace(/\*\*(.+?)\*\*(\s*\([^)]*\))?/g, (m, word, gloss) => {
    const w = own(word);
    if (!w) return `<b class="recall">${word}</b>${gloss || ''}`;
    const i = blanks.length;
    blanks.push({ ans: word, w, hint: gloss ? gloss.trim().replace(/^\(|\)$/g, '') : first(w.bn) });
    return `<span class="fb-blank" data-action="fill.pick" data-i="${i}" id="fb${i}"><i>${bnNum(i + 1)}</i><em>${esc(blanks[i].hint)}</em></span>`;
  }) + '</p>').join('');
  F = { n, blanks, cur: 0, done: new Set(), firstOk: 0, tried: new Set(), wrongs: [], t0: Date.now() };
  const bank = shuffle(blanks.map((b, i) => ({ t: b.ans, i })));
  render(`${back(n)}
  <div class="g-head"><span class="g-ic">📖</span><div><h1>${gname('fill')}</h1>
    <p>${tr('গল্পের ফাঁকা ঘরে সঠিক শব্দ বসান। নিচে বাংলা ইঙ্গিত দেওয়া আছে। প্রথম চেষ্টায় ঠিক হলে পুরো নম্বর।', 'Fill each gap in the story. A Bangla hint sits under each gap. Full marks only on the first try.')}</p></div></div>
  <div class="g-bar"><span id="fb-prog">0 / ${bnNum(blanks.length)}</span><span id="fb-time">⏱ 0:00</span></div>
  <div class="story fb-story">${html}</div>
  <div class="fb-bank" id="fb-bank">${bank.map((b, k) => `<button class="fb-chip serif" data-action="fill.chip" data-k="${k}" data-t="${esc(b.t)}">${esc(b.t)}</button>`).join('')}</div>`);
  markCur();
  timer = setInterval(() => { const t = $('#fb-time'); if (t) t.textContent = '⏱ ' + fmtTime(Math.round((Date.now() - F.t0) / 1000)); }, 1000);
}

function markCur() {
  $$('.fb-blank').forEach(b => b.classList.toggle('cur', Number(b.dataset.i) === F.cur));
  $('#fb' + F.cur)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

function fillChip(el, ev) {
  if (!F || F.done.has(F.cur)) return;
  const b = F.blanks[F.cur];
  if (el.dataset.t.toLowerCase() === b.ans.toLowerCase()) {
    if (!F.tried.has(F.cur)) { F.firstOk++; earnPractice(1, ev); }
    F.done.add(F.cur);
    const s = $('#fb' + F.cur);
    s.className = 'fb-blank ok serif'; s.textContent = b.ans;
    el.remove();
    $('#fb-prog').textContent = `${bnNum(F.done.size)} / ${bnNum(F.blanks.length)}`;
    if (F.done.size === F.blanks.length) return fillEnd();
    const nx = F.blanks.findIndex((_, i) => !F.done.has(i) && i > F.cur);
    F.cur = nx >= 0 ? nx : F.blanks.findIndex((_, i) => !F.done.has(i));
    markCur();
  } else {
    if (!F.tried.has(F.cur)) { F.tried.add(F.cur); F.wrongs.push(b.w); markWrong(b.w.word); }
    el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
    toast(`🔑 ${esc(b.w.trigger)}`);
  }
}

function fillEnd() {
  stopGameTimer();
  markDayActive();
  const secs = Math.round((Date.now() - F.t0) / 1000);
  const pct = Math.round(F.firstOk / F.blanks.length * 100);
  const score = pct * 10 + Math.max(0, 200 - secs);
  const p = lessonProgress(F.n);
  if (score > (p.fill || 0)) { p.fill = score; save(); }
  if (pct === 100) confetti();
  resultScreen(F.n, 'fill', { pct, score, line: `${bnNum(F.firstOk)} / ${bnNum(F.blanks.length)} · ${fmtTime(secs)}`,
    wrongs: F.wrongs, nextStep: ['spell', '🔤 ' + gname('spell')] });
}

/* =====================================================================
   🔤 Spelling War — শুনে বানান লিখুন
   ===================================================================== */
let S = null;

export function spellPage(n) {
  stopGameTimer();
  const l = lessonByNo(n);
  S = { n, list: shuffle(l.words), i: 0, score: 0, ok: 0, hint: 0, wrongs: [], answered: false };
  spellDraw();
}

function spellDraw() {
  const w = S.list[S.i];
  if (!w) return spellEnd();
  S.answered = false; S.hint = 0;
  render(`${back(S.n)}
  <div class="g-head"><span class="g-ic">🔤</span><div><h1>${gname('spell')}</h1>
    <p>${tr('শব্দটা শুনুন, বাংলা অর্থ দেখুন, তারপর ইংরেজি বানান লিখুন। ইঙ্গিত নিলে নম্বর কমবে।', 'Listen, read the meaning, then type the English spelling. Hints cost points.')}</p></div></div>
  <div class="g-bar"><span>${bnNum(S.i + 1)} / ${bnNum(S.list.length)}</span><span>⭐ ${bnNum(S.score)}</span></div>
  <div class="qcard center sp-card">
    <button class="sp-say" data-action="spell.say" title="Listen">🔊</button>
    <div class="g-q">${esc(first(w.bn))}</div>
    <div class="small">${esc(w.pos || '')} · ${esc(w.en)}</div>
    <div class="sp-boxes" id="sp-boxes">${[...w.word].map(c => `<i>${c === ' ' ? '&nbsp;' : ''}</i>`).join('')}</div>
    <form id="sp-form" autocomplete="off"><input id="sp-in" class="sp-in serif" maxlength="40" spellcheck="false" autocapitalize="off" placeholder="${tr('বানান লিখুন…', 'Type the spelling…')}">
      <div class="ctrl"><button type="button" class="btn" data-action="spell.hint">💡 ${tr('ইঙ্গিত', 'Hint')}</button>
      <button type="submit" class="btn p">${tr('জমা দিন', 'Submit')} ↵</button></div></form>
    <div class="fb" id="sp-fb"></div>
  </div>`);
  const inp = $('#sp-in');
  inp.focus();
  inp.addEventListener('input', () => {
    const v = inp.value;
    $$('#sp-boxes i').forEach((b, k) => { b.textContent = v[k] || (S.hint > k ? w.word[k] : ''); b.classList.toggle('on', !!v[k]); });
  });
  $('#sp-form').addEventListener('submit', e => { e.preventDefault(); spellCheck(); });
  setTimeout(() => sayWord(w.word), 250);
}

function spellHint() {
  const w = S.list[S.i];
  if (S.answered || S.hint >= Math.ceil(w.word.length / 2)) return;
  S.hint++;
  $$('#sp-boxes i').forEach((b, k) => { if (k < S.hint && !$('#sp-in').value[k]) { b.textContent = w.word[k]; b.classList.add('hint'); } });
  toast(`🔑 ${esc(w.trigger)}`);
}

function spellCheck() {
  if (S.answered) { S.i++; return spellDraw(); }
  const w = S.list[S.i];
  const v = $('#sp-in').value.trim().toLowerCase();
  if (!v) return;
  S.answered = true;
  const fb = $('#sp-fb');
  if (v === w.word.toLowerCase()) {
    const pts = Math.max(4, 10 - S.hint * 2);
    S.score += pts; S.ok++;
    earnPractice(1);
    fb.innerHTML = `✅ ${tr('একদম ঠিক!', 'Perfect!')} +${bnNum(pts)}`;
    $('#sp-boxes').classList.add('ok');
  } else {
    S.wrongs.push(w); markWrong(w.word);
    fb.innerHTML = `❌ ${tr('সঠিক বানান', 'Correct spelling')}: <b class="serif">${esc(w.word)}</b> — 🔑 <span class="kw">${esc(w.trigger)}</span>`;
    $$('#sp-boxes i').forEach((b, k) => { b.textContent = w.word[k]; b.classList.add(v[k] === w.word[k].toLowerCase() ? 'on' : 'bad'); });
  }
  $('#sp-in').readOnly = true;
  fb.insertAdjacentHTML('beforeend', ` <button class="btn p" data-action="spell.next">${tr('পরেরটি', 'Next')} →</button>`);
  $('#sp-in').focus();
}

function spellEnd() {
  markDayActive();
  const pct = Math.round(S.ok / S.list.length * 100);
  const p = lessonProgress(S.n);
  if (S.score > (p.spell || 0)) { p.spell = S.score; save(); }
  if (pct === 100) confetti();
  resultScreen(S.n, 'spell', { pct, score: S.score, line: `${bnNum(S.ok)} / ${bnNum(S.list.length)} ${tr('সঠিক', 'correct')}`,
    wrongs: S.wrongs, nextStep: ['storm', '⏱️ ' + gname('storm')] });
}

/* =====================================================================
   ⏱️ 60-second Storm — ৬০ সেকেন্ডে যত বেশি পারেন, কম্বো বোনাস
   ===================================================================== */
let T = null;
const STORM_SECS = 60;

export function stormPage(n) {
  stopGameTimer();
  render(`${back(n)}
  <div class="qcard center g-intro">
    <div class="emoji-xl">⏱️</div><h1>${gname('storm')}</h1>
    <p>${tr('৬০ সেকেন্ড। যত দ্রুত পারেন সঠিক উত্তর দিন। পরপর সঠিক হলে <b>কম্বো 🔥</b> — প্রতি উত্তরে বেশি পয়েন্ট। ভুল করলে কম্বো ভেঙে যায় আর ৩ সেকেন্ড কাটা যায়!', '60 seconds. Answer as fast as you can. Correct answers in a row build a <b>combo 🔥</b> worth more points. A wrong answer breaks the combo and costs 3 seconds!')}</p>
    <div class="ctrl"><button class="btn g lg" data-action="storm.go" data-n="${n}">${tr('ঝড় শুরু', 'Start the storm')} ⚡</button></div>
  </div>`);
}

function stormStart(n) {
  const l = lessonByNo(n);
  const words = [...l.words, ...carryOverWords(n)];
  T = { n, words, src: pool(n), left: STORM_SECS, score: 0, ok: 0, bad: 0, combo: 0, maxCombo: 0, wrongs: [], q: null, last: '' };
  stormNext();
  timer = setInterval(() => {
    T.left--;
    const t = $('#st-time'); if (t) { t.textContent = T.left; t.classList.toggle('low', T.left <= 10); }
    const b = $('#st-bar'); if (b) b.style.width = (T.left / STORM_SECS * 100) + '%';
    if (T.left <= 0) stormEnd();
  }, 1000);
}

function stormNext() {
  let w;
  do { w = T.words[Math.floor(Math.random() * T.words.length)]; } while (T.words.length > 1 && w.word === T.last);
  T.last = w.word;
  T.q = mcq(w, Math.random() < 0.5 ? 'w2bn' : 'bn2w', T.src);
  render(`<div class="st-top"><div class="st-time" id="st-time">${T.left}</div>
    <div class="st-meta"><b>⭐ ${bnNum(T.score)}</b><span class="st-combo ${T.combo >= 3 ? 'hot' : ''}">🔥 x${bnNum(T.combo)}</span></div></div>
  <div class="tbar"><i id="st-bar" style="width:${T.left / STORM_SECS * 100}%"></i></div>
  <div class="qcard st-card">${T.q.q}
    <div class="opts">${T.q.opts.map((o, i) => `<button class="opt ${o.bn ? 'bn' : ''}" data-action="storm.ans" data-i="${i}">${esc(o.t)}</button>`).join('')}</div>
  </div>`);
}

function stormAns(el, ev) {
  if (!T || T.left <= 0) return;
  const ok = T.q.opts[el.dataset.i].ok;
  if (ok) {
    T.combo++; T.ok++; T.maxCombo = Math.max(T.maxCombo, T.combo);
    T.score += 10 + Math.min(T.combo - 1, 5) * 2;
    if (T.q.w._carry) markRight(T.q.w.word);
    el.classList.add('ok');
  } else {
    T.combo = 0; T.bad++; T.left = Math.max(0, T.left - 3);
    T.wrongs.push(T.q.w); markWrong(T.q.w.word);
    el.classList.add('bad');
    $$('.opt').forEach((b, j) => { if (T.q.opts[j].ok) b.classList.add('ok'); });
  }
  if (T.left <= 0) return stormEnd();
  setTimeout(() => { if (T && T.left > 0) stormNext(); }, ok ? 160 : 650);
}

function stormEnd() {
  stopGameTimer();
  if (!T) return;
  markDayActive();
  const done = T; T = null;
  const total = done.ok + done.bad;
  const pct = total ? Math.round(done.ok / total * 100) : 0;
  earnPractice(done.ok);
  const p = lessonProgress(done.n);
  if (done.score > (p.storm || 0)) { p.storm = done.score; save(); }
  if (done.score >= 150) confetti();
  resultScreen(done.n, 'storm', { pct, score: done.score,
    line: `${bnNum(done.ok)} ${tr('সঠিক', 'right')} · 🔥 ${tr('সর্বোচ্চ কম্বো', 'best combo')} ${bnNum(done.maxCombo)}`,
    wrongs: done.wrongs, nextStep: ['boss', '👹 ' + gname('boss')] });
}

/* =====================================================================
   👹 Boss Battle — লেসনের ফাইনাল (quiz.js-এর 'exam' মোড, বস-সাজে)
   ===================================================================== */
export const BOSS = {
  1: ['👾', 'শব্দ-শিকারি গাবলু', 'Gablu the Word-Gobbler'],
  2: ['🐉', 'ভুল-বানানের ড্রাগন', 'The Misspell Dragon'],
  3: ['👹', 'ভুলে-যাওয়ার দানব', 'The Forget-Monster'],
  4: ['🦑', 'পরীক্ষার অক্টোপাস', 'The Exam Octopus'],
  5: ['💀', 'শেষ বস: ব্ল্যাঙ্ক-মাইন্ড', 'Final Boss: Blank-Mind']
};
export const bossOf = l => BOSS[l.ch] || BOSS[1];

export function bossPage(n) {
  stopGameTimer();
  const l = lessonByNo(n);
  const [ic, bn, en] = bossOf(l);
  const words = l.words.length + carryOverWords(n).length;
  const nb = n <= (CONFIG.NEW_BOSS_MAX || 0);
  const count = nb ? 30 : words * 2 + Math.ceil(words / 4);   // নতুন বস: ১৫ মেলানো + ১৫ বাক্য
  const hearts = Math.floor(count * (1 - CONFIG.PASS_MARK)) + 1;
  const S = CONFIG.EXAM_SECS;
  render(`${back(n)}
  <div class="qcard center g-intro boss-intro">
    <div class="boss-ava">${ic}</div><h1>${tr(bn, en)}</h1>
    <p>${tr(`লেসনের ফাইনাল টেস্ট — <b>${bnNum(count)}টি প্রশ্ন</b>, দুই রাউন্ডে। ভুল করলে বা সময় শেষ হলে একটা ❤️ যাবে। আপনার আছে <b>${bnNum(hearts)}টি ❤️</b>।`,
      `The lesson's final test — <b>${count} questions</b> in two rounds. A wrong answer or a timeout costs a ❤️. You have <b>${hearts} ❤️</b>.`)}</p>
    ${nb ? `<div class="ex-plan">
      <div class="ex-r mid"><b>${tr('ধাপ ১ · শব্দ–সংজ্ঞা মেলানো', 'Part 1 · Match words to meanings')}</b><span>${tr('১৫টি প্রশ্ন — প্রতিটায় ৪টি শব্দ টেনে (বা ট্যাপ করে) ইংরেজি সংজ্ঞার পাশে বসাও। চারটাই ঠিক হলে তবেই সঠিক, বাংলা সাহায্য নেই', '15 questions — drag 4 words onto their English definitions each time; all four must be right, no Bangla help')}</span><i>⏱ ${bnNum(S.match || 30)} ${tr('সেকেন্ড/রাউন্ড', 'sec / round')}</i></div>
      <div class="ex-r adv"><b>${tr('ধাপ ২ · বাক্যে ব্যবহার', 'Part 2 · Use in a sentence')}</b><span>${tr('১৫টি বাক্যের খালি জায়গায় সবচেয়ে উপযুক্ত শব্দ — উত্তর প্রায়ই শব্দটার সমার্থক, আর অপশনে বিপরীতার্থক শব্দ ফাঁদ হিসেবে থাকে', '15 fill-the-gap sentences — the answer is often a synonym, and an antonym sits in the options as a trap')}</span><i>⏱ ${bnNum(S.mid)} ${tr('সেকেন্ড/প্রশ্ন', 'sec / question')}</i></div>
    </div>` : `<div class="ex-plan">
      <div class="ex-r mid"><b>${tr('রাউন্ড ১ · ইন্টারমিডিয়েট', 'Round 1 · Intermediate')}</b><span>${tr('🧩 শব্দ টেনে ইংরেজি সংজ্ঞার সাথে মেলানো · ✍️ বাক্যে সঠিক শব্দ · ⇄ সমার্থক/বিপরীতার্থক (ফাঁদসহ) · সঠিক বাক্য চেনা — বাংলা সাহায্য নেই', '🧩 Drag words onto English definitions · ✍️ fill the sentence · ⇄ synonym/antonym (with traps) · spot the correct sentence — no Bangla help')}</span><i>⏱ ${bnNum(S.mid)} ${tr('সেকেন্ড/প্রশ্ন', 'sec / question')} · 🧩 ${bnNum(S.match || 30)} ${tr('সেকেন্ড/রাউন্ড', 'sec / round')}</i></div>
      <div class="ex-r adv"><b>${tr('রাউন্ড ২ · অ্যাডভান্সড', 'Round 2 · Advanced')}</b><span>${tr('কোনো অপশন নেই — বাংলা বা ইংরেজি অর্থ দেখে শব্দটা নিজে টাইপ করুন', 'No options — type the word from its meaning')}</span><i>⏱ ${bnNum(S.adv)} ${tr('সেকেন্ড/প্রশ্ন', 'sec / question')}</i></div>
    </div>`}
    <p>${tr(`দুই রাউন্ড মিলিয়ে <b>${bnNum(Math.round(CONFIG.PASS_MARK * 100))}%</b> পেলেই পাস — পরের লেসন খুলে যাবে 🔓`, `Score <b>${Math.round(CONFIG.PASS_MARK * 100)}%</b> across both rounds to pass and unlock the next lesson 🔓`)}</p>
    <div class="ctrl"><button class="btn g lg" data-action="boss.go" data-n="${n}">⚔️ ${tr('লড়াই শুরু', 'Fight!')}</button></div>
  </div>`);
}

/* =====================================================================
   ⚔️ Duel — একই ফোনে দুইজন, পালা করে ৮টি করে প্রশ্ন, প্রতিটি ১০ সেকেন্ড
   ===================================================================== */
let D = null;
const DUEL_Q = 8, DUEL_SECS = 10;

export function duelPage(n) {
  stopGameTimer();
  const names = state.duelNames || [playerName(), tr('বন্ধু', 'Friend')];
  render(`${back(n)}
  <div class="qcard center g-intro">
    <div class="emoji-xl">⚔️</div><h1>${gname('duel')}</h1>
    <p>${tr(`একই ফোন/কম্পিউটারে দুইজন। পালা করে প্রত্যেকে <b>${bnNum(DUEL_Q)}টি প্রশ্ন</b>, প্রতিটিতে <b>${bnNum(DUEL_SECS)} সেকেন্ড</b>। যত দ্রুত সঠিক, তত বেশি পয়েন্ট!`,
      `Two players, one device. Take turns: <b>${DUEL_Q} questions</b> each, <b>${DUEL_SECS} seconds</b> per question. Faster right answers score more!`)}</p>
    <div class="du-names">
      <label>🔵 <input id="du-a" maxlength="20" value="${esc(names[0])}"></label>
      <span>VS</span>
      <label>🔴 <input id="du-b" maxlength="20" value="${esc(names[1])}"></label>
    </div>
    <div class="ctrl"><button class="btn g lg" data-action="duel.go" data-n="${n}">${tr('ডুয়েল শুরু', 'Start the duel')} ⚔️</button></div>
  </div>`);
}

function duelStart(n) {
  const a = ($('#du-a')?.value || '').trim() || 'Player 1';
  const b = ($('#du-b')?.value || '').trim() || 'Player 2';
  state.duelNames = [a, b]; save();
  const l = lessonByNo(n);
  const src = pool(n);
  const words = shuffle([...l.words, ...carryOverWords(n)]);
  const pick = k => Array.from({ length: DUEL_Q }, (_, i) => words[(i * 2 + k) % words.length]);
  D = { n, names: [a, b], qs: [pick(0), pick(1)].map(ws => ws.map((w, i) => mcq(w, i % 2 ? 'bn2w' : 'w2bn', src))),
    turn: 0, i: 0, score: [0, 0], ok: [0, 0], left: DUEL_SECS, answered: false };
  duelReady();
}

function duelReady() {
  stopGameTimer();
  const p = D.turn;
  render(`<div class="qcard center du-ready du-p${p}">
    <div class="emoji-xl">${p ? '🔴' : '🔵'}</div>
    <h1>${tr(`এবার ${esc(D.names[p])}-এর পালা`, `${esc(D.names[p])}'s turn`)}</h1>
    <p>${p ? tr(`ফোনটা ${esc(D.names[1])}-কে দিন। টার্গেট: <b>${bnNum(D.score[0])}</b> পয়েন্ট পার করা!`, `Hand the device to ${esc(D.names[1])}. Target: beat <b>${D.score[0]}</b> points!`)
      : tr('প্রস্তুত? প্রতিটি প্রশ্নে ১০ সেকেন্ড।', 'Ready? 10 seconds per question.')}</p>
    <div class="ctrl"><button class="btn g lg" data-action="duel.play">${tr('আমি প্রস্তুত', 'I\'m ready')} ▶</button></div>
  </div>`);
}

function duelDraw() {
  const p = D.turn, q = D.qs[p][D.i];
  if (!q) {
    if (p === 0) { D.turn = 1; D.i = 0; return duelReady(); }
    return duelEnd();
  }
  D.left = DUEL_SECS; D.answered = false; D.t0 = Date.now();
  render(`<div class="du-score"><span class="${p === 0 ? 'on' : ''}">🔵 ${esc(D.names[0])} <b>${bnNum(D.score[0])}</b></span>
      <span class="${p === 1 ? 'on' : ''}">🔴 ${esc(D.names[1])} <b>${bnNum(D.score[1])}</b></span></div>
  <div class="g-bar"><span>${esc(D.names[p])} · ${bnNum(D.i + 1)} / ${bnNum(DUEL_Q)}</span><span class="st-time sm" id="du-time">${D.left}</span></div>
  <div class="tbar"><i id="du-bar" style="width:100%"></i></div>
  <div class="qcard du-p${p}">${q.q}
    <div class="opts">${q.opts.map((o, i) => `<button class="opt ${o.bn ? 'bn' : ''}" data-action="duel.ans" data-i="${i}">${esc(o.t)}</button>`).join('')}</div>
    <div class="fb" id="du-fb"></div>
  </div>`);
  stopGameTimer();
  timer = setInterval(() => {
    const left = DUEL_SECS - (Date.now() - D.t0) / 1000;
    const b = $('#du-bar'); if (b) b.style.width = Math.max(0, left / DUEL_SECS * 100) + '%';
    const t = $('#du-time'); if (t) t.textContent = Math.max(0, Math.ceil(left));
    if (left <= 0) duelAns(null);
  }, 100);
}

function duelAns(el) {
  if (!D || D.answered) return;
  D.answered = true;
  stopGameTimer();
  const p = D.turn, q = D.qs[p][D.i];
  const ok = el ? q.opts[el.dataset.i].ok : false;
  const left = Math.max(0, DUEL_SECS - (Date.now() - D.t0) / 1000);
  if (ok) {
    const pts = 100 + Math.round(left * 10);
    D.score[p] += pts; D.ok[p]++;
    el.classList.add('ok');
    $('#du-fb').innerHTML = `✅ +${bnNum(pts)}`;
  } else {
    el?.classList.add('bad');
    $$('.opt').forEach((b, j) => { if (q.opts[j].ok) b.classList.add('ok'); });
    $('#du-fb').innerHTML = el ? `❌ <b class="serif">${esc(q.w.word)}</b> = ${esc(first(q.w.bn))}` : `⏰ ${tr('সময় শেষ!', 'Time up!')}`;
  }
  D.i++;
  setTimeout(duelDraw, ok ? 500 : 1300);
}

function duelEnd() {
  const [a, b] = D.score;
  const win = a === b ? -1 : a > b ? 0 : 1;
  confetti();
  submitScore(D.n, 'duel', a, D.names[0]);
  submitScore(D.n, 'duel', b, D.names[1]);
  const p = lessonProgress(D.n);
  p.duel = (p.duel || 0) + 1; save();
  earnPractice(5);
  render(`<div class="done du-end">
    <div class="emoji-xl">${win < 0 ? '🤝' : '👑'}</div>
    <h1>${win < 0 ? tr('ড্র! দুজনেই সমান', 'It\'s a draw!') : tr(`${esc(D.names[win])} জিতেছে!`, `${esc(D.names[win])} wins!`)}</h1>
    <div class="du-final">
      <div class="${win === 0 ? 'win' : ''}">🔵 ${esc(D.names[0])}<b>${bnNum(a)}</b><small>${bnNum(D.ok[0])} / ${bnNum(DUEL_Q)} ${tr('সঠিক', 'right')}</small></div>
      <div class="${win === 1 ? 'win' : ''}">🔴 ${esc(D.names[1])}<b>${bnNum(b)}</b><small>${bnNum(D.ok[1])} / ${bnNum(DUEL_Q)} ${tr('সঠিক', 'right')}</small></div>
    </div>
    <div class="ctrl">
      <button class="btn" data-action="nav.go" data-to="lesson-${D.n}-duel">🔁 ${tr('রিম্যাচ', 'Rematch')}</button>
      <button class="btn" data-action="nav.go" data-to="lesson-${D.n}-board">🏆 ${tr('লিডারবোর্ড', 'Leaderboard')}</button>
      <button class="btn p" data-action="nav.go" data-to="lesson-${D.n}">Lesson ${D.n} →</button>
    </div></div>`);
}

/* =====================================================================
   🏆 Leaderboard
   ===================================================================== */
let B = { n: 1, game: 'boss', scope: 'local' };

function rows(list, game, meName) {
  const bots = BOTS[game].map(([name, score]) => ({ name, score, bot: true }));
  const all = [...list.map(r => ({ ...r })), ...bots].sort((a, b) => b.score - a.score);
  if (!list.length) all.unshift({ empty: true });
  return all.map((r, i) => r.empty
    ? `<tr class="lb-empty"><td colspan="3">${tr('এখনো কোনো স্কোর নেই — খেলে প্রথম হোন!', 'No scores yet — play and take #1!')}</td></tr>`
    : `<tr class="${r.bot ? 'bot' : ''} ${r.me || r.name === meName ? 'me' : ''}"><td>${i < 3 ? ['🥇', '🥈', '🥉'][i] : bnNum(i + 1)}</td>
       <td>${esc(r.name)}${r.d ? ` <small>${esc(r.d)}</small>` : ''}</td><td><b>${bnNum(r.score)}</b></td></tr>`).join('');
}

export async function boardPage(n, game = B.game) {
  stopGameTimer();
  B.n = n; B.game = GAMES[game] ? game : 'boss';
  const me = playerName();
  const tabs = Object.keys(GAMES).map(g => `<button class="lb-tab ${g === B.game ? 'on' : ''}" data-action="board.game" data-g="${g}">${GAMES[g].icon} ${gname(g)}</button>`).join('');
  const draw = (list, online) => render(`${back(n)}
  <div class="g-head"><span class="g-ic">🏆</span><div><h1>${tr('লিডারবোর্ড', 'Leaderboard')} · Lesson ${n}</h1>
    <p>${tr('প্রতিটি খেলার সেরা ১০ স্কোর। 🤖 বটগুলো টার্গেট — ওদের হারান!', 'Top 10 for every game. 🤖 Bots are targets — beat them!')}</p></div></div>
  <div class="lb-tabs">${tabs}</div>
  <div class="lb-scope">
    <button class="lb-tab ${B.scope === 'local' ? 'on' : ''}" data-action="board.scope" data-s="local">📱 ${tr('এই ডিভাইস', 'This device')}</button>
    <button class="lb-tab ${B.scope === 'all' ? 'on' : ''}" data-action="board.scope" data-s="all">🌍 ${tr('সবার মধ্যে', 'Everyone')}</button>
  </div>
  ${B.scope === 'all' && !online ? `<div class="notice">🔐 ${tr('সবার স্কোর দেখতে লগইন করুন (অনলাইন সার্ভার চালু থাকলে)। এখন এই ডিভাইসের স্কোর দেখাচ্ছে।', 'Log in to see everyone\'s scores (when the online server is on). Showing this device for now.')}</div>` : ''}
  <table class="wl lb">${rows(list, B.game, me)}</table>
  <div class="lb-me">${tr('আপনার নাম', 'Your name')}: <input id="lb-nick" maxlength="24" value="${esc(me)}"> <button class="btn" data-action="board.nick">${tr('সেভ', 'Save')}</button></div>
  <div class="ctrl"><button class="btn p" data-action="nav.go" data-to="lesson-${n}-${B.game}">${GAMES[B.game].icon} ${tr('এখনই খেলুন', 'Play now')} →</button></div>`);
  if (B.scope === 'all') {
    draw(localBoard(n, B.game), true);
    const g = await globalBoard(n, B.game);
    if (B.n === n && location.hash.endsWith('-board')) draw(g || localBoard(n, B.game), !!g);
  } else draw(localBoard(n, B.game), true);
}

/** Small top-3 strip for the lesson page */
export function boardMini(n) {
  const best = Object.keys(GAMES).map(g => [g, localBoard(n, g)[0]]).filter(([, r]) => r);
  return `<section class="lb-mini" data-action="nav.go" data-to="lesson-${n}-board">
    <h2>🏆 ${tr('লিডারবোর্ড', 'Leaderboard')}</h2>
    <div class="lb-mini-row">${best.length ? best.map(([g, r]) => `<div><span>${GAMES[g].icon}</span><b>${bnNum(r.score)}</b><small>${esc(r.name)}</small></div>`).join('')
      : `<p>${tr('খেলুন আর নিজের রেকর্ড গড়ুন — সব খেলার সেরা স্কোর এখানে দেখাবে।', 'Play to set records — best scores for every game appear here.')}</p>`}</div>
    <span class="lb-more">${tr('পুরো লিডারবোর্ড', 'Full leaderboard')} →</span>
  </section>`;
}

registerActions({
  'game.leave': el => { stopGameTimer(); T = null; D = null; go('lesson-' + el.dataset.n); },
  'fill.chip': fillChip,
  'fill.pick': el => { const i = Number(el.dataset.i); if (!F.done.has(i)) { F.cur = i; markCur(); } },
  'spell.say': () => sayWord(S.list[S.i].word),
  'spell.hint': spellHint,
  'spell.next': () => { S.i++; spellDraw(); },
  'storm.go': el => stormStart(Number(el.dataset.n)),
  'storm.ans': stormAns,
  'boss.minutes': el => { state.examMin = Number(el.dataset.m); save(); bossPage(Number(el.dataset.n)); },
  'boss.go': el => {
    const n = Number(el.dataset.n);
    startQuiz({ mode: 'exam', boss: true, n, list: shuffle([...lessonByNo(n).words, ...carryOverWords(n)]) });
  },
  'duel.go': el => duelStart(Number(el.dataset.n)),
  'duel.play': duelDraw,
  'duel.ans': el => duelAns(el),
  'board.game': el => boardPage(B.n, el.dataset.g),
  'board.scope': el => { B.scope = el.dataset.s; boardPage(B.n); },
  'board.nick': () => { setPlayerName($('#lb-nick').value); toast('✅ ' + tr('নাম সেভ হয়েছে', 'Name saved')); boardPage(B.n); }
});
