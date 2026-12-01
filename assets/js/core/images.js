/* ==========================================================
   core/images.js — শব্দের ছবি: দেখানো + আগাম লোড (preload)
   ----------------------------------------------------------
   সমস্যা ছিল: ছবি কার্ড খোলার পরে ডাউনলোড শুরু হতো, তাই ½ সেকেন্ড দেরি।
   সমাধান: লেসন খুললেই ওই লেসনের সব ছবি ব্রাউজারে আগাম নামিয়ে রাখা হয়।
   preload-এ একই srcset/sizes দেওয়া হয়, তাই মোবাইল যেটা (480 বা 720)
   দেখাবে ঠিক সেটাই আগে নামে — ক্যাশ থেকে সাথে সাথে দেখায়।
   ========================================================== */
import { esc } from './utils.js';

export const SIZES = '(max-width:600px) 60vw, 300px';
const srcset = (b) => `${b}-480.webp 480w, ${b}-720.webp 720w`;

const cache = new Map(); // base path -> HTMLImageElement (decoded)

/** Start downloading + decoding pictures for these words (no-op if already done). */
export function preloadWords(words = []) {
  for (const w of words) {
    if (!w || !w.img || cache.has(w.img)) continue;
    const im = new Image();
    im.decoding = 'async';
    im.sizes = SIZES;           // same choice rules as the real <img>
    im.srcset = srcset(w.img);
    im.src = `${w.img}-480.jpg`; // fallback for browsers without WebP
    cache.set(w.img, im);
    if (im.decode) im.decode().catch(() => {});
  }
}

/** True when the picture is already downloaded (show it without fade). */
const isReady = (w) => { const im = cache.get(w.img); return !!(im && im.complete && im.naturalWidth); };

/** Responsive, SEO-friendly picture: WebP 480/720 + JPEG fallback, fixed size, alt text. */
export function picture(w, cls = '') {
  const b = esc(w.img), alt = esc(`${w.word} — ${w.en} (${w.bn})`);
  const ready = isReady(w);
  return `<picture class="wpic${ready ? ' ready' : ''}">
    <source type="image/webp" srcset="${srcset(b)}" sizes="${SIZES}">
    <img${cls ? ` class="${cls}"` : ''} src="${b}-480.jpg" width="480" height="480" alt="${alt}"
         decoding="async" fetchpriority="high">
  </picture>`;
}

// Fade a picture in once it has loaded (one listener for the whole page, no inline handlers).
document.addEventListener('load', (e) => {
  const p = e.target && e.target.closest && e.target.closest('picture.wpic');
  if (p) p.classList.add('ready');
}, true);
