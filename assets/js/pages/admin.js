/* ==========================================================
   pages/admin.js — এডমিন প্যানেল (#admin, শুধু মালিক/এডমিন)
   ----------------------------------------------------------
   • নতুন অধ্যায়, লেসন (শব্দ + গল্প) আর নোটিশ যোগ
   • পুরো data.json এক্সপোর্ট/ইমপোর্ট — সবার জন্য প্রকাশ করতে
     এক্সপোর্ট করা ফাইল দিয়ে সার্ভারের data/data.json বদলে দিন
   • ডেটাবেস যুক্ত থাকলে: মোট ব্যবহারকারী ও বিক্রির সংখ্যা
   ========================================================== */
import { esc, toast, today, $ } from '../core/utils.js';
import { render } from '../core/ui.js';
import { content, customContent, saveCustom, exportFullData } from '../core/data.js';
import { auth } from '../core/auth.js';
import { registerActions } from '../core/actions.js';

const FIELDS = ['word', 'pos', 'bn', 'en', 'phrase', 'phrase_bn', 'trigger', 'kbn', 'link', 'link_bn', 'ex', 'ex_bn', 'pic', 'art', 'video', 'video_lock', 'video_poster', 'video_file'];
const TEMPLATE = 'word|pos|বাংলা অর্থ|English meaning|category phrase|ফ্রেজের বাংলা|KEYWORD|কিওয়ার্ডের বাংলা|Memory link with KEYWORD and [meaning].|মেমরি লিংকের বাংলা|Example sentence with word.|উদাহরণের বাংলা|🖼️✨|(ঐচ্ছিক) 2D ছবি: girl:happy@70,120 book@70,150 > ...';

export async function adminPage() {
  const custom = customContent();
  const chapters = Object.keys(content.chapters).map(Number).sort((a, b) => a - b);
  const nextNo = (content.lessons.length ? Math.max(...content.lessons.map(l => l.n)) : 0) + 1;

  render(`<h1>এডমিন প্যানেল</h1>
  <div class="notice">ℹ️ এখানে যা যোগ করবেন তা প্রথমে শুধু এই ব্রাউজারে সেভ হয়। সবার জন্য প্রকাশ করতে নিচের <b>“data.json এক্সপোর্ট”</b> থেকে ফাইল নিয়ে সার্ভারের <code>data/data.json</code> বদলে দিন।</div>
  <div id="admin-db"></div>

  <div class="form"><h2>১. নতুন অধ্যায়</h2>
    <label>লেভেল নম্বর (১ বিগিনার, ২ ইন্টারমিডিয়েট, ৩ অ্যাডভান্সড, ৪ এক্সাম এসেনশিয়ালস, ৫ এক্সাম মাস্টার)</label><input id="ch-no" type="number" value="${Math.max(0, ...chapters) + 1}">
    <label>লেভেলের নাম</label><input id="ch-title" placeholder="যেমন: GRE ধাপ (৩)">
    <div class="ctrl start"><button class="btn p" data-action="admin.addChapter">অধ্যায় যোগ করুন</button></div></div>

  <div class="form"><h2>২. নতুন লেসন (শব্দসহ)</h2>
    <label>লেভেল</label><select id="l-ch">${chapters.map(c => `<option value="${c}">লেভেল ${c} · ${esc(content.chapters[c])}</option>`).join('')}</select>
    <label>লেসন নম্বর</label><input id="l-no" type="number" value="${nextNo}">
    <label>লেসনের নাম</label><input id="l-title">
    <label>শব্দ — প্রতি লাইনে একটি শব্দ, অংশগুলো “|” দিয়ে আলাদা — ১৩তম ছবির ইমোজি, ১৪তম art, ১৫তম ভিডিও লিংক (ঐচ্ছিক)</label>
    <textarea id="l-words" placeholder="${esc(TEMPLATE)}"></textarea>
    <div class="tbn">ফরম্যাট: ${esc(TEMPLATE)}</div>
    <label>গল্পের শিরোনাম</label><input id="l-stitle">
    <label>লেসনের ভিডিও লিংক (YouTube বা .mp4, ঐচ্ছিক)</label><input id="l-video" placeholder="https://youtu.be/...">
    <label>গল্প (শব্দগুলো **word** এভাবে লিখুন; প্রতি প্যারাগ্রাফ নতুন লাইনে)</label><textarea id="l-story"></textarea>
    <div class="ctrl start"><button class="btn p" data-action="admin.addLesson">লেসন যোগ করুন</button></div></div>

  <div class="form"><h2>৩. নোটিশ / আপডেট</h2>
    <label>আপডেটের লেখা</label><input id="notice-text">
    <div class="ctrl start"><button class="btn p" data-action="admin.addNotice">নোটিশ যোগ করুন</button></div>
    ${custom.notices.map((n, i) => `<div class="notice"><small>${esc(n.date)}</small>${esc(n.text)}
      <button class="btn r sm" data-action="admin.deleteNotice" data-i="${i}">মুছুন</button></div>`).join('')}</div>

  <div class="form"><h2>৪. এই ব্রাউজারে যোগ করা লেসন</h2>
    ${custom.lessons.length ? `<table class="wl"><tr><th>Lesson</th><th>নাম</th><th>অধ্যায়</th><th>শব্দ</th><th></th></tr>
      ${custom.lessons.map((l, i) => `<tr><td>${l.n}</td><td>${esc(l.title)}</td><td>${l.ch}</td><td>${l.words.length}</td>
        <td><button class="btn r sm" data-action="admin.deleteLesson" data-i="${i}">মুছুন</button></td></tr>`).join('')}</table>`
      : '<p>এখনো কিছু যোগ করা হয়নি।</p>'}</div>

  <div class="form"><h2>৫. data.json এক্সপোর্ট / ইমপোর্ট</h2>
    <div class="ctrl start">
      <button class="btn p" data-action="admin.copy">📋 কপি করুন</button>
      <button class="btn" data-action="admin.download">⬇️ ডাউনলোড</button></div>
    <label>অথবা data.json পেস্ট করে ইমপোর্ট করুন</label><textarea id="import-box"></textarea>
    <div class="ctrl start"><button class="btn" data-action="admin.import">ইমপোর্ট করুন</button></div></div>`);

  if (auth.enabled && auth.user) loadDbStats();
}

