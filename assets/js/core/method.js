/* ==========================================================
   core/method.js — "প্রতিটি শব্দ যেভাবে শেখানো হয়" — ৫ ধাপের ছবি-গাইড
   Keyword → Memory Link → ছবি → গল্প-ভিডিও → একটানা গল্প
   • methodShowcase(): বড় সংস্করণ (স্বাগতম, পদ্ধতি, কোর্স পাতা)
   • methodMini(l):    লেসন পাতার ছোট সংস্করণ — এই লেসনের শব্দ দিয়ে
   লেখা দুই ভাষাতেই এখানে দেওয়া (tr), তাই .keep দিয়ে অনুবাদক এড়িয়ে যায়।
   ========================================================== */
import { esc, memoryLinkHtml, bnNum } from './utils.js';
import { content, lessonByNo } from './data.js';
import { picture } from './images.js';
import { artSvg } from './art.js';
import { videoSlot } from './video.js';
import { tr } from './lang.js';

const FALLBACK = {
  word: 'substantive', pos: 'adjective', bn: 'সারগর্ভ, বাস্তবসম্মত', en: 'important; meaningful',
  trigger: 'SUBSTANCE', kbn: 'সার পদার্থ',
  link: 'His speech had real SUBSTANCE — [meaningful and important].',
  link_bn: 'তার বক্তৃতায় আসল সারবস্তু ছিল — সারগর্ভ।', pic: '🧱📋💡'
};

function exampleWord(n = 1, i = 0) {
  try { const l = lessonByNo(n); return { w: l.words[i] || l.words[0], l }; } catch { return { w: FALLBACK, l: null }; }
}

function picHtml(w) {
  if (w.img) return picture(w, 'm-img');
  if (w.art) return `<div class="m-art">${artSvg(w.art, w.word)}</div>`;
  return `<div class="m-emo">${esc(w.pic || '📘')}</div>`;
}

