/* ==========================================================
   core/auth.js — লগইন, সাইনআপ ও ডেটাবেস (Supabase, ঐচ্ছিক)
   ----------------------------------------------------------
   config.js-এ SUPABASE.URL আর ANON_KEY খালি থাকলে এই ফাইল কিছুই করে না —
   সাইট ডেটাবেস ছাড়াই চলে। দেওয়া থাকলে:
     • ইমেইল/পাসওয়ার্ডে সাইনআপ, লগইন, লগআউট, পাসওয়ার্ড রিসেট
     • অগ্রগতি `progress` টেবিলে সিঙ্ক (যেকোনো ডিভাইস থেকে একই অগ্রগতি)
     • `profiles.is_admin = true` হলে সব লেসন খোলা + এডমিন পাতা
     • `purchases` টেবিলে status='paid' থাকলে পেইড অধ্যায় খোলা
   টেবিলের গঠন: database/schema.sql
   ========================================================== */
import { CONFIG } from '../config.js';
import { state, replaceState, setRemoteSaver, useUser } from './store.js';
import { hash } from './utils.js';

export const auth = {
  enabled: Boolean(CONFIG.SUPABASE.URL && CONFIG.SUPABASE.ANON_KEY),   // Supabase (আসল সার্ভার)
  local: false,                                                         // Supabase না থাকলে: এই ব্রাউজারে ডেমো অ্যাকাউন্ট
  client: null,
  user: null,
  isAdmin: false,
  hasFullAccess: false
};

const listeners = new Set();
export const onAuthChange = fn => listeners.add(fn);
const notify = () => listeners.forEach(fn => fn(auth));

/** Load the Supabase library from the CDN and restore an existing session. */
export async function initAuth() {
  if (!auth.enabled) { initLocal(); return; }
  try {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    auth.client = createClient(CONFIG.SUPABASE.URL, CONFIG.SUPABASE.ANON_KEY);
    const { data } = await auth.client.auth.getSession();
    await setUser(data.session?.user || null);
    auth.client.auth.onAuthStateChange((_event, session) => setUser(session?.user || null));
  } catch (err) {
    console.error('Supabase init failed', err);
    auth.enabled = false;
    initLocal();
  }
}

/* ---------- লোকাল (ডেমো) অ্যাকাউন্ট ----------
   Supabase যুক্ত না থাকলে সাইন আপ/সাইন ইন এই ব্রাউজারেই সংরক্ষিত থাকে।
   এটা শুধু দেখানো/পরীক্ষার জন্য — আসল সাইটে Supabase যুক্ত করুন। */
const USERS_KEY = 'muntrick.users', SESSION_KEY = 'muntrick.session';
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
const passHash = (email, pass) => hash(email.toLowerCase() + '|' + pass + '|muntrick');
const localUser = (email, u) => ({ id: 'l' + hash(email.toLowerCase()), email, user_metadata: { full_name: u.name } });

function initLocal() {
  auth.local = true;
  const email = lsGet(SESSION_KEY, null);
  const u = email && lsGet(USERS_KEY, {})[email.toLowerCase()];
  auth.user = u ? localUser(email, u) : null;
  useUser(auth.user?.id || null);
}

async function setUser(user) {
  if (auth.user?.id === user?.id) return;
  auth.user = user;
  useUser(user?.id || null);
  auth.isAdmin = false;
  auth.hasFullAccess = false;
  setRemoteSaver(null);
  if (user) {
    await Promise.all([loadProfile(), loadPurchases(), loadRemoteProgress()]);
    setRemoteSaver(debounce(saveRemoteProgress, 1500));
  }
  notify();
}

