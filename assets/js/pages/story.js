/* ==========================================================
   pages/story.js — লেসনের গল্প (#lesson-N-story)
   ৮০টি লেসনের গল্প মিলে একটানা একটি কাহিনি ("saga")।
   প্রতিটি লেসন = একটি পর্ব। **word** অংশগুলো হাইলাইট হয়;
   আগের লেসনের শব্দ গল্পে আবার এলে 🧠 ঝালাই রঙে দেখায়।
   শেষে "আগের শব্দ মনে আছে?" — আগের পর্বগুলোর কয়েকটি শব্দ।
   ========================================================== */
import { earnOnce } from '../core/points.js';
import { esc, bnNum } from '../core/utils.js';
import { render, addPoints } from '../core/ui.js';
import { save, lessonProgress } from '../core/store.js';
import { lessonByNo, prevLesson, nextLesson, allWords, content } from '../core/data.js';
import { registerActions } from '../core/actions.js';
import { go } from '../core/router.js';
import { CONFIG } from '../config.js';
import { isEn, tr } from '../core/lang.js';
import { generateStory, savedStories, deleteStory } from '../core/storygen.js';
import { toast } from '../core/utils.js';
import { carryOverWords } from './quiz.js';

let current = null;

/** **word** অংশ হাইলাইট: এই লেসনের শব্দ = হলুদ, আগের লেসনের = 🧠 ঝালাই রং */
function storyHtml(l, paras) {
  return paras.map(p => '<p>' + esc(p).replace(/\*\*(.+?)\*\*/g, (_, word) => {
    const key = word.toLowerCase();
    const own = l.words.find(x => x.word.toLowerCase() === key) || l.words.find(x => key.startsWith(x.word.toLowerCase().slice(0, Math.max(4, x.word.length - 3))));
    if (own) return `<b title="${esc(own.trigger + ' → ' + own.en)}">${word}</b>`;
    const old = allWords().find(x => x.word.toLowerCase() === key);
    return old ? `<b class="recall" title="🧠 Lesson ${old._n}-এর শব্দ · ${esc(old.bn)}">${word}</b>` : `<b>${word}</b>`;
  }) + '</p>').join('');
}

let genBusy = false, genAbort = null, genShown = null;

function genSection(l) {
  const list = savedStories(l.n);
  return `<section class="gen" id="gen">
    <div class="gen-h">
      <span class="gen-kick">${tr('বারবার পড়ুন, নতুন করে', 'Read again — in a new way')}</span>
      <h2>✨ ${tr('একই ১০টি শব্দ, নতুন গল্প', 'Same 10 words, a brand-new story')}</h2>
      <p>${tr('প্রতিবার বোতাম চাপলে এই লেসনের ১০টি শব্দ দিয়ে নতুন পরিবেশে, নতুন চরিত্রে একটা বাস্তবধর্মী গল্প তৈরি হবে। একই শব্দ ভিন্ন ভিন্ন গল্পে দেখলে মাথায় গেঁথে যায় — আর একঘেয়েমিও আসে না।', 'Each tap creates a realistic story with this lesson\'s 10 words — new place, new characters. Seeing the same words in different stories makes them stick, and it never gets boring.')}</p>
      <button class="btn p gen-btn" data-action="story.gen">${list.length ? '🔄 ' + tr('আরেকটা নতুন গল্প', 'Another new story') : '✨ ' + tr('নতুন গল্প বানাও', 'Generate a new story')}</button>
      <small class="gen-src" id="gen-src"></small>
    </div>
    <div id="gen-out"></div>
    ${list.length ? `<div class="gen-list"><b>${tr('আপনার বানানো গল্প', 'Your stories')} (${bnNum(list.length)})</b>
      ${list.map((st, i) => `<button class="gen-chip${genShown === st.id ? ' on' : ''}" data-action="story.show" data-id="${esc(st.id)}">${bnNum(list.length - i)}. ${esc(st.title)}</button>`).join('')}</div>` : ''}
  </section>`;
}

function showGen(l, st) {
  genShown = st.id;
  const out = document.getElementById('gen-out');
  if (!out) return;
  const src = st.src === 'offline' ? tr('অনুশীলন গল্প (অফলাইন)', 'Practice story (offline)') : tr('MunTrick AI গল্প', 'MunTrick AI story');
  out.innerHTML = `<article class="gen-story">
    <div class="gen-meta"><span>${src}</span> · ${esc(st.theme || '')}</div>
    <h3>${esc(st.title)}</h3>
    <div class="story">${storyHtml(l, st.paras)}</div>
    <div class="gen-words">${l.words.map(w => `<span><b>${esc(w.word)}</b> ${esc(String(w.bn).split(/[,;]/)[0])}</span>`).join('')}</div>
    <div class="ctrl"><button class="btn" data-action="story.del" data-id="${esc(st.id)}">🗑 ${tr('মুছে ফেলুন', 'Delete')}</button></div>
  </article>`;
  document.querySelectorAll('.gen-chip').forEach(b => b.classList.toggle('on', b.dataset.id === st.id));
}