async function loadDbStats() {
  const [users, paid] = await Promise.all([
    auth.client.from('profiles').select('id', { count: 'exact', head: true }),
    auth.client.from('purchases').select('amount').eq('status', 'paid')
  ]);
  const revenue = (paid.data || []).reduce((s, p) => s + Number(p.amount || 0), 0);
  const box = $('#admin-db');
  if (box) box.innerHTML = `<div class="stats">
    <div class="stat" style="background:#E3DDF0"><b>${users.count ?? '–'}</b><span>মোট ব্যবহারকারী</span></div>
    <div class="stat" style="background:#CFE8DF"><b>${(paid.data || []).length}</b><span>সফল বিক্রি</span></div>
    <div class="stat" style="background:#FAEBD7"><b>৳${revenue}</b><span>মোট আয়</span></div></div>`;
}

function parseWords(text) {
  const words = [], bad = [];
  text.split('\n').map(x => x.trim()).filter(Boolean).forEach((line, i) => {
    const parts = line.split('|').map(x => x.trim());
    if (parts.length < 12) { bad.push(i + 1); return; }
    const w = {};
    FIELDS.forEach((f, j) => { w[f] = parts[j] || ''; });
    if (!w.pic) w.pic = '📘✨';
    words.push(w);
  });
  return { words, bad };
}

const update = fn => { const c = structuredClone(customContent()); fn(c); saveCustom(c); adminPage(); };

registerActions({
  'admin.addChapter': () => {
    const n = Number($('#ch-no').value), t = $('#ch-title').value.trim();
    if (!n || !t) return toast('নম্বর ও নাম দিন');
    update(c => { c.chapters[n] = t; });
    toast('✅ অধ্যায় যোগ হয়েছে');
  },
  'admin.addLesson': () => {
    const n = Number($('#l-no').value), title = $('#l-title').value.trim(), ch = Number($('#l-ch').value);
    const { words, bad } = parseWords($('#l-words').value);
    if (!n || !title || !ch) return toast('লেসন নম্বর, নাম ও অধ্যায় দিন');
    if (bad.length) return toast('লাইন ' + bad.join(', ') + ' এ কমপক্ষে ১২টি অংশ নেই');
    if (words.length < 4) return toast('কমপক্ষে ৪টি শব্দ দিন');
    const story = $('#l-story').value.split('\n').map(x => x.trim()).filter(Boolean);
    update(c => {
      c.lessons = c.lessons.filter(l => l.n !== n);
      c.lessons.push({ n, ch, title, stitle: $('#l-stitle').value.trim() || title, video: $('#l-video').value.trim(), story: story.length ? story : ['গল্প শিগগিরই যোগ হবে।'], words });
    });
    toast(`✅ Lesson ${n} যোগ হয়েছে`);
  },
  'admin.addNotice': () => {
    const t = $('#notice-text').value.trim();
    if (!t) return;
    update(c => { c.notices.push({ date: today(), text: t }); });
  },
  'admin.deleteNotice': el => update(c => { c.notices.splice(Number(el.dataset.i), 1); }),
  'admin.deleteLesson': el => update(c => { c.lessons.splice(Number(el.dataset.i), 1); }),
  'admin.copy': () => {
    const t = exportFullData();
    navigator.clipboard.writeText(t)
      .then(() => toast('📋 কপি হয়েছে — data.json ফাইলে পেস্ট করুন'))
      .catch(() => { $('#import-box').value = t; toast('নিচের বক্স থেকে কপি করুন'); });
  },
  'admin.download': () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportFullData()], { type: 'application/json' }));
    a.download = 'data.json';
    a.click();
  },
  'admin.import': () => {
    try {
      const d = JSON.parse($('#import-box').value);
      const lessons = Array.isArray(d) ? d : d.lessons;
      if (!lessons) throw new Error('no lessons');
      update(c => {
        c.lessons = lessons;
        c.chapters = { ...c.chapters, ...(d.chapters || {}) };
        if (d.notices) c.notices = d.notices;
      });
      toast('✅ ইমপোর্ট সম্পন্ন');
    } catch { toast('❌ JSON ঠিক নেই'); }
  }
});
