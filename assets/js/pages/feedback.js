/* ==========================================================
   pages/feedback.js — মতামত ফর্ম (#feedback, মূলত preview মোডে)
   উত্তরগুলো একটা বার্তা হয়ে যায় — কপি বা WhatsApp-এ পাঠানো যায়।
   প্রশ্ন বদলাতে নিচের QUESTIONS তালিকা এডিট করুন।
   ========================================================== */
import { esc, toast, $, $$ } from '../core/utils.js';
import { render } from '../core/ui.js';
import { state } from '../core/store.js';
import { learningStats } from './home.js';
import { registerActions } from '../core/actions.js';
import { CONFIG } from '../config.js';

/** [question, type]  type: 'rate' (1–5 stars) | 'text' | 'line' */
const QUESTIONS = [
  ['সার্বিকভাবে সাইটটি কেমন লেগেছে?', 'rate'],
  ['Keyword আর Memory Link কি শব্দ মনে রাখতে সাহায্য করেছে?', 'rate'],
  ['গল্পগুলো কেমন লেগেছে?', 'rate'],
  ['ফ্লাশকার্ড, ম্যাচিং আর পরীক্ষা ব্যবহার করা কি সহজ ছিল?', 'rate'],
  ['কোন জিনিসটা সবচেয়ে ভালো লেগেছে?', 'text'],
  ['কী ভালো লাগেনি বা কোথায় সমস্যা হয়েছে?', 'text'],
  ['কোন ফিচার যোগ করলে ভালো হয়?', 'text'],
  ['এর জন্য টাকা দিতে হলে কত টাকা পর্যন্ত দিতে রাজি? (একবারে/মাসিক)', 'text'],
  ['আপনার নাম (ঐচ্ছিক)', 'line']
];
const ratings = {};

export function feedbackPage() {
  render(`<h1>💬 আপনার মতামত দিন</h1>
  <p>কয়েকটি লেসন ব্যবহার করার পর নিচের প্রশ্নগুলোর উত্তর দিন। শেষে বাটন চাপলে উত্তরগুলো একটি বার্তা হিসেবে তৈরি হবে — সেটা WhatsApp/Messenger-এ পাঠিয়ে দিন।</p>
  <div class="form">
    ${QUESTIONS.map(([q, type], i) => `<label>${i + 1}. ${q}</label>${
      type === 'rate' ? `<div class="tog start">${[1, 2, 3, 4, 5].map(n =>
        `<button class="btn" data-action="feedback.rate" data-q="${i}" data-v="${n}">${'⭐'.repeat(n)}</button>`).join('')}</div>`
      : type === 'line' ? `<input id="fq${i}">` : `<textarea id="fq${i}" class="short"></textarea>`}`).join('')}
    <div class="ctrl start"><button class="btn g" data-action="feedback.make">✅ মতামতের বার্তা তৈরি করুন</button></div>
    <div id="feedback-out"></div>
  </div>`);
}

registerActions({
  'feedback.rate': el => {
    ratings[el.dataset.q] = Number(el.dataset.v);
    $$(`[data-q="${el.dataset.q}"]`).forEach(b => b.classList.toggle('p', b.dataset.v === el.dataset.v));
  },
  'feedback.make': () => {
    const s = learningStats();
    let text = 'MunTrick মতামত\n';
    QUESTIONS.forEach(([q, type], i) => {
      const v = type === 'rate' ? (ratings[i] ? ratings[i] + '/5' : '-') : ($('#fq' + i).value.trim() || '-');
      text += `\n${i + 1}. ${q}\n→ ${v}\n`;
    });
    text += `\n(অগ্রগতি: ${s.learned} শব্দ শেখা, পয়েন্ট ${state.points})`;
    const wa = `https://wa.me/${CONFIG.FEEDBACK_WHATSAPP}?text=${encodeURIComponent(text)}`;
    $('#feedback-out').innerHTML = `<label>আপনার বার্তা</label><textarea id="feedback-text" class="tall">${esc(text)}</textarea>
      <div class="ctrl start"><button class="btn p" data-action="feedback.copy">📋 কপি করুন</button>
      <a class="btn g" href="${wa}" target="_blank" rel="noopener">WhatsApp-এ পাঠান</a></div>
      <p class="tbn">কপি করে যে আপনাকে লিংক দিয়েছে তাকে পাঠিয়ে দিন। ধন্যবাদ! 🙏</p>`;
    $('#feedback-out').scrollIntoView({ behavior: 'smooth' });
  },
  'feedback.copy': () => {
    const box = $('#feedback-text');
    navigator.clipboard.writeText(box.value)
      .then(() => toast('📋 কপি হয়েছে'))
      .catch(() => { box.select(); toast('টেক্সট সিলেক্ট করা হয়েছে — কপি করুন'); });
  }
});
