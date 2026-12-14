/* ==========================================================
   pages/welcome.js — প্রথম পাতা: সাইন ইন / সাইন আপ (#welcome)
   লগইন না করা থাকলে সব পাতা এখানে নিয়ে আসে (CONFIG.REQUIRE_LOGIN)।
   লগইন হলে → কোর্সের তালিকা (#courses)।
   ========================================================== */
import { esc, toast, $ } from '../core/utils.js';
import { render } from '../core/ui.js';
import { auth, signIn, signUp, resetPassword } from '../core/auth.js';
import { registerActions } from '../core/actions.js';
import { go } from '../core/router.js';
import { CONFIG } from '../config.js';
import { methodShowcase, methodMini } from '../core/method.js';

let tab = 'signin';

export function welcomePage() {
  if (auth.user) return go('courses');
  const up = tab === 'signup';
  render(`<section class="welcome">
    <div class="wl-hero">
      <img src="assets/img/favicon.svg" alt="" width="84" height="84" class="wl-logo">
      <h1>Mun<span>Trick</span></h1>
      <p class="wl-tag">ট্রিকে ট্রিকে ইংরেজি — মুখস্থ নয়, মাথায় গেঁথে যাবে।</p>
      <ul class="wl-feat">
        <li><b>🔑 Keyword</b> শব্দটা শুনতে কেমন — চেনা শব্দে হুক</li>
        <li><b>🧠 Memory Link</b> মজার একটা ছবি-বাক্য, ভুলবেন না</li>
        <li><b>📖 গল্প</b> ১০০ পর্বের একটানা কাহিনিতে প্রতিটি শব্দ</li>
        <li><b>🔁 রিভিশন</b> ১, ২, ৪, ৭… দিন পর পর নিজে থেকে ফিরে আসে</li>
      </ul>
    </div>
    <div class="wl-card">
      <div class="wl-tabs" role="tablist">
        <button class="${!up ? 'on' : ''}" data-action="wl.tab" data-tab="signin" role="tab">সাইন ইন</button>
        <button class="${up ? 'on' : ''}" data-action="wl.tab" data-tab="signup" role="tab">সাইন আপ</button>
      </div>
      <h2>${up ? 'নতুন অ্যাকাউন্ট খুলুন' : 'আবার স্বাগতম!'}</h2>
      <p class="wl-sub">${up ? 'এক মিনিটে ফ্রি অ্যাকাউন্ট — আপনার অগ্রগতি সেভ থাকবে।' : 'আপনার অ্যাকাউন্টে ঢুকে শেখা চালিয়ে যান।'}</p>
      <form id="wl-form" autocomplete="on" onsubmit="return false">
        ${up ? '<label for="wl-name">আপনার নাম</label><input id="wl-name" autocomplete="name" placeholder="যেমন: Muntasir">' : ''}
        <label for="wl-email">ইমেইল</label>
        <input id="wl-email" type="email" autocomplete="email" placeholder="you@example.com">
        <label for="wl-pass">পাসওয়ার্ড ${up ? '<small>(কমপক্ষে ৬ অক্ষর)</small>' : ''}</label>
        <input id="wl-pass" type="password" autocomplete="${up ? 'new-password' : 'current-password'}">
        <button class="btn p wl-go" data-action="${up ? 'wl.signup' : 'wl.signin'}">${up ? 'অ্যাকাউন্ট খুলুন →' : 'সাইন ইন →'}</button>
        ${up ? '' : '<button class="wl-link" data-action="wl.reset">পাসওয়ার্ড ভুলে গেছেন?</button>'}
        <div class="fb" id="wl-msg" aria-live="polite"></div>
      </form>
      ${!up && CONFIG.DEMO_ACCOUNT ? `<div class="wl-demobox">
        <div><b>🎯 ডেমো অ্যাকাউন্ট</b><br>ইমেইল: <code>${esc(CONFIG.DEMO_ACCOUNT.email)}</code><br>পাসওয়ার্ড: <code>${esc(CONFIG.DEMO_ACCOUNT.password)}</code></div>
        <button class="btn" data-action="wl.demo">এক ক্লিকে ঢুকুন →</button>
      </div>` : ''}
      <p class="wl-switch">${up ? 'আগেই অ্যাকাউন্ট আছে?' : 'নতুন এখানে?'}
        <button class="wl-link" data-action="wl.tab" data-tab="${up ? 'signin' : 'signup'}">${up ? 'সাইন ইন করুন' : 'ফ্রি অ্যাকাউন্ট খুলুন'}</button></p>
      ${auth.local ? '<p class="wl-demo">ডেমো: অ্যাকাউন্ট এই ব্রাউজারেই সেভ হচ্ছে। আসল সাইটে ডেটাবেস (Supabase) যুক্ত হলে যেকোনো ডিভাইস থেকে লগইন করা যাবে।</p>' : ''}
    </div>
  </section>
  ${methodShowcase({ n: 1, i: 0 })}`);
  setTimeout(() => $(up ? '#wl-name' : '#wl-email')?.focus(), 50);
}

const msg = t => { const m = $('#wl-msg'); if (m) m.innerHTML = t; };
const val = id => ($(id)?.value || '').trim();

async function doSignIn() {
  const email = val('#wl-email'), pass = $('#wl-pass')?.value || '';
  if (!email || !pass) return msg('❌ ইমেইল আর পাসওয়ার্ড দিন');
  msg('⏳ সাইন ইন হচ্ছে…');
  const { error } = await signIn(email, pass);
  if (error) return msg('❌ ' + esc(error.message));
  tab = 'signin';
  toast('✅ স্বাগতম!');
  go('courses');
}
async function doSignUp() {
  const name = val('#wl-name'), email = val('#wl-email'), pass = $('#wl-pass')?.value || '';
  if (!name) return msg('❌ আপনার নাম লিখুন');
  if (pass.length < 6) return msg('❌ পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন');
  msg('⏳ অ্যাকাউন্ট খোলা হচ্ছে…');
  const { error, needsConfirm } = await signUp(email, pass, name);
  if (error) return msg('❌ ' + esc(error.message));
  if (needsConfirm && !auth.user) return msg('✅ অ্যাকাউন্ট খোলা হয়েছে! ইমেইলের নিশ্চিতকরণ লিংকে ক্লিক করে সাইন ইন করুন।');
  tab = 'signin';   // পরে সাইন আউট করলে সাইন-ইন ট্যাব দেখাবে
  toast('🎉 অ্যাকাউন্ট খোলা হয়েছে!');
  go('courses');
}

registerActions({
  'wl.demo': () => {
    const d = CONFIG.DEMO_ACCOUNT; if (!d) return;
    $('#wl-email').value = d.email; $('#wl-pass').value = d.password;
    doSignIn();
  },
  'wl.tab': el => { tab = el.dataset.tab; welcomePage(); },
  'wl.signin': doSignIn,
  'wl.signup': doSignUp,
  'wl.reset': async () => {
    const email = val('#wl-email');
    if (!email) return msg('আগে ইমেইল লিখুন');
    const { error } = await resetPassword(email);
    msg(error ? '❌ ' + esc(error.message) : '✅ পাসওয়ার্ড রিসেটের লিংক ইমেইলে পাঠানো হয়েছে।');
  }
});

// Enter চাপলে ফর্ম জমা
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.closest?.('#wl-form')) { e.preventDefault(); (tab === 'signup' ? doSignUp : doSignIn)(); }
});
