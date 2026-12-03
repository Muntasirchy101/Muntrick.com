/* ==========================================================
   MunTrick — fx.js
   ১) কাচের বক্স স্ক্রিনে এলে ছোট থেকে বড় হয়ে "পপ" করে (একটার পর একটা)
   ২) মাউসের নিচে বক্সের ভেতরে নরম আলো (spotlight)
   ========================================================== */
const SEL = '.m-step,.course,.co-card,.co-done,.dc,.lvl-head,.pack,.notice,.wl-card,.wl-hero,.tile,.ltile,.back,.story,.form,.done,.stat,.rv-row,.daily-card,.opt,.mi,.vslot';
const POP = '.lb-mini,.g-intro,.m-step,.m-mini,.course,.co-card,.co-done,.dc,.lvl-head,.pack,.notice,.wl-card,.wl-hero,.tile,.ltile,.story,.form,.done,.stat,.rv-row,.daily-card,.vslot';
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

let io = null, batch = 0, batchTimer = 0;
function show(el) {
  el.style.setProperty('--i', batch++);
  clearTimeout(batchTimer); batchTimer = setTimeout(() => { batch = 0; }, 120);
  el.classList.remove('pop-wait'); el.classList.add('pop-in');
  el.addEventListener('animationend', function done(e) {
    if (e.animationName !== 'popIn') return;
    el.classList.remove('pop-in'); el.removeEventListener('animationend', done);
  });
}
function prep(root) {
  if (reduce || !io) return;
  const list = root.matches && root.matches(POP) ? [root] : [];
  root.querySelectorAll && list.push(...root.querySelectorAll(POP));
  for (const el of list) {
    if (el.dataset.popped) continue;
    el.dataset.popped = '1';
    el.classList.add('pop-wait');
    io.observe(el);
  }
}

export function initFx() {
  if ('IntersectionObserver' in window && !reduce) {
    io = new IntersectionObserver(entries => {
      entries.filter(e => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
        .forEach(e => { io.unobserve(e.target); show(e.target); });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    const app = document.getElementById('app') || document.body;
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && prep(n))))
      .observe(app, { childList: true, subtree: true });
    prep(app);
  }

  if (!window.matchMedia || !matchMedia('(hover: hover)').matches) return;
  let raf = 0, ev = null;
  document.addEventListener('pointermove', e => {
    ev = e;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const el = ev.target.closest && ev.target.closest(SEL);
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
      el.style.setProperty('--my', (ev.clientY - r.top) + 'px');
    });
  }, { passive: true });
}

/* ==========================================================
   মসৃণ স্ক্রল (মাউস হুইল) — হালকা "Lenis"-এর মতো
   চাকা ঘোরালে পাতা ধীরে থামে; টাচ/ট্র্যাকপ্যাডে ব্রাউজারের নিজস্ব স্ক্রল।
   ========================================================== */
export function initSmoothScroll() {
  if (reduce || !window.matchMedia || !matchMedia('(pointer: fine)').matches) return;
  const root = document.documentElement;
  root.classList.add('lenis-on');
  let target = scrollY, cur = scrollY, running = false;
  const max = () => root.scrollHeight - innerHeight;

  function canScroll(el, dy) {
    for (; el && el !== document.body && el !== root; el = el.parentElement) {
      const st = getComputedStyle(el);
      if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 1) {
        if (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
      }
      if (el.matches('textarea, select, [data-noscroll]')) return true;
    }
    return false;
  }
  function tick() {
    cur += (target - cur) * 0.12;
    if (Math.abs(target - cur) < 0.5) { cur = target; running = false; }
    scrollTo(0, cur);
    if (running) requestAnimationFrame(tick);
  }
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.defaultPrevented || document.querySelector('.vmodal, dialog[open]')) return;
    let dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
    if (Math.abs(e.deltaX) > Math.abs(dy) || canScroll(e.target, dy)) return;
    // ট্র্যাকপ্যাডের ছোট ছোট ধাপ — ব্রাউজারই ভালো করে
    if (e.deltaMode === 0 && Math.abs(dy) < 40 && !Number.isInteger(e.deltaY)) return;
    e.preventDefault();
    if (!running) { cur = scrollY; target = scrollY; }
    target = Math.max(0, Math.min(max(), target + dy));
    if (!running) { running = true; requestAnimationFrame(tick); }
  }, { passive: false });
  // কিবোর্ড, স্ক্রলবার, লিংক — নিজের স্ক্রল না হলে মান মিলিয়ে নিই
  addEventListener('scroll', () => {
    if (Math.abs(scrollY - cur) > 3) { running = false; cur = target = scrollY; }
  }, { passive: true });
  addEventListener('hashchange', () => { running = false; cur = target = scrollY; });
}
