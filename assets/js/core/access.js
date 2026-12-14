/* ==========================================================
   core/access.js — কে কোন লেসন খুলতে পারবে (unlock rules)
   ----------------------------------------------------------
   ক্রম:  ১) মালিক/এডমিন  → সব খোলা
          ২) preview মোড  → সব খোলা
          ৩) পেইড অধ্যায় কেনা না থাকলে → 💳 কিনতে হবে (PAYWALL চালু থাকলে)
          ৪) আগের লেসনের পরীক্ষায় PASS_MARK (৬০%) পেলে পরের লেসন খোলে
          ৫) লেসনের ভেতরে ধাপগুলো ক্রমানুসারে খোলে
   ========================================================== */
import { CONFIG } from '../config.js';
import { hash } from './utils.js';
import { lessonProgress } from './store.js';
import { content, prevLesson } from './data.js';
import { auth } from './auth.js';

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
  return !prev || lessonProgress(prev.n).passed;
}

/** [flash, story, fill, spell, storm] done? (step 5 = Boss Battle → p.passed) */
export function stepsDone(n) {
  if (unrestricted()) return [true, true, true, true, true];
  const p = lessonProgress(n);
  return [p.flash, p.story, p.fill > 0, p.spell > 0, p.storm > 0];
}

/** Step open? flash → story → fill → spell → storm → boss. Duel & board open after flash cards. */
export function isStepOpen(n, step) {
  return stepsDone(n).slice(0, Math.min(step, 5)).every(Boolean);
}

export const STEP_INDEX = { examples: 0, flash: 0, story: 1, fill: 2, spell: 3, storm: 4, boss: 5, exam: 5, duel: 1, board: 0 };

/** Lesson numbers in order (for "next lesson" buttons). */
export const lessonNumbers = () => content.lessons.map(l => l.n);
