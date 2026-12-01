/* ==========================================================
   pages/story.js — লেসনের গল্প (#lesson-N-story)
   ৫০টি লেসনের গল্প মিলে একটানা একটি কাহিনি ("saga")।
   প্রতিটি লেসন = একটি পর্ব। **word** অংশগুলো হাইলাইট হয়;
   আগের লেসনের শব্দ গল্পে আবার এলে 🧠 ঝালাই রঙে দেখায়।
   শেষে "আগের শব্দ মনে আছে?" — আগের পর্বগুলোর কয়েকটি শব্দ।
   ========================================================== */
import { esc, bnNum } from '../core/utils.js';
import { render, addPoints } from '../core/ui.js';
import { save, lessonProgress } from '../core/store.js';
import { lessonByNo, prevLesson, nextLesson, allWords, content } from '../core/data.js';
import { registerActions } from '../core/actions.js';
import { go } from '../core/router.js';
import { CONFIG } from '../config.js';
import { isEn } from '../core/lang.js';
import { carryOverWords } from './quiz.js';

let current = null;

const plain = t => String(t).replace(/\*\*(.+?)\*\*/g, '$1').replace(/\s*\([^)]*\)/g, '');
const firstSentence = t => { const s = plain(t); const m = s.match(/^.*?[।!?]/); return (m ? m[0] : s).trim(); };
const lastSentences = (t, k = 2) => plain(t).split(/(?<=[।!?])\s+/).filter(Boolean).slice(-k).join(' ');

export function storyPage(n) {
  current = n;
  const l = lessonByNo(n);
  const prev = prevLesson(n), next = nextLesson(n);
  const body = l.story.map(p => '<p>' + esc(p).replace(/\*\*(.+?)\*\*/g, (_, word) => {
    const own = l.words.find(x => x.word.toLowerCase() === word.toLowerCase());
    if (own) return `<b title="${esc(own.trigger + ' → ' + own.en)}">${word}</b>`;
    const old = allWords().find(x => x.word.toLowerCase() === word.toLowerCase());
    return old ? `<b class="recall" title="🧠 Lesson ${old._n}-এর শব্দ · ${esc(old.bn)}">${word}</b>` : `<b>${word}</b>`;
  }) + '</p>').join('');

  const recall = carryOverWords(n).filter(w => w._recall).slice(0, 4);
  const saga = content.saga;

  render(`<button class="bk" data-action="nav.go" data-to="lesson-${n}">← Lesson ${n}</button>
  ${saga ? `<div class="story-ep">📚 ${esc(saga.title)} · পর্ব ${bnNum(n)} / ${bnNum(content.lessons.length)}</div>` : ''}
  <h1 class="center">${esc(l.title)}</h1>
  ${prev ? `<div class="story-prev">⏪ <b>আগের পর্বে (${esc(prev.title)}):</b> ${esc(lastSentences(prev.story[prev.story.length - 1]))}</div>`
    : saga ? `<div class="story-prev">📖 ${esc(isEn() && saga.intro_en ? saga.intro_en : saga.intro)}</div>` : ''}
  <div class="story">${body}</div>
  ${recall.length ? `<div class="story-recall"><b>🧠 আগের পর্বের শব্দ মনে আছে?</b>
    ${recall.map(w => `<details><summary>${esc(w.word)} <span class="small">· পর্ব ${bnNum(w._n)}</span></summary>${esc(w.bn)} — <i>${esc(w.trigger)}</i></details>`).join('')}</div>` : ''}
  ${saga ? `<details class="how"><summary>👥 গল্পের চরিত্রগুলো</summary><table class="wl">${saga.cast.map(([a, b]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join('')}</table></details>` : ''}
  ${next ? `<div class="story-next">⏩ <b>পরের পর্বে:</b> ${esc(next.title)} — ${esc(firstSentence(next.story[0]))}</div>` : ''}
  <div class="ctrl"><button class="btn g" data-action="story.done">✓ গল্প পড়া শেষ — পরীক্ষায় যান</button></div>`);
}

registerActions({
  'story.done': (el, ev) => {
    const p = lessonProgress(current);
    if (!p.story) { p.story = true; save(); addPoints(CONFIG.POINTS.STORY, ev); }
    go(`lesson-${current}-exam`);
  }
});
