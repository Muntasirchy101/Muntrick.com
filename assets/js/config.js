/* ==========================================================
   MunTrick — config.js
   ----------------------------------------------------------
   সব সেটিংস এক জায়গায়। ডেভেলপারকে সাধারণত শুধু এই ফাইলটাই
   বদলাতে হবে। (All settings live here.)
   ========================================================== */

export const CONFIG = {
  APP_NAME: 'MunTrick',

  /* ---------- সাইটের মোড (Site mode) ----------
     'student' : লেসন লক থাকবে (৬০% পেলে পরের লেসন খুলবে)
     'preview' : সব লেসন খোলা + মতামত (feedback) পাতা — বন্ধুদের ফিডব্যাকের জন্য
     URL-এ ?mode=preview দিলেও প্রিভিউ মোড চালু হয়।                         */
  MODE: 'student',
  ALLOW_MODE_FROM_URL: true,
  PROTECT: true,               // রাইট-ক্লিক, F12/Inspect শর্টকাট, ছবি/ভিডিও টেনে নামানো বন্ধ (মালিক মোডে চালু থাকে না)

  /* ---------- কনটেন্ট (Content) ---------- */
  DATA_URL: 'data/data.json',

  /* ---------- শেখার নিয়ম (Learning rules) ---------- */
  // ✨ নতুন গল্প — আসল সাইটে AI গল্পের সার্ভার (supabase/functions/story)। খালি = অফলাইন গল্প।
  STORY_API: '',
  STORIES_VERSION: 1,   // data/stories/ নতুন করে বানালে ১ বাড়ান
  PASS_MARK: 0.6,                 // পরীক্ষায় পাস নম্বর (৬০%) — এটা পেলে পরের লেসন খোলে
  REQUIRE_LOGIN: true,            // true: সাইন ইন/সাইন আপ ছাড়া কোর্সে ঢোকা যাবে না
  /* ডেমো অ্যাকাউন্ট — সাইন ইন পাতায় দেখায়, এক ক্লিকে ঢোকা যায়।
     বন্ধ করতে: DEMO_ACCOUNT: null
     Supabase চালু করলে এই ইমেইল/পাসওয়ার্ডে একটা ইউজার Supabase-এ বানিয়ে রাখুন। */
  /* কুপন কোড (ডেমো) — percent: কত % ছাড়, অথবা amount: কত টাকা ছাড়।
     ⚠ আসল সাইটে কুপন সার্ভারে যাচাই করুন (README দেখুন)। */
  COUPONS: {
    MUNDEMO: { percent: 100, note: 'ডেমো কুপন — ১০০% ছাড়' }
  },
  DEMO_ACCOUNT: { email: 'demo@muntrick.com', password: 'demo1234', name: 'Demo Learner' },
  EXAM_MINUTE_OPTIONS: [3, 5, 8, 10],
  DEFAULT_EXAM_MINUTES: 5,
  CARRY_OVER_MAX: 5,              // আগের লেসনের সর্বোচ্চ কতটি ভুল শব্দ পরের লেসনে আসবে
  MATCH_CARRY_MAX: 3,             // ম্যাচিং গেমে কতটি ভুল শব্দ যোগ হবে
  RECALL_PER_LESSON: 4,           // প্রতিটি লেসনে আগের লেসনগুলো থেকে কতটি "ঝালাই" শব্দ আবার আসবে
  REVIEW_DAYS: [1, 2, 4, 7, 15, 30], // পাস করার কত দিন পর পর লেসনটি রিভিশনে আসবে (Spaced Repetition)
  MAX_REVIEWS_PER_DAY: 4,         // দিনে সর্বোচ্চ কয়টি পুরোনো লেসন রিভিশন
  REVIEW_PASS: 0.6,               // রিভিশন কুইজে কত % পেলে রিভিশন সম্পন্ন ধরা হবে
  REVIEW_QUIZ_SIZE: 15,

  /* ---------- পয়েন্ট (Points) ---------- */
  POINTS: {
    FLASH_KNOW: 2,        // ফ্লাশকার্ডে "জানি"
    FLASH_DONE: 10,       // সব কার্ড দেখা শেষ (প্রতি লেসনে একবার)
    MATCH_FIRST_TRY: 5,   // প্রথম চেষ্টায় সঠিক মিল
    SENTENCE: 10,         // বাক্যে ব্যবহার — সঠিক উত্তর
    EXAM: 10,             // পরীক্ষা — সঠিক উত্তর
    REVIEW: 8,            // রিভিশন কুইজ — সঠিক উত্তর
    STORY: 5,             // গল্প পড়া শেষ
    DAILY_REVIEW: 15,     // দৈনিক রিভিশন সম্পন্ন (প্রতি লেসন প্রতি দিনে একবার)
    EXAM_PASS_BONUS: 50   // প্রথমবার পাস করলে বোনাস
  },

  /* ---------- উচ্চারণ (Voice) ---------- */
  DEFAULT_ACCENT: 'us',   // 'us' | 'uk'
  SPEECH_RATE: 0.9,
  DICTIONARY_API: 'https://api.dictionaryapi.dev/api/v2/entries/en/',

  /* ---------- মালিক মোড (Owner mode, ডেটাবেস ছাড়া) ----------
     ডেটাবেস যুক্ত না থাকলে মালিক সব লেসন খুলতে পারেন এই লিংকে:
       https://আপনার-ডোমেইন/#owner-<গোপন-কোড>
     নিচে কোডটির হ্যাশ রাখা আছে (আসল কোড নয়)। নতুন কোড দিতে:
       ব্রাউজার কনসোলে  MunTrick.hash('নতুন-কোড')  চালিয়ে ফল এখানে বসান।
     ডেটাবেস যুক্ত হলে এর বদলে profiles.is_admin ব্যবহার করুন (বেশি নিরাপদ)। */
  OWNER_KEY_HASH: 3229881827638932,

  /* ---------- ডেটাবেস (Supabase) ----------
     খালি রাখলে সাইট ডেটাবেস ছাড়াই চলবে (অগ্রগতি ব্রাউজারে সেভ হবে)।
     Supabase → Project Settings → API থেকে URL আর anon public key বসান।
     (anon key পাবলিক রাখা নিরাপদ; service_role key কখনো এখানে দেবেন না!)  */
  SUPABASE: {
    URL: '',
    ANON_KEY: ''
  },

  /* ---------- পেমেন্ট / পেইড কনটেন্ট (Paywall) ----------
     ENABLED: true করলে FREE_CHAPTERS ছাড়া বাকি অধ্যায় কিনতে হবে।
     ডেটাবেস + payment-init ফাংশন চালু থাকা বাধ্যতামূলক।            */
  PAYWALL: {
    ENABLED: false,
    FREE_CHAPTERS: [1],
    PRICE_BDT: 499,
    PRODUCT_NAME: 'MunTrick — সম্পূর্ণ কোর্স'
  },

  /* ---------- মতামত (Feedback, preview mode) ----------
     WhatsApp নম্বর দিলে (যেমন '8801XXXXXXXXX') মতামত সরাসরি সেখানে যাবে।
     খালি রাখলে ব্যবহারকারী নিজে কন্টাক্ট বেছে নেবে।                    */
  FEEDBACK_WHATSAPP: ''
};
