/* ==========================================================
   core/data.js — কনটেন্ট লোড ও খোঁজা (content loading)
   data/data.json  +  এডমিন প্যানেল থেকে ব্রাউজারে যোগ করা লেসন
   (localStorage 'wordsmith.custom') একসাথে মিলিয়ে ব্যবহার করা হয়।
   data.json-এর ফরম্যাট: docs/DATA_FORMAT.md দেখুন।
   ========================================================== */
import { CONFIG } from '../config.js';

const CUSTOM_KEY = 'wordsmith.custom';

/** Raw file content and locally-added content */
let base = { version: 1, chapters: {}, notices: [], lessons: [] };
let custom = { chapters: {}, notices: [], lessons: [] };

/** Merged, ready-to-use content */
export const content = { chapters: {}, notices: [], lessons: [] };

/** কোর্সের তালিকা (data/courses.json) — নতুন কোর্স যোগ করতে ওই ফাইলে একটা লাইন দিন */
export let courses = [];
async function loadCourses() {
  try {
    const r = await fetch('data/courses.json?v=' + Date.now());
    if (r.ok) courses = await r.json();
  } catch { /* ignore */ }
  if (!courses.length) courses = [{ id: 'vocab', live: true, route: 'home', icon: 'book', title: 'ইংরেজি ভোকাবুলারি', en: 'Vocabulary Mastery', desc: '' }];
}

export async function loadContent() {
  await loadCourses();
  const synReq = fetch('data/synant.json?v=' + Date.now()).then(r => r.ok ? r.json() : {}).catch(() => ({}));
  const disReq = fetch('data/distract.json?v=' + Date.now()).then(r => r.ok ? r.json() : {}).catch(() => ({}));
  const res = await fetch(CONFIG.DATA_URL + '?v=' + Date.now());
  if (!res.ok) throw new Error('data.json লোড হয়নি: ' + res.status);
  const d = await res.json();
  synant = await synReq;
  distract = await disReq;
  base = Array.isArray(d) ? { chapters: {}, notices: [], lessons: d } : { ...base, ...d };
  try { custom = { ...custom, ...JSON.parse(localStorage.getItem(CUSTOM_KEY) || '{}') }; } catch { /* ignore */ }
  merge();
}

/** সমার্থক/বিপরীতার্থক (data/synant.json): { word: { s: [[en, bn]…], a: [[en, bn]…] } } */
let synant = {};
/** বাক্য-প্রশ্নের হাতে বাছাই করা ভুল অপশন (data/distract.json): { word: [[en, bn] ×3] } — বাক্যে কোনোভাবেই বসে না, কিন্তু দেখতে কাছাকাছি */
let distract = {};
export const hasSynAnt = w => !!(synant[w.word] && (synant[w.word].s?.length || synant[w.word].a?.length));

function merge() {
  content.chapters = { ...base.chapters, ...custom.chapters };
  const byNo = {};
  [...base.lessons, ...custom.lessons].forEach(l => { byNo[l.n] = l; });
  content.lessons = Object.values(byNo).sort((a, b) => a.n - b.n);
  for (const l of content.lessons) for (const w of l.words) {
    const x = synant[w.word];
    if (x) { w.syn = x.s || []; w.ant = x.a || []; if (x.f !== undefined) w.sfit = x.f; }
    if (distract[w.word]) w.dis = distract[w.word];
  }
  content.notices = [...base.notices, ...custom.notices].sort((a, b) => b.date.localeCompare(a.date));
  content.version = base.version;
  content.saga = base.saga || null;
}

/* ---------- Queries ---------- */
export const lessonByNo = n => content.lessons.find(l => l.n === Number(n));
export const nextLesson = n => content.lessons.find(l => l.n > Number(n));
export const prevLesson = n => [...content.lessons].reverse().find(l => l.n < Number(n));
export const chapterNumbers = () => [...new Set(content.lessons.map(l => l.ch))].sort((a, b) => a - b);

/** Every word with its lesson number attached as _n */
export function allWords() {
  return content.lessons.flatMap(l => l.words.map(w => ({ ...w, _n: l.n, _ch: l.ch })));
}
export const findWord = word => allWords().find(w => w.word === word);

/* ---------- Admin (local edits) ---------- */
export const customContent = () => custom;
export function saveCustom(next) {
  custom = next;
  try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(custom)); } catch { /* ignore */ }
  merge();
}

/** Full merged data — admin exports this and replaces data/data.json on the server */
export function exportFullData() {
  return JSON.stringify({
    version: (base.version || 1) + 1,
    chapters: content.chapters,
    notices: content.notices,
    lessons: content.lessons
  });
}
