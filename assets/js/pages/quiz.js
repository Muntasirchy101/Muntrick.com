/* ==========================================================
   pages/quiz.js — কুইজ ইঞ্জিন (একটাই ইঞ্জিন তিন জায়গায়)
   ----------------------------------------------------------
   mode 'sentence' : বাক্যে খালি জায়গা (#lesson-N-sentence)
   mode 'exam'     : বস ব্যাটল — রাউন্ড ১ ইন্টারমিডিয়েট (অপশন) + রাউন্ড ২ অ্যাডভান্সড (টাইপ), প্রতি প্রশ্নে টাইমার
   mode 'review'   : রিভিশন কুইজ (#review-quiz)
   mode 'stage'    : ধাপের ফাইনাল পরীক্ষা — ৫০টি কঠিন প্রশ্ন, দুর্বল শব্দ আগে (#stage-N-go)
   প্রশ্নের ধরন: w2bn (শব্দ→বাংলা), bn2w (বাংলা→শব্দ),
                 sentence (খালি জায়গা), kw2w (Keyword→শব্দ)
   ========================================================== */
import { synAntHtml } from '../core/synant.js';
import { earnOnce, earnBest, earnPractice, bossBonus, streakBonus, stageBonus } from '../core/points.js';
import { packTitle, TOTAL_PACKS } from '../core/goals.js';
import { stageWords, stageProgress, nextChapter, firstLessonOf, stageLockFor, stageWordList, stageLessons } from '../core/stage.js';
import { similarWords } from '../core/similar.js';
import { esc, shuffle, toast, blankify, memoryLinkHtml, $, $$ } from '../core/utils.js';
import { render, addPoints, confetti, scoreRing } from '../core/ui.js';
import { state, save, lessonProgress, markWrong, markRight, srsStart, srsDone, srsGrade, srsSessionDone, markDayActive } from '../core/store.js';
import { lessonByNo, nextLesson, allWords, findWord, content } from '../core/data.js';
import { hash, bnNum } from '../core/utils.js';
import { registerActions } from '../core/actions.js';
import { go } from '../core/router.js';
import { CONFIG } from '../config.js';
import { submitScore } from '../core/leaderboard.js';
import { tr } from '../core/lang.js';

/** Boss per level (also used by games.js) */
const BOSS = { 1: ['👾', 'শব্দ-শিকারি গাবলু'], 2: ['🐉', 'ভুল-বানানের ড্রাগন'], 3: ['👹', 'ভুলে-যাওয়ার দানব'], 4: ['🦑', 'পরীক্ষার অক্টোপাস'], 5: ['💀', 'শেষ বস: ব্ল্যাঙ্ক-মাইন্ড'], 6: ['🕴️', 'দুর্নীতির দানব'] };

const QUESTION_TYPES = ['w2bn', 'bn2w', 'sentence', 'kw2w'];
let quiz = {};
let timerId = null;

/** আগের লেসনের শব্দ এই লেসনে আবার আসে:
 *  ১) আগে ভুল করা শব্দ (max CARRY_OVER_MAX)
 *  ২) "ঝালাই" শব্দ — ১, ৩, ৭ ও ১৫ লেসন আগের লেসন থেকে (max RECALL_PER_LESSON)
 *  ঝালাই শব্দগুলো প্রতি লেসনে নির্দিষ্ট (একই লেসনে ফ্লাশকার্ড/কুইজ/পরীক্ষায় একই থাকে)। */
export function carryOverWords(n) {
  // মোট কার্ড সর্বোচ্চ LESSON_CARD_MAX (১২): লেসনের ১০টা + বড়জোর ২টা আগের শব্দ
  const own = content.lessons.find(x => x.n === n)?.words.length || 10;
  const room = Math.max(0, (CONFIG.LESSON_CARD_MAX ?? 12) - own);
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
  // পালা করে: ভুল শব্দ, ঝালাই শব্দ, ভুল, ঝালাই… — জায়গা যতটুকু আছে
  const out = [];
  for (let i = 0; out.length < room && (i < wrong.length || i < recall.length); i++) {
    if (wrong[i] && out.length < room) out.push(wrong[i]);
    if (recall[i] && out.length < room) out.push(recall[i]);
  }
  return out;
}

export function stopTimer() {
  clearInterval(timerId);
  timerId = null;
}

