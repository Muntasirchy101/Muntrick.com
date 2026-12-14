/* ==========================================================
   core/similar.js — "কাছাকাছি অর্থের" ভুল অপশন বাছাই
   ----------------------------------------------------------
   প্রশ্ন কঠিন করার জন্য ভুল অপশনগুলো এলোমেলো না দিয়ে এমন শব্দ দেওয়া হয়
   যাদের অর্থ, ধরন (noun/verb/adj) বা চেহারা আসল শব্দের কাছাকাছি।
   স্কোর = ইংরেজি সংজ্ঞায় মিল + বাংলা অর্থে মিল + একই parts of speech
           + একই প্রথম অক্ষর / প্রায় একই দৈর্ঘ্য।
   কিন্তু যার অর্থ প্রায় হুবহু এক (তাহলে দুটো উত্তরই ঠিক হয়ে যেত) —
   সেটা বাদ দেওয়া হয়।
   একই কোড assets/arcade/*.html-এও আছে (iframe-এ মডিউল ইমপোর্ট হয় না)।
   ========================================================== */
const STOP = new Set('a an the of to or and in on for with by be is are was something someone somebody very not that which who from as at its it into one way kind thing make made being having'.split(' '));
const enTok = w => new Set(((w.en || '').toLowerCase().match(/[a-z]+/g) || []).filter(t => t.length > 2 && !STOP.has(t)));
const bnTok = w => new Set((w.bn || '').split(/[\s,;।/()।\-—]+/).filter(t => t.length > 1));
const jac = (a, b) => { if (!a.size || !b.size) return 0; let i = 0; a.forEach(x => { if (b.has(x)) i++; }); return i / (a.size + b.size - i); };
const pos0 = p => String(p || '').toLowerCase().split(/[\/ (]/)[0];

/** দুই শব্দ কতটা কাছাকাছি (বড় = বেশি কাছাকাছি) */
export function closeness(w, x) {
  return 4 * jac(enTok(w), enTok(x)) + 4 * jac(bnTok(w), bnTok(x))
    + (pos0(w.pos) && pos0(w.pos) === pos0(x.pos) ? 1.5 : 0)
    + (x.word[0] === w.word[0] ? 0.6 : 0) + (Math.abs(x.word.length - w.word.length) <= 2 ? 0.3 : 0);
}

/** অর্থ এতটাই এক যে দুটোই সঠিক হয়ে যাবে? */
const phrases = w => (w.bn || '').split(/[,;]/).map(t => t.replace(/\(.*?\)/g, '').trim()).filter(Boolean);
export function sameMeaning(w, x) {
  if (x.word === w.word || (x.bn && x.bn === w.bn)) return true;
  const P = new Set(phrases(w));
  if (phrases(x).some(t => P.has(t))) return true;          // একই অর্থ-বাক্যাংশ ("বাধা দেওয়া")
  // এক শব্দের অর্থ (যেমন "অশুভ", "উদার") অন্যটির অর্থে থাকলে — দুটোই ঠিক হয়ে যেত
  const tx = bnTok(x), tw = bnTok(w);
  if ([...P].some(t => !/\s/.test(t) && tx.has(t)) || phrases(x).some(t => !/\s/.test(t) && tw.has(t))) return true;
  return jac(bnTok(w), bnTok(x)) >= 0.5 || jac(enTok(w), enTok(x)) >= 0.5;
}

/** w-এর জন্য n-টা কঠিন ভুল অপশন (কাছাকাছি অর্থের, কিন্তু আলাদা) */
export function similarWords(w, n, pool) {
  const seen = new Set([w.word]), cand = [];
  for (const x of pool) { if (!x || !x.word || seen.has(x.word) || sameMeaning(w, x)) continue; seen.add(x.word); cand.push(x); }
  // সবচেয়ে কাছের ১২টার মধ্যে থেকে এলোমেলো বাছাই — প্রতিবার একই অপশন যেন না আসে
  const top = cand.map(x => [x, closeness(w, x) + Math.random() * 0.4]).sort((a, b) => b[1] - a[1]).slice(0, Math.max(n * 3, 12));
  for (let i = top.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [top[i], top[j]] = [top[j], top[i]]; }
  return top.sort((a, b) => b[1] - a[1] - (Math.random() - 0.5) * 1.2).slice(0, n).map(t => t[0]);
}
