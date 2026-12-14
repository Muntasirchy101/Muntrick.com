/* ==========================================================
   pages/examples.js — 🌍 বাস্তব জীবনে শব্দ (#lesson-N-examples)
   ----------------------------------------------------------
   লেসনের প্রতিটা শব্দ একটা করে স্লাইডে, প্রতিটায় ১০টা বাস্তব জীবনের উদাহরণ
   (ইংরেজি + বাংলা)। আঙুলে সোয়াইপ / ← → বাটন / কীবোর্ডের তীর দিয়ে
   আগের-পরের শব্দে যাওয়া যায়। 🔊 চাপলে বাক্যটা শোনা যায়।
   "বাংলা লুকাও" চালু করলে নিজে আগে অর্থ ভেবে তারপর ট্যাপ করে দেখা যায়।
   উদাহরণগুলো data/examples.json-এ: { "word": [[en, bn], … ১০টা] }
   যে শব্দের উদাহরণ এখনো লেখা হয়নি, সেখানে লেসনের নিজের উদাহরণ দেখায়।
   ========================================================== */
import { earnOnce } from '../core/points.js';
import { esc, bnNum } from '../core/utils.js';
import { render } from '../core/ui.js';
import { lessonByNo } from '../core/data.js';
import { speakText } from '../core/voice.js';
import { registerActions } from '../core/actions.js';
import { picture } from '../core/images.js';
import { tr } from '../core/lang.js';
import { lessonProgress, save } from '../core/store.js';
import { addPoints } from '../core/ui.js';
import { CONFIG } from '../config.js';

/** শেষ শব্দ পর্যন্ত দেখা হলে উদাহরণ-ধাপ সম্পন্ন — এরপর গেম খোলে */
function markSeen(ev) {
  const p = lessonProgress(cur.n);
  if (!p.examples) { p.examples = true; save(); }
  earnOnce(`L${cur.n}.examples`, CONFIG.POINTS.EXAMPLES, ev);
}

let EX = null;          // examples.json (একবারই লোড হয়)
let cur = null;         // { n, words, i, hideBn }

async function loadExamples() {
  if (EX) return EX;
  try {
    const r = await fetch('data/examples.json?v=2');
    EX = r.ok ? await r.json() : {};
  } catch { EX = {}; }
  return EX;
}

/** লেসনে কতগুলো শব্দের পুরো ১০টা উদাহরণ আছে (লেসন পেজের কার্ডের জন্য) */
export async function exampleCount(n) {
  const ex = await loadExamples();
  const l = lessonByNo(n);
  return l ? l.words.filter(w => (ex[w.word] || []).length).length : 0;
}

/** বাক্যে শব্দটা (যেকোনো রূপে: erode/erodes/eroded) হাইলাইট */
function mark(sentence, word) {
  const stem = word.toLowerCase().replace(/(e|y|s)$/, '').slice(0, Math.max(4, word.length - 3));
  const safe = esc(sentence);
  const re = new RegExp(`\\b(${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[a-z]*)`, 'gi');
  return safe.replace(re, '<mark>$1</mark>');
}

function slide(w, k) {
  const list = (EX[w.word] || []);
  const items = list.length ? list : [[w.ex, w.ex_bn]].filter(x => x[0]);
  return `<section class="exs-slide" data-k="${k}" aria-label="${esc(w.word)}">
    <div class="exs-card">
      <div class="exs-head">
        ${w.img ? `<div class="exs-pic">${picture(w)}</div>` : `<div class="exs-pic emo">${esc(w.pic || '📘')}</div>`}
        <div class="exs-w">
          <div class="exs-word"><b>${esc(w.word)}</b><button class="exs-say" data-action="exs.say" data-t="${esc(w.word)}" aria-label="শুনুন">🔊</button></div>
          <div class="exs-pos">${esc(w.pos || '')}</div>
          <div class="exs-bn">${esc(w.bn)}</div>
          ${w.phrase ? `<div class="exs-ph">${esc(w.phrase)} — ${esc(w.phrase_bn || '')}</div>` : ''}
        </div>
      </div>
      <button class="exs-open" data-action="exs.open" aria-expanded="false">
        <span>📖 ${list.length ? tr(`${bnNum(items.length)}টি বাস্তব উদাহরণ দেখো`, `See ${items.length} real examples`) : tr('উদাহরণ দেখো', 'See example')}</span>
        <em class="exs-close-t">${tr('বন্ধ করো', 'Close')}</em><i class="exs-chev">▾</i>
      </button>
      <div class="exs-fold"><div class="exs-fold-in">
      <ol class="exs-list">${items.map((e, j) => `
        <li class="exs-it" data-action="exs.reveal">
          <span class="exs-no">${bnNum(j + 1)}</span>
          <div class="exs-tx"><p class="en">${mark(e[0], w.word)}</p><p class="bn">${esc(e[1] || '')}</p></div>
          <button class="exs-say sm" data-action="exs.say" data-t="${esc(e[0])}" aria-label="শুনুন">🔊</button>
        </li>`).join('')}</ol>
      ${list.length ? '' : `<p class="exs-soon">✍️ ${tr('এই শব্দের ১০টা উদাহরণ শিগগিরই আসছে।', '10 examples for this word are coming soon.')}</p>`}
      </div></div>
    </div>
  </section>`;
}

