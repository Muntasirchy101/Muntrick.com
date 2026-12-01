/* ==========================================================
   core/utils.js — ছোট সাহায্যকারী ফাংশন (small helpers)
   DOM shortcut, HTML escape, shuffle, Bangla digits, toast,
   timer format, hash, Memory-Link formatting, fill-in-the-blank.
   ========================================================== */

/** document.querySelector shortcut */
export const $ = (sel, root = document) => root.querySelector(sel);
/** document.querySelectorAll as array */
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** HTML-escape any value before putting it inside a template string. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

import { isEn } from './lang.js';

/** 123 → ১২৩ (ইংরেজি ভার্সনে 123-ই থাকে) */
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
export const bnNum = n => (isEn() ? String(n) : String(n).replace(/\d/g, d => BN_DIGITS[d]));

/** seconds → m:ss */
export const fmtTime = s => {
  s = Math.max(0, s);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};

let toastTr = null;
/** i18n.js এটা সেট করে, যাতে টোস্টের লেখাও ইংরেজিতে অনুবাদ হয় */
export const setToastTranslator = fn => { toastTr = fn; };

/** Small notification at the bottom of the screen. */
export function toast(html, ms = 2600) {
  const d = document.createElement('div');
  d.className = 'toast';
  d.innerHTML = toastTr ? toastTr(String(html)) : html;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), ms);
}

/** cyrb53 — fast non-cryptographic string hash (used for the owner key). */
export function hash(str, seed = 0) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0, ch; i < str.length; i++) {
    ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

/**
 * Memory Link formatting:
 *   [meaning]      → underlined meaning (+ optional Bangla in brackets)
 *   UPPERCASE word → red keyword
 */
export function memoryLinkHtml(text, bangla = '') {
  let t = esc(text).replace(/\[(.+?)\]/,
    (_, m) => `<u>${m}</u>` + (bangla ? ` <span class="tbn">(${esc(bangla)})</span>` : ''));
  return t.replace(/\b([A-Z]{2,}(?:[- ][A-Z]{2,})*)\b/g, '<span class="kw">$1</span>');
}

/**
 * Replace the target word (or its inflected form) in a sentence with a blank.
 * Returns { html, answer } — answer is the exact form found in the sentence.
 */
export function blankify(sentence, word) {
  const w = word.toLowerCase();
  const stem = w.length > 5 ? w.slice(0, Math.max(4, w.length - 3)) : w.slice(0, Math.max(3, w.length - 1));
  const re = new RegExp('\\b(' + stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "[\\w'’-]*)", 'i');
  const m = sentence.match(re);
  const blank = '<span class="blank" data-blank>______</span>';
  if (!m) return { html: esc(sentence) + ' ' + blank, answer: word };
  return { html: esc(sentence.replace(re, '§')).replace('§', blank), answer: m[1] };
}

/** Today's date as YYYY-MM-DD */
export const today = () => new Date().toISOString().slice(0, 10);
