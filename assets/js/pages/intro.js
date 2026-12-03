/* ==========================================================
   pages/intro.js — পদ্ধতি পাতা (#intro)
   প্রথমবার সাইটে এলে এই পাতা দেখায়। শেখার ৫ ধাপ, সাইটের নিয়ম
   আর নোটিশ বোর্ড।
   ========================================================== */
import { esc } from '../core/utils.js';
import { render } from '../core/ui.js';
import { state, save } from '../core/store.js';
import { content } from '../core/data.js';
import { CONFIG } from '../config.js';
import { isEn } from '../core/lang.js';
import { methodShowcase, methodMini } from '../core/method.js';

export function introPage() {
  state.seenIntro = true;
  save();
  const pass = Math.round(CONFIG.PASS_MARK * 100);
  render(`<div class="intro">
  <div class="hero">
    <h1>Mun<span>Trick</span>-এ স্বাগতম</h1>
    <p>মুখস্থ নয় — <b>শব্দের শব্দ, ছবি আর গল্প</b> দিয়ে ইংরেজি শব্দ মনে রাখার একটি সহজ পদ্ধতি। একবার শিখলে সহজে ভুলবেন না।</p>
    <div class="ctrl"><button class="btn gold" data-action="nav.go" data-to="home">শেখা শুরু করুন →</button></div>
  </div>

  ${methodShowcase({ n: 1, i: 2 })}

  <h2>পদ্ধতিটা কী? (বিস্তারিত)</h2>
  ${step('১', 'শব্দ, ছবি ও অর্থ চিনুন',
    'প্রথমে শব্দটি, তার রঙিন ছবি-কার্ড, বাংলা অর্থ আর ইংরেজি অর্থ দেখুন। 🇬🇧 British আর 🇺🇸 American — দুই উচ্চারণেই শব্দ শুনুন।',
    '<b>Assiduous</b> — পরিশ্রমী, যত্নশীল (showing hard work and care)')}
  ${step('২', 'Keyword — শব্দটা শুনতে কেমন?',
    'কঠিন শব্দটাকে শুনে বা দেখে যে চেনা সহজ শব্দের মতো লাগে, সেটাই <b>Keyword</b>। এটা মস্তিষ্কে "হুক"-এর কাজ করে।',
    'Assiduous → <span class="kw">ASS + DOES</span> (গাধা + করে)')}
  ${step('৩', 'Memory Link — Keyword আর অর্থ জুড়ে দিন',
    'একটি মজার বাক্য, যেখানে <b>Keyword</b> আর <b>অর্থ</b> দুটোই থাকে। চোখ বন্ধ করে দৃশ্যটা ৫ সেকেন্ড কল্পনা করুন।',
    'My neighbour\'s <span class="kw">ASS DOES</span> a lot of <u>hard work</u>.<br><span class="tbn">প্রতিবেশীর গাধা অনেক কঠোর পরিশ্রম করে।</span>')}
  ${step('৪', 'Category Phrase ও Example',
    'শব্দ যে শব্দজোটে বেশি ব্যবহার হয় সেভাবে শিখুন, তারপর আসল বাক্যে দেখুন।',
    '<b>an assiduous student</b> — পরিশ্রমী ছাত্র<br>He was an assiduous student who never missed class.')}
  ${step('৫', 'গল্পে শিখুন',
    'প্রতি লেসনের ১০টি শব্দ দিয়ে একটি বাস্তব জীবনের গল্প। গল্প মনে থাকলে শব্দগুলোও মনে থাকবে।', '')}

  <h2>সাইটটা কীভাবে কাজ করে</h2>
  <div class="rules">
    ${rule('📇 → 🧩 → 📝 → 📖 → ⏱', 'প্রতি লেসনে ক্রমানুসারে: ফ্লাশকার্ড, অর্থ মেলানো, বাক্যে ব্যবহার, গল্প, তারপর সময় বাঁধা পরীক্ষা।')}
    ${rule(`🔒 ${pass}% নিয়ম`, `লেসনের পরীক্ষায় কমপক্ষে ${pass}% পেলে তবেই পরের লেসন খুলবে।`)}
    ${rule('⭐ পয়েন্ট', `প্রতিটি সঠিক উত্তরে পয়েন্ট, পরীক্ষায় পাস করলে বোনাস ${CONFIG.POINTS.EXAM_PASS_BONUS} পয়েন্ট।`)}
    ${rule('🔁 ভুল শব্দ ফিরে আসবে', 'যে শব্দ ভুল করবেন সেটা রিভিশনে যাবে, আর পরের লেসনগুলোর কুইজ ও পরীক্ষায় আবার আসবে।')}
    ${rule('📊 অগ্রগতি', 'কতটি শব্দ শেখা হয়েছে, কতটি বাকি, কতটি রিভিশনে আছে — সব প্রথম পাতায়।')}
    ${rule('🔔 আপডেট', 'নতুন অধ্যায় বা শব্দ যোগ হলে নিচের নোটিশ বোর্ডে জানানো হবে।')}
  </div>

  <h2>🔔 নোটিশ ও আপডেট</h2>
  ${content.notices.map(n => `<div class="notice"><small>${esc(n.date)}</small>${esc(isEn() && n.text_en ? n.text_en : n.text)}</div>`).join('') || '<p>এখনো কোনো আপডেট নেই।</p>'}
  </div>`);
}

const step = (num, title, text, example) => `
  <div class="istep"><div class="num">${num}</div><div>
    <h3>${title}</h3><p>${text}</p>${example ? `<div class="ex">${example}</div>` : ''}
  </div></div>`;

const rule = (title, text) => `<div class="rule"><b>${title}</b>${text}</div>`;
