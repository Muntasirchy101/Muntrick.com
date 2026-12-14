/* ==========================================================
   core/storygen.js — "✨ নতুন গল্প" — লেসনের ১০টি শব্দ দিয়ে
   প্রতিবার নতুন, বাস্তবধর্মী গল্প (একই শব্দ, ভিন্ন প্রেক্ষাপট)।
   বারবার নতুন পরিস্থিতিতে একই শব্দ দেখলে মনে থাকে বেশি,
   আর একঘেয়েমিও আসে না।

   গল্প আসে শুধু আগে থেকে জমা রাখা ভান্ডার থেকে
   (data/stories/lesson-N.json — প্রতি লেসনে ৫০টি)। ক্লিক করলে কোনো AI
   ডাকা হয় না; ভান্ডার না থাকলে অফলাইন "অনুশীলন গল্প" দেখায়।

   বানানো গল্প এই ব্রাউজারে জমা থাকে (প্রতি লেসনে শেষ ১০টি)।
   ========================================================== */
import { CONFIG } from '../config.js';

const KEY = 'muntrick.genstories';
const MAX_KEEP = 10;

/* ---------- জমা রাখা ---------- */
function loadAll() {
  let o = {};
  try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
  // একবারই: পুরনো যান্ত্রিক "অনুশীলন গল্প" আর পুরনো ভান্ডারের গল্প মুছে ফেলা (লেসন ১–১০-এ নতুন বাস্তব গল্প এসেছে)
  try {
    if (localStorage.getItem(KEY + '.clean') !== '2') {
      for (const n of Object.keys(o)) o[n] = (o[n] || []).filter(s => s.src !== 'offline' && !(Number(n) <= 10 && s.src === 'pool'));
      localStorage.setItem(KEY, JSON.stringify(o));
      for (let n = 1; n <= 10; n++) localStorage.removeItem('muntrick.seen.' + n);
      localStorage.setItem(KEY + '.clean', '2');
    }
  } catch { /* ignore */ }
  return o;
}
function saveAll(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* ignore */ } }
export function savedStories(n) { return loadAll()[n] || []; }
function keep(n, story) {
  const all = loadAll();
  all[n] = [story, ...(all[n] || [])].slice(0, MAX_KEEP);
  saveAll(all);
}
export function deleteStory(n, id) {
  const all = loadAll();
  all[n] = (all[n] || []).filter(s => s.id !== id);
  saveAll(all);
}

/* ---------- আগে থেকে বানানো গল্পের ভান্ডার (data/stories/lesson-N.json) ----------
   tools/generate_stories.py একবার চালিয়ে প্রতি লেসনে ৫০টি AI-গল্প বানিয়ে রাখা যায়।
   বোতাম চাপলে এখান থেকে এমন একটা গল্প আসে যেটা এই ছাত্র আগে দেখেনি —
   সব দেখা শেষ হলে আবার নতুন ক্রমে শুরু। সার্ভার বা খরচ লাগে না। */
const pools = {};
async function loadPool(n) {
  if (n in pools) return pools[n];
  try {
    const r = await fetch(`data/stories/lesson-${n}.json?v=${CONFIG.STORIES_VERSION || 1}`, { cache: 'force-cache' });
    pools[n] = r.ok ? ((await r.json()).stories || []) : [];
  } catch { pools[n] = []; }
  return pools[n];
}
export async function poolSize(n) { return (await loadPool(n)).length; }
function seenKey(n) { return 'muntrick.seen.' + n; }
function nextFromPool(n, pool) {
  let seen = [];
  try { seen = JSON.parse(localStorage.getItem(seenKey(n)) || '[]'); } catch { /* ignore */ }
  let fresh = pool.filter(s => !seen.includes(s.id));
  if (!fresh.length) { const last = seen[seen.length - 1]; seen = []; fresh = pool.filter(s => s.id !== last); if (!fresh.length) fresh = pool; }
  const st = fresh[Math.floor(Math.random() * fresh.length)];
  seen.push(st.id);
  try { localStorage.setItem(seenKey(n), JSON.stringify(seen)); } catch { /* ignore */ }
  return st;
}

/* ---------- এলোমেলো উপকরণ ---------- */
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const bnShort = w => String(w.bn || '').split(/[,;]/)[0].trim();

