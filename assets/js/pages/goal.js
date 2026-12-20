/* ==========================================================
   pages/goal.js — শুরুর প্রশ্ন (পপআপ): কোন পরীক্ষার প্রস্তুতি, পরীক্ষা কবে
   ----------------------------------------------------------
   কোর্সের ড্যাশবোর্ডে প্রথমবার ঢুকলে নিজে থেকে খোলে; পরে ড্যাশবোর্ডের
   "🎯 লক্ষ্য" চিপে চাপ দিলে আবার বদলানো যায়।
   ========================================================== */
import { esc, bnNum } from '../core/utils.js';
import { state, save, lessonProgress } from '../core/store.js';
import { content } from '../core/data.js';
import { GOALS, TIMELINES, goalOf, goalLabel, dailyPlan, TOTAL_PACKS } from '../core/goals.js';
import { stageNumbers } from '../core/stage.js';
import { registerActions } from '../core/actions.js';
import { route } from '../core/router.js';
import { confetti } from '../core/ui.js';
import { tr } from '../core/lang.js';

let pick = { id: null, time: null };

function close() { document.getElementById('goal-ovl')?.remove(); document.body.classList.remove('no-scroll'); }

function draw(step) {
  let box = document.getElementById('goal-ovl');
  if (!box) {
    box = document.createElement('div');
    box.id = 'goal-ovl';
    box.className = 'goal-ovl';
    document.body.appendChild(box);
    document.body.classList.add('no-scroll');
  }
  const canClose = !!state.goal;
  const dots = `<div class="gq-dots">${[1, 2, 3].map(i => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>`;
  let body = '';
  if (step === 1) {
    body = `<div class="gq-k">${tr('প্রশ্ন ১ / ২', 'Question 1 / 2')}</div>
      <h2>🎯 ${tr('তুমি কোন পরীক্ষার প্রস্তুতির জন্য শিখতে চাও?', 'What are you preparing for?')}</h2>
      <p class="gq-sub">${tr('যেটা বাছবে, সেই অনুযায়ী তোমার ১০টা WordPack-এর নাম ও পরিকল্পনা সাজানো হবে।', 'Your 10 WordPacks and your plan will be set up for it.')}</p>
      <div class="gq-grid">${GOALS.map(g => `<button class="gq-opt ${pick.id === g.id ? 'on' : ''}" data-action="goal.pick" data-id="${g.id}">
        <span class="gq-ic">${g.icon}</span><b>${esc(goalLabel(g))}</b><small>${esc(g.sub)}</small></button>`).join('')}</div>`;
  } else if (step === 2) {
    const g = goalOf(pick.id);
    body = `<div class="gq-k">${tr('প্রশ্ন ২ / ২', 'Question 2 / 2')}</div>
      <h2>📅 ${tr(`তোমার ${esc(g.bn)} পরীক্ষা কবে?`, `When is your ${esc(g.en)} exam?`)}</h2>
      <p class="gq-sub">${tr('সময় অনুযায়ী দিনে কয়টা লেসন করলে পরীক্ষার আগে শেষ হবে, সেটা হিসাব করে দেবো।', 'We will work out how many lessons a day you need.')}</p>
      <div class="gq-list">${TIMELINES.map(t => `<button class="gq-opt row ${pick.time === t.id ? 'on' : ''}" data-action="goal.time" data-id="${t.id}"><b>${esc(tr(t.bn, t.en))}</b></button>`).join('')}</div>
      <div class="gq-nav"><button class="btn" data-action="goal.back">← ${tr('আগের প্রশ্ন', 'Back')}</button></div>`;
  } else {
    const g = goalOf(pick.id);
    const live = stageNumbers().length;
    const left = content.lessons.filter(l => !lessonProgress(l.n).passed).length;
    const prev = state.goal;
    state.goal = { id: pick.id, time: pick.time, at: prev?.id === pick.id && prev?.time === pick.time ? prev.at : Date.now() };
    const plan = dailyPlan(left);
    state.goal = prev;   // "শুরু করি" চাপলে তবেই সেভ
    body = `<div class="gq-k">${tr('তোমার পরিকল্পনা', 'Your plan')}</div>
      <h2>${g.icon} ${tr(`${esc(g.bn)} প্রস্তুতির ${bnNum(TOTAL_PACKS)}টা WordPack`, `Your ${TOTAL_PACKS} ${esc(g.en)} WordPacks`)}</h2>
      <p class="gq-sub">${tr(`এখন ${bnNum(live)}টা চালু, বাকিগুলো শিগগিরই আসছে।`, `${live} are live now, the rest are coming soon.`)}</p>
      <ol class="gq-packs">${Array.from({ length: TOTAL_PACKS }, (_, i) => i + 1).map(s => `<li class="${s > live ? 'soon' : ''}"><b>${esc(g.packs[s - 1] || '')}</b><small>WordPack ${bnNum(s)}${s > live ? ' · ' + tr('শিগগিরই', 'soon') : ''}</small></li>`).join('')}</ol>
      <div class="gq-plan">${plan.fixed
        ? tr(`⏱ দিনে <b>${bnNum(plan.perDay)}টি লেসন</b> করলে বাকি ${bnNum(left)}টি লেসন <b>${bnNum(plan.days)} দিনে</b> শেষ হবে।`, `⏱ Do <b>${plan.perDay} lessons a day</b> to finish ${left} lessons in <b>${plan.days} days</b>.`)
        : tr(`⏱ দিনে <b>১টি লেসন</b> + দৈনিক ঝালাই — প্রায় ${bnNum(left)} দিনে পুরো কোর্স।`, `⏱ <b>1 lesson a day</b> + daily revision — about ${left} days.`)}
        <br><small>${tr('প্রতিটা WordPack-এ ১০টি লেসন; শেষে ৫০ প্রশ্নের বড় পরীক্ষা, ৬০% পেলে পরের প্যাক খোলে।', 'Each WordPack has 10 lessons and ends with a 50-question exam; 60% opens the next pack.')}</small></div>
      <div class="gq-nav"><button class="btn" data-action="goal.back2">← ${tr('বদলাও', 'Change')}</button>
        <button class="btn g lg" data-action="goal.save">🚀 ${tr('শুরু করি', "Let's start")}</button></div>`;
  }
  box.innerHTML = `<div class="gq-card" role="dialog" aria-modal="true">${canClose ? `<button class="gq-x" data-action="goal.close" aria-label="close">✕</button>` : ''}${dots}${body}</div>`;
  box.dataset.step = step;
}

/** ড্যাশবোর্ড থেকে ডাকা হয়: লক্ষ্য না থাকলে খোলে (force = বদলাতে চাইলে) */
export function goalPrompt(force = false) {
  if (state.goal && !force) return;
  pick = { id: state.goal?.id || null, time: state.goal?.time || null };
  draw(1);
}

registerActions({
  'goal.open': () => goalPrompt(true),
  'goal.pick': el => { pick.id = el.dataset.id; draw(1); setTimeout(() => draw(2), 220); },
  'goal.time': el => { pick.time = el.dataset.id; draw(2); setTimeout(() => draw(3), 220); },
  'goal.back': () => draw(1),
  'goal.back2': () => draw(2),
  'goal.close': close,
  'goal.save': () => {
    const same = state.goal?.id === pick.id && state.goal?.time === pick.time;
    state.goal = { id: pick.id, time: pick.time, at: same ? state.goal.at : Date.now() };
    save();
    close();
    confetti();
    route();   // নতুন নামসহ ড্যাশবোর্ড আবার আঁকা
  }
});
