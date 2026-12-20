/* ==========================================================
   core/points.js — পয়েন্টের নিয়ম এক জায়গায়
   ----------------------------------------------------------
   • earnOnce(key, n)   — একটা মাইলফলকে একবারই পয়েন্ট (যেমন L5.flash)
   • earnBest(key, n)   — "সেরা" পয়েন্ট; আগের চেয়ে বেশি হলে শুধু বাড়তিটুকু
   • earnPractice(n)    — অনুশীলনের পয়েন্ট, দিনে সর্বোচ্চ PRACTICE_DAY_CAP
   • recalcPoints(s)    — পুরনো অগ্রগতি থেকে নতুন নিয়মে পয়েন্ট নতুন করে হিসাব
   ========================================================== */
import { state, save, todayStr, setRecalcHook } from './store.js';
import { addPoints } from './ui.js';
import { CONFIG } from '../config.js';

const P = () => CONFIG.POINTS;
const earned = () => (state.earned = state.earned || {});

export function earnOnce(key, n, ev) {
  if (!n || earned()[key]) return 0;
  earned()[key] = n;
  addPoints(n, ev);
  return n;
}

export function earnBest(key, n, ev) {
  const prev = earned()[key] || 0;
  if (n <= prev) return 0;
  earned()[key] = n;
  addPoints(n - prev, ev);
  return n - prev;
}

export function earnPractice(n = P().PRACTICE_CORRECT, ev) {
  const t = todayStr();
  const d = state.practice && state.practice.day === t ? state.practice : (state.practice = { day: t, pts: 0 });
  const room = P().PRACTICE_DAY_CAP - d.pts;
  if (room <= 0 || n <= 0) return 0;
  const g = Math.min(n, room);
  d.pts += g;
  addPoints(g, ev);
  return g;
}

/** বস ব্যাটলের নম্বর অনুযায়ী বোনাস */
export const bossBonus = pct => (P().BOSS_GRADE.find(([min]) => pct >= min) || [0, 0])[1];

/** ধাপের ফাইনাল পরীক্ষার নম্বর অনুযায়ী বোনাস */
export const stageBonus = pct => ((P().STAGE_GRADE || []).find(([min]) => pct >= min) || [0, 0])[1];

/** টানা দিনের মাইলফলক (৩, ৭, ১৪, ৩০) — প্রতিটা ধারায় একবার */
export function streakBonus() {
  const st = state.daily?.streak || 0;
  const n = P().STREAK[st];
  if (!n) return 0;
  return earnOnce(`streak.${st}.${state.daily.last}`, n);
}

/** নতুন নিয়মে পুরো পয়েন্ট আবার হিসাব (মাইগ্রেশনে একবার) — কোনো অর্জিত মাইলফলক হারায় না */
setRecalcHook(s => recalcPoints(s));

export function recalcPoints(s) {
  const p = CONFIG.POINTS, e = {};
  let total = 0;
  const give = (k, n) => { if (n) { e[k] = n; total += n; } };
  for (const [n, L] of Object.entries(s.lessons || {})) {
    if (!L) continue;
    if (L.flash) give(`L${n}.flash`, p.FLASH_DONE);
    if (L.story) give(`L${n}.story`, p.STORY);
    if (L.examples || L.fill > 0 || L.passed) give(`L${n}.examples`, p.EXAMPLES);
    for (const slot of ['fill', 'spell', 'storm']) {
      const lv = Math.min(3, Math.max(0, Number(L[slot]) || 0));
      for (let i = 0; i < lv; i++) give(`L${n}.${slot}${i}`, p.GAME_LEVEL[i]);
    }
    if (L.passed) { give(`L${n}.boss`, p.BOSS_PASS); give(`L${n}.bossGrade`, bossBonus(L.exam || 0)); }
  }
  for (const [ch, S] of Object.entries(s.stages || {})) {
    if (S?.passed) { give(`S${ch}.pass`, p.STAGE_PASS); give(`S${ch}.grade`, stageBonus(S.best || 0)); }
  }
  for (const r of Object.values(s.srs || {})) total += (r?.log?.length || 0) * (p.DAILY_REVIEW + 5);
  s.earned = e;
  s.pointsOld = s.points;
  s.points = total;
  return s;
}
