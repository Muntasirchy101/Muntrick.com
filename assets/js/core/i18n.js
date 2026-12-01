/* ==========================================================
   core/i18n.js — ইংরেজি ভার্সন (English version)
   ----------------------------------------------------------
   নতুন পেজগুলোতে সরাসরি tr('বাংলা', 'English') ব্যবহার হয়।
   পুরোনো পেজের বাংলা বোতাম/লেবেলগুলো এখানে অনুবাদ হয়:
     • DICT  — পুরো লেখা হুবহু মিললে (exact phrase)
     • RULES — সংখ্যা/নাম থাকা লেখা (regex)
   শেখার কনটেন্ট (বাংলা অর্থ, গল্প, Memory Link-এর বাংলা) কখনো
   অনুবাদ হয় না — ইংরেজি ভার্সনেও বাংলা অর্থ থাকে।
   যে অংশ কখনো অনুবাদ হবে না: class="keep" বা data-keep দিন।
   ========================================================== */
import { isEn } from './lang.js';
import { setToastTranslator } from './utils.js';
import { DICT, RULES } from './i18n-dict.js';

const BN = /[ঀ-৿]/;
const toLatin = s => s.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
const SKIP = 'script,style,code,textarea,.keep,[data-keep],.story,.fc .bn-mean,.mlink,.bnm';

/** একটা লেখা অনুবাদ — না পেলে আগের মতোই ফেরত */
export function trText(text) {
  if (!isEn() || !text || !BN.test(text)) return text;
  const lead = text.match(/^\s*/)[0], tail = text.match(/\s*$/)[0];
  const core = text.trim();
  if (DICT[core] != null) return lead + DICT[core] + tail;
  for (const [re, out] of RULES) {
    const m = core.match(re);
    if (!m) continue;
    if (out === null) return lead + toLatin(core) + tail;
    const r = typeof out === 'function' ? out(...m.slice(1).map(x => (x == null ? x : toLatin(x)))) : out;
    if (r != null) return lead + r + tail;
  }
  // শুধু সংখ্যা/৳ থাকলে ইংরেজি অঙ্ক
  if (!/[\u0980-\u09E5\u09F0-\u09F2\u09F4-\u09FF]/.test(core)) return lead + toLatin(core) + tail;
  if (window.MUNTRICK_I18N_DEBUG) (window.__missing ||= new Set()).add(core);
  return text;
}

/** HTML স্ট্রিং অনুবাদ (টোস্টের জন্য) */
function trHtml(html) {
  if (!isEn() || !BN.test(html)) return html;
  const box = document.createElement('div');
  box.innerHTML = html;
  translateDom(box);
  return box.innerHTML;
}

/** একটা অংশের সব লেখা, placeholder, title অনুবাদ */
export function translateDom(root) {
  if (!isEn() || !root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: n => (n.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : BN.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP)
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(n => { const v = trText(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; });
  root.querySelectorAll?.('[placeholder],[title],[aria-label]').forEach(el => {
    if (el.closest(SKIP)) return;
    ['placeholder', 'title', 'aria-label'].forEach(a => {
      const v = el.getAttribute(a);
      if (v && BN.test(v)) { const t = trText(v); if (t !== v) el.setAttribute(a, t); }
    });
  });
}

setToastTranslator(trHtml);

// দেরিতে বসানো অংশও (মোডাল, টাইমার, ফলাফল) অনুবাদ হয়
const mo = new MutationObserver(list => {
  if (!isEn()) return;
  for (const r of list) {
    r.addedNodes.forEach(n => {
      if (n.nodeType === 1) translateDom(n);
      else if (n.nodeType === 3 && BN.test(n.nodeValue) && !n.parentElement?.closest(SKIP)) {
        const v = trText(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v;
      }
    });
  }
});
export function watchDom() { mo.observe(document.body, { childList: true, subtree: true }); }
