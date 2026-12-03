/* ==========================================================
   core/router.js — পেজ বদল (hash routing)
   ----------------------------------------------------------
   URL-এর # অংশ দেখে কোন পেজ দেখাবে ঠিক করে:
     #home  #intro  #review  #review-cards  #review-quiz
     #lesson-12  #lesson-12-flash  -story  -fill  -spell  -storm  -boss  -duel  -board
     #account  #buy  #admin  #feedback  #owner-<key>  #student-mode
   নতুন পেজ যোগ করতে: addRoute(/^regex$/, handler)
   ========================================================== */
import { setActiveNav } from './ui.js';
import { registerActions } from './actions.js';

const routes = [];
let fallback = () => {};
let beforeEach = () => true;

export const addRoute = (pattern, handler) => routes.push({ pattern, handler });
export const setFallback = fn => { fallback = fn; };
/** Guard that can redirect (return false to stop). */
export const setBeforeEach = fn => { beforeEach = fn; };

export function go(hash) {
  if (location.hash === '#' + hash) route();
  else location.hash = hash;
}

export function currentRoute() {
  return location.hash.replace(/^#/, '');
}

export function route() {
  const h = currentRoute();
  setActiveNav(h);
  if (beforeEach(h) === false) return;
  for (const { pattern, handler } of routes) {
    const m = h.match(pattern);
    if (m) return handler(...m.slice(1));
  }
  fallback(h);
}

export function initRouter() {
  window.addEventListener('hashchange', route);
  registerActions({ 'nav.go': el => go(el.dataset.to) });
}
