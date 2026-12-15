/* ==========================================================
   pages/arcade.js — 🎮 গেম জোন
   ----------------------------------------------------------
   #games          : দুই সেট গেমের তালিকা
   #games-levelup  : লেভেল-আপ গেম (বেলুন, ব্রিজ, বোমা, অক্ষর বৃষ্টি)
   #games-brain    : মাথা খাটানোর গেম (শব্দল, চার দল, গোয়েন্দা, বাজি)
   গেমগুলো assets/arcade/*.html-এ আলাদা পাতা (iframe) — সাইটের CSS-এর
   সাথে মেশে না। শব্দ আসে window.MT_ARCADE থেকে: শুধু যে লেসনগুলো খোলা।
   সঠিক উত্তরের পয়েন্ট সাইটের ⭐ পয়েন্টে যোগ হয়।
   ========================================================== */
import { CONFIG } from '../config.js';
import { isNewBoss } from '../core/access.js';
import { earnOnce, earnPractice } from '../core/points.js';
import { render, addPoints } from '../core/ui.js';
import { content, lessonByNo, allWords } from '../core/data.js';
import { lessonProgress, save, markDayActive } from '../core/store.js';
import { go } from '../core/router.js';
import { carryOverWords } from './quiz.js';
import { isLessonOpen, needsPurchase } from '../core/access.js';
import { tr } from '../core/lang.js';
import { bnNum } from '../core/utils.js';

const SETS = () => ({
  levelup: { file: 'levelup', ic: '🏆', t: tr('লেভেল-আপ গেম', 'Level-up Games'),
    d: tr('প্রতিটা গেমে বিগিনার → ইন্টারমিডিয়েট → অ্যাডভান্সড। ৪টার ৩টা ঠিক হলে লেভেল আপ।', 'Beginner → Intermediate → Advanced. Get 3 of 4 right to level up.'),
    g: ['🎈', '🌉', '💣', '🌧️'] },
  brain: { file: 'brain', ic: '🧠', t: tr('মাথা খাটানোর গেম', 'Brain Games'),
    d: tr('শব্দল, চার দল, শব্দ গোয়েন্দা, বাজি ধরো — যুক্তি, সম্পর্ক আর ঝুঁকি দিয়ে শেখা।', 'Wordle, Connections, Word Detective, Bet — learn with logic and risk.'),
    g: ['🟩', '🧩', '🕵️', '🎲'] },
});

/** খোলা লেসনের শব্দ (কম হলে প্রথম ৩ লেসন) */
function arcadeWords() {
  const withWords = content.lessons.filter(l => l.words.length);
  let open = withWords.filter(l => !needsPurchase(l.ch) && isLessonOpen(l.n));
  if (open.length < 3) open = withWords.slice(0, 3);
  return open.flatMap(l => l.words.map(w => ({ word: w.word, pos: w.pos, bn: w.bn, en: w.en, ex: w.ex, n: l.n })));
}

/** ভুল অপশন বাছার জন্য পুরো কোর্সের শব্দ */
const poolWords = () => allWords().map(w => ({ word: w.word, pos: w.pos, bn: w.bn, en: w.en, ex: w.ex }));

function expose() {
  window.MT_ARCADE = { words: arcadeWords(), pool: poolWords(), addPoints: () => earnPractice(CONFIG.POINTS.PRACTICE_CORRECT) };
  return window.MT_ARCADE.words.length;
}

export function arcadeHub() {
  const n = expose();
  render(`<div class="arc-hub">
    <h1 class="arc-h">🎮 ${tr('গেম জোন', 'Game Zone')}</h1>
    <p class="arc-sub">${tr(`তোমার খোলা লেসনের <b>${bnNum(n)}টি শব্দ</b> দিয়ে খেলো — প্রতিটা সঠিক উত্তরে ⭐ ১ পয়েন্ট (দিনে সর্বোচ্চ ${bnNum(CONFIG.POINTS.PRACTICE_DAY_CAP)})।`, `Play with the <b>${n} words</b> from your open lessons — every right answer earns ⭐ 1 point (up to ${CONFIG.POINTS.PRACTICE_DAY_CAP} a day).`)}</p>
    <div class="arc-cards">${Object.entries(SETS()).map(([k, s]) => `
      <button class="arc-c" data-action="nav.go" data-to="games-${k}">
        <span class="arc-ic">${s.ic}</span>
        <span class="arc-tx"><b>${s.t}</b><small>${s.d}</small><span class="arc-gs">${s.g.map(x => `<i>${x}</i>`).join('')}</span></span>
        <span class="arc-go">▶</span>
      </button>`).join('')}</div>
  </div>`);
}

