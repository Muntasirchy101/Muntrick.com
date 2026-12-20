/* ==========================================================
   core/stage.js — ধাপের ফাইনাল পরীক্ষা (Stage final exam)
   ----------------------------------------------------------
   প্রতিটা ধাপ (লেভেল/অধ্যায়) শেষে একটা বড় পরীক্ষা:
     • খোলে: ধাপের সব লেসন পাস করলে
     • ৫০টি কঠিন প্রশ্ন, শুধু ওই ধাপের শব্দ থেকে — যে শব্দে বেশি ভুল
       হয়েছে আর যেগুলো কঠিন, সেগুলো আগে আসে
     • STAGE_EXAM.PASS (৬০%) পেলে পরের ধাপের প্রথম লেসন খোলে
   আগে থেকেই পরের ধাপে পৌঁছে যাওয়া ছাত্রদের অগ্রগতি আটকায় না।
   ========================================================== */
import { CONFIG } from '../config.js';
import { content, allWords } from './data.js';
import { state, lessonProgress, stageProgress } from './store.js';
import { hash } from './utils.js';

export const stageLessons = ch => content.lessons.filter(l => l.ch === Number(ch));
export const firstLessonOf = ch => stageLessons(ch)[0] || null;
const chapters = () => [...new Set(content.lessons.map(l => l.ch))].sort((a, b) => a - b);
export const nextChapter = ch => chapters().find(c => c > Number(ch)) ?? null;
export const prevChapter = ch => [...chapters()].reverse().find(c => c < Number(ch)) ?? null;

/** এই লেসনটি কোনো ধাপের প্রথম লেসন হলে আগের ধাপের নম্বর, নইলে null */
export function gateBefore(n) {
  const l = content.lessons.find(x => x.n === Number(n));
  if (!l || firstLessonOf(l.ch)?.n !== l.n) return null;
  return prevChapter(l.ch);
}

/** ধাপের সব লেসন পাস হয়েছে? (তখনই পরীক্ষা খোলে) */
export const stageExamReady = ch => stageLessons(ch).every(l => lessonProgress(l.n).passed);
export const stagePassed = ch => !!state.stages?.[ch]?.passed;

/** পুরনো ছাত্র: এই নিয়মের আগেই পরের ধাপে কাজ শুরু করে ফেলেছে → তালা দেবো না */
function alreadyInside(ch) {
  return content.lessons.some(l => l.ch >= ch && (() => {
    const p = state.lessons?.[l.n];
    return p && (p.passed || p.flash || p.story);
  })());
}

/** n লেসনের সামনে ধাপ-পরীক্ষার তালা আছে? (তালা থাকলে আগের ধাপের নম্বর) */
export function stageLockFor(n) {
  const prev = gateBefore(n);
  if (prev == null) return null;
  const ch = content.lessons.find(x => x.n === Number(n)).ch;
  if (stagePassed(prev) || alreadyInside(ch)) return null;
  return prev;
}

/* ---------- কোন ৫০টি শব্দ আসবে ---------- */
/** শব্দ কতটা কঠিন (০–৩): লম্বা, বেশি অক্ষর-ধ্বনি, ধাপের শেষের দিকের লেসন */
function hardness(w, ls) {
  const len = w.word.replace(/[^a-z]/gi, '').length;
  const syl = (w.word.toLowerCase().match(/[aeiouy]+/g) || []).length;
  const pos = ls.findIndex(l => l.n === w._n) / Math.max(1, ls.length - 1);
  return Math.min(1.2, Math.max(0, (len - 5) * 0.2)) + Math.min(1, Math.max(0, (syl - 2) * 0.35)) + pos * 0.8;
}

/** দুর্বলতা: এখনো রিভিশনে আছে (wrong), মোট কতবার ভুল (miss), লেসনের বস পরীক্ষায় কম নম্বর */
export function weakness(w) {
  const wrong = state.wrong?.[w.word] || 0, miss = state.miss?.[w.word] || 0;
  const boss = lessonProgress(w._n).exam || 0;
  return wrong * 3 + Math.min(6, miss) * 1.5 + (boss && boss < 85 ? (85 - boss) / 12 : 0);
}

/** ধাপের পরীক্ষার শব্দ — দুর্বল + কঠিন আগে, তারপর বাকিগুলো থেকে মিশিয়ে (প্রতিবার একটু আলাদা) */
export function stageWords(ch, count = CONFIG.STAGE_EXAM.QUESTIONS) {
  const ls = stageLessons(ch);
  const seed = Date.now();
  const words = allWords().filter(w => w._ch === Number(ch)).map(w => {
    const weak = weakness(w);
    const jitter = (hash(w.word + seed) % 1000) / 1000 * 1.6;   // একই শব্দ যেন প্রতিবার একই ক্রমে না আসে
    return { ...w, _weak: weak >= 3, _score: weak * 1.4 + hardness(w, ls) + jitter };
  }).sort((a, b) => b._score - a._score);
  // ৭০% দুর্বল/কঠিন থেকে, বাকি ৩০% পুরো ধাপের এলোমেলো শব্দ — যাতে সব লেসন থেকেই প্রশ্ন আসে
  const top = words.slice(0, Math.round(count * 0.7));
  const rest = words.slice(top.length).sort(() => Math.random() - 0.5).slice(0, count - top.length);
  let list = [...top, ...rest];
  while (list.length < count && words.length) list = [...list, ...words.slice(0, count - list.length)];
  return list;
}

/** এখন যে ধাপের ফাইনাল পরীক্ষা বাকি (সব লেসন পাস, পরীক্ষা পাস হয়নি, আর সেটা পরের ধাপ আটকে রেখেছে) */
export function pendingStage() {
  for (const ch of chapters()) {
    if (stagePassed(ch) || !stageExamReady(ch)) continue;
    const nc = nextChapter(ch);
    if (nc == null || stageLockFor(firstLessonOf(nc).n) === ch) return ch;
  }
  return null;
}

export { stageProgress };
