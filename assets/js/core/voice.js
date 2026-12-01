/* ==========================================================
   core/voice.js — 🇬🇧 British ও 🇺🇸 American উচ্চারণ
   ----------------------------------------------------------
   ১) প্রথমে dictionaryapi.dev থেকে আসল মানুষের রেকর্ডিং (mp3) ও IPA খোঁজে
   ২) না পেলে ব্রাউজারের নিজস্ব en-GB / en-US ভয়েস (Web Speech API)
   ========================================================== */
import { CONFIG } from '../config.js';
import { state, save } from './store.js';
import { toast, $$ } from './utils.js';
import { registerActions } from './actions.js';

const audioCache = {};   // word → { uk?: url, us?: url, ipa?: string }

/** Best installed voice for the accent. */
function pickVoice(accent) {
  try {
    const lang = accent === 'uk' ? 'en-gb' : 'en-us';
    const voices = speechSynthesis.getVoices()
      .filter(v => (v.lang || '').replace('_', '-').toLowerCase().startsWith(lang));
    const preferred = accent === 'uk'
      ? ['Google UK English', 'Daniel', 'Serena', 'Kate', 'Libby', 'Sonia', 'Ryan', 'Natural']
      : ['Google US English', 'Samantha', 'Aria', 'Jenny', 'Guy', 'Alex', 'Natural'];
    for (const name of preferred) {
      const v = voices.find(x => x.name.includes(name));
      if (v) return v;
    }
    return voices[0] || null;
  } catch { return null; }
}

/** Speak any text with the browser voice. */
export function speakText(text, accent = state.accent) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = accent === 'uk' ? 'en-GB' : 'en-US';
    const v = pickVoice(accent);
    if (v) u.voice = v;
    u.rate = CONFIG.SPEECH_RATE;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch {
    toast('এই ব্রাউজারে ভয়েস সাপোর্ট নেই');
  }
}

/** Look up real recordings + IPA (cached). Fails silently if the network blocks it. */
export async function lookupPronunciation(word) {
  if (audioCache[word]) return audioCache[word];
  const entry = (audioCache[word] = {});
  try {
    const res = await fetch(CONFIG.DICTIONARY_API + encodeURIComponent(word));
    if (!res.ok) return entry;
    const data = await res.json();
    data.forEach(e => (e.phonetics || []).forEach(p => {
      if (p.text && !entry.ipa) entry.ipa = p.text;
      if (!p.audio) return;
      if (/-(uk|gb)\.mp3$/.test(p.audio)) entry.uk ||= p.audio;
      else if (/-us\.mp3$/.test(p.audio)) entry.us ||= p.audio;
    }));
  } catch { /* offline or blocked */ }
  return entry;
}

/** Say a single word: real recording if available, otherwise browser voice. */
export async function sayWord(word, accent = state.accent) {
  const entry = await lookupPronunciation(word);
  const url = entry[accent];
  if (url) {
    try { await new Audio(url).play(); return; } catch { /* fall back */ }
  }
  speakText(word, accent);
}

export function setAccent(accent) {
  state.accent = accent;
  save();
  markAccentButtons();
  toast(accent === 'uk' ? '🇬🇧 British উচ্চারণ নির্বাচিত' : '🇺🇸 American উচ্চারণ নির্বাচিত');
}

export function markAccentButtons() {
  $$('[data-action="voice.accent"]').forEach(b => b.classList.toggle('on', b.dataset.accent === state.accent));
}

registerActions({
  'voice.say': el => sayWord(el.dataset.word, el.dataset.accent || state.accent),
  'voice.text': el => speakText(el.dataset.text, el.dataset.accent || state.accent),
  'voice.accent': el => setAccent(el.dataset.accent)
});
