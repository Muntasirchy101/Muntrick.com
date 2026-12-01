/* ==========================================================
   pages/account.js — লগইন / সাইনআপ / অ্যাকাউন্ট (#account)
   এবং কেনার পাতা (#buy), পেমেন্ট ফলাফল (#payment-success/failed)
   ডেটাবেস যুক্ত না থাকলে বার্তা দেখায়।
   ========================================================== */
import { esc, toast, $ } from '../core/utils.js';
import { render, confetti } from '../core/ui.js';
import { auth, signIn, signUp, signOut, resetPassword, userName } from '../core/auth.js';
import { startPurchase, refreshPurchase } from '../core/payments.js';
import { registerActions } from '../core/actions.js';
import { go } from '../core/router.js';
import { CONFIG } from '../config.js';

let tab = 'login';

export function accountPage() {
  if (!auth.user) return go('welcome');
  if (auth.user) {
    const name = userName();
    render(`<h1>আমার অ্যাকাউন্ট</h1>
    <div class="form narrow">
      <p>👤 <b>${esc(name)}</b><br>${esc(auth.user.email)}</p>
      <p>${auth.isAdmin ? '👑 এডমিন' : auth.hasFullAccess ? '✅ সম্পূর্ণ কোর্স কেনা আছে' : CONFIG.PAYWALL.ENABLED ? 'ফ্রি অ্যাকাউন্ট' : ''}</p>
      <p class="tbn">${auth.local ? 'ডেমো অ্যাকাউন্ট: অগ্রগতি এই ব্রাউজারে সেভ হচ্ছে। আসল সাইটে ডেটাবেস যুক্ত হলে যেকোনো ডিভাইস থেকে একই অগ্রগতি পাবেন।' : 'আপনার অগ্রগতি অনলাইনে সেভ হচ্ছে — যেকোনো ডিভাইস থেকে লগইন করলে একই অগ্রগতি পাবেন।'}</p>
      <div class="ctrl start">
        ${CONFIG.PAYWALL.ENABLED && !auth.hasFullAccess ? '<button class="btn g" data-action="nav.go" data-to="buy">💳 সম্পূর্ণ কোর্স কিনুন</button>' : ''}
        <button class="btn" data-action="nav.go" data-to="courses">📚 আমার কোর্স</button>
        <button class="btn r" data-action="account.logout">সাইন আউট</button>
      </div></div>`);
    return;
  }
  const signup = tab === 'signup';
  render(`<h1>${signup ? 'নতুন অ্যাকাউন্ট খুলুন' : 'লগইন করুন'}</h1>
  <div class="form narrow">
    <div class="tog start">
      <button class="btn ${!signup ? 'p' : ''}" data-action="account.tab" data-tab="login">লগইন</button>
      <button class="btn ${signup ? 'p' : ''}" data-action="account.tab" data-tab="signup">সাইনআপ</button>
    </div>
    ${signup ? '<label>আপনার নাম</label><input id="acc-name" autocomplete="name">' : ''}
    <label>ইমেইল</label><input id="acc-email" type="email" autocomplete="email">
    <label>পাসওয়ার্ড ${signup ? '(কমপক্ষে ৬ অক্ষর)' : ''}</label>
    <input id="acc-pass" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}">
    <div class="ctrl start">
      <button class="btn p" data-action="${signup ? 'account.signup' : 'account.login'}">${signup ? 'অ্যাকাউন্ট খুলুন' : 'লগইন'}</button>
      ${signup ? '' : '<button class="btn" data-action="account.reset">পাসওয়ার্ড ভুলে গেছি</button>'}
    </div>
    <div class="fb" id="acc-msg"></div>
  </div>`);
}

const msg = t => { $('#acc-msg').innerHTML = t; };
const val = id => ($(id)?.value || '').trim();

/* ---------- Buy page ---------- */
export function buyPage() {
  if (!CONFIG.PAYWALL.ENABLED) { go('home'); return; }
  render(`<h1>সম্পূর্ণ কোর্স কিনুন</h1>
  <div class="form narrow center">
    <div class="emoji-xl">📚</div>
    <h2>${esc(CONFIG.PAYWALL.PRODUCT_NAME)}</h2>
    <p>সব অধ্যায়, সব লেসন, পরীক্ষা ও রিভিশন — আজীবন।</p>
    <div class="price">৳${CONFIG.PAYWALL.PRICE_BDT}</div>
    <p class="tbn">বিকাশ · নগদ · রকেট · কার্ড — নিরাপদ পেমেন্ট</p>
    ${auth.hasFullAccess ? '<p>✅ আপনি ইতিমধ্যে কিনেছেন।</p>'
      : `<div class="ctrl"><button class="btn g lg" data-action="account.buy">💳 এখনই কিনুন</button></div>`}
  </div>`);
}

export async function paymentResultPage(ok) {
  if (ok) {
    render('<div class="done"><div class="emoji-xl">⏳</div><p>পেমেন্ট যাচাই করা হচ্ছে…</p></div>');
    const paid = await refreshPurchase();
    if (paid) confetti();
    render(`<div class="done"><div class="emoji-xl">${paid ? '🎉' : '⏳'}</div>
      <h2>${paid ? 'ধন্যবাদ! সব অধ্যায় খুলে গেছে।' : 'পেমেন্ট গ্রহণ হয়েছে, যাচাই চলছে। কয়েক মিনিট পর পেজ রিফ্রেশ করুন।'}</h2>
      <div class="ctrl"><button class="btn p" data-action="nav.go" data-to="home">লেসনে যান →</button></div></div>`);
  } else {
    render(`<div class="done"><div class="emoji-xl">❌</div><h2>পেমেন্ট সম্পন্ন হয়নি</h2>
      <p>কোনো টাকা কাটা হলে তা স্বয়ংক্রিয়ভাবে ফেরত যাবে। আবার চেষ্টা করুন।</p>
      <div class="ctrl"><button class="btn p" data-action="nav.go" data-to="buy">আবার চেষ্টা করুন</button></div></div>`);
  }
}

registerActions({
  'account.tab': el => { tab = el.dataset.tab; accountPage(); },
  'account.login': async () => {
    msg('⏳ লগইন হচ্ছে…');
    const { error } = await signIn(val('#acc-email'), val('#acc-pass'));
    if (error) return msg('❌ ' + esc(error.message));
    toast('✅ স্বাগতম!'); go('home');
  },
  'account.signup': async () => {
    const pass = val('#acc-pass');
    if (pass.length < 6) return msg('❌ পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন');
    msg('⏳ অ্যাকাউন্ট খোলা হচ্ছে…');
    const { error } = await signUp(val('#acc-email'), pass, val('#acc-name'));
    if (error) return msg('❌ ' + esc(error.message));
    msg('✅ অ্যাকাউন্ট খোলা হয়েছে! আপনার ইমেইলে একটি নিশ্চিতকরণ লিংক গেছে — সেটায় ক্লিক করে লগইন করুন।');
  },
  'account.reset': async () => {
    const email = val('#acc-email');
    if (!email) return msg('আগে ইমেইল লিখুন');
    const { error } = await resetPassword(email);
    msg(error ? '❌ ' + esc(error.message) : '✅ পাসওয়ার্ড রিসেটের লিংক ইমেইলে পাঠানো হয়েছে।');
  },
  'account.logout': async () => { await signOut(); toast('সাইন আউট হয়েছে'); go('welcome'); },
  'account.buy': () => startPurchase()
});
