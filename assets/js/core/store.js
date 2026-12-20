/* ==========================================================
   core/store.js — শিক্ষার্থীর অগ্রগতি (learner progress)
   ----------------------------------------------------------
   সব অগ্রগতি একটা অবজেক্টে থাকে (state)। ব্রাউজারের localStorage-এ
   সেভ হয়; ডেটাবেস যুক্ত থাকলে auth.js লগইন করা ব্যবহারকারীর
   অগ্রগতি Supabase-এর `progress` টেবিলেও সিঙ্ক করে।

   state = {
     points:   number,
     accent:   'us' | 'uk',
     examMin:  number,
     seenIntro:boolean,
     known:    { [word]: 1 },           // ফ্লাশকার্ডে "জানি"
     wrong:    { [word]: 1..3 },        // রিভিশন তালিকা (কতবার ভুল)
     lessons:  { [n]: { flash, story, fill, spell, storm, exam(=boss %), duel, passed } },
     miss:     { [word]: n },           // মোট কতবার ভুল (কখনো কমে না) — ধাপ পরীক্ষায় দুর্বল শব্দ বাছতে
     stages:   { [ch]: { best, passed, tries } }   // ধাপের ফাইনাল পরীক্ষা
   }
   ========================================================== */
import { CONFIG } from '../config.js';

const emptyState = () => ({
  points: 0,
  accent: CONFIG.DEFAULT_ACCENT,
  examMin: CONFIG.DEFAULT_EXAM_MINUTES,
  seenIntro: false,
  known: {},
  wrong: {},
  lessons: {},
  miss: {},
  stages: {},
  srs: {},        // { [n]: { start, stage, next, log: [dates] } } — দৈনিক রিভিশন সূচি
  daily: { streak: 0, last: '' }
});

export let state = emptyState();

/* ----------------------------------------------------------
   অগ্রগতি যেন কোনো আপডেটে হারিয়ে না যায়:
   • সেভের চাবি (key) এখন স্থায়ী — 'muntrick.progress.<mode>'। নতুন আপডেটে
     এই নাম আর কখনো বদলানো হবে না।
   • আগের চাবিতে (wordsmith.progress.v6.*) অগ্রগতি থাকলে প্রথমবার নিজে থেকেই
     নতুন চাবিতে কপি হয় — পয়েন্ট, শেষ করা লেসন, আনলক সব থাকে।
   • ডেটার গঠন বদলাতে হলে চাবি না বদলে SCHEMA বাড়িয়ে migrate()-এ রূপান্তর লিখুন।
   • প্রতিবার সেভে একটা ব্যাকআপ কপিও থাকে (.bak) — মূল কপি নষ্ট হলে সেখান থেকে ফেরে।
   ---------------------------------------------------------- */
const SCHEMA = 3;
const LEGACY = mode => ['wordsmith.progress.v6.' + mode];   // আগের সংস্করণের চাবি
let storageKey = 'muntrick.progress';
let remoteSaver = null;           // set by auth.js when the user is logged in
const listeners = new Set();

let baseKey = 'muntrick.progress';
let legacyBase = [];

let recalcHook = null;
export const setRecalcHook = f => { recalcHook = f; };

/** ভবিষ্যতের গঠন-পরিবর্তন এখানে (পুরনো ডেটা মুছে না ফেলে রূপান্তর) */
function migrate(s) {
  s = { ...emptyState(), ...s };
  // ২: পুরনো রিভিশন সূচি [১,২,৪,৭,১৫,৩০] → নতুন স্মার্ট সূচি [১,৩,৭,১৪,৩০,৬০,১২০]
  if ((s.schema || 0) < 2 && s.srs) {
    const MAP = [0, 1, 1, 2, 3, 4, 4];   // পুরনো ধাপ → নতুন ধাপ (শেষ হয়ে যাওয়াগুলোও ৬০/১২০ দিনের ঝালাইয়ে আসবে)
    for (const r of Object.values(s.srs)) {
      if (!r || typeof r.stage !== 'number') continue;
      r.stage = MAP[Math.min(r.stage, 6)];
      if (r.next === '9999-12-31') r.next = addDays(todayStr(), 30);
    }
  }
  // ৩: পয়েন্টের নতুন নিয়ম — পুরনো অগ্রগতি থেকে নতুন করে হিসাব (recalcHook points.js থেকে বসে)
  if ((s.schema || 0) < 3 && recalcHook) { recalcHook(s); s.pointsRecalc = true; }
  s.schema = SCHEMA;
  return s;
}