export const THEMES = [
  'ঈদের ছুটিতে গ্রামের বাড়ি যাওয়া', 'ঢাকার জ্যামে আটকে থাকা একটি বাস', 'স্কুলের বিজ্ঞানমেলা', 'পাড়ার ক্রিকেট টুর্নামেন্ট',
  'বিয়েবাড়ির রান্নাঘর', 'হাসপাতালের জরুরি বিভাগ', 'বইমেলায় হারিয়ে যাওয়া শিশু', 'কক্সবাজারে পারিবারিক ভ্রমণ',
  'চায়ের দোকানের আড্ডা', 'অফিসে প্রথম দিন', 'বন্যার পর গ্রাম আবার গড়া', 'অনলাইন ব্যবসা শুরু করা এক তরুণী',
  'ট্রেনে চট্টগ্রাম যাত্রা', 'বিশ্ববিদ্যালয়ের ভর্তি পরীক্ষা', 'বাজারে দরদাম', 'বৃষ্টির রাতে বিদ্যুৎ চলে যাওয়া',
  'গ্রামের হাটে মেলা', 'চাকরির ইন্টারভিউ', 'ছাদে বাগান করা দাদি', 'রিকশাচালকের সৎ কাজ', 'মোবাইল হারিয়ে যাওয়া', 'পরীক্ষার আগের রাত'
];
const NAMES = ['রিয়া', 'তানভীর', 'সাদিয়া', 'আরিফ', 'নুসরাত', 'ফাহিম', 'মিতু', 'জামাল চাচা', 'রুমানা', 'সজীব', 'লাবণ্য', 'হাসান', 'তৃষা', 'রাকিব', 'নীলা খালা', 'ইমন'];

/* ---------- অফলাইন গল্প-যন্ত্র ---------- */
const TPL = {
  adjective: [
    '{X}-কে দেখে {Y} ফিসফিস করে বলল, "ও তো একদম **{w}** ({b})!"',
    'পরিস্থিতিটা ছিল বেশ **{w}** ({b}) — কেউ ঠিক বুঝতে পারছিল না কী করা উচিত।',
    '{Y} স্বীকার করল, {X}-এর মতো **{w}** ({b}) মানুষ সে আগে খুব কম দেখেছে।',
    'প্রথমে ব্যাপারটা **{w}** ({b}) মনে হলেও একটু পরেই সবার ভুল ভাঙল।'
  ],
  verb: [
    '{X} ঠিক করল, এবার সে নিজেই ব্যাপারটা **{w}** ({b}) করবে।',
    '{Y} সাবধান করল, "এখন **{w}** ({b}) করলে পরে পস্তাতে হবে।"',
    'অনেক ভেবে {X} শেষ পর্যন্ত **{w}** ({b}) করল, আর সবাই অবাক হয়ে তাকিয়ে রইল।',
    '"আমাদের কি সত্যিই **{w}** ({b}) করা উচিত?" — {Y}-এর প্রশ্নে সবাই চুপ।'
  ],
  noun: [
    'সেদিন সবার মধ্যে এক অদ্ভুত **{w}** ({b}) টের পাওয়া গেল।',
    '{X}-এর সবচেয়ে বড় গুণ — বা দোষ — তার **{w}** ({b})।',
    'এই **{w}** ({b}) নিয়েই আসলে শুরু হলো গল্পের আসল মোড়।',
    '{Y} বলল, "এখানে সমস্যা একটাই — **{w}** ({b})।"'
  ],
  adverb: [
    '{X} **{w}** ({b}) মাথা নাড়ল, যেন সব আগেই জানত।',
    'ঘটনাটা ঘটল একেবারে **{w}** ({b}), কেউ প্রস্তুত ছিল না।'
  ]
};
function posKey(w) {
  const p = String(w.pos || '').toLowerCase();
  if (p.startsWith('verb') || p.includes('verb /')) return 'verb';
  if (p.startsWith('adverb')) return 'adverb';
  if (p.startsWith('noun')) return 'noun';
  return p.includes('adjective') ? 'adjective' : p.includes('noun') ? 'noun' : 'verb';
}
function boldInEx(w) {
  const word = w.word.toLowerCase();
  const stem = word.length > 5 ? word.slice(0, Math.max(4, word.length - 3)) : word.slice(0, Math.max(3, word.length - 1));
  const re = new RegExp('\\b(' + stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[a-z]*)', 'i');
  return re.test(w.ex || '') ? w.ex.replace(re, '**$1**') : '';
}
const fill = (t, m) => t.replace(/\{(\w)\}/g, (_, k) => m[k] ?? '');

