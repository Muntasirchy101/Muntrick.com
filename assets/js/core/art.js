/* ==========================================================
   core/art.js — শব্দের 2D ফ্ল্যাট ছবি (SVG), কোড দিয়ে আঁকা
   ----------------------------------------------------------
   data.json-এ প্রতিটি শব্দের "art" ঘরে ছোট একটি দৃশ্য-বর্ণনা থাকে:
     প্যানেলগুলো " > " দিয়ে আলাদা (মাঝে সবুজ তীর আঁকা হয়)
     প্রতিটি প্যানেলে জিনিসগুলো স্পেস দিয়ে আলাদা:  নাম:অপশন@x,y,scale
   উদাহরণ:  "girl:think@70,150 book@70,175 bulb:dim@120,55 > girl:happy@70,150 bulb:on@120,55"
   প্যানেলের মাপ 200×200। scale না দিলে 1।
   নতুন জিনিস যোগ করতে নিচের ITEMS-এ একটি ফাংশন যোগ করুন।
   ========================================================== */

const SKIN = '#f3c9a8', SKIN_D = '#e2ad8a', INK = '#3b3f4a';
const PANEL_BG = ['#e6f1f5', '#eef5e6', '#f6eee3', '#efe9f6'];

/* ---------- small helpers ---------- */
const g = (x, y, s, body, flip = false) =>
  `<g transform="translate(${x},${y}) scale(${flip ? -s : s},${s})">${body}</g>`;

