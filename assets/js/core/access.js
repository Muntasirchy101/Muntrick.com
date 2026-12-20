/* ==========================================================
   core/access.js — কে কোন লেসন খুলতে পারবে (unlock rules)
   ----------------------------------------------------------
   ক্রম:  ১) মালিক/এডমিন  → সব খোলা
          ২) preview মোড  → সব খোলা
          ৩) পেইড অধ্যায় কেনা না থাকলে → 💳 কিনতে হবে (PAYWALL চালু থাকলে)
          ৪) আগের লেসনের পরীক্ষায় PASS_MARK (৬০%) পেলে পরের লেসন খোলে
          ৫) নতুন ধাপের (লেভেলের) প্রথম লেসন খোলে আগের ধাপের ফাইনাল পরীক্ষায় পাস করলে
          ৬) লেসনের ভেতরে ধাপগুলো ক্রমানুসারে খোলে
   ========================================================== */
import { CONFIG } from '../config.js';
import { hash, bnNum } from './utils.js';
import { lessonProgress } from './store.js';
import { content, prevLesson } from './data.js';
import { auth } from './auth.js';
import { stageLockFor, stageExamReady as stageLessonsPassed } from './stage.js';

const OWNER_FLAG = 'wordsmith.owner';

/** 'student' | 'preview' */
export const mode = (() => {
  if (CONFIG.ALLOW_MODE_FROM_URL) {
    const m = new URLSearchParams(location.search).get('mode');
    if (m === 'preview' || m === 'student') return m;
  }
  return CONFIG.MODE;
})();

export const isPreview = () => mode === 'preview';

/** Owner: database admin, or someone who opened #owner-<key> on this browser. */
let ownerSession = false; // works even where localStorage is blocked
export function isOwner() {
  if (auth.isAdmin || ownerSession) return true;
  try { return localStorage.getItem(OWNER_FLAG) === String(CONFIG.OWNER_KEY_HASH); } catch { return false; }
}

/** Try an owner key from the URL (#owner-xxxx). Returns true on success. */
export function tryOwnerKey(key) {
  if (hash(key) !== CONFIG.OWNER_KEY_HASH) return false;
  ownerSession = true;
  try { localStorage.setItem(OWNER_FLAG, String(CONFIG.OWNER_KEY_HASH)); } catch { /* ignore */ }
  return true;
}
export function leaveOwnerMode() {
  ownerSession = false;
  try { localStorage.removeItem(OWNER_FLAG); } catch { /* ignore */ }
}

const unrestricted = () => isOwner() || isPreview();

/* ---------- Paywall ---------- */
export function needsPurchase(chapter) {
  if (!CONFIG.PAYWALL.ENABLED || unrestricted()) return false;
  if (CONFIG.PAYWALL.FREE_CHAPTERS.includes(Number(chapter))) return false;
  return !auth.hasFullAccess;
}

/* ---------- Lesson & step locks ---------- */
export function isLessonOpen(n) {
  if (unrestricted()) return true;
  const prev = prevLesson(n);
  if (prev && !lessonProgress(prev.n).passed) return false;
  return stageLockFor(n) == null;
}

/** তালার কারণ (টোস্টে দেখানোর জন্য) */
export function lockMessage(n) {
  const ch = unrestricted() ? null : stageLockFor(n);
  const prev = prevLesson(n);
  if (ch != null && (!prev || lessonProgress(prev.n).passed))
    return `🔒 আগে WordPack ${bnNum(ch)}-এর ফাইনাল পরীক্ষায় ${bnNum(Math.round(CONFIG.STAGE_EXAM.PASS * 100))}% পেতে হবে`;
  return `🔒 আগের লেসনের পরীক্ষায় ${Math.round(CONFIG.PASS_MARK * 100)}% পেলে খুলবে`;
}

/** ধাপের ফাইনাল পরীক্ষা খোলা? (মালিক/প্রিভিউতে সবসময়) */
export const isStageExamOpen = ch => unrestricted() || stageLessonsPassed(ch);

/** উদাহরণ ধাপ শেষ? আগে থেকে গেম খেলে ফেলা ছাত্রদের অগ্রগতি যেন আটকে না যায় */
/** নতুন ফরম্যাটের লেসন (সব লেসন): বোমা গেম নেই, নতুন বস, অপশনাল সমার্থক/বিপরীতার্থক পরীক্ষা */
export const isNewBoss = n => Number(n) <= (CONFIG.NEW_BOSS_MAX || 0);

export const examplesDone = p => !!(p.examples || p.fill > 0 || p.spell > 0 || p.storm > 0 || p.passed);

/** [flash, story, examples, fill, spell, storm] done? (step 6 = Boss Battle → p.passed) */
export function stepsDone(n) {
  if (unrestricted()) return [true, true, true, true, true, true];
  const p = lessonProgress(n);
  return [p.flash, p.story, examplesDone(p), p.fill > 0, p.spell > 0, isNewBoss(n) || p.storm > 0];
}

/** Step open? flash → story → examples → fill → spell → storm → boss. Duel & board open after flash cards. */
export function isStepOpen(n, step) {
  return stepsDone(n).slice(0, Math.min(step, 6)).every(Boolean);
}

export const STEP_INDEX = { flash: 0, story: 1, examples: 2, fill: 3, spell: 4, storm: 5, boss: 6, exam: 6, duel: 1, board: 0, synant: 1 };

/** Lesson numbers in order (for "next lesson" buttons). */
export const lessonNumbers = () => content.lessons.map(l => l.n);
