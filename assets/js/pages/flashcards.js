/* ==========================================================
   pages/flashcards.js — ফ্লাশকার্ড (#lesson-N-flash, #review-cards)
   সামনে: ছবি, শব্দ, IPA, 🇬🇧/🇺🇸 উচ্চারণ
   পেছনে: বাংলা/ইংরেজি অর্থ, Keyword, Memory Link, Phrase, Example
   ========================================================== */
import { synAntHtml } from '../core/synant.js';
import { esc, toast, memoryLinkHtml, $ } from '../core/utils.js';
import { render, addPoints } from '../core/ui.js';
import { state, save, lessonProgress, markWrong } from '../core/store.js';
import { lookupPronunciation } from '../core/voice.js';
import { registerActions } from '../core/actions.js';
import { CONFIG } from '../config.js';
import { earnOnce } from '../core/points.js';
import { artSvg } from '../core/art.js';
import { picture, preloadWords } from '../core/images.js';
import { videoButton } from '../core/video.js';

let deck = { list: [], i: 0, back: 'home', title: '', lessonNo: null, nextTo: '', nextLabel: '' };

/** Start a deck. lessonNo is set for lesson decks (marks the step complete at the end). */
export function startFlashcards(list, { back, title, lessonNo = null, nextTo = '', nextLabel = '' }) {
  if (!list.length) {
    render(`<button class="bk" data-action="nav.go" data-to="${back}">← ফিরে যান</button>
      <div class="done"><div class="emoji-xl">🎉</div><h2>রিভিশনে কোনো শব্দ নেই!</h2></div>`);
    return;
  }
  deck = { list, i: 0, back, title, lessonNo, nextTo, nextLabel };
  preloadWords(list);   // whole deck downloads in the background right away
  draw();
}

function draw() {
  const w = deck.list[deck.i];
  if (!w) return finished();
  const pic = `p${deck.i % 6}`;
  const word = esc(w.word);

  render(`<button class="bk" data-action="nav.go" data-to="${deck.back}">← ফিরে যান</button>
  <h1 class="center">${esc(deck.title)}</h1>
  <div class="fcwrap">
    <div class="cnt">${deck.i + 1} / ${deck.list.length}</div>
    <div class="bar progress"><i style="width:${(deck.i + 1) / deck.list.length * 100}%"></i></div>
    <div class="fc" data-action="flash.flip"><div class="fci">

      <div class="face front">
        ${w._carry ? '<div class="carry">🔁 আগের ভুল শব্দ</div>' : w._recall ? `<div class="carry recall">🧠 ঝালাই · Lesson ${w._n}-এর শব্দ</div>` : ''}
        ${w.img ? `<figure class="fimg">${picture(w)}${w.credit ? `<figcaption>${esc(w.credit)}</figcaption>` : ''}</figure>`
          : w.art ? `<div class="fart">${artSvg(w.art, w.word)}</div>` : `<div class="fpic ${pic}">${esc(w.pic || '📘')}</div>`}
        <div class="w">${word}</div>
        <div class="pos">${esc(w.pos)}</div>
        <div id="ipa"></div>
        <div class="kwh" id="kw-hint"></div>
        <div class="voices">
          <button class="vb" data-action="voice.say" data-word="${word}" data-accent="uk">🇬🇧 British 🔊</button>
          <button class="vb" data-action="voice.say" data-word="${word}" data-accent="us">🇺🇸 American 🔊</button>
        </div>
        <div class="hint">কার্ডে ট্যাপ করে অর্থ দেখুন</div>
      </div>

      <div class="face back">
        ${w.art || w.img ? '' : `<div class="bpic ${pic}">${esc(w.pic || '📘')}</div>`}
        <div class="w">${word} <span class="pos-sm">${esc(w.pos)}</span>
          <button class="vbl" data-action="voice.say" data-word="${word}" data-accent="uk">🇬🇧</button>
          <button class="vbl" data-action="voice.say" data-word="${word}" data-accent="us">🇺🇸</button>
          ${videoButton(w.video, w.word + ' — ভিডিও', w.video_lock, w.video_file)}</div>
        <div class="row"><div class="lbl">বাংলা অর্থ</div><div class="bnm">${esc(w.bn)}</div></div>
        <div class="row"><div class="lbl">English meaning</div><div class="serif it">${esc(w.en)}</div></div>
        <div class="ml">
          <div><span class="lbl">🔑 Keyword · sounds like</span> <span class="kw">${esc(w.trigger)}</span> <span class="kbn">= ${esc(w.kbn)}</span></div>
          <div class="row"><span class="lbl">🧠 Memory link</span>
            <div class="serif">${memoryLinkHtml(w.link)}</div><div class="tbn">${esc(w.link_bn)}</div></div>
          ${w.img ? picture(w, 'bimg') : w.art ? `<div class="bart">${artSvg(w.art, w.word)}</div>` : ''}
        </div>
        ${synAntHtml(w)}
        <div class="row"><div class="lbl">Category phrase</div><b class="serif">${esc(w.phrase)}</b> <span class="tbn">— ${esc(w.phrase_bn)}</span></div>
        <div class="row"><div class="lbl">Example
            <button class="vbl" data-action="voice.text" data-text="${esc(w.ex)}" data-accent="uk">🇬🇧 শুনুন</button>
            <button class="vbl" data-action="voice.text" data-text="${esc(w.ex)}" data-accent="us">🇺🇸 শুনুন</button></div>
          <div class="serif it">${esc(w.ex)}</div><div class="tbn">${esc(w.ex_bn)}</div></div>
      </div>

    </div></div>
    <div class="ctrl">
      <button class="btn" data-action="flash.prev">← আগের</button>
      <button class="btn" data-action="flash.hint">Keyword hint</button>
      <button class="btn r" data-action="flash.again">আবার দেখব</button>
      <button class="btn g" data-action="flash.know">✓ জানি</button>
    </div>
  </div>`);

  // fetch IPA in the background
  lookupPronunciation(w.word).then(entry => {
    const el = $('#ipa');
    if (el && entry.ipa && deck.list[deck.i] === w) el.textContent = entry.ipa;
  });
}