/** পুরনো চাবি থেকে নতুন চাবিতে একবার কপি (নতুন চাবিতে কিছু না থাকলে) */
function adopt(newKey, oldKeys) {
  try {
    if (localStorage.getItem(newKey)) return;
    for (const k of oldKeys) {
      const v = localStorage.getItem(k);
      if (v) { localStorage.setItem(newKey, v); return; }
    }
  } catch { /* ignore */ }
}

/** Different modes (student / preview / owner) keep separate progress. */
export function initStore(mode) {
  baseKey = storageKey = 'muntrick.progress.' + mode;
  legacyBase = LEGACY(mode);
  adopt(storageKey, legacyBase);
  loadKey();
}
function readKey(k) {
  try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : null; } catch { return null; }
}
function loadKey() {
  const saved = readKey(storageKey) || readKey(storageKey + '.bak');
  state = saved ? migrate(saved) : emptyState();
}

/** লগইন করা ব্যবহারকারীর নিজের অগ্রগতি (একই ব্রাউজারে একাধিক অ্যাকাউন্ট আলাদা থাকে)।
 *  প্রথমবার লগইনে আগের (লগইন ছাড়া) অগ্রগতি তার অ্যাকাউন্টে চলে যায়। */
export function useUser(id) {
  storageKey = id ? baseKey + '.u.' + id : baseKey;
  if (id) adopt(storageKey, [...legacyBase.map(k => k + '.u.' + id), baseKey, ...legacyBase]);
  loadKey();
  listeners.forEach(fn => fn(state));
}

export function save() {
  state.schema = SCHEMA;
  try {
    const json = JSON.stringify(state);
    localStorage.setItem(storageKey, json);
    localStorage.setItem(storageKey + '.bak', json);
  } catch { /* ignore */ }
  if (remoteSaver) remoteSaver(state);
  listeners.forEach(fn => fn(state));
}

export const onChange = fn => listeners.add(fn);
export const setRemoteSaver = fn => { remoteSaver = fn; };

/** Replace the whole state (used after loading progress from the database). */
export function replaceState(next) {
  state = migrate(next || {});
  save();
}

/** Progress record of one lesson (created on first access). */
export function lessonProgress(n) {
  if (!state.lessons[n]) state.lessons[n] = { flash: false, story: false, examples: false, fill: 0, spell: 0, storm: 0, exam: 0, duel: 0, passed: false };
  return state.lessons[n];
}

/** ধাপের (লেভেলের) ফাইনাল পরীক্ষার রেকর্ড */
export function stageProgress(ch) {
  state.stages = state.stages || {};
  if (!state.stages[ch]) state.stages[ch] = { best: 0, passed: false, tries: 0 };
  return state.stages[ch];
}

/* ---------- Revision list (ভুল শব্দ) ---------- */
export function markWrong(word) {
  state.wrong[word] = Math.min(3, (state.wrong[word] || 0) + 1);
  state.miss = state.miss || {};
  state.miss[word] = (state.miss[word] || 0) + 1;
  save();
}
/** A correct answer in review / carry-over lowers the wrong count; 0 → removed. */
export function markRight(word) {
  if (!state.wrong[word]) return;
  state.wrong[word]--;
  if (state.wrong[word] <= 0) delete state.wrong[word];
  save();
}

/* ---------- দৈনিক রিভিশন (Spaced Repetition) ----------
   লেসন পাস করলে সূচি শুরু: ১, ২, ৪, ৭, ১৫, ৩০ দিন পর আবার রিভিশন।
   আজ যে লেসন শিখলেন, কাল সেটা আবার আসবে + নতুন লেসন; পরশু আবার… */
const dayStr = d => d.toISOString().slice(0, 10);
export const todayStr = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return dayStr(d); };
export const addDays = (str, k) => { const d = new Date(str + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return dayStr(d); };
export const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 864e5);

export function srsStart(n) {
  state.srs = state.srs || {};
  if (state.srs[n]) return;
  const t = todayStr();
  state.srs[n] = { start: t, stage: 0, next: addDays(t, CONFIG.REVIEW_DAYS[0]), log: [] };
  save();
}

/** একটা লেসনের বর্তমান বিরতি (দিন) */
const gapOf = r => CONFIG.REVIEW_DAYS[Math.max(0, r.stage - 1)] || 1;

/** আজ (বা আগে) যে লেসনগুলোর রিভিশন বাকি — যেটা ভুলে যাওয়ার সবচেয়ে কাছে সেটা আগে
 *  (দেরি ÷ বিরতি বেশি = ঝুঁকি বেশি; সমান হলে নিচের ধাপ আগে) */
