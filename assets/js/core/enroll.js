/* ==========================================================
   core/enroll.js — কোর্স কেনা / এনরোল (কুপন সহ)
   ----------------------------------------------------------
   • state.enrolled[courseId] = { at, price, paid, coupon }
   • আসল পেমেন্ট (ডেটাবেস + SSLCommerz) চালু থাকলে auth.hasFullAccess
     দিয়েও কোর্স খোলা ধরা হয়।
   ⚠ কুপন যাচাই এখানে ব্রাউজারে হচ্ছে (ডেমো)। আসল সাইটে কুপন
     সার্ভারে (payment-init ফাংশনে) যাচাই করতে হবে, নইলে কেউ
     কোড দেখে ফেলতে পারে।
   ========================================================== */
import { CONFIG } from '../config.js';
import { state, save } from './store.js';
import { auth } from './auth.js';

export function isEnrolled(courseId = 'vocab') {
  return Boolean(state.enrolled?.[courseId]) || auth.hasFullAccess || auth.isAdmin;
}

/** কুপন মিলিয়ে ছাড় হিসাব। ফেরত: { ok, off, total, code, note } */
export function applyCoupon(code, price) {
  const c = (CONFIG.COUPONS || {})[String(code || '').trim().toUpperCase()];
  if (!c) return { ok: false, off: 0, total: price };
  const off = Math.min(price, c.percent != null ? Math.round(price * c.percent / 100) : (c.amount || 0));
  return { ok: true, off, total: price - off, code: String(code).trim().toUpperCase(), note: c.note || '' };
}

export function enroll(courseId, info) {
  state.enrolled = { ...(state.enrolled || {}), [courseId]: { at: new Date().toISOString(), ...info } };
  save();
}
