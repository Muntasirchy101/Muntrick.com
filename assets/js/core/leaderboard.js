/* ==========================================================
   core/leaderboard.js — লিডারবোর্ড (প্রতি লেসন, প্রতি খেলা)
   ----------------------------------------------------------
   • এই ডিভাইসের সেরা স্কোর → state.lb  (সবসময় কাজ করে)
   • লগইন + Supabase চালু থাকলে → `scores` টেবিলে সবার স্কোর
     (database/schema.sql দেখুন) — তখন "সবার মধ্যে" ট্যাবও দেখায়
   ========================================================== */
import { state, save } from './store.js';
import { auth, userName } from './auth.js';

export const GAMES = {
  boss:  { icon: '👹', bn: 'বস ব্যাটল',        en: 'Boss Battle' },
  storm: { icon: '⏱️', bn: '৬০ সেকেন্ড ঝড়',     en: '60-second Storm' },
  spell: { icon: '🔤', bn: 'বানান যুদ্ধ',       en: 'Spelling War' },
  fill:  { icon: '📖', bn: 'গল্পের খালি ঘর',    en: 'Story Fill-in' },
  duel:  { icon: '⚔️', bn: 'বন্ধুর সাথে ডুয়েল', en: 'Duel with a friend' }
};

/** Player's display name (editable on the leaderboard). */
export const playerName = () => state.nick || userName() || 'আপনি';
export function setPlayerName(name) {
  state.nick = String(name || '').trim().slice(0, 24);
  save();
}

/** Save a score. Returns { rank, best } for this device. */
export function submitScore(n, game, score, name = playerName(), extra = {}) {
  state.lb = state.lb || {};
  const key = n + ':' + game;
  const list = state.lb[key] || (state.lb[key] = []);
  const prevBest = list.reduce((m, r) => Math.max(m, r.score), 0);
  const row = { name, score: Math.round(score), d: new Date().toISOString().slice(0, 10), ...extra };
  list.push(row);
  list.sort((a, b) => b.score - a.score);
  list.length = Math.min(list.length, 10);
  save();
  pushRemote(n, game, row);
  return { rank: list.indexOf(row) + 1, best: row.score > prevBest };
}

export const localBoard = (n, game) => (state.lb?.[n + ':' + game] || []).slice(0, 10);
export const bestScore = (n, game) => localBoard(n, game)[0]?.score || 0;

/* ---------- Online (Supabase) — only when logged in ---------- */
const online = () => !!(auth.client && auth.user);

function pushRemote(n, game, row) {
  if (!online()) return;
  auth.client.from('scores').insert({ user_id: auth.user.id, name: row.name, lesson: n, game, score: row.score })
    .then(() => {}, () => {});
}

/** Top 10 for everyone (one best row per player). null when offline. */
export async function globalBoard(n, game) {
  if (!online()) return null;
  try {
    const { data, error } = await auth.client.from('scores')
      .select('user_id,name,score,created_at').eq('lesson', n).eq('game', game)
      .order('score', { ascending: false }).limit(60);
    if (error) return null;
    const seen = new Set(), out = [];
    for (const r of data) {
      if (seen.has(r.user_id)) continue;
      seen.add(r.user_id);
      out.push({ name: r.name, score: r.score, d: String(r.created_at).slice(0, 10), me: r.user_id === auth.user.id });
      if (out.length === 10) break;
    }
    return out;
  } catch { return null; }
}

/** Target scores to beat (clearly labelled as bots, not real people). */
export const BOTS = {
  boss:  [['🥉 Bronze Bot', 600], ['🥈 Silver Bot', 800], ['🥇 Gold Bot', 950]],
  storm: [['🥉 Bronze Bot', 80], ['🥈 Silver Bot', 140], ['🥇 Gold Bot', 210]],
  spell: [['🥉 Bronze Bot', 50], ['🥈 Silver Bot', 75], ['🥇 Gold Bot', 95]],
  fill:  [['🥉 Bronze Bot', 700], ['🥈 Silver Bot', 950], ['🥇 Gold Bot', 1150]],
  duel:  [['🥉 Bronze Bot', 800], ['🥈 Silver Bot', 1200], ['🥇 Gold Bot', 1500]]
};
