/* ==========================================================
   core/video.js — লেসন ও শব্দের ভিডিও (নিজস্ব প্লেয়ার)
   data.json-এ lesson.video বা word.video ফিল্ডে লিংক দিন:
     • YouTube (Unlisted চলবে): watch?v=…, youtu.be/…, shorts/…, embed/…
     • নিজের ফাইল: .mp4 / .webm (যেমন assets/videos/thwart.mp4)
   ঐচ্ছিক: "video_file": "assets/videos/word.mp4" → YouTube না চললে এই ব্যাকআপ চলবে
   ঐচ্ছিক: "video_poster": "assets/videos/word.jpg" → নিজের পোস্টার ছবি
   ঐচ্ছিক: "video_lock": true → টেনে সামনে-পেছনে নেওয়া (seek) বন্ধ,
           ভিডিওর ওপর ক্লিক করলে কিছু হয় না (নিজের .mp4-এ)।
   নিজস্ব কন্ট্রোল: ▶/⏸, সময়-বার, 🔊 মিউট, ভলিউম, ফুলস্ক্রিন।
   ব্রাউজারের "Download" বোতাম, Picture-in-Picture, রাইট-ক্লিক বন্ধ।
   ========================================================== */
import { esc, toast } from './utils.js';
import { registerActions } from './actions.js';

export function youtubeId(url = '') {
  const m = String(url).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})/);
  return m ? m[1] : null;
}
export const hasVideo = url => !!(url && String(url).trim());
const isShort = url => /youtube\.com\/shorts\//.test(String(url));

/** লেসন/শব্দের ভিডিও বক্স (পোস্টার + ▶, অথবা "শীঘ্রই") */
export function videoSlot(url, title, cls = '', lock = false, posterUrl = '', file = '') {
  if (!hasVideo(url)) {
    return `<div class="vslot empty ${cls}"><div class="vph">🎬</div><div class="vtx">ভিডিও শীঘ্রই আসছে</div></div>`;
  }
  const id = youtubeId(url);
  const posterSrc = posterUrl ? posterUrl : id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : String(url).replace(/\.(mp4|webm)(\?.*)?$/i, '.jpg');
  const poster = `<img src="${esc(posterSrc)}" alt="${esc(title)} ভিডিও" loading="lazy" decoding="async" draggable="false" onerror="this.remove()">`;
  return `<div class="vslot ${cls}" data-action="video.play" data-url="${esc(url)}" data-title="${esc(title)}" data-lock="${lock ? 1 : ''}" data-file="${esc(file || '')}" role="button" tabindex="0">
    ${poster}<div class="vplay">▶</div><div class="vtx">${esc(title)}</div></div>`;
}

/** ছোট ▶ বোতাম (ফ্লাশকার্ডের পেছনে) */
export function videoButton(url, title, lock = false, file = '') {
  return hasVideo(url)
    ? `<button class="vbl vidbtn" data-action="video.play" data-url="${esc(url)}" data-title="${esc(title)}" data-lock="${lock ? 1 : ''}" data-file="${esc(file || '')}">▶ ভিডিও দেখুন</button>`
    : `<button class="vbl vidbtn off" data-action="video.soon">🎬 ভিডিও শীঘ্রই</button>`;
}

/* ---------- YouTube IFrame API (একবারই লোড) ---------- */
let ytReady = null;
function loadYT() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytReady) return ytReady;
  ytReady = new Promise((res, rej) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev && prev(); res(window.YT); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true;
    s.onerror = () => { ytReady = null; rej(new Error('yt-blocked')); };
    document.head.appendChild(s);
    setTimeout(() => { if (!(window.YT && window.YT.Player)) { ytReady = null; rej(new Error('yt-timeout')); } }, 6000);
  });
  return ytReady;
}

const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ---------- একটাই কন্ট্রোল-বার, দুই রকম ভিডিওর জন্য ---------- */
function controlsHtml(lock) {
  return `<div class="vctl">
    <button class="vc-play" aria-label="চালান/থামান">▶</button>
    <input class="vc-seek" type="range" min="0" max="1000" value="0" step="1" ${lock ? 'disabled' : ''} aria-label="সময়">
    <span class="vc-time">0:00 / 0:00</span>
    <button class="vc-mute" aria-label="মিউট">🔊</button>
    <input class="vc-vol" type="range" min="0" max="100" value="100" step="1" aria-label="ভলিউম">
    <button class="vc-fs" aria-label="ফুলস্ক্রিন">⛶</button>
  </div>`;
}

let current = null; // { api, stop }

