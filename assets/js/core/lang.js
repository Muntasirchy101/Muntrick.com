/* ==========================================================
   core/lang.js — ভাষা (বাংলা / English) ও থিম (light / dark)
   শুধু অবস্থা রাখে; অনুবাদের কাজ core/i18n.js-এ।
   ========================================================== */
const LKEY = 'muntrick.lang', TKEY = 'muntrick.theme';
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

let lang = get(LKEY) === 'en' ? 'en' : 'bn';
export const getLang = () => lang;
export const isEn = () => lang === 'en';
export function setLang(l) { lang = l === 'en' ? 'en' : 'bn'; set(LKEY, lang); document.documentElement.lang = lang; }

/** বাংলা আর ইংরেজি দুটো লেখা দিন — যে ভাষা চালু, সেটা ফেরত দেয় */
export const tr = (bn, en) => (lang === 'en' ? en : bn);

let theme = get(TKEY) || (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
export const getTheme = () => theme;
export function setTheme(t) { theme = t === 'dark' ? 'dark' : 'light'; set(TKEY, theme); document.documentElement.dataset.theme = theme; }

// পেজ খোলার সাথে সাথে প্রয়োগ (ঝলকানি এড়াতে)
document.documentElement.lang = lang;
document.documentElement.dataset.theme = theme;