/* ---------- Question builder ---------- */
function makeQuestion(w, type, pool) {
  // ভুল অপশন = কাছাকাছি অর্থের শব্দ (লেসনের + পুরো কোর্সের শব্দ থেকে) — আন্দাজে পারা যাবে না
  const options = shuffle([w, ...similarWords(w, 3, [...pool, ...allWords()])]);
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

/* ==========================================================
   বস ব্যাটল (লেসনের ফাইনাল টেস্ট) — কঠিন, দুই রাউন্ড
   রাউন্ড ১ · ইন্টারমিডিয়েট: অপশন থেকে বাছাই, কাছাকাছি ভুল অপশন, প্রতি প্রশ্ন EXAM_SECS.mid সেকেন্ড
   রাউন্ড ২ · অ্যাডভান্সড: কোনো অপশন নেই — নিজে টাইপ করতে হবে, প্রতি প্রশ্ন EXAM_SECS.adv সেকেন্ড
   ========================================================== */
const MID_TYPES = ['sent_h', 'synant', 'def2w', 'usage', 'w2bn_h'];
// দৈনিক রিভিশন কুইজ: কঠিন — কাছাকাছি অর্থের অপশন, সঠিক বাক্য চেনা আর নিজে টাইপ করা মিশিয়ে
const REV_TYPES = ['usage', 't_bn2w', 'synant', 'def2w', 't_fill', 'sent_h', 't_en2w', 'w2bn_h'];
const ADV_TYPES = ['t_bn2w', 't_fill', 't_en2w'];
const norm = s => String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/[^a-z' -]/g, '').replace(/\s+/g, ' ').trim();

/** কাছাকাছি অর্থের ভুল অপশন (core/similar.js) — যাতে আন্দাজে মেলানো না যায় */
function hardDistractors(w, n, pool) {
  return similarWords(w, n, [...pool, ...allWords()]);
}

/* ---------- সমার্থক / বিপরীতার্থক (ফাঁদসহ) ----------
   বিপরীত জিজ্ঞেস করলে অপশনে একটা সমার্থক শব্দও থাকে (আর উল্টোটাও) — তাড়াহুড়ো করলে ভুল হবে। */
function synAntQuestion(w) {
  const wantAnt = !!w.ant?.length && (!w.syn?.length || Math.random() < 0.55);
  const target = wantAnt ? w.ant : w.syn;
  const trap = wantAnt ? w.syn : w.ant;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const own = new Set([w.word, ...(w.syn || []), ...(w.ant || [])].map(x => (Array.isArray(x) ? x[0] : x).toLowerCase()));
  const opts = [{ t: pick(target), ok: true }];
  if (trap?.length) opts.push({ t: pick(trap), ok: false });
  const all = allWords().filter(x => x.word !== w.word && (x.syn?.length || x.ant?.length));
  const others = [...shuffle(all.filter(x => x.pos === w.pos)), ...shuffle(all)]
    .map(x => shuffle([...(x.syn || []), ...(x.ant || [])])[0]);   // প্রতি শব্দ থেকে একটাই, যাতে দুটো ভুল অপশন একে অপরের সমার্থক না হয়
  for (const x of others) {
    if (opts.length >= 4) break;
    if (own.has(x[0].toLowerCase()) || opts.some(o => o.t[0] === x[0])) continue;
    opts.push({ t: x, ok: false });
  }
  const kind = wantAnt ? tr('বিপরীতার্থক', 'antonym') : tr('সমার্থক', 'synonym');
  return { w, type: 'synant', explainSA: true,
    options: shuffle(opts).map(o => ({ text: o.t[0], bn: o.t[1], correct: o.ok, isWord: true })),
    prompt: `<div class="lbl">${tr('সঠিক শব্দটি বাছো', 'Choose the correct word')}</div>
      <div class="qs">${tr('কোনটি', 'Select the')} <span class="sa-tag ${wantAnt ? 'ant' : 'syn'}">${kind}</span> ${tr('শব্দ —', 'of')} <b class="serif">${esc(w.word)}</b>${tr('-এর?', '')}</div>` };
}

/* ---------- শব্দ–সংজ্ঞা মেলানো (৩–৪টি একসাথে) ---------- */
function matchQuestion(group) {
  return { w: group[0], type: 'match', weight: group.length, group, bank: shuffle([...group]), defs: shuffle([...group]),
    prompt: `<div class="lbl">${tr('প্রতিটি শব্দ টেনে (বা ট্যাপ করে) সঠিক ইংরেজি সংজ্ঞার পাশের ঘরে বসাও', 'Drag (or tap) each word into the box next to its definition')}</div>` };
}
/** বসের ১৫টি শব্দ: এই লেসনের সব + আগের ভুল শব্দ + দরকার হলে আগের লেসন থেকে এলোমেলো */
function bossWords(n, list, need) {
  const out = new Map(list.map(w => [w.word, w]));
  const earlier = shuffle(allWords().filter(w => w._n < n && w._n >= n - 5));
  const older = shuffle(allWords().filter(w => w._n < n - 5));
  for (const w of [...earlier, ...older]) { if (out.size >= need) break; if (!out.has(w.word)) out.set(w.word, { ...w, _carry: false }); }
  return [...out.values()].slice(0, Math.max(need, list.length));
}

/** ⇄ অপশনাল সমার্থক/বিপরীতার্থক পরীক্ষা — ৩০টি প্রশ্ন (এই লেসনের শব্দ দুবার + আগের লেসন থেকে) */
export function startSynAnt(n) {
  const l = lessonByNo(n);
  const own = l.words.filter(w => w.syn?.length || w.ant?.length).map(w => ({ ...w, _n: l.n, _ch: l.ch }));
  if (!own.length) return go('lesson-' + n);
  const prev = shuffle(allWords().filter(w => w._n < n && (w.syn?.length || w.ant?.length)));
  let list = [...own, ...shuffle(own), ...prev.slice(0, 10)];
  while (list.length < 30) list = [...list, ...shuffle(own)];
  startQuiz({ mode: 'synant', n, list: shuffle(list.slice(0, 30)) });
}

/** 🏁 ধাপের ফাইনাল পরীক্ষা: ৫০টি প্রশ্ন, শুধু এই ধাপের শব্দ।
 *  সবচেয়ে দুর্বল/কঠিন শব্দগুলো রাউন্ড ২-এ (নিজে টাইপ — সবচেয়ে কঠিন),
 *  বাকিগুলো রাউন্ড ১-এ কঠিন অপশনে: বাক্যে সমার্থক, সঠিক ব্যবহার, সমার্থক/বিপরীত, সংজ্ঞা। */
export function startStageExam(ch) {
  const C = CONFIG.STAGE_EXAM;
  const words = stageWords(ch, C.QUESTIONS);
  if (!words.length) return go('home');
  const typedN = Math.min(C.TYPED, Math.floor(words.length / 3));
  const typedW = words.slice(0, typedN), mcqW = words.slice(typedN);
  const pool = stageWordList(ch);
  const HARD = ['sent_sa', 'usage', 'synant', 'def2w', 'sent_h', 'w2bn_h'];
  const mcq = shuffle(mcqW).map((w, i) => {
    const t = HARD[i % HARD.length];
    if (t === 'sent_sa') return w.ex ? sentSynAnt(w, pool) : makeExamQuestion(w, 'def2w', pool);
    return makeExamQuestion(w, t, pool);
  });
  const typed = shuffle(typedW).map((w, i) => makeExamQuestion(w, ADV_TYPES[i % ADV_TYPES.length], pool));
  startQuiz({ mode: 'stage', ch: Number(ch), list: words, questions: [...mcq, ...typed], _round1: mcq.length });
}

const qSecs = q => quiz.mode === 'stage' ? (CONFIG.STAGE_EXAM.SECS || 30)
  : q.type === 'match' ? (CONFIG.EXAM_SECS.match || 30) : q.adv ? CONFIG.EXAM_SECS.adv : CONFIG.EXAM_SECS.mid;
/** "লেসন ১১–২০" */
const chapterName = s => { const ls = stageLessons(s); return ls.length ? tr(`লেসন ${bnNum(ls[0].n)}–${bnNum(ls[ls.length - 1].n)}`, `Lessons ${ls[0].n}–${ls[ls.length - 1].n}`) : ''; };

/** ১৫টি মেলানো প্রশ্ন: প্রতিটায় ৪টি শব্দ, শব্দগুলো ঘুরে ঘুরে ভিন্ন ভিন্ন জোড়ায় আসে */
function matchRounds(words, rounds) {
  const out = [];
  let bag = [];
  for (let r = 0; r < rounds; r++) {
    const g = [];
    while (g.length < Math.min(4, words.length)) {
      if (!bag.length) bag = shuffle([...words]);
      const w = bag.shift();
      if (!g.some(x => x.word === w.word)) g.push(w); else bag.push(w);
    }
    out.push(g);
  }
  return out;
}

/** বাক্যে ব্যবহার (মিশ্র): সঠিক উত্তর কখনো শব্দটাই, প্রায়ই তার সমার্থক শব্দ;
 *  ভুল অপশনে বিপরীতার্থক শব্দ ফাঁদ হিসেবে থাকে — তাই সরাসরি ফ্লাশকার্ডের শব্দ খুঁজে পার পাওয়া যায় না */
// উদাহরণ-বাক্যের অর্থে কোন সমার্থক শব্দটা খাপ খায় (সূচক); -1 = এই বাক্যে কোনোটাই খাপ খায় না
const SYN_FIT = { partial: 1, treasure: -1, treacherous: 1, disinterest: 1, aligned: 1, patents: -1, malignant: 1,
  steadfast: 1, entity: 1, mature: 1, meddling: -1, persist: 1, factual: -1, subtle: 1, handy: 1, austerity: -1,
  chunk: -1, passable: -1, macro: -1, abreast: -1, vestigial: 1, normative: 1, mainstream: -1, obsess: -1,
  harmony: -1, dubious: 1, citations: 1, quixotic: 1, acerbic: 1, misnomer: -1, scrupulous: 1, digress: -1,
  fusion: 1, uncanny: 1, auditory: 1, stigmatize: -1, coward: -1 };

function sentSynAnt(w, pool) {
  const b = blankify(w.ex, w.word);
  const exact = b.answer.toLowerCase() === w.word.toLowerCase();   // বাক্যে রূপ বদলালে (-s, -ed) সমার্থক বসানো যায় না
  const fit = SYN_FIT[w.word] ?? w.sfit ?? 0;
  let synPick = exact && fit >= 0 && w.syn?.[fit] ? w.syn[fit] : null;
  // a/an মিলতে হবে: "an acute" → "an severe" হবে না
  const art = (w.ex.match(new RegExp('\\b(an?)\\s+' + b.answer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i')) || [])[1];
  if (synPick && art && (art.toLowerCase() === 'an') !== /^[aeiou]/i.test(synPick[0])) synPick = null;
  const useSyn = !!synPick && Math.random() < 0.65;
  const correct = useSyn ? { text: synPick[0], bn: synPick[1] } : { text: b.answer, bn: w.bn };
  const opts = [{ ...correct, correct: true }];
  if (w.dis?.length) {
    // হাতে বাছাই করা ৩টি ভুল অপশন: দেখতে/শুনতে কাছাকাছি, কিন্তু এই বাক্যে অর্থ বা ব্যাকরণে কোনোভাবেই বসে না
    // উত্তর সমার্থক হলে ৩টা কাছাকাছি-বানানের শব্দের ভিড়ে সেটাই আলাদা চোখে পড়ত — তাই তখন ১টা এই শব্দের, ২টা অন্য শব্দের ফাঁদ
    const others = shuffle(pool.filter(x => x.word !== w.word && x.dis?.length)).slice(0, 2).map(x => x.dis[Math.floor(Math.random() * x.dis.length)]);
    const picks = useSyn ? [shuffle([...w.dis])[0], ...others] : w.dis;
    for (const [t, bn] of picks) if (opts.length < 4 && !opts.some(o => o.text.toLowerCase() === t.toLowerCase())) opts.push({ text: t, bn, correct: false });
    for (const [t, bn] of w.dis) if (opts.length < 4 && !opts.some(o => o.text.toLowerCase() === t.toLowerCase())) opts.push({ text: t, bn, correct: false });
  } else {
    // ব্যাকআপ: অন্য শব্দ (বিপরীত শব্দ নয় — বিপরীত শব্দ অনেক সময় বাক্যে বসে যায়)
    for (const x of hardDistractors(w, 8, pool)) {
      if (opts.length >= 4) break;
      if (opts.some(o => o.text.toLowerCase() === x.word.toLowerCase()) || (w.syn || []).some(sy => sy[0] === x.word) || (w.ant || []).some(a => a[0] === x.word)) continue;
      opts.push({ text: x.word, bn: x.bn, correct: false });
    }
  }
  return { w, type: 'sent_sa', fill: correct.text, explainSA: true,
    options: shuffle(opts).map(o => ({ ...o, isWord: true })),
    prompt: `<div class="lbl">${tr('খালি জায়গায় সবচেয়ে উপযুক্ত শব্দ বাছো (সমার্থক শব্দও হতে পারে)', 'Pick the best word for the gap (it may be a synonym)')}</div><div class="qs">${b.html}</div>` };
}

/** ১০টা শব্দ → ৪, ৩, ৩ এভাবে ভাগ */
function groupsOf(arr) {
  const k = Math.ceil(arr.length / 4), out = [];
  let i = 0;
  for (let g = 0; g < k; g++) { const size = Math.floor(arr.length / k) + (g < arr.length % k ? 1 : 0); out.push(arr.slice(i, i + size)); i += size; }
  return out.filter(g => g.length >= 2);
}

/** উত্তরের পর ব্যাখ্যা কার্ড: অর্থ, সংজ্ঞা, সমার্থক/বিপরীত, keyword */
function explainCard(w) {
  return `<div class="xp-card"><div><b class="serif">${esc(w.word)}</b> <span class="tbn">${esc(w.pos || '')}</span> = <b>${esc(w.bn)}</b></div>
    <div class="xp-en">${esc(w.en || '')}</div>${synAntHtml(w, { compact: true })}
    ${w.trigger ? `<div class="xp-kw">🔑 <span class="kw">${esc(w.trigger)}</span> <span class="tbn">${esc(w.kbn || '')}</span></div>` : ''}</div>`;
}

function makeExamQuestion(w, type, pool) {
  if (type === 'synant') return (w.syn?.length || w.ant?.length) ? synAntQuestion(w) : makeExamQuestion(w, 'sent_h', pool);
  const pos = w.pos ? `<span class="tbn">(${esc(w.pos)})</span>` : '';
  if (type.startsWith('t_')) {
    let prompt, accept = [w.word];
    if (type === 't_fill') {
      const b = blankify(w.ex, w.word);
      accept.push(b.answer);
      prompt = `<div class="lbl">${tr('খালি জায়গার শব্দটি টাইপ করুন', 'Type the missing word')}</div><div class="qs">${b.html}</div>
        <div class="tbn">${tr('প্রথম অক্ষর', 'First letter')}: <b>${esc(b.answer[0])}</b> · ${tr('মোট', 'letters')} ${b.answer.length} ${tr('অক্ষর', '')}</div>`;
    } else if (type === 't_en2w') {
      prompt = `<div class="lbl">${tr('ইংরেজি অর্থ দেখে শব্দটি টাইপ করুন', 'Type the word for this definition')}</div>
        <div class="qs">${esc(w.en)}</div><div class="tbn">${pos} · ${w.word.length} ${tr('অক্ষর', 'letters')}</div>`;
    } else {
      prompt = `<div class="lbl">${tr('বাংলা অর্থ দেখে ইংরেজি শব্দটি টাইপ করুন', 'Type the English word')}</div>
        <div class="qs">${esc(w.bn)}</div><div class="tbn">${pos} · ${w.word.length} ${tr('অক্ষর', 'letters')}</div>`;
    }
    return { w, type, input: true, accept: accept.map(norm), adv: true, prompt };
  }
  const opts = list => shuffle(list);
  switch (type) {
    case 'def2w': {
      const o = opts([w, ...hardDistractors(w, 3, pool)]);
      return { w, type, options: o.map(x => ({ text: x.word, correct: x.word === w.word, isWord: true })),
        prompt: `<div class="lbl">${tr('এই ইংরেজি সংজ্ঞাটি কোন শব্দের?', 'Which word matches this definition?')}</div><div class="qs">${esc(w.en)}</div>` };
    }
    case 'sent_h': {
      const b = blankify(w.ex, w.word);
      const o = opts([w, ...hardDistractors(w, 3, pool)]);
      return { w, type, fill: b.answer, options: o.map(x => ({ text: x.word, correct: x.word === w.word, isWord: true })),
        prompt: `<div class="lbl">${tr('খালি জায়গায় সঠিক শব্দ (বাংলা সাহায্য নেই)', 'Fill the gap (no Bangla help)')}</div><div class="qs">${b.html}</div>` };
    }
    case 'usage': {
      // সঠিক বাক্য = শব্দটির নিজের উদাহরণ; ভুল বাক্য = অন্য শব্দের বাক্যে এই শব্দ বসানো
      const wrong = [];
      for (const x of hardDistractors(w, 12, pool)) {
        if (wrong.length >= 3) break;
        const b = blankify(x.ex || '', x.word);
        if (!x.ex || !x.ex.includes(b.answer)) continue;
        wrong.push(x.ex.replace(b.answer, w.word));
      }
      if (wrong.length < 3) return makeExamQuestion(w, 'def2w', pool);
      const o = shuffle([{ text: w.ex, correct: true }, ...wrong.map(t => ({ text: t, correct: false }))]);
      return { w, type, sent: true, options: o.map(x => ({ ...x, isWord: true })),
        prompt: `<div class="lbl">${tr('কোন বাক্যে শব্দটি সঠিকভাবে ব্যবহার হয়েছে?', 'Which sentence uses the word correctly?')}</div>
          <div class="qs xl">${esc(w.word)}</div>` };
    }
    default: { // w2bn_h
      const o = opts([w, ...hardDistractors(w, 3, pool)]);
      return { w, type, options: o.map(x => ({ text: x.bn, correct: x.word === w.word, isWord: false })),
        prompt: `<div class="lbl">${tr('সঠিক বাংলা অর্থ কোনটি?', 'Pick the exact Bangla meaning')}</div>
          <div class="qs xl">${esc(w.word)}</div>` };
    }
  }
}

/** প্রতি প্রশ্নের নিজের টাইমার */
function startQTimer() {
  stopTimer();
  const q = quiz.questions[quiz.i];
  quiz.qTotal = quiz.qLeft = qSecs(q);
  const t0 = Date.now();
  timerId = setInterval(() => {
    quiz.qLeft = Math.max(0, quiz.qTotal - (Date.now() - t0) / 1000);
    const bar = $('#qt-bar'), txt = $('#qt-text');
    if (bar) { bar.style.width = (quiz.qLeft / quiz.qTotal * 100) + '%'; bar.classList.toggle('low', quiz.qLeft <= 3); }
    if (txt) txt.textContent = Math.ceil(quiz.qLeft);
    if (quiz.qLeft <= 0) { stopTimer(); if (!quiz.answered) (q.type === 'match' ? settleMatch(null, { timeout: true }) : settle(false, null, { timeout: true })); }
  }, 100);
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
  else if (o.mode === 'review' && o.srsBatch) questions = o.list.map((w, i) => makeExamQuestion(w, REV_TYPES[i % REV_TYPES.length], lessonByNo(w._rn)?.words || o.list));
  else if (o.mode === 'review' && o.srsLesson) questions = shuffle(o.list).map((w, i) => makeExamQuestion(w, REV_TYPES[i % REV_TYPES.length], o.list));
  else if (o.mode === 'review') questions = shuffle(o.list).slice(0, CONFIG.REVIEW_QUIZ_SIZE)
    .map(w => makeQuestion(w, QUESTION_TYPES[Math.floor(Math.random() * 4)], allWords()));
  else if (o.mode === 'synant') questions = o.list.map(w => synAntQuestion(w));
  else if (o.mode === 'exam' && o.boss && o.n <= (CONFIG.NEW_BOSS_MAX || 0)) {
    // নতুন ফাইনাল বস (সব লেসন): প্রথমে ১৫টি শব্দ–সংজ্ঞা মেলানো, তারপর ১৫টি বাক্যে ব্যবহার
    const fifteen = bossWords(o.n, o.list, 15);
    const matches = matchRounds(fifteen, 15).map(g => ({ ...matchQuestion(g), weight: 1 }));
    const sents = shuffle(fifteen).map(w => w.ex ? sentSynAnt(w, [...pool, ...fifteen]) : makeExamQuestion(w, 'def2w', [...pool, ...fifteen]));
    questions = [...matches, ...sents];
    o._round1 = Infinity;
  }
  else if (o.mode === 'exam') {
    const matches = groupsOf(shuffle(o.list)).map(matchQuestion);
    const mid = shuffle(o.list).map((w, i) => makeExamQuestion(w, MID_TYPES[i % MID_TYPES.length], pool));
    const adv = shuffle(o.list).map((w, i) => makeExamQuestion(w, ADV_TYPES[i % ADV_TYPES.length], pool));
    questions = [...matches, ...shuffle(mid), ...shuffle(adv)];
    o._round1 = matches.length + mid.length;
  }
  else if (o.mode === 'stage') questions = o.questions;
  else questions = o.list.map((w, i) => makeQuestion(w, QUESTION_TYPES[i % 4], pool));

  const ordered = o.mode === 'exam' || o.mode === 'stage';
  quiz = { ...o, units: questions.reduce((a, q) => a + (q.weight || 1), 0), questions: ordered ? questions : shuffle(questions), i: 0, score: 0, answered: false, wrongs: [], timeBonus: 0 };
  quiz.timed = ordered || (o.mode === 'review' && !!(o.srsLesson || o.srsBatch));
  if (o.srsBatch) quiz.tally = {};   // প্রতি প্রশ্নে টাইমার
  if (ordered) { quiz.breakAt = o._round1 || o.list.length; quiz.breakShown = false; }
  if (o.boss) {
    quiz.hearts = quiz.maxHearts = CONFIG.BOSS_HEARTS || 3;
    quiz.bossIc = (BOSS[lessonByNo(o.n)?.ch] || BOSS[1]);
  }
  draw();
}

const backRoute = () => quiz.mode === 'stage' ? 'stage-' + quiz.ch : quiz.srsLesson || quiz.srsBatch ? 'daily' : quiz.mode === 'synant' ? 'lesson-' + quiz.n : quiz.n ? 'lesson-' + quiz.n : 'review';
const TITLES = { sentence: 'Use in a Sentence', exam: 'পরীক্ষা', review: 'রিভিশন কুইজ', synant: '⇄ সমার্থক ও বিপরীতার্থক' };

function draw() {
  const q = quiz.questions[quiz.i];
  if (!q) return finished();
  if ((quiz.mode === 'exam' || quiz.mode === 'stage') && quiz.i === quiz.breakAt && !quiz.breakShown) return drawBreak();
  const title = quiz.mode === 'exam' ? `Lesson ${quiz.n} · পরীক্ষা` : quiz.mode === 'stage' ? `🏁 WordPack ${quiz.ch} · ${tr('ফাইনাল পরীক্ষা', 'Final Exam')}` : TITLES[quiz.mode];
  const N = quiz.units;
  render(`<button class="bk" data-action="quiz.leave">← ফিরে যান</button>
  ${quiz.boss ? `<div class="boss-arena">
      <div class="boss-ava sm" id="boss-ava">${quiz.bossIc[0]}</div>
      <div class="boss-info"><b>${quiz.bossIc[1]}</b>
        <div class="boss-hp"><i style="width:${(1 - quiz.score / N) * 100}%"></i></div>
        <div class="boss-hearts">${'❤️'.repeat(quiz.hearts)}${'🖤'.repeat(quiz.maxHearts - quiz.hearts)}</div></div>
    </div>` : `<h1 class="center">${title}</h1>`}
  ${quiz.timed ? `<div class="ex-round ${q.adv ? 'adv' : 'mid'}">${quiz.mode === 'stage' ? (q.adv ? tr('রাউন্ড ২ · অ্যাডভান্সড (টাইপ)', 'Round 2 · Advanced (type)') : tr('রাউন্ড ১ · কঠিন', 'Round 1 · Hard')) : quiz.mode === 'review' ? (q.adv ? tr('রিভিশন · অ্যাডভান্সড (টাইপ)', 'Review · Advanced (type)') : tr('রিভিশন · কঠিন', 'Review · Hard')) : q.adv ? tr('রাউন্ড ২ · অ্যাডভান্সড', 'Round 2 · Advanced') : q.type === 'match' ? tr('ধাপ ১ · শব্দ–সংজ্ঞা মেলানো', 'Part 1 · Match words to meanings') : quiz.n <= (CONFIG.NEW_BOSS_MAX || 0) && quiz.boss ? tr('ধাপ ২ · বাক্যে ব্যবহার', 'Part 2 · Use in a sentence') : tr('রাউন্ড ১ · ইন্টারমিডিয়েট', 'Round 1 · Intermediate')}<span class="qt">⏱ <b id="qt-text">${qSecs(q)}</b>s</span></div>
     <div class="tbar qtbar"><i id="qt-bar" style="width:100%"></i></div>` : ''}
  <div class="cnt">${tr('প্রশ্ন', 'Question')} ${quiz.i + 1} / ${quiz.questions.length} · ${tr('সঠিক', 'Correct')} ${quiz.score}${quiz.units !== quiz.questions.length ? ' / ' + quiz.units : ''}</div>
  <div class="qcard">
    ${q.w._carry ? '<span class="carry-tag">🔁 আগের ভুল শব্দ</span>' : ''}${quiz.mode === 'stage' && q.w._weak ? `<span class="carry-tag weak-tag">🎯 ${tr('তোমার দুর্বল শব্দ', 'Your weak word')}</span>` : ''}
    ${q.prompt}
    ${q.type === 'match' ? matchHtml(q) : q.input ? `<div class="ex-type"><input id="ex-in" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${tr('এখানে টাইপ করুন…', 'Type here…')}">
        <button class="btn p" data-action="quiz.type">${tr('জমা দিন', 'Submit')}</button></div>`
    : `<div class="opts ${q.sent ? 'sents' : ''}">${q.options.map((o, i) =>
      `<button class="opt ${o.isWord ? '' : 'bn'}${q.sent ? ' sent' : ''}" data-action="quiz.answer" data-i="${i}">${esc(o.text)}</button>`).join('')}</div>`}
    <div class="fb" id="feedback"></div>
  </div>`);
  if (quiz.timed) {
    startQTimer();
    const inp = $('#ex-in');
    if (inp) { inp.focus(); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); answerTyped(); } }); }
  }
}

/** রাউন্ড ১ শেষে বিরতি — টাইমার থামানো */
function matchHtml(q) {
  quiz.mt = { sel: null, place: {} };
  return `<div class="mt-bank" id="mt-bank">${q.bank.map(w => `<button class="mt-chip" draggable="true" data-action="mt.pick" data-w="${esc(w.word)}">${esc(w.word)}</button>`).join('')}</div>
    <div class="mt-rows">${q.defs.map((d, i) => `<div class="mt-row"><button class="mt-slot" data-action="mt.place" data-i="${i}"><span>${tr('এখানে', 'drop')}</span></button>
      <div class="mt-def">${esc(d.en || d.bn)}</div></div>`).join('')}</div>
    <div class="ctrl"><button class="btn p" id="mt-go" data-action="mt.submit" disabled>${tr('জমা দিন', 'Submit')}</button></div>`;
}

function mtRefresh() {
  const q = quiz.questions[quiz.i];
  const used = new Set(Object.values(quiz.mt.place));
  document.querySelectorAll('.mt-chip').forEach(c => { c.classList.toggle('used', used.has(c.dataset.w)); c.classList.toggle('sel', quiz.mt.sel === c.dataset.w); });
  document.querySelectorAll('.mt-slot').forEach(sl => {
    const v = quiz.mt.place[sl.dataset.i];
    sl.classList.toggle('filled', !!v);
    sl.innerHTML = v ? `<b>${esc(v)}</b>` : `<span>${quiz.mt.sel ? tr('এখানে বসাও', 'place here') : tr('এখানে', 'drop')}</span>`;
  });
  const go = document.getElementById('mt-go');
  if (go) go.disabled = Object.keys(quiz.mt.place).length < q.group.length;
}
function mtPlace(i, word) {
  for (const k of Object.keys(quiz.mt.place)) if (quiz.mt.place[k] === word) delete quiz.mt.place[k];
  quiz.mt.place[i] = word;
  quiz.mt.sel = null;
  mtRefresh();
}

/** মেলানোর উত্তর যাচাই — একটাও ভুল হলে পুরো রাউন্ড ভুল */
function settleMatch(el, { timeout } = {}) {
  if (quiz.answered) return;
  quiz.answered = true;
  if (quiz.timed) stopTimer();
  const q = quiz.questions[quiz.i];
  let allOk = true;
  const wrongW = [];
  document.querySelectorAll('.mt-slot').forEach(sl => {
    const d = q.defs[sl.dataset.i];
    const given = quiz.mt.place[sl.dataset.i];
    const ok = given === d.word;
    sl.disabled = true;
    sl.classList.add(ok ? 'ok' : 'bad');
    if (!ok) { allOk = false; wrongW.push(d); sl.innerHTML = `${given ? `<s>${esc(given)}</s> ` : ''}<b>${esc(d.word)}</b>`; }
  });
  document.querySelectorAll('.mt-chip').forEach(c => { c.disabled = true; });
  const go = document.getElementById('mt-go'); if (go) go.remove();
  const fb = $('#feedback');
  const perPair = (q.weight || 1) > 1;   // পুরনো ফরম্যাট: প্রতি জোড়ায় নম্বর; নতুন: পুরো প্রশ্ন ঠিক হলে ১
  const okN = perPair ? q.group.length - wrongW.length : (allOk ? 1 : 0);
  quiz.score += okN;
  if (allOk) {
    if (quiz.timed && quiz.qTotal) quiz.timeBonus += (quiz.qLeft / quiz.qTotal) * (q.weight || 1);
    fb.innerHTML = `✅ ${tr('সবগুলো ঠিক!', 'All correct!')}`;
    if (quiz.boss) { $('#boss-ava')?.classList.add('hit'); const hp = $('.boss-hp i'); if (hp) hp.style.width = (1 - quiz.score / quiz.units) * 100 + '%'; }
  } else {
    wrongW.forEach(w => { quiz.wrongs.push(w); markWrong(w.word); });
    if (quiz.boss) { quiz.hearts -= perPair ? wrongW.length : 1; const h = $('.boss-hearts'); if (h) h.innerHTML = '❤️'.repeat(Math.max(0, quiz.hearts)) + '🖤'.repeat(quiz.maxHearts - Math.max(0, quiz.hearts)); document.querySelector('.qcard')?.classList.add('hurt'); }
    if (okN && quiz.boss) { const hp = $('.boss-hp i'); if (hp) hp.style.width = (1 - quiz.score / quiz.units) * 100 + '%'; }
    fb.innerHTML = `${timeout ? '⏰ ' + tr('সময় শেষ!', 'Time up!') + ' ' : '❌ '}${tr(`${wrongW.length}টি ভুল জোড়া — সঠিকগুলো দেখে নাও:`, `${wrongW.length} wrong — check the right pairs:`)}
      <div class="xp-list">${wrongW.map(explainCard).join('')}</div>`;
  }
  afterAnswer(allOk);
}

/** উত্তরের পর: ঠিক হলে একটু পরে নিজে থেকেই পরের প্রশ্ন; ভুল হলে ব্যাখ্যা পড়ে "পরেরটি" চাপতে হবে */
function afterAnswer(correct) {
  if (quiz.boss && quiz.hearts <= 0) {
    stopTimer();
    for (let j = quiz.i + 1; j < quiz.questions.length; j++) quiz.wrongs.push(quiz.questions[j].w);
    setTimeout(() => { toast('💔 ' + tr('৩টি ❤️-ই শেষ — আবার টেস্ট দিতে হবে', 'All 3 hearts gone — take the test again')); quiz.i = quiz.questions.length; draw(); }, 2600);
    return;
  }
  // ঠিক বা ভুল — নিজে থেকে পরের প্রশ্নে যায় না; যতক্ষণ ইচ্ছা দেখে "পরেরটি" চাপলে এগোবে
  const fb = $('#feedback');
  fb.insertAdjacentHTML('beforeend', ` <div class="ctrl"><button class="btn p" id="q-next" data-action="quiz.next">${tr('পরেরটি →', 'Next →')}</button></div>`);
  const b = document.getElementById('q-next');
  b?.focus();
}

function drawBreak() {
  stopTimer();
  const secs = quiz.mode === 'stage' ? CONFIG.STAGE_EXAM.SECS : CONFIG.EXAM_SECS.adv;
  const passPct = Math.round((quiz.mode === 'stage' ? CONFIG.STAGE_EXAM.PASS : CONFIG.PASS_MARK) * 100);
  const left = quiz.questions.length - quiz.breakAt;
  const N = quiz.breakAt, pct = Math.round(quiz.score / N * 100);
  render(`<button class="bk" data-action="quiz.leave">← ফিরে যান</button>
  <div class="qcard center g-intro">
    <div class="emoji-xl">⚡</div>
    <h1>${tr('রাউন্ড ১ শেষ', 'Round 1 done')} — ${quiz.score}/${N} (${pct}%)</h1>
    <p>${tr(`এবার <b>রাউন্ড ২ · অ্যাডভান্সড</b>${quiz.mode === 'stage' ? ` (${left}টি প্রশ্ন — তোমার সবচেয়ে দুর্বল শব্দগুলো)` : ''}: কোনো অপশন নেই, শব্দটা নিজে <b>টাইপ</b> করতে হবে। প্রতি প্রশ্নে মাত্র <b>${secs} সেকেন্ড</b>।`,
      `Now <b>Round 2 · Advanced</b>: no options — <b>type</b> the word yourself. Only <b>${secs} seconds</b> per question.`)}</p>
    <p class="tbn">${tr(`পাস করতে দুই রাউন্ড মিলিয়ে ${passPct}% লাগবে।`, `You need ${passPct}% across both rounds to pass.`)}</p>
    <div class="ctrl"><button class="btn g lg" data-action="quiz.round2">⚔️ ${tr('রাউন্ড ২ শুরু', 'Start Round 2')}</button></div>
  </div>`);
}

function answer(el, ev) {
  if (quiz.answered) return;
  const q = quiz.questions[quiz.i];
  settle(q.options[el.dataset.i].correct, el, { ev });
}

function answerTyped(el, ev) {
  if (quiz.answered) return;
  const q = quiz.questions[quiz.i];
  const inp = $('#ex-in');
  const given = norm(inp?.value);
  if (!given) { inp?.focus(); return; }
  settle(q.accept.includes(given), null, { ev, given });
}

/** উত্তর মিলিয়ে দেখা (অপশন, টাইপ, অথবা সময় শেষ) */
function settle(correct, el, { ev, given, timeout } = {}) {
  if (quiz.answered) return;
  quiz.answered = true;
  if (quiz.timed) stopTimer();
  const q = quiz.questions[quiz.i];
  const w = q.w;
  if (q.options) $$('.opt').forEach((b, j) => { b.disabled = true; if (q.options[j].correct) b.classList.add('ok'); });
  const inp = $('#ex-in');
  if (inp) { inp.disabled = true; inp.classList.add(correct ? 'ok' : 'bad'); }
  const blank = $('[data-blank]');
  if (q.fill && blank) blank.textContent = q.fill;

  const fb = $('#feedback');
  if (correct) {
    quiz.score++;
    if (quiz.timed && quiz.qTotal) quiz.timeBonus += quiz.qLeft / quiz.qTotal;
    // বস ব্যাটলে প্রতি উত্তরে পয়েন্ট নেই (পাস করলে একসাথে); ঝালাইয়ে +১; অন্য অনুশীলনে +১ (দৈনিক সীমা)
    if (quiz.srsBatch || quiz.srsLesson) addPoints(CONFIG.POINTS.REVIEW_CORRECT, ev);
    else if (quiz.mode !== 'exam' && quiz.mode !== 'stage') earnPractice(CONFIG.POINTS.PRACTICE_CORRECT, ev);
    if (quiz.mode === 'review' || w._carry) markRight(w.word);
    if (quiz.tally && w._rn) { const t = quiz.tally[w._rn] = quiz.tally[w._rn] || [0, 0]; t[0]++; t[1]++; }
    fb.innerHTML = `✅ সঠিক! ${q.type === 'sent_sa' && q.fill.toLowerCase() !== w.word.toLowerCase() ? `<b class="serif">${esc(q.fill)}</b> ≈ ` : ''}<b class="serif">${esc(w.word)}</b> = ${esc(w.bn)}${q.explainSA ? synAntHtml(w, { compact: true }) : ''}`;
    if (quiz.boss) { const a = $('#boss-ava'); a?.classList.add('hit'); const hp = $('.boss-hp i'); if (hp) hp.style.width = (1 - quiz.score / quiz.units) * 100 + '%'; }
  } else {
    el?.classList.add('bad');
    quiz.wrongs.push(w);
    markWrong(w.word);
    if (quiz.tally && w._rn) { const t = quiz.tally[w._rn] = quiz.tally[w._rn] || [0, 0]; t[1]++; }
    if (quiz.boss) { quiz.hearts--; const h = $('.boss-hearts'); if (h) h.innerHTML = '❤️'.repeat(Math.max(0, quiz.hearts)) + '🖤'.repeat(quiz.maxHearts - Math.max(0, quiz.hearts)); document.querySelector('.qcard')?.classList.add('hurt'); }
    const right = q.options?.find(o => o.correct);
    fb.innerHTML = `${timeout ? '⏰ ' + tr('সময় শেষ!', 'Time up!') : '❌'} ${tr('সঠিক উত্তর', 'Answer')}: <b class="serif">${esc(q.type === 'synant' || q.type === 'sent_sa' ? right.text + ' (' + right.bn + ')' : q.fill || w.word)}</b>${q.type === 'sent_sa' && q.fill.toLowerCase() !== w.word.toLowerCase() ? ` — <b class="serif">${esc(w.word)}</b>-এর সমার্থক` : ''}${explainCard(w)}`;
  }

  if ((q.type === 'synant' || q.type === 'sent_sa') && q.options) $$('.opt').forEach((b, j) => { b.innerHTML = `${esc(q.options[j].text)} <small>${esc(q.options[j].bn)}</small>`; });
  afterAnswer(correct);
}

function next() {
  quiz.i++;
  quiz.answered = false;
  draw();
}

function finished() {
  stopTimer();
  const N = quiz.units || quiz.questions.length;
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

  if (quiz.mode === 'review' && quiz.srsBatch) {
    const G = { easy: ['🟢', 'সহজ — বিরতি লম্বা হলো'], ok: ['🟡', 'ঠিক আছে — পরের ধাপে'], hard: ['🔴', 'কঠিন — কাল আবার আসবে'] };
    const rows = quiz.srsBatch.map(n => {
      const [c, t] = quiz.tally[n] || [0, 0];
      const r = srsGrade(n, t ? c / t * 100 : 0);
      if (!r) return '';
      const nx = r.next === '9999-12-31' ? '🏆 স্থায়ী স্মৃতিতে' : r.next.slice(8) + '/' + r.next.slice(5, 7);
      return `<tr><td>Lesson ${n}</td><td>${c}/${t}</td><td>${G[r.grade][0]} ${G[r.grade][1]}</td><td>${nx}</td></tr>`;
    }).join('');
    srsSessionDone();
    if (pct >= CONFIG.REVIEW_PASS * 100) confetti();
    earnOnce('review.' + state.revDay.day + '.' + state.revDay.sessions, CONFIG.POINTS.DAILY_REVIEW);
    const sb = streakBonus();
    if (sb) toast(`🔥 ${state.daily.streak} দিন টানা! বোনাস +${sb} ⭐`);
    extra = `<h2>✅ আজকের ঝালাই সেশন শেষ!</h2>
      <table class="wl"><tr><th>লেসন</th><th>সঠিক</th><th>ফল</th><th>পরের ঝালাই</th></tr>${rows}</table>
      <p class="small">যে লেসনে ভালো করেছ সেটা অনেক দিন পরে আসবে; যেটায় ভুল বেশি, সেটা কাল আবার আসবে।</p>`;
    buttons = `<button class="btn p" data-action="nav.go" data-to="daily">আজকের রুটিনে ফিরুন →</button>`;
  }

  if (quiz.mode === 'review' && quiz.srsLesson) {
    const n = quiz.srsLesson;
    if (pct >= CONFIG.REVIEW_PASS * 100) {
      const first = srsDone(n);
      if (first) { confetti(); earnOnce('review1.' + n + '.' + state.srs[n].log.slice(-1)[0], CONFIG.POINTS.DAILY_REVIEW); }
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
    const outOfHearts = quiz.boss && quiz.hearts <= 0;
    const won = pct >= CONFIG.PASS_MARK * 100 && !outOfHearts;
    let bossLine = '';
    if (quiz.boss) {
      const sc = Math.round(pct * 8 + (won ? quiz.timeBonus / N * 200 : 0));
      const r = submitScore(quiz.n, 'boss', sc);
      bossLine = `<div class="g-score"><span>👹 ${tr('বস ব্যাটল', 'Boss Battle')}</span><b>${sc}</b><small>${tr('পয়েন্ট', 'points')} · #${r.rank}${r.best ? ' 🏅' : ''}</small></div>`;
    }
    if (won) {
      const first = !p.passed;
      p.passed = true;
      srsStart(quiz.n);   // কাল থেকে এই লেসন দৈনিক রিভিশনে আসবে
      save();
      confetti();
      const got = earnOnce(`L${quiz.n}.boss`, CONFIG.POINTS.BOSS_PASS) + earnBest(`L${quiz.n}.bossGrade`, bossBonus(pct));
      let nx = nextLesson(quiz.n);
      const gate = nx ? stageLockFor(nx.n) : null;   // ধাপের শেষ লেসন: আগে ধাপের ফাইনাল পরীক্ষা
      if (gate != null) nx = null;
      extra = bossLine + `<h2>${quiz.boss ? quiz.bossIc[0] + ' ' + tr('বস পরাজিত!', 'Boss defeated!') : '🎉'} অভিনন্দন! আপনি পাস করেছেন${got ? ` — +${got} ⭐` : ''}</h2>
               ${nx ? `<p>🔓 Lesson ${nx.n} এখন খুলে গেছে!</p>` : ''}
               ${gate != null ? `<p>🏁 ${tr(`${esc(packTitle(gate))}-এর সব লেসন শেষ হলে <b>প্যাকের ফাইনাল পরীক্ষা</b> খুলবে — ${Math.round(CONFIG.STAGE_EXAM.PASS * 100)}% পেলে পরের ধাপ শুরু।`, `When all lessons of stage ${gate} are passed, the stage final exam opens.`)}</p>` : ''}
               ${first ? `<p>🔁 কাল এই লেসনটা আবার রিভিশনে আসবে (তারপর ৩, ৭, ১৪, ৩০, ৬০ ও ১২০ দিন পর) — <a href="#daily">আজকের রুটিন</a> দেখুন।</p>` : ''}`;
      buttons = `<button class="btn" data-action="nav.go" data-to="lesson-${quiz.n}-board">🏆 ${tr('লিডারবোর্ড', 'Leaderboard')}</button>
                 <button class="btn" data-action="nav.go" data-to="lesson-${quiz.n}-duel">⚔️ ${tr('বন্ধুকে চ্যালেঞ্জ', 'Challenge a friend')}</button>`
        + (nx ? `<button class="btn p" data-action="nav.go" data-to="lesson-${nx.n}">Lesson ${nx.n} শুরু করুন →</button>`
          : gate != null ? `<button class="btn p" data-action="nav.go" data-to="stage-${gate}">🏁 ${tr('ধাপের ফাইনাল পরীক্ষা', 'Stage final exam')} →</button>` : '');
    } else {
      save();
      extra = bossLine + `<h2>${quiz.boss ? quiz.bossIc[0] + ' ' + tr('বস এবার জিতে গেল।', 'The boss won this time.') + ' ' : ''}${outOfHearts ? tr('৩টি ❤️-ই শেষ — আবার টেস্ট দিতে হবে।', 'All 3 hearts lost — take the test again.') : `আরেকটু চেষ্টা! পাস করতে ${Math.round(CONFIG.PASS_MARK * 100)}% লাগবে।`}</h2>
               <p>ভুল শব্দগুলো রিভিশনে যোগ হয়েছে। ফ্লাশকার্ডে একবার দেখে আবার পরীক্ষা দিন।</p>`;
      buttons = `<button class="btn" data-action="nav.go" data-to="lesson-${quiz.n}-flash">ফ্লাশকার্ড দেখুন</button>
                 <button class="btn p" data-action="nav.go" data-to="lesson-${quiz.n}-boss">👹 আবার লড়াই করুন</button>`;
    }
  }

  if (quiz.mode === 'stage') {
    markDayActive();
    const ch = quiz.ch, S = stageProgress(ch);
    S.tries = (S.tries || 0) + 1;
    if (pct > (S.best || 0)) S.best = pct;
    const passPct = Math.round(CONFIG.STAGE_EXAM.PASS * 100);
    const nc = nextChapter(ch), first = nc != null ? firstLessonOf(nc) : null;
    if (pct >= passPct) {
      S.passed = true;
      save();
      confetti();
      const got = earnOnce(`S${ch}.pass`, CONFIG.POINTS.STAGE_PASS) + earnBest(`S${ch}.grade`, stageBonus(pct));
      extra = `<h2>🏁 ${esc(packTitle(ch))} ${tr('সম্পন্ন! অভিনন্দন', 'complete! Congratulations')}${got ? ` — +${got} ⭐` : ''}</h2>`
        + (first ? `<p>🔓 ${tr(`পরের প্যাক <b>${esc(packTitle(nc))}</b> (${esc(chapterName(nc))}) খুলে গেছে — Lesson ${first.n} থেকে শুরু।`, `The next stage is open — start with Lesson ${first.n}.`)}</p>`
          : ch < TOTAL_PACKS ? `<p>🔜 ${tr(`এখন পর্যন্ত চালু সব প্যাক শেষ! পরের প্যাক <b>${esc(packTitle(ch + 1))}</b> শিগগিরই আসছে — ততদিন দৈনিক ঝালাই চালিয়ে যাও।`, `You finished every live pack! ${esc(packTitle(ch + 1))} is coming soon — keep up the daily revision.`)}</p>`
          : `<p>🏆 ${tr('সব প্যাক শেষ — পুরো কোর্স জয় করেছ!', 'All packs done — you conquered the whole course!')}</p>`);
      buttons = first ? `<button class="btn p" data-action="nav.go" data-to="lesson-${first.n}">Lesson ${first.n} ${tr('শুরু করুন', 'start')} →</button>`
        : `<button class="btn p" data-action="nav.go" data-to="home">${tr('ড্যাশবোর্ডে ফিরুন', 'Back to dashboard')}</button>`;
    } else {
      save();
      extra = `<h2>${tr(`আরেকটু! প্যাক পার হতে ${bnNum(passPct)}% লাগবে।`, `Almost! You need ${passPct}% to clear the stage.`)}</h2>
        <p>${tr('ভুল হওয়া শব্দগুলো রিভিশনে গেছে। সেগুলো ঝালাই করে আবার পরীক্ষা দাও — পরের বার এই দুর্বল শব্দগুলোই বেশি আসবে।', 'Your wrong words went to revision. Revise them and try again — they will come up more next time.')}</p>`;
      buttons = `<button class="btn" data-action="nav.go" data-to="review-cards">🔖 ${tr('ভুল শব্দ ঝালাই', 'Revise wrong words')}</button>
        <button class="btn p" data-action="nav.go" data-to="stage-${ch}-go">🔁 ${tr('আবার পরীক্ষা দিন', 'Take the exam again')}</button>`;
    }
  }

  if (quiz.mode === 'synant') {
    const p = lessonProgress(quiz.n);
    if (pct > (p.synant || 0)) { p.synant = pct; save(); }
    const got = earnBest(`L${quiz.n}.synant`, pct >= 90 ? 10 : pct >= 70 ? 5 : 0);
    if (pct >= 80) confetti();
    extra = `<h2>⇄ ${tr('সমার্থক ও বিপরীতার্থক পরীক্ষা শেষ', 'Synonym & antonym test done')}${got ? ` — +${got} ⭐` : ''}</h2>
      <p class="small">${tr('এটা অপশনাল অনুশীলন — বস ব্যাটলের ফলে এর প্রভাব নেই। ৯০%+ পেলে +১০, ৭০%+ পেলে +৫ পয়েন্ট (একবার)।', 'Optional practice — it does not affect the boss battle.')}</p>`;
    buttons = `<button class="btn" data-action="nav.go" data-to="lesson-${quiz.n}">← Lesson ${quiz.n}</button>
      <button class="btn p" data-action="nav.go" data-to="lesson-${quiz.n}-synant">${tr('আবার দিন', 'Try again')}</button>`;
  }

  if (quiz.mode === 'review' && !quiz.srsLesson && !quiz.srsBatch) buttons = `<button class="btn p" data-action="nav.go" data-to="review">রিভিশন পাতায় ফিরুন</button>`;

  const wrongList = [...new Map(quiz.wrongs.map(w => [w.word, w])).values()];
  render(`<div class="done">${scoreRing(pct, `${quiz.score} / ${N} সঠিক`)}${extra}
    ${wrongList.length ? `<h2 class="left">ভুল হওয়া শব্দ (রিভিশনে গেছে)</h2>
      <table class="wl"><tr><th>Word</th><th>বাংলা</th><th>Keyword</th></tr>
      ${wrongList.map(w => `<tr><td class="serif"><b>${esc(w.word)}</b></td><td>${esc(w.bn)}</td><td class="kw">${esc(w.trigger)}</td></tr>`).join('')}
      </table>` : ''}
    <div class="ctrl">${buttons}</div></div>`);
}

registerActions({
  'mt.pick': el => { if (quiz.answered) return; const w = el.dataset.w; quiz.mt.sel = quiz.mt.sel === w ? null : w; mtRefresh(); },
  'mt.place': el => {
    if (quiz.answered) return;
    const i = el.dataset.i;
    if (quiz.mt.sel) mtPlace(i, quiz.mt.sel);
    else if (quiz.mt.place[i]) { delete quiz.mt.place[i]; mtRefresh(); }
  },
  'mt.submit': el => settleMatch(el),
  'quiz.answer': answer,
  'quiz.next': next,
  'quiz.type': answerTyped,
  'quiz.round2': () => { quiz.breakShown = true; draw(); },
  'quiz.retry': () => go(`lesson-${quiz.n}-sentence`),
  'quiz.leave': () => { stopTimer(); go(backRoute()); }
});

// ডেস্কটপে টেনে আনা (drag & drop) — মোবাইলে ট্যাপ করে বসানো
document.addEventListener('dragstart', e => { const c = e.target.closest?.('.mt-chip'); if (c && !quiz.answered) { e.dataTransfer.setData('text/plain', c.dataset.w); quiz.mt.sel = c.dataset.w; } });
document.addEventListener('dragover', e => { if (e.target.closest?.('.mt-slot')) { e.preventDefault(); e.target.closest('.mt-slot').classList.add('over'); } });
document.addEventListener('dragleave', e => { e.target.closest?.('.mt-slot')?.classList.remove('over'); });
document.addEventListener('drop', e => {
  const sl = e.target.closest?.('.mt-slot');
  if (!sl || quiz.answered) return;
  e.preventDefault(); sl.classList.remove('over');
  const w = e.dataTransfer.getData('text/plain');
  if (w) mtPlace(sl.dataset.i, w);
});
