/* ==========================================================
   core/actions.js — ক্লিক হ্যান্ডলিং (event delegation)
   ----------------------------------------------------------
   HTML-এ inline onclick নেই। বাটনে লেখা হয়:
       <button data-action="flash.know">জানি</button>
       <button data-action="voice.say" data-word="abate" data-accent="uk">
   আর প্রতিটি পেজ নিজের অ্যাকশনগুলো রেজিস্টার করে:
       registerActions({ 'flash.know': (el, ev) => { ... } });
   ========================================================== */

const handlers = {};

export function registerActions(map) {
  Object.assign(handlers, map);
}

export function initActions() {
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const fn = handlers[el.dataset.action];
    if (!fn) { console.warn('Unknown action:', el.dataset.action); return; }
    if (el.dataset.stop !== undefined) ev.stopPropagation();
    fn(el, ev);
  });
}
