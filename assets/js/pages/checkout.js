/* ==========================================================
   pages/checkout.js — কোর্স কেনা (#checkout-<courseId>)
   ----------------------------------------------------------
   অর্ডার সারাংশ → কুপন → মোট → "কিনুন"
   • মোট ৳০ (যেমন ১০০% কুপন) → সাথে সাথে এনরোল, "শেখা শুরু করুন"
   • মোট > ০ আর ডেটাবেস + পেমেন্ট চালু → SSLCommerz (বিকাশ/নগদ/কার্ড)
   • মোট > ০ আর পেমেন্ট চালু নেই (ডেমো) → বার্তা দেখায়
   ========================================================== */
import { esc, bnNum, toast, $ } from '../core/utils.js';
import { render, confetti } from '../core/ui.js';
import { courses } from '../core/data.js';
import { auth } from '../core/auth.js';
import { startPurchase } from '../core/payments.js';
import { isEnrolled, applyCoupon, enroll } from '../core/enroll.js';
import { registerActions } from '../core/actions.js';
import { go } from '../core/router.js';
import { tr } from '../core/lang.js';
import { ICONS, courseTitle } from './courses.js';

const money = n => '৳' + bnNum(Number(n).toLocaleString('en-IN'));
let cur = { id: null, coupon: null };

export function checkoutPage(id) {
  const c = courses.find(x => x.id === id && x.live);
  if (!c) return go('courses');
  if (isEnrolled(id)) return successView(c, true);
  if (cur.id !== id) cur = { id, coupon: null };
  const price = c.price || 0;
  const r = cur.coupon ? applyCoupon(cur.coupon, price) : { ok: false, off: 0, total: price };
  const feats = (c.features || []).map(([bn, en]) => `<li>✓ ${esc(tr(bn, en))}</li>`).join('');

  render(`<button class="bk" data-action="nav.go" data-to="courses">← ${tr('সব কোর্স', 'All courses')}</button>
  <div class="co">
    <section class="co-card co-course">
      <div class="co-ic">${ICONS[c.icon] || ICONS.book}</div>
      <div><p class="co-kicker">${tr('আপনি কিনছেন', 'You are buying')}</p>
        <h1>${esc(courseTitle(c))}</h1>
        <p class="co-desc">${esc(tr(c.desc || '', c.desc_en || c.desc || ''))}</p></div>
      <ul class="co-feat">${feats}</ul>
    </section>

    <section class="co-card co-sum">
      <h2>${tr('অর্ডার সারাংশ', 'Order summary')}</h2>
      <div class="co-row"><span>${tr('কোর্স ফি', 'Course fee')}</span><b>${money(price)}</b></div>
      ${r.ok ? `<div class="co-row off"><span>${tr('কুপন', 'Coupon')} <code class="keep">${esc(r.code)}</code></span><b>− ${money(r.off)}</b></div>` : ''}
      <div class="co-row total"><span>${tr('মোট', 'Total')}</span><b>${money(r.total)}</b></div>

      <label for="co-code">${tr('কুপন কোড আছে?', 'Have a coupon code?')}</label>
      <div class="co-coupon">
        <input id="co-code" placeholder="${tr('যেমন: MUNDEMO', 'e.g. MUNDEMO')}" value="${esc(cur.coupon || '')}" autocomplete="off" spellcheck="false">
        ${r.ok ? `<button class="btn" data-action="co.remove">${tr('সরান', 'Remove')}</button>` : `<button class="btn" data-action="co.apply">${tr('প্রয়োগ করুন', 'Apply')}</button>`}
      </div>
      <div class="fb" id="co-msg" aria-live="polite">${r.ok ? '✅ ' + esc(tr(r.note || 'কুপন প্রয়োগ হয়েছে', 'Coupon applied')) : ''}</div>

      <button class="co-pay" data-action="co.pay">${r.total === 0 ? tr('ফ্রিতে এনরোল করুন', 'Enroll for free') : tr('কিনুন', 'Buy now') + ' · ' + money(r.total)} →</button>
      <p class="co-safe">🔒 ${tr('বিকাশ · নগদ · রকেট · কার্ড — নিরাপদ পেমেন্ট (SSLCommerz)', 'bKash · Nagad · Rocket · Card — secure payment (SSLCommerz)')}</p>
    </section>
  </div>`);
}

function successView(c, already) {
  render(`<div class="co-done">
    <div class="co-check">✓</div>
    <h1>${already ? tr('কোর্সটি আপনার কেনা আছে', 'You own this course') : tr('অভিনন্দন! কোর্স কেনা সম্পন্ন', 'Congratulations! You are enrolled')}</h1>
    <p>${esc(courseTitle(c))} — ${tr('এখন সব লেসন আপনার জন্য খোলা, ধাপে ধাপে শিখুন।', 'all lessons are now yours — learn step by step.')}</p>
    <button class="co-pay" data-action="nav.go" data-to="${esc(c.route || 'home')}">${tr('শেখা শুরু করুন →', 'Start learning →')}</button>
    <button class="bk" data-action="nav.go" data-to="courses">${tr('সব কোর্স', 'All courses')}</button>
  </div>`);
  if (!already) confetti();
}

const msg = t => { const m = $('#co-msg'); if (m) m.innerHTML = t; };

registerActions({
  'co.apply': () => {
    const c = courses.find(x => x.id === cur.id); if (!c) return;
    const code = ($('#co-code')?.value || '').trim();
    if (!code) return msg(tr('❌ কুপন কোড লিখুন', '❌ Enter a coupon code'));
    const r = applyCoupon(code, c.price || 0);
    if (!r.ok) return msg(tr('❌ এই কুপন কোডটি সঠিক নয়', '❌ This coupon code is not valid'));
    cur.coupon = r.code; checkoutPage(cur.id);
    toast(tr('🎉 কুপন প্রয়োগ হয়েছে!', '🎉 Coupon applied!'));
  },
  'co.remove': () => { cur.coupon = null; checkoutPage(cur.id); },
  'co.pay': async () => {
    const c = courses.find(x => x.id === cur.id); if (!c) return;
    const r = cur.coupon ? applyCoupon(cur.coupon, c.price || 0) : { ok: false, off: 0, total: c.price || 0 };
    if (r.total === 0) {
      enroll(c.id, { price: c.price || 0, paid: 0, coupon: r.code || null });
      return successView(c, false);
    }
    if (auth.enabled) return startPurchase();   // আসল পেমেন্ট (SSLCommerz)
    msg(tr('ℹ️ ডেমো সাইটে এখনো পেমেন্ট গেটওয়ে যুক্ত হয়নি। ডেমো দেখতে কুপন <b>MUNDEMO</b> ব্যবহার করুন।',
           'ℹ️ The payment gateway is not connected on this demo yet. Use coupon <b>MUNDEMO</b> to try it.'));
  }
});

// কুপন ঘরে Enter চাপলে প্রয়োগ
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target?.id === 'co-code') { e.preventDefault(); document.querySelector('[data-action="co.apply"]')?.click(); }
});