/** গল্পটা লাইন ধরে ধরে "লেখা হচ্ছে" ভঙ্গিতে দেখায় (~২–৩ সেকেন্ড) */
async function typeOut(l, st) {
  const live = document.getElementById('gen-live');
  if (!live || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const full = st.paras.map(String);
  const total = full.join('').length;
  const steps = 40, wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 1; i <= steps; i++) {
    let left = Math.round(total * i / steps);
    const parts = [];
    for (const p of full) { if (left <= 0) break; parts.push(p.slice(0, left)); left -= p.length; }
    // অর্ধেক কাটা **শব্দ** যেন ভাঙা না দেখায়
    live.innerHTML = storyHtml(l, parts.map(p => (p.split('**').length % 2 === 0 ? p.slice(0, p.lastIndexOf('**')) : p)));
    await wait(55);
  }
}

const plain = t => String(t).replace(/\*\*(.+?)\*\*/g, '$1').replace(/\s*\([^)]*\)/g, '');
const firstSentence = t => { const s = plain(t); const m = s.match(/^.*?[।!?]/); return (m ? m[0] : s).trim(); };
const lastSentences = (t, k = 2) => plain(t).split(/(?<=[।!?])\s+/).filter(Boolean).slice(-k).join(' ');

export function storyPage(n) {
  current = n;
  const l = lessonByNo(n);
  const prev = prevLesson(n), next = nextLesson(n);
  const body = storyHtml(l, l.story);
  const recall = carryOverWords(n).filter(w => w._recall).slice(0, 4);
  const saga = content.saga;

  render(`<button class="bk" data-action="nav.go" data-to="lesson-${n}">← Lesson ${n}</button>
  ${saga ? `<div class="story-ep">📚 ${esc(saga.title)} · পর্ব ${bnNum(n)} / ${bnNum(content.lessons.length)}</div>` : ''}
  <h1 class="center">${esc(l.title)}</h1>
  ${prev ? `<div class="story-prev">⏪ <b>আগের পর্বে (${esc(prev.title)}):</b> ${esc(lastSentences(prev.story[prev.story.length - 1]))}</div>`
    : saga ? `<div class="story-prev">📖 ${esc(isEn() && saga.intro_en ? saga.intro_en : saga.intro)}</div>` : ''}
  <div class="story">${body}</div>
  ${genSection(l)}
  ${recall.length ? `<div class="story-recall"><b>🧠 আগের পর্বের শব্দ মনে আছে?</b>
    ${recall.map(w => `<details><summary>${esc(w.word)} <span class="small">· পর্ব ${bnNum(w._n)}</span></summary>${esc(w.bn)} — <i>${esc(w.trigger)}</i></details>`).join('')}</div>` : ''}
  ${saga ? `<details class="how"><summary>👥 গল্পের চরিত্রগুলো</summary><table class="wl">${saga.cast.map(([a, b]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join('')}</table></details>` : ''}
  ${next ? `<div class="story-next">⏩ <b>পরের পর্বে:</b> ${esc(next.title)} — ${esc(firstSentence(next.story[0]))}</div>` : ''}
  <div class="ctrl"><button class="btn g" data-action="story.done">✓ গল্প পড়া শেষ — গল্পের খালি ঘর খেলুন 📖</button></div>`);
}

registerActions({
  'story.gen': async () => {
    if (genBusy) return;
    const l = lessonByNo(current);
    const btn = document.querySelector('.gen-btn');
    const out = document.getElementById('gen-out');
    genBusy = true;
    if (btn) { btn.disabled = true; btn.textContent = '✍️ ' + tr('গল্প লেখা হচ্ছে…', 'Writing your story…'); }
    if (out) out.innerHTML = `<article class="gen-story gen-wait"><div class="gen-dots"><i></i><i></i><i></i></div><div class="story" id="gen-live"></div></article>`;
    genAbort = new AbortController();
    try {
      const st = await generateStory(l, {
        signal: genAbort.signal,
        onText: text => {
          const live = document.getElementById('gen-live');
          if (!live) return;
          const m = String(text).match(/"paragraphs"\s*:\s*\[([\s\S]*)/);
          if (!m) return;
          const parts = m[1].split(/"\s*,\s*"/).map(x => x.replace(/^\s*"|"\s*\]?\s*\}?\s*$/g, '').replace(/\\"/g, '"'));
          live.innerHTML = storyHtml(l, parts);
        }
      });
      if (current !== l.n) return;
      await typeOut(l, st);   // লাইভ লেখা না এলে, লেখা হচ্ছে এমনভাবে দেখাই
      if (current !== l.n) return;
      storyPage(l.n);
      showGen(l, st);
      document.getElementById('gen')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) {
      console.error(e);
      toast(tr('গল্প বানানো গেল না — আবার চেষ্টা করুন', 'Could not create a story — please try again'));
      if (btn) { btn.disabled = false; btn.textContent = '✨ ' + tr('নতুন গল্প বানাও', 'Generate a new story'); }
      if (out) out.innerHTML = '';
    } finally { genBusy = false; }
  },
  'story.show': el => {
    const l = lessonByNo(current);
    const st = savedStories(current).find(x => x.id === el.dataset.id);
    if (st) showGen(l, st);
  },
  'story.del': el => {
    deleteStory(current, el.dataset.id);
    genShown = null;
    storyPage(current);
    document.getElementById('gen')?.scrollIntoView({ block: 'start' });
  },
  'story.done': (el, ev) => {
    const p = lessonProgress(current);
    if (!p.story) { p.story = true; save(); } earnOnce(`L${current}.story`, CONFIG.POINTS.STORY, ev);
    go(`lesson-${current}-examples`);
  }
});
