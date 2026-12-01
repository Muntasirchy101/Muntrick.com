/* ==========================================================
   core/protect.js — সাধারণ কপি/ডাউনলোড প্রতিরোধ (deterrent)
   • রাইট-ক্লিক মেনু বন্ধ (লেখার ঘরে কপি-পেস্ট চালু থাকে)
   • F12, Ctrl+Shift+I/J/C/K, Ctrl+U, Ctrl+S বন্ধ
   • ছবি/ভিডিও টেনে নামানো (drag) বন্ধ
   ⚠ এটা সাধারণ ব্যবহারকারীকে আটকায়, দক্ষ কাউকে নয় —
     ব্রাউজারের মেনু থেকে DevTools খোলা কোনো ওয়েবসাইট বন্ধ করতে পারে না।
   মালিক মোডে (owner) এগুলো বন্ধ থাকে, যাতে আপনি নিজে কাজ করতে পারেন।
   CONFIG.PROTECT = false করলে পুরোটা বন্ধ।
   ========================================================== */
import { CONFIG } from '../config.js';
import { toast } from './utils.js';

const editable = el => el && (el.closest('input, textarea, select, [contenteditable="true"]'));

export function initProtect(isOwner = false) {
  if (CONFIG.PROTECT === false || isOwner) return;
  document.documentElement.classList.add('protected');

  document.addEventListener('contextmenu', e => {
    if (editable(e.target)) return;
    e.preventDefault();
  });

  document.addEventListener('keydown', e => {
    const k = (e.key || '').toLowerCase();
    const ctrl = e.ctrlKey || e.metaKey;
    const blocked =
      k === 'f12' ||
      (ctrl && e.shiftKey && ['i', 'j', 'c', 'k'].includes(k)) ||
      (ctrl && e.altKey && ['i', 'j', 'c'].includes(k)) ||      // Mac: Cmd+Opt+I
      (ctrl && ['u', 's'].includes(k));
    if (blocked) { e.preventDefault(); e.stopPropagation(); toast('🔒 এই অপশনটি বন্ধ'); }
  }, true);

  document.addEventListener('dragstart', e => {
    if (e.target.closest?.('img, video, picture, .vslot, .vmodal')) e.preventDefault();
  });
}
