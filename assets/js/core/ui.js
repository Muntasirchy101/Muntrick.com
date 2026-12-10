/* ==========================================================
   core/ui.js — রেন্ডার, পয়েন্ট ও অ্যানিমেশন
   render(), addPoints() (+১০ উড়ে যাওয়া লেখা), confetti(),
   scoreRing() (ঘুরন্ত ফলাফল বৃত্ত), header আপডেট।
   ========================================================== */
import { $, $$ } from './utils.js';
import { state, save } from './store.js';
import { CONFIG } from '../config.js';

/** Put HTML into the main area and scroll to top. */
export function render(html) {
  $('#app').innerHTML = html;
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/** Highlight the current menu item. */
export function setActiveNav(route) {
  const r0 = /^lesson-/.test(route) ? 'home' : route;
  $$('header nav a').forEach(a => a.classList.toggle('on', r0.startsWith(a.dataset.route)));
}

/* ---------- Points ---------- */
export function updatePointsBadge(bump = true) {
  const badge = $('#points');
  $('#points-value').textContent = state.points;
  if (bump) { badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump'); }
}

/** Add (or remove) points with a floating "+10" animation at the click position. */
export function addPoints(n, event) {
  state.points = Math.max(0, state.points + n);
  save();
  updatePointsBadge();
  const f = document.createElement('div');
  f.className = 'float' + (n < 0 ? ' neg' : '');
  f.textContent = (n > 0 ? '+' : '') + n;
  const x = event?.clientX ?? innerWidth / 2;
  const y = event?.clientY ?? innerHeight / 2;
  f.style.left = (x - 20) + 'px';
  f.style.top = (y - 20) + 'px';
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 1100);
}

/* ---------- Confetti (canvas) ---------- */
export function confetti() {
  const c = $('#confetti');
  const ctx = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  const colors = ['#C9A227', '#E8D48B', '#1F6F5C', '#9B3D4A', '#8AB4EE', '#E08A9C'];
  const pieces = Array.from({ length: 160 }, () => ({
    x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5,
    r: 4 + Math.random() * 6, c: colors[Math.floor(Math.random() * colors.length)],
    vy: 2 + Math.random() * 4, vx: -2 + Math.random() * 4, a: Math.random() * 6
  }));
  let frame = 0;
  (function tick() {
    ctx.clearRect(0, 0, c.width, c.height);
    pieces.forEach(p => {
      p.y += p.vy; p.x += p.vx; p.a += 0.1;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
      ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 1.6);
      ctx.restore();
    });
    if (++frame < 220) requestAnimationFrame(tick); else ctx.clearRect(0, 0, c.width, c.height);
  })();
}

/* ---------- Animated score ring ---------- */
export function scoreRing(percent, label = '') {
  const r = 70, C = 2 * Math.PI * r;
  const color = percent >= CONFIG.PASS_MARK * 100 ? '#1F6F5C' : '#9B3D4A';
  setTimeout(() => { const g = $('#ring-arc'); if (g) g.style.strokeDashoffset = g.dataset.off; }, 60);
  return `<div class="ring"><svg width="170" height="170">
    <circle cx="85" cy="85" r="${r}" stroke="#eee" stroke-width="14" fill="none"/>
    <circle id="ring-arc" cx="85" cy="85" r="${r}" stroke="${color}" stroke-width="14" fill="none"
      stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}"
      style="transition:stroke-dashoffset 1.2s ease" data-off="${C * (1 - percent / 100)}"/></svg>
    <div class="v">${Math.round(percent)}%<small>${label}</small></div></div>`;
}
