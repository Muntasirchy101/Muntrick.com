/* ==========================================================
   pages/review.js — রিভিশন পাতা (#review)
   ভুল করা / "আবার দেখব" শব্দের তালিকা, রিভিশন ফ্লাশকার্ড ও কুইজ।
   ========================================================== */
import { esc, bnNum } from '../core/utils.js';
import { render } from '../core/ui.js';
import { state } from '../core/store.js';
import { findWord } from '../core/data.js';
import { learningStats } from './home.js';

export const reviewWords = () => Object.keys(state.wrong).map(findWord).filter(Boolean);

export function reviewPage() {
  const s = learningStats();
  const rows = Object.entries(state.wrong)
    .map(([word, count]) => [findWord(word), count])
    .filter(([w]) => w)
    .sort((a, b) => b[1] - a[1]);
  const has = rows.length > 0;

  render(`<h1>রিভিশন</h1>
  <div class="stats">
    <div class="stat" style="background:#CFE8DF"><b>${s.learned}</b><span>শেখা হয়েছে</span></div>
    <div class="stat" style="background:#F4D3D9"><b>${s.review}</b><span>রিভিশনে আছে</span></div>
    <div class="stat" style="background:#FAEBD7"><b>${s.left}</b><span>বাকি আছে</span></div>
  </div>
  <p>যে শব্দগুলো ভুল করেছেন বা "আবার দেখব" চেপেছেন, সেগুলো এখানে থাকে। রিভিশন কুইজে সঠিক উত্তর দিলে ধীরে ধীরে তালিকা থেকে সরে যাবে। এগুলো পরের লেসনগুলোতেও আবার আসবে।</p>
  <div class="ctrl start">
    <button class="btn p" data-action="nav.go" data-to="review-cards" ${has ? '' : 'disabled'}>📇 রিভিশন ফ্লাশকার্ড</button>
    <button class="btn g" data-action="nav.go" data-to="review-quiz" ${has ? '' : 'disabled'}>⚡ রিভিশন কুইজ</button>
  </div>
  ${has ? `<h2>রিভিশনের শব্দ (${bnNum(rows.length)})</h2>
    <table class="wl"><tr><th>Word</th><th>বাংলা</th><th>Keyword</th><th>Lesson</th><th>কতবার ভুল</th></tr>
    ${rows.map(([w, c]) => `<tr><td class="serif"><b>${esc(w.word)}</b></td><td>${esc(w.bn)}</td>
      <td class="kw">${esc(w.trigger)}</td><td>${w._n}</td><td>${'🔴'.repeat(c)}</td></tr>`).join('')}
    </table>`
    : '<div class="done"><div class="emoji-xl">🌟</div><p>রিভিশনে এখন কোনো শব্দ নেই!</p></div>'}`);
}