/** গল্প থেকে এই শব্দের বাক্যটা বের করে দেয় (শব্দটা বোল্ড) */
function storyLine(l, word) {
  if (!l) return '';
  const para = (l.story || []).find(p => p.includes(`**${word}**`)) || '';
  const sents = para.split(/(?<=[।!?])\s+/);
  const s = sents.find(x => x.includes(`**${word}**`)) || para;
  return esc(s.length > 170 ? s.slice(0, 167) + '…' : s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
}

const STEPS = () => [
  { ic: '🔑', t: tr('Keyword', 'Keyword'), s: tr('শব্দটা শুনতে কোন চেনা শব্দের মতো?', 'Which familiar word does it sound like?') },
  { ic: '🧠', t: tr('Memory Link', 'Memory Link'), s: tr('Keyword আর অর্থ জুড়ে একটা মজার দৃশ্য', 'A funny scene joining the keyword and the meaning') },
  { ic: '🖼️', t: tr('ছবি', 'Picture'), s: tr('প্রতিটি শব্দের নিজের ছবি — চোখে গেঁথে যায়', 'Every word has its own picture — it sticks in your eyes') },
  { ic: '🎬', t: tr('গল্প-ভিডিও', 'Story video'), s: tr('প্রতিটি শব্দের ছোট গল্প বলা ভিডিও', 'A short storytelling video for every word') },
  { ic: '📖', t: tr('একটানা গল্প', 'One big story'), s: tr('লেসনের ১০টি শব্দ এক গল্পে — ১০০ পর্বের কাহিনি', 'All 10 words of a lesson in one story — a 100-episode saga') }
];

/** বড় সংস্করণ: ৫টি ধাপ + একটা আসল শব্দ দিয়ে উদাহরণ */
export function methodShowcase({ n = 1, i = 0, title = true } = {}) {
  const { w, l } = exampleWord(n, i);
  const st = STEPS();
  const video = w.video || w.video_file
    ? videoSlot(w.video, w.word, 'm-vid', w.video_lock, w.video_poster, w.video_file)
    : `<div class="m-vph">🎬<span>${tr('ভিডিও শীঘ্রই', 'Video coming soon')}</span></div>`;
  return `<section class="method keep">
    ${title ? `<div class="m-head">
      <span class="m-kick">${tr('MunTrick পদ্ধতি', 'The MunTrick method')}</span>
      <h2>${tr('প্রতিটি শব্দ শেখানো হয় ৫ ধাপে', 'Every word is taught in 5 steps')}</h2>
      <p>${tr('মুখস্থ নয় — শব্দের আওয়াজ, মজার দৃশ্য, ছবি, ভিডিও আর গল্প মিলে শব্দটা মাথায় গেঁথে যায়। নিচে একটা আসল উদাহরণ:', 'No cramming — sound, a funny scene, a picture, a video and a story lock the word in your memory. A real example below:')}</p>
    </div>` : ''}
    <div class="m-word"><b>${esc(w.word)}</b> <i>${esc(w.pos || '')}</i> <span>= ${esc(w.bn)}</span></div>
    <ol class="m-flow">
      <li class="m-step s1"><div class="m-n">1</div><div class="m-ic">${st[0].ic}</div><h3>${st[0].t}</h3><p>${st[0].s}</p>
        <div class="m-ex"><span class="kw">${esc(w.trigger)}</span> <small>= ${esc(w.kbn)}</small></div></li>
      <li class="m-step s2"><div class="m-n">2</div><div class="m-ic">${st[1].ic}</div><h3>${st[1].t}</h3><p>${st[1].s}</p>
        <div class="m-ex">${memoryLinkHtml(w.link)}<small class="tbn">${esc(w.link_bn)}</small></div></li>
      <li class="m-step s3"><div class="m-n">3</div><div class="m-ic">${st[2].ic}</div><h3>${st[2].t}</h3><p>${st[2].s}</p>
        <div class="m-ex m-pic">${picHtml(w)}</div></li>
      <li class="m-step s4"><div class="m-n">4</div><div class="m-ic">${st[3].ic}</div><h3>${st[3].t}</h3><p>${st[3].s}</p>
        <div class="m-ex">${video}</div></li>
      <li class="m-step s5"><div class="m-n">5</div><div class="m-ic">${st[4].ic}</div><h3>${st[4].t}</h3><p>${st[4].s}</p>
        <div class="m-ex m-story">${l ? `<small>${tr('পর্ব', 'Episode')} ${bnNum(l.n)} · ${esc(l.title)}</small>${storyLine(l, w.word)}` : ''}</div></li>
    </ol>
    <p class="m-foot">${tr('তারপর ফ্ল্যাশকার্ড → ম্যাচিং → বাক্যে ব্যবহার → পরীক্ষা, আর ১, ২, ৪, ৭… দিন পর পর রিভিশন — শব্দ আর ভুলবেন না।', 'Then flashcards → matching → sentences → exam, plus revision after 1, 2, 4, 7… days — you won\'t forget the word.')}</p>
  </section>`;
}

/** লেসন পাতার ছোট সংস্করণ — এই লেসনের প্রথম শব্দ দিয়ে */
export function methodMini(l) {
  const w = l.words[0];
  const st = STEPS();
  const vids = l.words.filter(x => x.video || x.video_file).length;
  return `<section class="m-mini keep">
    <div class="m-mini-h">${tr('এই লেসনের প্রতিটি শব্দ যেভাবে শিখবেন', 'How you learn every word in this lesson')}
      <small>${tr('উদাহরণ', 'Example')}: <b>${esc(w.word)}</b></small></div>
    <div class="m-chain">
      <div class="m-c"><span>${st[0].ic}</span><b>${st[0].t}</b><em><span class="kw">${esc(w.trigger)}</span> = ${esc(w.kbn)}</em></div>
      <div class="m-c"><span>${st[1].ic}</span><b>${st[1].t}</b><em>${memoryLinkHtml(w.link)}</em></div>
      <div class="m-c"><span>${st[2].ic}</span><b>${st[2].t}</b><em>${tr('প্রতিটি শব্দের ছবি — ফ্ল্যাশকার্ডে', 'A picture for every word — on the flashcards')}</em></div>
      <div class="m-c"><span>${st[3].ic}</span><b>${st[3].t}</b><em>${vids ? tr(`${bnNum(vids)}টি শব্দের ভিডিও নিচে`, `${vids} word video(s) below`) : tr('ভিডিও শীঘ্রই আসছে', 'Videos coming soon')}</em></div>
      <div class="m-c"><span>${st[4].ic}</span><b>${st[4].t}</b><em>${tr('পর্ব', 'Episode')} ${bnNum(l.n)}: ${esc(l.title)}</em></div>
    </div>
  </section>`;
}

export const _content = content; // (ভবিষ্যতে দরকার হলে)