function face(mood) {
  const eyes = {
    happy: `<path d="M-6 -2 q2 -3 4 0 M2 -2 q2 -3 4 0" stroke="${INK}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
    sad: `<circle cx="-4" cy="-1" r="1.3" fill="${INK}"/><circle cx="4" cy="-1" r="1.3" fill="${INK}"/><path d="M-7 -5 l4 1 M7 -5 l-4 1" stroke="${INK}" stroke-width="1.1"/>`,
    shock: `<circle cx="-4" cy="-1" r="2" fill="#fff" stroke="${INK}" stroke-width="1"/><circle cx="4" cy="-1" r="2" fill="#fff" stroke="${INK}" stroke-width="1"/><circle cx="-4" cy="-1" r=".9" fill="${INK}"/><circle cx="4" cy="-1" r=".9" fill="${INK}"/>`,
    angry: `<circle cx="-4" cy="0" r="1.3" fill="${INK}"/><circle cx="4" cy="0" r="1.3" fill="${INK}"/><path d="M-7 -5 l5 2 M7 -5 l-5 2" stroke="${INK}" stroke-width="1.4"/>`,
    think: `<circle cx="-3" cy="-2" r="1.3" fill="${INK}"/><circle cx="5" cy="-2" r="1.3" fill="${INK}"/><path d="M-6 -6 l4 -1" stroke="${INK}" stroke-width="1.1"/>`,
  }[mood] || `<circle cx="-4" cy="-1" r="1.3" fill="${INK}"/><circle cx="4" cy="-1" r="1.3" fill="${INK}"/>`;
  const mouth = {
    happy: `<path d="M-4 5 q4 4 8 0" stroke="${INK}" stroke-width="1.4" fill="#c0504d"/>`,
    sad: `<path d="M-4 7 q4 -3 8 0" stroke="${INK}" stroke-width="1.4" fill="none"/>`,
    shock: `<ellipse cx="0" cy="6" rx="2.5" ry="3" fill="#7a2e2e"/>`,
    angry: `<path d="M-4 6 h8" stroke="${INK}" stroke-width="1.6"/>`,
    think: `<path d="M-2 6 q3 1 5 -1" stroke="${INK}" stroke-width="1.3" fill="none"/>`,
  }[mood] || `<path d="M-3 5 q3 2 6 0" stroke="${INK}" stroke-width="1.3" fill="none"/>`;
  const blush = mood === 'happy' ? `<circle cx="-8" cy="4" r="2.2" fill="#f2a0a0" opacity=".6"/><circle cx="8" cy="4" r="2.2" fill="#f2a0a0" opacity=".6"/>` : '';
  return eyes + mouth + blush;
}

/* A flat person. kind: girl | boy | man | oldman | woman | soldier | doctor
   pose: stand | point | up | sit | read                                      */
function person(kind, mood = '', pose = 'stand', shirtOverride) {
  const P = {
    girl:    { shirt: '#d9668a', hair: '#4a2e22', long: true },
    woman:   { shirt: '#3f8f8a', hair: '#2b1d17', long: true, scarf: '#e8b04a' },
    boy:     { shirt: '#3d7cc9', hair: '#2b1d17' },
    man:     { shirt: '#5b6b85', hair: '#1f1a17', beard: false },
    oldman:  { shirt: '#f2efe6', hair: '#d9d9d9', beard: true, cap: '#ffffff' },
    soldier: { shirt: '#5e7a3a', hair: '#1f1a17', helmet: '#4b6230' },
    doctor:  { shirt: '#ffffff', hair: '#2b1d17', coat: true },
    thief:   { shirt: '#30343d', hair: '#1f1a17', mask: true },
  }[kind] || { shirt: '#3d7cc9', hair: '#2b1d17' };
  const shirt = shirtOverride || P.shirt;
  const sit = pose === 'sit' || pose === 'read';
  const legs = sit
    ? `<path d="M-12 40 h26 v8 h-26z" fill="#4a5a78"/><rect x="10" y="40" width="8" height="24" rx="3" fill="#4a5a78"/>`
    : `<rect x="-11" y="40" width="9" height="34" rx="3" fill="#4a5a78"/><rect x="2" y="40" width="9" height="34" rx="3" fill="#4a5a78"/>
       <ellipse cx="-7" cy="75" rx="7" ry="3" fill="${INK}"/><ellipse cx="7" cy="75" rx="7" ry="3" fill="${INK}"/>`;
  const arms = {
    point: `<path d="M-15 8 q-6 14 -2 26" stroke="${shirt}" stroke-width="7" stroke-linecap="round" fill="none"/>
            <path d="M15 8 q14 -4 26 -10" stroke="${shirt}" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="42" cy="-3" r="4" fill="${SKIN}"/>`,
    up: `<path d="M-15 8 q-10 -12 -12 -26" stroke="${shirt}" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="-27" cy="-20" r="4" fill="${SKIN}"/>
         <path d="M15 8 q10 -12 12 -26" stroke="${shirt}" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="27" cy="-20" r="4" fill="${SKIN}"/>`,
    read: `<path d="M-15 8 q2 16 12 22" stroke="${shirt}" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M15 8 q-2 16 -12 22" stroke="${shirt}" stroke-width="7" stroke-linecap="round" fill="none"/>`,
  }[pose] || `<path d="M-15 8 q-6 14 -2 26" stroke="${shirt}" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="-17" cy="35" r="4" fill="${SKIN}"/>
              <path d="M15 8 q6 14 2 26" stroke="${shirt}" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="17" cy="35" r="4" fill="${SKIN}"/>`;
  const hairBack = P.scarf ? `<circle cx="0" cy="-8" r="19" fill="${P.scarf}"/><path d="M-19 -4 q-4 18 4 24 h30 q8 -6 4 -24z" fill="${P.scarf}"/>`
    : P.long ? `<path d="M-15 -22 q-6 22 -2 38 h34 q4 -16 -2 -38z" fill="${P.hair}"/>` : '';
  const hairTop = P.scarf ? `<path d="M-15 -12 q15 -20 30 0 q-15 -9 -30 0z" fill="${P.scarf}"/>`
    : P.helmet
    ? `<path d="M-17 -16 q17 -24 34 0 v3 h-34z" fill="${P.helmet}"/><rect x="-19" y="-14" width="38" height="4" rx="2" fill="#3e5226"/>`
    : P.cap ? `<path d="M-14 -16 q14 -14 28 0z" fill="${P.cap}"/>`
    : `<path d="M-15 -12 q2 -16 16 -16 q16 0 15 16 q-8 -8 -16 -6 q-8 -2 -15 6z" fill="${P.hair}"/>`;
  const extra = (P.beard ? `<path d="M-12 4 q12 20 24 0 q-12 6 -24 0z" fill="${P.hair}"/>` : '')
    + (P.mask ? `<rect x="-15" y="-6" width="30" height="7" rx="3" fill="${INK}"/><circle cx="-5" cy="-2.5" r="1.4" fill="#fff"/><circle cx="5" cy="-2.5" r="1.4" fill="#fff"/>` : '')
    ;
  const body = `<path d="M-16 10 q0 -8 8 -8 h16 q8 0 8 8 v32 h-32z" fill="${shirt}"/>`
    + (P.coat ? `<path d="M-2 2 v40 M2 2 v40" stroke="#c9d3df" stroke-width="1.5"/>` : '');
  return `<g>${legs}${hairBack}${body}${arms}<rect x="-4" y="-2" width="8" height="6" fill="${SKIN_D}"/>
    <circle cx="0" cy="-8" r="15" fill="${SKIN}"/>${P.mask ? '' : face(mood)}${hairTop}${extra}</g>`;
}

