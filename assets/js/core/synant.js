/* ==========================================================
   core/synant.js — সমার্থক / বিপরীতার্থক শব্দ দেখানো
   ========================================================== */
import { esc } from './utils.js';

const chips = (list, cls) => list.map(([en, bn]) => `<span class="sa-chip ${cls}"><b>${esc(en)}</b> <i>${esc(bn)}</i></span>`).join('');

/** ফ্ল্যাশকার্ড / শব্দ-কার্ডের জন্য ছোট ব্লক */
export function synAntHtml(w, { compact = false } = {}) {
  if (!w || (!w.syn?.length && !w.ant?.length)) return '';
  return `<div class="sa-box${compact ? ' sm' : ''}">
    ${w.syn?.length ? `<div class="sa-row"><span class="sa-lbl syn">≈ সমার্থক</span>${chips(w.syn, 'syn')}</div>` : ''}
    ${w.ant?.length ? `<div class="sa-row"><span class="sa-lbl ant">⇄ বিপরীত</span>${chips(w.ant, 'ant')}</div>` : ''}
  </div>`;
}
