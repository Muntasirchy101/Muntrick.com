/* ==========================================================
   pages/match.js — শব্দ ও অর্থ মেলানো (#lesson-N-match)
   বামে শব্দ, ডানে অর্থ (বাংলা/English)। প্রথম চেষ্টায় সঠিক হলে পয়েন্ট।
   স্কোর = এই লেসনের যতগুলো শব্দ প্রথম চেষ্টায় মিলেছে।
   ========================================================== */
import { esc, shuffle } from '../core/utils.js';
import { render, addPoints, confetti, scoreRing } from '../core/ui.js';
import { save, lessonProgress, markWrong } from '../core/store.js';
import { lessonByNo } from '../core/data.js';
import { carryOverWords } from './quiz.js';
import { registerActions } from '../core/actions.js';
import { CONFIG } from '../config.js';

let game = {};

export function startMatch(n, lang = game.lang || 'bn') {
  const l = lessonByNo(n);
  const list = [...l.words, ...carryOverWords(n).slice(0, CONFIG.MATCH_CARRY_MAX)];
  game = { n, lang, words: shuffle(list), meanings: shuffle(list), selected: null, matched: {}, missed: {} };
  draw();
}

function draw() {
  if (Object.keys(game.matched).length === game.words.length) return finished();
  render(`<button class="bk" data-action="nav.go" data-to="lesson-${game.n}">← Lesson ${game.n}</button>
  <h1 class="center">Match Words with Meanings</h1>
  <div class="tog">
    <button class="btn ${game.lang === 'bn' ? 'p' : ''}" data-action="match.lang" data-lang="bn">বাংলা অর্থ</button>
    <button class="btn ${game.lang === 'en' ? 'p' : ''}" data-action="match.lang" data-lang="en">English meaning</button>
  </div>
  <p class="cnt">বাম পাশের শব্দে ক্লিক করুন, তারপর ডান পাশের সঠিক অর্থে। প্রথম চেষ্টায় সঠিক হলে +${CONFIG.POINTS.MATCH_FIRST_TRY} ⭐</p>
  <div class="mgrid">
    <div>${game.words.map((w, i) => `<div class="mi word ${game.matched[w.word] ? 'ok' : ''} ${game.selected === w.word ? 'sel' : ''}"
        data-action="match.word" data-i="${i}">${esc(w.word)}${w._carry || w._recall ? '<span class="cy">🔁</span>' : ''}</div>`).join('')}</div>
    <div>${game.meanings.map((w, i) => `<div class="mi ${game.matched[w.word] ? 'ok' : ''}"
        data-action="match.meaning" data-i="${i}">${esc(game.lang === 'bn' ? w.bn : w.en)}</div>`).join('')}</div>
  </div>`);
}

function finished() {
  const l = lessonByNo(game.n);
  const score = l.words.filter(w => !game.missed[w.word]).length;
  const p = lessonProgress(game.n);
  if (score > p.match) { p.match = score; save(); }
  if (score === l.words.length) confetti();
  render(`<button class="bk" data-action="nav.go" data-to="lesson-${game.n}">← Lesson ${game.n}</button>
  <div class="done">${scoreRing(score / l.words.length * 100, 'প্রথম চেষ্টায় সঠিক')}
    <h2>${score} / ${l.words.length}</h2>
    <p>${score === l.words.length ? 'অসাধারণ! 🌟' : 'ভুল শব্দগুলো রিভিশনে যোগ হয়েছে।'}</p>
    <div class="ctrl">
      <button class="btn" data-action="match.restart">আবার খেলুন</button>
      <button class="btn p" data-action="nav.go" data-to="lesson-${game.n}-sentence">পরের ধাপ: বাক্যে ব্যবহার →</button>
    </div></div>`);
}

registerActions({
  'match.lang': el => startMatch(game.n, el.dataset.lang),
  'match.restart': () => startMatch(game.n),
  'match.word': el => {
    const w = game.words[el.dataset.i].word;
    if (game.matched[w]) return;
    game.selected = w;
    draw();
  },
  'match.meaning': (el, ev) => {
    const w = game.meanings[el.dataset.i].word;
    if (!game.selected || game.matched[w]) return;
    if (w === game.selected) {
      game.matched[w] = true;
      if (!game.missed[w]) addPoints(CONFIG.POINTS.MATCH_FIRST_TRY, ev); else markWrong(w);
      game.selected = null;
      setTimeout(draw, 150);
    } else {
      game.missed[game.selected] = true;
      el.classList.add('bad');
      setTimeout(() => el.classList.remove('bad'), 400);
    }
  }
});