export function arcadeGame(k) {
  const s = SETS()[k];
  if (!s) return arcadeHub();
  expose();
  render(`<div class="arc-play">
    <button class="bk" data-action="nav.go" data-to="games">← ${tr('গেম জোন', 'Game Zone')}</button>
    <iframe id="arc-frame" class="arc-frame" scrolling="no" title="${s.t}" src="assets/arcade/${s.file}.html?v=4"></iframe>
  </div>`);
}

/* ==========================================================
   লেসনের ধাপ ৩–৫: পুরনো Fill-in / Spelling War / 60s Storm-এর বদলে
   নতুন লেভেল-আপ গেম, শুধু ওই লেসনের শব্দ দিয়ে।
   রুট আগের মতোই (#lesson-N-fill / -spell / -storm) যাতে আনলক-লজিক না বদলায়;
   অগ্রগতি রাখা হয় p.fill / p.spell / p.storm-এ = পাস করা লেভেল (১ বিগিনার, ২ ইন্টার, ৩ অ্যাডভান্সড)।
   ========================================================== */
export const LESSON_GAMES = {
  fill:  { game: 'balloon', ic: '🎈', bn: 'বেলুন ফাটাও', en: 'Balloon Pop', sbn: 'অর্থ দেখে সঠিক বেলুন ফাটাও', sen: 'Pop the right balloon', next: 'spell' },
  spell: { game: 'bridge', ic: '🌉', bn: 'ব্রিজ পার হও', en: 'Cross the Bridge', sbn: 'প্রতিটা সঠিক উত্তরে একটা তক্তা', sen: 'Every right answer lays a plank', next: 'storm' },
  storm: { game: 'bomb', ic: '💣', bn: 'বোমা নিষ্ক্রিয় করো', en: 'Defuse the Bomb', sbn: 'সময় শেষের আগে শব্দ টাইপ করো', sen: 'Type the word before time runs out', next: 'boss' },
};

export function lessonGame(n, slot) {
  const g = LESSON_GAMES[slot], l = lessonByNo(n);
  const words = [...l.words, ...carryOverWords(n)].map(w => ({ word: w.word, pos: w.pos, bn: w.bn, en: w.en, ex: w.ex, n }));
  const nxKey = g.next === 'storm' && isNewBoss(n) ? 'boss' : g.next;   // সব লেসন: ব্রিজের পরেই বস
  const nx = LESSON_GAMES[nxKey];
  window.MT_ARCADE = {
    words,
    pool: poolWords(),
    addPoints: () => 0,   // লেসনের গেমে প্রতি উত্তরে নয় — লেভেল পাস করলে পয়েন্ট
    lesson: {
      n, game: g.game,
      back: () => go('lesson-' + n),
      next: () => go(`lesson-${n}-${nxKey}`),
      nextLabel: nx ? tr('পরের ধাপ: ', 'Next: ') + tr(nx.bn, nx.en) : '👹 ' + tr('বস ব্যাটল', 'Boss Battle'),
      onPass: lv => { const p = lessonProgress(n); if ((Number(p[slot]) || 0) < lv + 1 || p[slot] > 3) { p[slot] = lv + 1; save(); } markDayActive(); earnOnce(`L${n}.${slot}${lv}`, CONFIG.POINTS.GAME_LEVEL[lv] || 0); },
    },
  };
  render(`<div class="arc-play"><iframe id="arc-frame" class="arc-frame" scrolling="no" title="${tr(g.bn, g.en)}" src="assets/arcade/levelup.html?v=4&l=${n}"></iframe></div>`);
}