export async function examplesPage(n) {
  const l = lessonByNo(n);
  render(`<div class="exs"><p class="center small">${tr('লোড হচ্ছে…', 'Loading…')}</p></div>`);
  await loadExamples();
  cur = { n, words: l.words, i: 0, hideBn: cur?.n === n ? cur.hideBn : false };
  const N = l.words.length;
  render(`<div class="exs ${cur.hideBn ? 'hide-bn' : ''}" id="exs">
    <div class="exs-top">
      <button class="bk" data-action="nav.go" data-to="lesson-${n}">← Lesson ${bnNum(n)}</button>
      <button class="exs-tg" data-action="exs.toggle" id="exs-tg">${cur.hideBn ? '👁 বাংলা দেখাও' : '🙈 বাংলা লুকাও'}</button>
    </div>
    <h1 class="exs-h">🌍 ${tr('বাস্তব জীবনে শব্দ', 'Words in real life')}</h1>
    <p class="exs-sub">${tr(`প্রতিটা শব্দে ১০টা বাস্তব উদাহরণ — 📖 বাটনে চাপ দিয়ে খোলো, সোয়াইপ করে পরের শব্দে যাও`, 'Each word in 10 real-life examples — swipe for the next word')}</p>
    <div class="exs-dots" id="exs-dots">${l.words.map((w, k) => `<button data-action="exs.go" data-k="${k}" class="${k ? '' : 'on'}" aria-label="${esc(w.word)}"></button>`).join('')}</div>
    <div class="exs-track" id="exs-track">${l.words.map(slide).join('')}</div>
    <nav class="exs-nav">
      <button class="exs-arrow" data-action="exs.prev" id="exs-prev" aria-label="আগের">←</button>
      <span class="exs-pos-n" id="exs-n">${bnNum(1)} / ${bnNum(N)} · <b>${esc(l.words[0].word)}</b></span>
      <button class="exs-arrow p" data-action="exs.next" id="exs-next" aria-label="পরের">→</button>
    </nav>
  </div>`);
  const track = document.getElementById('exs-track');
  // সোয়াইপ/স্ক্রল শেষে কোন স্লাইডে আছি তা ধরা
  let t = null;
  track.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(sync, 60); }, { passive: true });
  sync();
}

function sync() {
  const track = document.getElementById('exs-track');
  if (!track || !cur) return;
  const i = Math.round(track.scrollLeft / track.clientWidth);
  cur.i = Math.max(0, Math.min(cur.words.length - 1, i));
  const N = cur.words.length;
  document.querySelectorAll('#exs-dots button').forEach((b, k) => b.classList.toggle('on', k === cur.i));
  const nEl = document.getElementById('exs-n');
  if (nEl) nEl.innerHTML = `${bnNum(cur.i + 1)} / ${bnNum(N)} · <b>${esc(cur.words[cur.i].word)}</b>`;
  const prev = document.getElementById('exs-prev'), next = document.getElementById('exs-next');
  if (prev) prev.disabled = cur.i === 0;
  if (next) {
    const last = cur.i === N - 1;
    if (last) markSeen();
    next.textContent = last ? '✓' : '→';
    next.dataset.action = last ? 'exs.done' : 'exs.next';
  }
}

function goTo(i) {
  const track = document.getElementById('exs-track');
  if (!track) return;
  track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
  // উপরে, কার্ডের শুরুতে
  const top = track.getBoundingClientRect().top + scrollY - 120;
  if (scrollY > top) scrollTo({ top, behavior: 'smooth' });
}

// ডেস্কটপে ← → কীবোর্ড
addEventListener('keydown', e => {
  if (!document.getElementById('exs-track') || /input|textarea/i.test(e.target.tagName)) return;
  if (e.key === 'ArrowRight') goTo(Math.min(cur.words.length - 1, cur.i + 1));
  if (e.key === 'ArrowLeft') goTo(Math.max(0, cur.i - 1));
});

registerActions({
  'exs.next': () => goTo(Math.min(cur.words.length - 1, cur.i + 1)),
  'exs.prev': () => goTo(Math.max(0, cur.i - 1)),
  'exs.go': el => goTo(Number(el.dataset.k)),
  'exs.done': (el, ev) => { markSeen(ev); location.hash = '#lesson-' + cur.n + '-fill'; },
  'exs.say': (el, ev) => { ev?.stopPropagation?.(); speakText(el.dataset.t); },
  'exs.toggle': () => {
    cur.hideBn = !cur.hideBn;
    document.getElementById('exs')?.classList.toggle('hide-bn', cur.hideBn);
    document.querySelectorAll('.exs-it.show').forEach(x => x.classList.remove('show'));
    const tg = document.getElementById('exs-tg');
    if (tg) tg.textContent = cur.hideBn ? '👁 বাংলা দেখাও' : '🙈 বাংলা লুকাও';
  },
  'exs.open': el => {
    const card = el.closest('.exs-card');
    const open = !card.classList.contains('open');
    card.classList.toggle('open', open);
    el.setAttribute('aria-expanded', String(open));
  },
  'exs.reveal': el => { if (cur.hideBn) el.classList.toggle('show'); },
});
