/* ==========================================================
   core/payments.js — বিকাশ / নগদ পেমেন্ট শুরু (client side)
   ----------------------------------------------------------
   ব্রাউজার কখনো নিজে "পেমেন্ট সফল" ঘোষণা করে না। ধাপ:
     ১) startPurchase() → Supabase Edge Function `payment-init`
        (supabase/functions/payment-init) SSLCommerz সেশন বানায়
     ২) ব্যবহারকারী SSLCommerz পেজে বিকাশ/নগদ/কার্ডে টাকা দেয়
     ৩) SSLCommerz সার্ভার → `payment-ipn` ফাংশন → টাকা যাচাই করে
        purchases টেবিলে status='paid' লেখে, তারপর সাইটে ফেরত পাঠায়
        (#payment-success / #payment-failed)
   ========================================================== */
import { auth, loadPurchases } from './auth.js';
import { toast } from './utils.js';

export async function startPurchase() {
  if (!auth.enabled) { toast('পেমেন্ট চালু নেই — ডেটাবেস যুক্ত করা হয়নি'); return; }
  if (!auth.user) { location.hash = 'account'; toast('কিনতে আগে লগইন করুন'); return; }
  toast('⏳ পেমেন্ট পেজ খোলা হচ্ছে…');
  const { data, error } = await auth.client.functions.invoke('payment-init', { body: {} });
  if (error || !data?.url) {
    console.error(error || data);
    toast('❌ পেমেন্ট শুরু করা যায়নি। পরে আবার চেষ্টা করুন।');
    return;
  }
  location.href = data.url;   // SSLCommerz checkout (bKash, Nagad, Rocket, cards)
}

/** Called on #payment-success — re-checks the database. */
export async function refreshPurchase() {
  if (auth.user) await loadPurchases();
  return auth.hasFullAccess;
}
