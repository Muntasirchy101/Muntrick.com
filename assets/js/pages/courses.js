/* ==========================================================
   pages/courses.js — কোর্সের তালিকা (#courses)
   data/courses.json থেকে কার্ড। live:false হলে "শীঘ্রই আসছে"।
   ========================================================== */
import { esc, bnNum, toast } from '../core/utils.js';
import { render } from '../core/ui.js';
import { courses } from '../core/data.js';
import { userName } from '../core/auth.js';
import { registerActions } from '../core/actions.js';
import { go } from '../core/router.js';
import { learningStats } from './home.js';
import { isEnrolled } from '../core/enroll.js';
import { tr } from '../core/lang.js';
import { methodShowcase, methodMini } from '../core/method.js';

export const ICONS = {
  book: `<svg viewBox="0 0 96 96" aria-hidden="true"><rect x="18" y="12" width="56" height="70" rx="8" fill="#5BA8E0"/><rect x="18" y="12" width="12" height="70" rx="6" fill="#3B82C4"/>
    <rect x="34" y="28" width="32" height="20" rx="3" fill="#F6B830"/><text x="50" y="43" text-anchor="middle" font-family="Poppins,Inter,sans-serif" font-size="12" font-weight="700" fill="#14213D">ENG</text>
    <path d="M22 74h50v8H26a4 4 0 0 1-4-4z" fill="#E7E2D6"/><path d="M36 82v10l5-4 5 4V82" fill="#E5485F"/>
    <rect x="76" y="20" width="7" height="50" rx="3" fill="#5BD1D7"/><path d="M76 70h7l-3.5 8z" fill="#F4C79B"/></svg>`,
  chat: `<svg viewBox="0 0 96 96" aria-hidden="true"><rect x="10" y="16" width="56" height="40" rx="12" fill="#5BA8E0"/><path d="M22 56l-4 14 16-14z" fill="#5BA8E0"/>
    <rect x="34" y="40" width="52" height="36" rx="12" fill="#F6B830"/><path d="M74 76l4 12-14-12z" fill="#F6B830"/>
    <circle cx="28" cy="36" r="4" fill="#fff"/><circle cx="40" cy="36" r="4" fill="#fff"/><circle cx="52" cy="36" r="4" fill="#fff"/></svg>`,
  mic: `<svg viewBox="0 0 96 96" aria-hidden="true"><rect x="34" y="10" width="28" height="48" rx="14" fill="#4CAF7A"/><path d="M24 46a24 24 0 0 0 48 0" fill="none" stroke="#2E7D57" stroke-width="6" stroke-linecap="round"/>
    <path d="M48 70v14M34 86h28" stroke="#2E7D57" stroke-width="6" stroke-linecap="round"/><rect x="40" y="20" width="16" height="4" rx="2" fill="#fff" opacity=".6"/></svg>`
};

export const courseTitle = c => tr(c.title, c.title_en || c.en || c.title);
const money = n => '৳' + bnNum(Number(n).toLocaleString('en-IN'));

export function coursesPage() {
  const name = userName();
  const cards = courses.map(c => {
    const icon = ICONS[c.icon] || ICONS.book;
    const head = `<div class="c-top"><div class="c-name"><b>${esc(courseTitle(c))}</b><span>${esc(c.en || '')}</span></div><div class="c-ic">${icon}</div></div>
        <p class="c-desc">${esc(tr(c.desc || '', c.desc_en || c.desc || ''))}</p>`;
    if (!c.live) {
      return `<article class="course soon">${head}
        <button class="c-btn off" data-action="course.soon">🔒 ${tr('শীঘ্রই আসছে', 'Coming soon')}</button>
      </article>`;
    }
    const owned = isEnrolled(c.id);
    const s = c.id === 'vocab' ? learningStats() : null;
    const started = s && (s.learned + s.review) > 0;
    const pct = s && s.total ? Math.round(s.learned / s.total * 100) : 0;
    if (!owned) {
      return `<article class="course">${head}
        <div class="c-price"><span>${tr('কোর্স ফি', 'Course fee')}</span><b>${money(c.price || 0)}</b></div>
        <button class="c-btn buy" data-action="nav.go" data-to="checkout-${esc(c.id)}">${tr('এখনই কিনুন', 'Buy now')} · ${money(c.price || 0)}</button>
      </article>`;
    }
    return `<article class="course owned">${head}
      <div class="c-owned">✓ ${tr('আপনার কেনা কোর্স', 'Enrolled')}</div>
      ${s ? `<div class="c-prog"><div class="bar"><i style="width:${pct}%"></i></div><span>${bnNum(s.learned)} / ${bnNum(s.total)} ${tr('শব্দ শেখা', 'words learned')}</span></div>` : ''}
      <button class="c-btn go" data-action="nav.go" data-to="${esc(c.route || 'home')}">${started ? tr('চালিয়ে যান →', 'Continue →') : tr('শেখা শুরু করুন →', 'Start learning →')}</button>
    </article>`;
  }).join('');

  render(`<div class="crs-head">
      <p class="hello">${tr('স্বাগতম', 'Welcome')}${name ? ', <b class="keep">' + esc(name) + '</b>' : ''} 👋</p>
      <h1>${tr('আপনার কোর্সগুলো', 'Your courses')}</h1>
      <p class="sub">${tr('একটা কোর্স বেছে নিন। নতুন কোর্স এখানে যোগ হতে থাকবে।', 'Pick a course. New courses will appear here.')}</p>
    </div>
    <div class="courses">${cards}</div>
    ${methodShowcase({ n: 1, i: 1 })}`);
}

registerActions({
  'course.soon': () => toast(tr('⏳ এই কোর্সটি শীঘ্রই আসছে — চোখ রাখুন!', '⏳ This course is coming soon — stay tuned!'))
});