/* ---------- prop library (each drawn around 0,0) ---------- */
const ITEMS = {
  bulb: (o) => {
    const on = o === 'on', dim = o === 'dim';
    const glow = on ? `<circle r="34" fill="#ffe680" opacity=".45"/><circle r="24" fill="#fff3a6" opacity=".6"/>` : dim ? `<circle r="22" fill="#fff3a6" opacity=".35"/>` : '';
    return `${glow}<path d="M-12 4 a16 16 0 1 1 24 0 q-4 5 -4 10 h-16 q0 -5 -4 -10z" fill="${on ? '#ffd84d' : dim ? '#f4ecc4' : '#e9eef2'}" stroke="#9aa6b2" stroke-width="1.5"/>
      <rect x="-7" y="14" width="14" height="8" rx="2" fill="#8d96a3"/><path d="M-4 4 q4 -8 8 0" stroke="#c8a640" stroke-width="1.4" fill="none"/>`;
  },
  thought: () => `<ellipse rx="34" ry="28" fill="#fff" stroke="#c9d3df" stroke-width="2"/><circle cx="-26" cy="34" r="5" fill="#fff" stroke="#c9d3df" stroke-width="2"/><circle cx="-34" cy="46" r="3" fill="#fff" stroke="#c9d3df" stroke-width="2"/>`,
  book: (o) => `<path d="M-22 0 l22 -6 l22 6 v20 l-22 -6 l-22 6z" fill="${o === 'red' ? '#c8504b' : '#fff'}" stroke="#7a8696" stroke-width="1.5"/><path d="M0 -6 v20" stroke="#7a8696" stroke-width="1.5"/>
      <path d="M-17 4 l13 -3 M-17 9 l13 -3 M4 1 l13 3 M4 6 l13 3" stroke="#b9c2cc" stroke-width="1.2"/>`,
  books: () => [['#c8504b', 0], ['#3f8f8a', -9], ['#e2a43a', -18]].map(([c, y]) =>
      `<rect x="-26" y="${y}" width="52" height="9" rx="2" fill="${c}"/><rect x="-22" y="${y + 2}" width="44" height="2" fill="#fff" opacity=".5"/>`).join(''),
  qmark: (o) => `<text x="0" y="0" font-family="Arial Black,Arial" font-weight="900" font-size="30" fill="${o || '#e0574f'}" text-anchor="middle">?</text>`,
  exclaim: () => `<text x="0" y="0" font-family="Arial Black,Arial" font-weight="900" font-size="30" fill="#e0574f" text-anchor="middle">!</text>`,
  cross: () => `<circle r="16" fill="#e0574f"/><path d="M-7 -7 l14 14 M7 -7 l-14 14" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  tick: () => `<circle r="16" fill="#3fa36b"/><path d="M-7 0 l5 6 l9 -11" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  plan: (o) => `<rect x="-24" y="-30" width="48" height="60" rx="3" fill="#fff" stroke="#9aa6b2" stroke-width="1.5" ${o === 'torn' ? 'transform="rotate(-8)"' : ''}/>
      <path d="M-15 -18 h30 M-15 -8 h22 M-15 2 h30 M-15 12 h18" stroke="#c0c8d2" stroke-width="2"/>
      <path d="M-14 -20 q12 10 24 -2" stroke="#e0574f" stroke-width="2" fill="none" stroke-dasharray="3 2"/>
      ${o === 'torn' ? '<path d="M-24 6 l8 -4 l6 6 l8 -6 l8 5 l8 -4 l10 4" stroke="#e6f1f5" stroke-width="5" fill="none"/>' : ''}`,
  shield: () => `<path d="M0 -26 l22 8 v14 q0 22 -22 32 q-22 -10 -22 -32 v-14z" fill="#4b6230"/><path d="M0 -18 l14 5 v10 q0 15 -14 22 q-14 -7 -14 -22 v-10z" fill="#7c9a52"/><path d="M0 -10 l3 6 h7 l-5 4 l2 7 l-7 -4 l-7 4 l2 -7 l-5 -4 h7z" fill="#ffd84d"/>`,
  tank: () => `<rect x="-24" y="-20" width="48" height="36" rx="8" fill="#3a6fb0"/><rect x="-24" y="-12" width="48" height="5" fill="#2f5a90"/><rect x="-24" y="2" width="48" height="5" fill="#2f5a90"/><rect x="-6" y="-26" width="12" height="7" rx="2" fill="#2f5a90"/>`,
  building: (o) => {
    const floors = Number(o) || 3; let s = `<rect x="-34" y="${-floors * 30}" width="68" height="${floors * 30}" fill="#d9c7a7"/>`;
    for (let i = 0; i < floors; i++) s += `<rect x="-26" y="${-floors * 30 + i * 30 + 8}" width="18" height="15" fill="#9fd0ea"/><rect x="8" y="${-floors * 30 + i * 30 + 8}" width="18" height="15" fill="#9fd0ea"/><rect x="-34" y="${-floors * 30 + i * 30 + 28}" width="68" height="2" fill="#bba886"/>`;
    return s;
  },
  pipe: (o) => `<path d="M0 0 v${Number(o) || 80}" stroke="#8d96a3" stroke-width="6"/>`,
  drops: () => [[0, 0], [-6, 14], [5, 26], [-3, 40]].map(([x, y]) => `<path d="M${x} ${y} q-5 7 0 10 q5 -3 0 -10z" fill="#4aa3df"/>`).join(''),
  arrowdown: () => `<path d="M0 -20 v30" stroke="#3fa36b" stroke-width="5" stroke-linecap="round"/><path d="M-10 4 l10 12 l10 -12z" fill="#3fa36b"/>`,
  tree: (o) => o === 'small'
    ? `<rect x="-3" y="-4" width="6" height="22" fill="#8a5a35"/><circle cy="-14" r="14" fill="#5aa457"/><circle cx="-8" cy="-8" r="9" fill="#4c9449"/>`
    : `<rect x="-6" y="-10" width="12" height="44" fill="#8a5a35"/><circle cy="-32" r="28" fill="#5aa457"/><circle cx="-16" cy="-20" r="16" fill="#4c9449"/><circle cx="16" cy="-22" r="16" fill="#62b05e"/>`,
  well: () => `<ellipse cy="-14" rx="26" ry="7" fill="#5c6b7a"/><path d="M-26 -14 v24 a26 7 0 0 0 52 0 v-24" fill="#b58b62"/><path d="M-26 -4 h52 M-26 4 h52" stroke="#9a7350" stroke-width="2"/>
      <path d="M-22 -14 v-30 M22 -14 v-30 M-26 -44 h52" stroke="#6b4a2e" stroke-width="4"/><path d="M0 -44 v20" stroke="#6b4a2e" stroke-width="1.5"/><rect x="-5" y="-26" width="10" height="8" fill="#8d96a3"/>`,
  scissors: () => `<circle cx="-8" cy="10" r="6" fill="none" stroke="#e0574f" stroke-width="3"/><circle cx="8" cy="10" r="6" fill="none" stroke="#e0574f" stroke-width="3"/><path d="M-5 5 l14 -26 M5 5 l-14 -26" stroke="#9aa6b2" stroke-width="3.5" stroke-linecap="round"/>`,
  mat: () => `<rect x="-34" y="-8" width="68" height="16" rx="2" fill="#2f7d5b" transform="skewX(-20)"/><rect x="-28" y="-5" width="56" height="10" fill="none" stroke="#e8c76a" stroke-width="1.5" transform="skewX(-20)"/><path d="M-4 -3 l4 -3 l4 3 v4 h-8z" fill="#e8c76a" transform="skewX(-20)"/>`,
  checklist: () => `<rect x="-22" y="-28" width="44" height="56" rx="4" fill="#fff" stroke="#9aa6b2" stroke-width="1.5"/><rect x="-8" y="-32" width="16" height="7" rx="2" fill="#8d96a3"/>
      ${[-14, -2, 10].map(y => `<path d="M-14 ${y} l3 3 l5 -6" stroke="#3fa36b" stroke-width="2" fill="none"/><path d="M-2 ${y} h16" stroke="#c0c8d2" stroke-width="2"/>`).join('')}`,
  mountain: () => `<path d="M-70 40 l45 -80 l25 30 l20 -20 l50 70z" fill="#7d9bb5"/><path d="M-25 -40 l12 22 l-8 -4 l-8 6 l-6 -8z" fill="#fff"/><path d="M20 -30 l10 12 l-6 -2 l-6 4z" fill="#fff"/>`,
  flag: (o) => `<path d="M0 0 v-40" stroke="#6b4a2e" stroke-width="2.5"/><rect x="0" y="-40" width="26" height="17" fill="${o === 'bd' ? '#1f7a4a' : '#e0574f'}"/>${o === 'bd' ? '<circle cx="12" cy="-31.5" r="5" fill="#d8352e"/>' : ''}`,
  tent: () => `<path d="M-40 20 l40 -56 l40 56z" fill="#e2a43a"/><path d="M0 -36 l-14 56 h28z" fill="#b97f22"/><path d="M0 -36 v56" stroke="#8f6118" stroke-width="2"/>`,
  ground: (o) => `<rect x="-100" y="0" width="200" height="40" fill="${o === 'sand' ? '#ecd9a8' : '#a9d18e'}"/>`,
  door: () => `<rect x="-18" y="-50" width="36" height="50" rx="2" fill="#8a5a35"/><circle cx="10" cy="-25" r="2.5" fill="#ffd84d"/><path d="M-14 -46 h28 v42 h-28z" fill="none" stroke="#6b4a2e" stroke-width="1.5"/>`,
  exit: () => `<rect x="-22" y="-10" width="44" height="20" rx="3" fill="#3fa36b"/><text y="5" font-family="Arial" font-weight="700" font-size="12" fill="#fff" text-anchor="middle">EXIT</text>`,
  elephant: () => `<ellipse cx="0" cy="0" rx="34" ry="24" fill="#9aa6b2"/><circle cx="-34" cy="-10" r="17" fill="#9aa6b2"/><path d="M-46 -4 q-8 18 2 32" stroke="#9aa6b2" stroke-width="8" fill="none" stroke-linecap="round"/>
      <ellipse cx="-24" cy="-12" rx="9" ry="12" fill="#b3bdc7"/><circle cx="-38" cy="-14" r="2" fill="${INK}"/>${[-20, -6, 10, 22].map(x => `<rect x="${x}" y="16" width="9" height="20" rx="3" fill="#8d96a3"/>`).join('')}`,
  tiger: () => `<ellipse cx="0" cy="0" rx="30" ry="16" fill="#f0a23a"/><circle cx="-30" cy="-8" r="14" fill="#f0a23a"/><path d="M-10 -14 v12 M2 -15 v14 M14 -13 v12" stroke="${INK}" stroke-width="3"/>
      <circle cx="-34" cy="-11" r="1.8" fill="${INK}"/><circle cx="-38" cy="-20" r="4" fill="#f0a23a"/><circle cx="-24" cy="-20" r="4" fill="#f0a23a"/><path d="M30 -4 q14 -10 12 -22" stroke="#f0a23a" stroke-width="5" fill="none"/>
      ${[-20, -6, 10, 20].map(x => `<rect x="${x}" y="10" width="7" height="14" rx="3" fill="#e08f28"/>`).join('')}`,
  clipboard: () => `<rect x="-14" y="-18" width="28" height="36" rx="3" fill="#b58b62"/><rect x="-10" y="-12" width="20" height="26" fill="#fff"/><path d="M-6 -6 h12 M-6 0 h12 M-6 6 h8" stroke="#9aa6b2" stroke-width="1.5"/>`,
  magnifier: () => `<circle r="12" fill="#cfe9f7" stroke="#5b6b85" stroke-width="4"/><path d="M9 9 l14 14" stroke="#5b6b85" stroke-width="6" stroke-linecap="round"/>`,
  dumbbell: () => `<rect x="-20" y="-3" width="40" height="6" fill="#8d96a3"/><rect x="-28" y="-12" width="9" height="24" rx="2" fill="${INK}"/><rect x="19" y="-12" width="9" height="24" rx="2" fill="${INK}"/>`,
  dizzy: () => `<path d="M-14 0 q7 -12 14 0 q7 12 14 0" stroke="#9b6fd0" stroke-width="2.5" fill="none"/><circle cx="-18" cy="-10" r="2" fill="#9b6fd0"/><circle cx="18" cy="-10" r="2" fill="#9b6fd0"/>`,
  notes: () => `<path d="M-14 6 v-26 l22 -6 v26" stroke="${INK}" stroke-width="3" fill="none"/><ellipse cx="-18" cy="7" rx="6" ry="4.5" fill="${INK}"/><ellipse cx="4" cy="1" rx="6" ry="4.5" fill="${INK}"/>`,
  board: (o) => `<rect x="-46" y="-30" width="92" height="56" rx="4" fill="#2f4858"/><rect x="-42" y="-26" width="84" height="48" fill="#3e6075"/>
      <text x="0" y="-6" font-family="Arial" font-weight="700" font-size="13" fill="#ffd84d" text-anchor="middle">${o === 'math' ? 'Σ  π  √  ∞' : '♪ ♫ ♩ ♬'}</text>
      <text x="0" y="14" font-family="Arial" font-weight="700" font-size="13" fill="#fff" text-anchor="middle">${o === 'math' ? '÷  ×  ≠  ∫' : '1 ➜ 2 ⬆ ⬇'}</text><path d="M-20 26 v14 M20 26 v14" stroke="#6b4a2e" stroke-width="4"/>`,
  train: () => `<rect x="-50" y="-30" width="100" height="40" rx="10" fill="#d8352e"/><rect x="-40" y="-22" width="20" height="14" rx="2" fill="#cfe9f7"/><rect x="-12" y="-22" width="20" height="14" rx="2" fill="#cfe9f7"/><rect x="16" y="-22" width="20" height="14" rx="2" fill="#cfe9f7"/><circle cx="-30" cy="12" r="7" fill="${INK}"/><circle cx="30" cy="12" r="7" fill="${INK}"/>`,
  cookies: () => `<rect x="-22" y="-14" width="44" height="28" rx="4" fill="#1d3d8f"/><circle cx="-8" cy="0" r="8" fill="#2a1b17"/><circle cx="8" cy="0" r="8" fill="#2a1b17"/><path d="M-14 0 h12 M2 0 h12" stroke="#f4efe6" stroke-width="2"/>`,
  crowd: (o) => [-36, 0, 36].map((x, i) => g(x, 0, 0.75, person(['man', 'woman', 'boy'][i], o || 'angry', i === 1 ? 'point' : 'stand'))).join(''),
  star: () => `<path d="M0 -14 l4 9 h10 l-8 6 l3 10 l-9 -6 l-9 6 l3 -10 l-8 -6 h10z" fill="#ffd84d" stroke="#e2a43a" stroke-width="1"/>`,
  sparkle: () => `<path d="M0 -10 q2 8 10 10 q-8 2 -10 10 q-2 -8 -10 -10 q8 -2 10 -10z" fill="#ffd84d"/>`,
  trophy: () => `<path d="M-14 -20 h28 v10 q0 16 -14 18 q-14 -2 -14 -18z" fill="#f2c230"/><rect x="-3" y="8" width="6" height="8" fill="#e2a43a"/><rect x="-12" y="16" width="24" height="6" rx="2" fill="#8a5a35"/>`,
  sun: () => `<circle r="14" fill="#ffd84d"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M0 -20 v-7" stroke="#ffd84d" stroke-width="3" stroke-linecap="round" transform="rotate(${a})"/>`).join('')}`,
  cloud: (o) => `<g fill="${o === 'dark' ? '#7b8594' : '#fff'}"><circle cx="-14" cy="0" r="12"/><circle cx="4" cy="-6" r="15"/><circle cx="18" cy="2" r="10"/><rect x="-14" y="0" width="32" height="12"/></g>`,
  heart: (o) => `<path d="M0 10 q-18 -12 -12 -22 q6 -8 12 0 q6 -8 12 0 q6 10 -12 22z" fill="${o === 'broken' ? '#9aa6b2' : '#e0574f'}"/>${o === 'broken' ? '<path d="M0 -10 l-4 8 l6 4 l-3 8" stroke="#fff" stroke-width="2" fill="none"/>' : ''}`,
  coin: () => `<circle r="10" fill="#f2c230" stroke="#d29b1c" stroke-width="2"/><text y="4" font-family="Arial" font-weight="700" font-size="11" fill="#a8740f" text-anchor="middle">৳</text>`,
  table: () => `<rect x="-60" y="-4" width="120" height="8" fill="#a0764e"/><rect x="-54" y="4" width="6" height="30" fill="#8a5a35"/><rect x="48" y="4" width="6" height="30" fill="#8a5a35"/>`,
  text: (o) => `<text font-family="Arial" font-weight="700" font-size="13" fill="${INK}" text-anchor="middle">${String(o || '').replace(/_/g, ' ')}</text>`,
};
const PEOPLE = ['girl', 'boy', 'man', 'woman', 'oldman', 'soldier', 'doctor', 'thief'];

function item(spec) {
  // name:opt:opt2@x,y,scale   (add ! after scale to flip horizontally, e.g. @50,90,1!)
  const [head, pos = '100,100'] = spec.split('@');
  const [name, ...opts] = head.split(':');
  let [x, y, s = '1'] = pos.split(',');
  const flip = s.endsWith('!'); s = parseFloat(s) || 1;
  let body;
  if (PEOPLE.includes(name)) body = person(name, opts[0], opts[1], opts[2]);
  else if (ITEMS[name]) body = ITEMS[name](opts[0], opts[1]);
  else return '';
  return g(+x, +y, s, body, flip);
}

const arrowBetween = (x) => `<path d="M${x - 22} 34 q20 -22 40 -4" stroke="#3fa36b" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M${x + 12} 21 l12 12 l-16 4z" fill="#3fa36b"/>`;

/** Build the full SVG for an "art" description. Returns '' when art is empty. */
export function artSvg(art, label = '') {
  if (!art) return '';
  const panels = art.split('>').map(p => p.trim()).filter(Boolean);
  const W = 200, GAP = 44, n = panels.length, total = n * W + (n - 1) * GAP;
  let out = '';
  panels.forEach((p, i) => {
    const x0 = i * (W + GAP), id = `c${Math.random().toString(36).slice(2, 8)}`;
    out += `<clipPath id="${id}"><rect x="${x0}" y="0" width="${W}" height="200" rx="18"/></clipPath>
      <rect x="${x0}" y="0" width="${W}" height="200" rx="18" fill="${PANEL_BG[i % PANEL_BG.length]}"/>
      <g clip-path="url(#${id})"><g transform="translate(${x0},0)">${p.split(/\s+/).map(item).join('')}</g></g>
      <rect x="${x0}" y="0" width="${W}" height="200" rx="18" fill="none" stroke="#d5dde5" stroke-width="2"/>`;
    if (i < n - 1) out += arrowBetween(x0 + W + GAP / 2);
  });
  return `<svg class="word-art" viewBox="-4 -4 ${total + 8} 208" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
}
