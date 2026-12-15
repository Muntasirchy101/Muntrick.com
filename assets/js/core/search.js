/* ==========================================================
   core/search.js — স্মার্ট শব্দ খোঁজা (হোম পেজে, বিগিনারের ওপরে)
   ----------------------------------------------------------
   • ইংরেজি শব্দ, বাংলা অর্থ, ইংরেজি সংজ্ঞা, keyword — সবকিছুতে খোঁজে
   • বানান ভুল হলেও কাছের শব্দ দেখায় (typo tolerance)
   • ↑ ↓ দিয়ে বাছাই, Enter দিয়ে খোলা, Esc দিয়ে বন্ধ, "/" চাপলে সার্চে ফোকাস
   • বেছে নিলে শব্দটা ফ্ল্যাশকার্ড আকারে খোলে (ট্যাপ করলে উল্টায়)
   • সাম্প্রতিক খোঁজা আর 🎲 এলোমেলো শব্দ
   ========================================================== */
import { esc, bnNum, memoryLinkHtml } from './utils.js';
import { allWords } from './data.js';
import { picture } from './images.js';
import { registerActions } from './actions.js';
import { isLessonOpen } from './access.js';
import { lessonProgress } from './store.js';
import { sayWord } from './voice.js';
import { go } from './router.js';
import { synAntHtml } from './synant.js';

const RECENT_KEY = 'muntrick.search.recent';
let words = [];
let results = [];
let active = -1;

const norm = s => String(s || '').toLowerCase().normalize('NFC').trim();
const recent = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch { return []; } };
function pushRecent(word) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify([word, ...recent().filter(x => x !== word)].slice(0, 6))); } catch { /* ignore */ }
}

/** ছোট শব্দে ১টা, বড় শব্দে ২টা বানান ভুল মাফ */
function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

function score(w, q) {
  const word = norm(w.word);
  if (word === q) return 1000;
  if (word.startsWith(q)) return 900 - word.length;
  if (word.includes(q)) return 700 - word.length;
  const bn = norm(w.bn);
  if (bn.split(/[,;]\s*/).some(x => x === q)) return 650;
  if (bn.includes(q)) return 600;
  if (q.length >= 3 && norm(w.trigger).includes(q)) return 450;
  if (q.length >= 3 && norm(w.en).includes(q)) return 400;
  if (/^[a-z]+$/.test(q) && q.length >= 4) {
    const max = q.length >= 7 ? 2 : 1;
    const d = lev(q, word.slice(0, Math.max(q.length, word.length)), max);
    if (d <= max) return 300 - d * 50;
    const d2 = lev(q, word.slice(0, q.length), max);
    if (d2 <= max) return 200 - d2 * 50;
  }
  return 0;
}

function search(q) {
  q = norm(q);
  if (!q) return [];
  if (!words.length) words = allWords();
  return words.map(w => [score(w, q), w]).filter(x => x[0] > 0)
    .sort((a, b) => b[0] - a[0] || a[1]._n - b[1]._n).slice(0, 8).map(x => x[1]);
}

/** মিলে যাওয়া অংশটা হাইলাইট */
function hl(text, q) {
  const t = String(text || ''), i = norm(t).indexOf(norm(q));
  if (!q || i < 0) return esc(t);
  return esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>' + esc(t.slice(i + q.length));
}

const status = w => lessonProgress(w._n).passed ? '<span class="ss-tag ok">✓ শেখা</span>'
  : isLessonOpen(w._n) ? '' : '<span class="ss-tag lock">🔒</span>';

/** হোম পেজের সার্চ বক্স */
export function searchBox() {
  words = allWords();
  const rec = recent();
  return `<section class="ss" id="ss">
    <div class="ss-bar">
      <span class="ss-ic" aria-hidden="true">🔍</span>
      <input id="ss-q" type="search" autocomplete="off" spellcheck="false" enterkeyhint="search"
        placeholder="যেকোনো শব্দ খুঁজুন — ইংরেজি বা বাংলা অর্থ লিখে…" aria-label="শব্দ খুঁজুন">
      <kbd class="ss-kbd" title="সার্চে যেতে / চাপুন">/</kbd>
      <button class="ss-rand" data-action="ss.random" title="এলোমেলো একটা শব্দ">🎲</button>
    </div>
    <div class="ss-meta">
      <span>📚 ${bnNum(words.length)}টি শব্দের মধ্যে খুঁজুন · বানান ভুল হলেও পাবেন</span>
      ${rec.length ? `<span class="ss-rec">🕘 ${rec.map(r => `<button class="ss-chip" data-action="ss.pick" data-w="${esc(r)}">${esc(r)}</button>`).join('')}</span>` : ''}
    </div>
    <div class="ss-list" id="ss-list" role="listbox" hidden></div>
  </section>`;
}

function drawList(q) {
  const box = document.getElementById('ss-list');
  if (!box) return;
  results = search(q);
  active = results.length ? 0 : -1;
  if (!norm(q)) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  box.innerHTML = results.length ? results.map((w, i) => `
    <button class="ss-item${i === active ? ' on' : ''}" role="option" data-action="ss.pick" data-w="${esc(w.word)}" data-i="${i}">
      <span class="ss-thumb">${w.img ? picture(w) : `<i class="ss-emo">${esc(w.pic || '📘')}</i>`}</span>
      <span class="ss-tx"><b>${hl(w.word, q)}</b> <i>${esc(w.pos || '')}</i><small>${hl(w.bn, q)}</small></span>
      <span class="ss-les">Lesson ${bnNum(w._n)} ${status(w)}</span>
    </button>`).join('')
    : `<div class="ss-empty">😕 "${esc(q)}" পাওয়া যায়নি — অন্য বানানে বা বাংলা অর্থ লিখে দেখুন</div>`;
}