function finished() {
  if (deck.lessonNo) {
    const p = lessonProgress(deck.lessonNo);
    if (!p.flash) { p.flash = true; save(); } earnOnce(`L${deck.lessonNo}.flash`, CONFIG.POINTS.FLASH_DONE);
  }
  render(`<button class="bk" data-action="nav.go" data-to="${deck.back}">← ফিরে যান</button>
  <div class="done"><div class="emoji-xl">🎉</div><h2>সব কার্ড দেখা শেষ!</h2>
    <div class="ctrl">
      <button class="btn" data-action="flash.restart">আবার দেখুন</button>
      ${deck.lessonNo ? `<button class="btn p" data-action="nav.go" data-to="lesson-${deck.lessonNo}-story">পরের ধাপ: গল্প 📖 →</button>` : ''}
      ${deck.nextTo ? `<button class="btn p" data-action="nav.go" data-to="${deck.nextTo}">${esc(deck.nextLabel || 'পরের ধাপ →')}</button>` : ''}
    </div></div>`);
}

registerActions({
  'flash.flip': el => el.classList.toggle('flip'),
  'flash.prev': () => { deck.i = Math.max(0, deck.i - 1); draw(); },
  'flash.restart': () => { deck.i = 0; draw(); },
  'flash.hint': () => { $('#kw-hint').textContent = '🔑 ' + deck.list[deck.i].trigger; },
  'flash.again': () => {
    markWrong(deck.list[deck.i].word);
    toast('🔁 রিভিশন তালিকায় যোগ হলো');
    deck.i++; draw();
  },
  'flash.know': (el, ev) => {
    const w = deck.list[deck.i];
    if (!state.known[w.word]) { state.known[w.word] = 1; save(); }
    deck.i++; draw();
  }
});