/* অফলাইন "অনুশীলন গল্প": নতুন পরিবেশে চরিত্ররা প্রতিটি শব্দের আসল
   উদাহরণ-বাক্য ব্যবহার করে — প্রতিটি লাইন ব্যাকরণে সঠিক, অর্থসহ। */
const SAY = ['বলল', 'হেসে বলল', 'একটু ভেবে বলল', 'মাথা নেড়ে বলল', 'অবাক হয়ে বলল', 'ফিসফিস করে বলল', 'গম্ভীর মুখে বলল'];
const LINK = ['', 'একটু পরে', 'তখনই', 'কথায় কথায়', 'এরপর', 'সবাই চুপ হলে'];
export function offlineStory(lesson, theme = pick(THEMES)) {
  const [A, B, C] = shuffle(NAMES);
  const people = [A, B, C];
  const lines = shuffle(lesson.words).map((w, i) => {
    const who = people[i % 3];
    const ex = boldInEx(w) || `${w.ex || ''} (**${w.word}**)`;
    const lk = pick(LINK);
    return `${lk ? lk + ' ' : ''}${who} ${pick(SAY)}, "${ex}" — মানে, ${String(w.ex_bn || '').replace(/।$/, '')} (**${w.word}** = ${bnShort(w)})।`;
  });
  const open = `আজকের গল্প: ${theme}। ${A}, ${B} আর ${C} — তিনজনই ইংরেজি শিখছে, তাই ঠিক করেছে আজ যা-ই ঘটুক, কথা বলবে নতুন শেখা শব্দ দিয়ে।`;
  const close = `দিনশেষে ${A} হেসে বলল, "আজ দশটা শব্দই কাজে লাগালাম!" ${B} যোগ করল, "কাল আবার নতুন গল্পে।"`;
  return { title: `${theme} — অনুশীলন গল্প`, src: 'offline', paras: [
    `${open} ${lines.slice(0, 2).join(' ')}`, lines.slice(2, 5).join(' '), lines.slice(5, 8).join(' '), `${lines.slice(8).join(' ')} ${close}`
  ] };
}

/** যে শব্দ বাদ পড়েছে, অফলাইন বাক্য দিয়ে শেষ অনুচ্ছেদে জুড়ে দেয় */
function ensureAllWords(lesson, paras) {
  const text = paras.join(' ').toLowerCase();
  const missing = lesson.words.filter(w => !text.includes('**' + w.word.toLowerCase()));
  if (!missing.length) return paras;
  const extra = missing.map(w => fill(pick(TPL[posKey(w)]), { X: pick(NAMES), Y: pick(NAMES), w: w.word, b: bnShort(w) }));
  return [...paras.slice(0, -1), paras[paras.length - 1] + ' ' + extra.join(' ')];
}

/**
 * নতুন গল্প বানায়। onText(partial) — AI লিখতে থাকলে আংশিক লেখা দেখানোর জন্য।
 * ফেরত: { id, title, paras, src: 'ai' | 'server' | 'offline', theme, at }
 */
export async function generateStory(lesson) {
  const prev = savedStories(lesson.n);
  const used = new Set(prev.map(s => s.theme));
  const theme = pick(THEMES.filter(t => !used.has(t))) || pick(THEMES);
  let story = null;

  // শুধু আগে থেকে জমা রাখা গল্প (data/stories/lesson-N.json) — ক্লিকে কোনো AI ডাকা হয় না।
  // না-দেখা গল্প আগে; সব দেখা হলে নতুন ক্রমে আবার শুরু।
  const pool = await loadPool(lesson.n);
  if (pool.length) {
    const p = nextFromPool(lesson.n, pool);
    story = { title: p.title, paras: p.paras, src: 'pool', poolTheme: p.theme };
  }
  if (!story || !Array.isArray(story.paras) || !story.paras.length) story = offlineStory(lesson, theme);

  story.paras = ensureAllWords(lesson, story.paras.map(String).filter(Boolean));
  story = { id: Date.now().toString(36), theme: story.poolTheme || theme, at: new Date().toISOString(), ...story };
  delete story.poolTheme;
  // একই ভান্ডার-গল্প তালিকায় দুবার না রাখি
  if (story.src === 'pool') { const all = loadAll(); all[lesson.n] = (all[lesson.n] || []).filter(x => x.title !== story.title); saveAll(all); }
  keep(lesson.n, story);
  return story;
}