function markActive() {
  document.querySelectorAll('#ss-list .ss-item').forEach((el, i) => el.classList.toggle('on', i === active));
  const on = document.querySelector('#ss-list .ss-item.on');
  if (on) on.scrollIntoView({ block: 'nearest' });
}

/** শব্দটা ফ্ল্যাশকার্ড আকারে (মোডাল) */
export function openWordCard(word) {
  const w = (words.length ? words : allWords()).find(x => x.word === word);
  if (!w) return;
  pushRecent(w.word);
  closeCard();
  const open = isLessonOpen(w._n);
  const el = document.createElement('div');
  el.className = 'ssm';
  el.id = 'ssm';
  el.innerHTML = `<div class="ssm-back" data-action="ss.close"></div>
    <div class="ssm-wrap" role="dialog" aria-label="${esc(w.word)}">
      <button class="ssm-x" data-action="ss.close" aria-label="বন্ধ">✕</button>
      <div class="ssm-card" data-action="ss.flip">
        <div class="ssm-face ssm-front">
          <div class="ssm-pic">${w.img ? picture(w) : `<i class="ssm-emo">${esc(w.pic || '📘')}</i>`}</div>
          <h2>${esc(w.word)}</h2>
          <p class="ssm-pos">${esc(w.pos || '')}</p>
          <button class="ssm-say" data-action="ss.say" data-stop data-w="${esc(w.word)}">🔊 উচ্চারণ শুনুন</button>
          <p class="ssm-tip">👆 কার্ডে ট্যাপ করে অর্থ দেখুন</p>
        </div>
        <div class="ssm-face ssm-backf">
          <div class="ssm-bn">${esc(w.bn)}</div>
          <p class="ssm-en">${esc(w.en || '')}</p>
          ${w.trigger ? `<div class="ssm-kw"><span>🔑 Keyword</span> <b>${esc(w.trigger)}</b> <em>= ${esc(w.kbn || '')}</em></div>` : ''}
          ${w.link ? `<div class="ssm-link"><span>🧠 Memory link</span><div>${memoryLinkHtml(w.link)}</div><small>${esc(w.link_bn || '')}</small></div>` : ''}
          ${synAntHtml(w, { compact: true })}
          ${w.ex ? `<div class="ssm-ex"><span>💬 উদাহরণ</span><div>${esc(w.ex)}</div><small>${esc(w.ex_bn || '')}</small></div>` : ''}
        </div>
      </div>
      <div class="ssm-foot">
        <span>Lesson ${bnNum(w._n)} ${status(w)}</span>
        ${open ? `<button class="btn sm" data-action="ss.lesson" data-n="${w._n}">লেসনে যান →</button>` : '<span class="ssm-lock">আগের লেসনগুলো শেষ করলে খুলবে</span>'}
      </div>
    </div>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));
}

function closeCard() {
  const el = document.getElementById('ssm');
  if (el) el.remove();
}

registerActions({
  'ss.pick': el => { const q = document.getElementById('ss-q'); if (q) q.blur(); openWordCard(el.dataset.w); },
  'ss.random': () => { const all = words.length ? words : allWords(); openWordCard(all[Math.floor(Math.random() * all.length)].word); },
  'ss.flip': el => el.classList.toggle('flipped'),
  'ss.say': el => sayWord(el.dataset.w),
  'ss.close': () => closeCard(),
  'ss.lesson': el => { closeCard(); go('lesson-' + el.dataset.n); },
});

// টাইপ, কীবোর্ড আর "/" শর্টকাট — একবারই বাঁধা (পেজ বদলালেও কাজ করে)
document.addEventListener('input', e => { if (e.target.id === 'ss-q') drawList(e.target.value); });
document.addEventListener('focusin', e => { if (e.target.id === 'ss-q' && e.target.value) drawList(e.target.value); });
document.addEventListener('keydown', e => {
  if (document.getElementById('ssm') && e.key === 'Escape') { closeCard(); return; }
  const q = document.getElementById('ss-q');
  if (!q) return;
  if (e.key === '/' && document.activeElement !== q && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) {
    e.preventDefault(); q.focus(); q.scrollIntoView({ block: 'center', behavior: 'smooth' }); return;
  }
  if (e.target !== q) return;
  if (e.key === 'ArrowDown' && results.length) { e.preventDefault(); active = (active + 1) % results.length; markActive(); }
  else if (e.key === 'ArrowUp' && results.length) { e.preventDefault(); active = (active - 1 + results.length) % results.length; markActive(); }
  else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); q.blur(); openWordCard(results[active].word); }
  else if (e.key === 'Escape') { q.value = ''; drawList(''); q.blur(); }
});
document.addEventListener('click', e => {
  if (!e.target.closest('#ss')) { const b = document.getElementById('ss-list'); if (b) b.hidden = true; }
});