export function dueReviews(day = todayStr()) {
  return Object.entries(state.srs || {})
    .filter(([, r]) => r.stage < CONFIG.REVIEW_DAYS.length && r.next <= day)
    .map(([n, r]) => ({ n: Number(n), ...r, late: daysBetween(r.next, day) }))
    .sort((a, b) => (b.late / gapOf(b)) - (a.late / gapOf(a)) || a.stage - b.stage || a.n - b.n);
}

/** কোন দিনে কয়টি লেসন সূচিতে আছে */
const loadOn = day => Object.values(state.srs || {}).filter(r => r.next === day).length;

/**
 * একটি লেসনের রিভিশনের ফল → পরের তারিখ (অ্যাডাপটিভ)
 *  ≥৮৫%: পরের ধাপ, বিরতি ×১.৩   ·   ৬০–৮৪%: পরের ধাপ   ·   <৬০%: এক ধাপ পিছিয়ে, কাল আবার
 *  তারিখটা কাছাকাছি কম-ভিড়ের দিনে সরানো হয়, যাতে কোনো দিনে চাপ না জমে।
 */
export function srsGrade(n, pct) {
  const r = state.srs?.[n];
  const t = todayStr();
  if (!r) return null;
  const D = CONFIG.REVIEW_DAYS;
  const before = r.stage;
  let grade, gap;
  if (pct < CONFIG.REVIEW_PASS * 100) { grade = 'hard'; r.stage = Math.max(0, r.stage - 1); gap = 1; }
  else {
    r.stage++;
    grade = pct >= CONFIG.REVIEW_EASY * 100 ? 'easy' : 'ok';
    gap = r.stage < D.length ? D[r.stage] - D[r.stage - 1] : 0;
    if (grade === 'easy') gap = Math.round(gap * 1.3);
  }
  if (r.stage >= D.length) r.next = '9999-12-31';
  else {
    let best = addDays(t, gap);
    if (gap >= 3) {   // ±১০% এর মধ্যে সবচেয়ে ফাঁকা দিন
      const fuzz = Math.max(1, Math.round(gap * 0.1));
      for (let k = -fuzz; k <= fuzz; k++) {
        const d = addDays(t, gap + k);
        if (loadOn(d) < loadOn(best) && loadOn(best) >= CONFIG.REVIEW_DAY_CAP - 1) best = d;
      }
    }
    r.next = best;
  }
  r.log.push(t);
  (r.hist = r.hist || []).push(Math.round(pct));
  if (!state.revDay || state.revDay.day !== t) state.revDay = { day: t, done: [], sessions: 0 };
  if (!state.revDay.done.includes(Number(n))) state.revDay.done.push(Number(n));
  markDayActive();
  return { n: Number(n), pct: Math.round(pct), grade, from: before, stage: r.stage, next: r.next };
}

/** পুরনো কোডের জন্য: পাস ধরে নিয়ে গ্রেড */
export const srsDone = n => !!srsGrade(n, 70);

/** আজ একটা ঝালাই সেশন শেষ হলো */
export function srsSessionDone() {
  const t = todayStr();
  if (!state.revDay || state.revDay.day !== t) state.revDay = { day: t, done: [], sessions: 0 };
  state.revDay.sessions = (state.revDay.sessions || 0) + 1;
  save();
}
export const sessionsToday = () => (state.revDay && state.revDay.day === todayStr()) ? (state.revDay.sessions || 0) : 0;

/** স্মৃতির শক্তি ০–১০০ (ধাপ অনুযায়ী) */
export const memoryStrength = r => Math.round(Math.min(r.stage, CONFIG.REVIEW_DAYS.length) / CONFIG.REVIEW_DAYS.length * 100);

/** আজ যে লেসনগুলোর রিভিশন শেষ হয়েছে */
export const reviewsDoneToday = () => (state.revDay && state.revDay.day === todayStr()) ? state.revDay.done : [];

/** আজ কিছু শেখা/রিভিশন হলে streak বাড়ে */
export function markDayActive() {
  const t = todayStr();
  const d = state.daily || (state.daily = { streak: 0, last: '' });
  if (d.last === t) { save(); return; }
  d.streak = d.last === addDays(t, -1) ? d.streak + 1 : 1;
  d.last = t;
  save();
}

/** সামনের k দিনে কোন লেসন রিভিশনে আসবে (সূচি দেখানোর জন্য) */
export function upcomingReviews(k = 7) {
  const t = todayStr();
  const out = [];
  for (let i = 1; i <= k; i++) {
    const day = addDays(t, i);
    out.push({ day, lessons: Object.entries(state.srs || {}).filter(([, r]) => r.next === day).map(([n]) => Number(n)) });
  }
  return out;
}