/* ---------- Account actions (return { error }) ---------- */
export async function signUp(email, password, fullName) {
  if (auth.local) {
    email = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return { error: { message: 'সঠিক ইমেইল লিখুন' } };
    if (!fullName.trim()) return { error: { message: 'আপনার নাম লিখুন' } };
    const users = lsGet(USERS_KEY, {});
    if (users[email.toLowerCase()]) return { error: { message: 'এই ইমেইলে আগেই অ্যাকাউন্ট আছে — সাইন ইন করুন' } };
    users[email.toLowerCase()] = { name: fullName.trim(), pass: passHash(email, password), created: Date.now() };
    lsSet(USERS_KEY, users);
    return localLogin(email, users[email.toLowerCase()]);
  }
  const { error } = await auth.client.auth.signUp({
    email, password, options: { data: { full_name: fullName } }
  });
  return { error, needsConfirm: !error };
}
export async function signIn(email, password) {
  if (auth.local) {
    email = email.trim();
    const users = lsGet(USERS_KEY, {});
    const demo = CONFIG.DEMO_ACCOUNT;
    if (demo && email.toLowerCase() === demo.email.toLowerCase() && password === demo.password && !users[email.toLowerCase()]) {
      users[email.toLowerCase()] = { name: demo.name || 'Demo', pass: passHash(email, password), created: Date.now(), demo: true };
      lsSet(USERS_KEY, users);   // ডেমো অ্যাকাউন্ট প্রথমবার নিজে থেকে তৈরি হয়
    }
    const u = users[email.toLowerCase()];
    if (!u || u.pass !== passHash(email, password)) return { error: { message: 'ইমেইল বা পাসওয়ার্ড ভুল' } };
    return localLogin(email, u);
  }
  const { error } = await auth.client.auth.signInWithPassword({ email, password });
  return { error };
}
function localLogin(email, u) {
  lsSet(SESSION_KEY, email);
  auth.user = localUser(email, u);
  useUser(auth.user.id);
  notify();
  return { error: null };
}
export async function signOut() {
  if (auth.local) { lsSet(SESSION_KEY, null); auth.user = null; useUser(null); notify(); return; }
  await auth.client.auth.signOut();
}
export async function resetPassword(email) {
  if (auth.local) return { error: { message: 'ডেমো অ্যাকাউন্টে পাসওয়ার্ড রিসেট নেই — নতুন অ্যাকাউন্ট খুলুন' } };
  const { error } = await auth.client.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  return { error };
}
export const userName = () => auth.user?.user_metadata?.full_name || (auth.user?.email || '').split('@')[0] || '';

/* ---------- Profile / purchases ---------- */
async function loadProfile() {
  const { data } = await auth.client.from('profiles').select('is_admin').eq('id', auth.user.id).maybeSingle();
  auth.isAdmin = Boolean(data?.is_admin);
}
export async function loadPurchases() {
  const { data } = await auth.client.from('purchases').select('id').eq('user_id', auth.user.id).eq('status', 'paid').limit(1);
  auth.hasFullAccess = Boolean(data && data.length);
}

/* ---------- Progress sync ---------- */
async function loadRemoteProgress() {
  const { data } = await auth.client.from('progress').select('data').eq('user_id', auth.user.id).maybeSingle();
  if (data?.data) replaceState(mergeProgress(state, data.data));
  else await saveRemoteProgress(state);   // first login: upload this device's progress
}

async function saveRemoteProgress(s) {
  if (!auth.user) return;
  const { error } = await auth.client.from('progress')
    .upsert({ user_id: auth.user.id, data: s, updated_at: new Date().toISOString() });
  if (error) console.warn('progress sync failed', error.message);
}

/** Combine two devices' progress without losing anything. */
function mergeProgress(local, remote) {
  const out = { ...local, ...remote };
  out.points = Math.max(local.points || 0, remote.points || 0);
  out.known = { ...(local.known || {}), ...(remote.known || {}) };
  out.wrong = { ...(local.wrong || {}), ...(remote.wrong || {}) };
  out.enrolled = { ...(local.enrolled || {}), ...(remote.enrolled || {}) };
  out.lessons = { ...(remote.lessons || {}) };
  Object.entries(local.lessons || {}).forEach(([n, l]) => {
    const r = out.lessons[n] || {};
    out.lessons[n] = {
      flash: l.flash || r.flash, story: l.story || r.story, passed: l.passed || r.passed,
      fill: Math.max(l.fill || 0, r.fill || 0), spell: Math.max(l.spell || 0, r.spell || 0),
      storm: Math.max(l.storm || 0, r.storm || 0), duel: Math.max(l.duel || 0, r.duel || 0),
      exam: Math.max(l.exam || 0, r.exam || 0)
    };
  });
  // দৈনিক রিভিশন সূচি: যে ডিভাইসে বেশি রিভিশন হয়েছে সেটা রাখা
  out.srs = { ...(remote.srs || {}) };
  Object.entries(local.srs || {}).forEach(([n, l]) => {
    const r = out.srs[n];
    if (!r || (l.stage || 0) > (r.stage || 0)) out.srs[n] = l;
  });
  const ld = local.daily || {}, rd = remote.daily || {};
  out.daily = (ld.last || '') >= (rd.last || '') ? ld : rd;
  return out;
}

function debounce(fn, ms) {
  let t;
  return arg => { clearTimeout(t); t = setTimeout(() => fn(arg), ms); };
}