function wireControls(box, api, lock) {
  const $ = s => box.querySelector(s);
  const play = $('.vc-play'), seek = $('.vc-seek'), time = $('.vc-time'), mute = $('.vc-mute'), vol = $('.vc-vol'), fs = $('.vc-fs');
  let dragging = false;
  const tick = () => {
    const d = api.duration(), t = api.time();
    if (!dragging && d) seek.value = Math.round(t / d * 1000);
    time.textContent = `${fmt(t)} / ${fmt(d)}`;
    play.textContent = api.paused() ? '▶' : '⏸';
    mute.textContent = api.muted() || api.volume() === 0 ? '🔇' : '🔊';
  };
  const iv = setInterval(tick, 250);
  play.onclick = () => (api.paused() ? api.play() : api.pause());
  seek.oninput = () => { dragging = true; };
  seek.onchange = () => { if (!lock) api.seek(seek.value / 1000 * api.duration()); dragging = false; };
  mute.onclick = () => api.setMuted(!api.muted());
  vol.oninput = () => { api.setVolume(+vol.value); if (+vol.value > 0 && api.muted()) api.setMuted(false); };
  fs.onclick = () => {
    const el = box.querySelector('.vframe');
    if (document.fullscreenElement) document.exitFullscreen();
    else (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
  };
  return () => clearInterval(iv);
}

function mp4Api(v) {
  return {
    play: () => v.play(), pause: () => v.pause(), paused: () => v.paused,
    time: () => v.currentTime, duration: () => v.duration || 0, seek: t => { v.currentTime = t; },
    muted: () => v.muted, setMuted: m => { v.muted = m; },
    volume: () => Math.round(v.volume * 100), setVolume: x => { v.volume = x / 100; }
  };
}
function ytApi(p) {
  return {
    play: () => p.playVideo(), pause: () => p.pauseVideo(),
    paused: () => { const s = p.getPlayerState?.(); return s !== 1 && s !== 3; },
    time: () => p.getCurrentTime?.() || 0, duration: () => p.getDuration?.() || 0, seek: t => p.seekTo(t, true),
    muted: () => p.isMuted?.(), setMuted: m => (m ? p.mute() : p.unMute()),
    volume: () => p.getVolume?.() ?? 100, setVolume: x => p.setVolume(x)
  };
}

function openModal(url, title, lock, file = '') {
  closeModal();
  const id = youtubeId(url);
  const vert = !id || isShort(url);
  const box = document.createElement('div');
  box.className = 'vmodal';
  box.innerHTML = `<div class="vmbox ${vert ? 'is-vert' : ''}"><button class="vmx" data-action="video.close" aria-label="বন্ধ করুন">✕</button>
    <div class="vframe ${vert ? 'vert' : ''} ${lock ? 'locked' : ''}">${id ? '<div class="ytmount"></div>'
      : `<video src="${esc(url)}" autoplay playsinline preload="auto" disablePictureInPicture disableRemotePlayback
           controlsList="nodownload noplaybackrate noremoteplayback nofullscreen" oncontextmenu="return false" draggable="false"></video>`}</div>
    ${controlsHtml(lock)}<div class="vmt">${esc(title)}</div></div>`;
  box.addEventListener('click', e => { if (e.target === box) closeModal(); });
  box.addEventListener('contextmenu', e => e.preventDefault());
  document.body.appendChild(box);
  document.addEventListener('keydown', escClose);

  if (!id) {
    const v = box.querySelector('video');
    const api = mp4Api(v);
    if (!lock) v.addEventListener('click', () => (v.paused ? v.play() : v.pause()));
    current = { stop: wireControls(box, api, lock), api };
    return;
  }
  // YouTube: নিজের কন্ট্রোল দিয়ে চলে (controls=0), শেষে অন্য ভিডিওর সাজেশন নেই (rel=0)
  loadYT().then(YT => {
    if (!document.body.contains(box)) return;
    const p = new YT.Player(box.querySelector('.ytmount'), {
      host: 'https://www.youtube-nocookie.com', videoId: id,
      playerVars: { autoplay: 1, controls: 0, rel: 0, playsinline: 1, disablekb: 1, fs: 0, iv_load_policy: 3, modestbranding: 1, cc_load_policy: 0 },
      events: { onReady: e => { ok = true; e.target.playVideo(); } }
    });
    let ok = false;
    setTimeout(() => {   // প্লেয়ার ফ্রেম ব্লক হলে onReady আসে না → ব্যাকআপ .mp4
      if (!ok && file && document.body.contains(box)) { closeModal(); openModal(file, title, lock); }
    }, 7000);
    current = { stop: wireControls(box, ytApi(p), lock), api: ytApi(p), yt: p };
  }).catch(() => {
    // YouTube চালানো না গেলে (ব্লক/ইন্টারনেট সমস্যা) — নিজের সার্ভারের ব্যাকআপ .mp4
    if (!document.body.contains(box)) return;
    if (file) { closeModal(); openModal(file, title, lock); }
    else toast('ভিডিও লোড হয়নি — ইন্টারনেট দেখুন');
  });
}
function closeModal() {
  if (current) { current.stop?.(); try { current.yt?.destroy(); } catch (e) {} current = null; }
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  document.querySelector('.vmodal')?.remove();
  document.removeEventListener('keydown', escClose);
}
function escClose(e) {
  if (e.key === 'Escape') closeModal();
  if (e.key === ' ' && current) { e.preventDefault(); current.api.paused() ? current.api.play() : current.api.pause(); }
}
window.addEventListener('hashchange', closeModal);

registerActions({
  'video.play': (el, e) => { e?.stopPropagation?.(); openModal(el.dataset.url, el.dataset.title || 'ভিডিও', el.dataset.lock === '1', el.dataset.file || ''); },
  'video.close': () => closeModal(),
  'video.soon': (el, e) => { e?.stopPropagation?.(); toast('🎬 এই শব্দের ভিডিও শীঘ্রই যোগ হবে'); }
});
