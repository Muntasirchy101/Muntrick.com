/* ==========================================================
   core/goals.js — শিক্ষার্থীর লক্ষ্য (কোন পরীক্ষার জন্য শিখছে)
   ----------------------------------------------------------
   কোর্সে প্রথমবার ঢুকলে জিজ্ঞেস করা হয়: কোন পরীক্ষার প্রস্তুতি, আর পরীক্ষা কবে।
   যেটা বাছবে, সেই অনুযায়ী ১০টা ধাপের (WordPack) নাম বদলে যায়।
   শব্দ আর লেসনের ক্রম সবার জন্য একই — শুধু নাম ও পরিকল্পনা আলাদা।
   নতুন লক্ষ্য যোগ করতে GOALS-এ একটা সারি দিন (packs-এ ঠিক ১০টা নাম)।
   ========================================================== */
import { state } from './store.js';
import { tr } from './lang.js';

export const GOALS = [
  { id: 'ssc', icon: '📗', bn: 'SSC', en: 'SSC', sub: 'এসএসসি / দাখিল',
    packs: ['SSC Starter', 'SSC Core Words', 'SSC Paragraph Words', 'SSC Composition Booster', 'SSC A+ Power Words',
      'SSC A+ Essentials', 'HSC Ready', 'Advanced Bonus', 'Pro Bonus', 'Elite Bonus'] },
  { id: 'hsc', icon: '📘', bn: 'HSC', en: 'HSC', sub: 'এইচএসসি / আলিম',
    packs: ['HSC Starter', 'HSC Core Words', 'HSC Writing Words', 'HSC Comprehension Booster', 'HSC A+ Power Words',
      'HSC A+ Essentials', 'Admission Ready', 'Varsity Level', 'Pro Bonus', 'Elite Bonus'] },
  { id: 'admission', icon: '🎓', bn: 'বিশ্ববিদ্যালয় ভর্তি', en: 'University Admission', sub: 'ঢাবি · জাবি · IBA · মেডিকেল · গুচ্ছ',
    packs: ['Admission Starter', 'Admission Core', 'Admission Essentials', 'Admission Booster', 'Admission Power Words',
      'Top Scorer Words', 'Merit List Booster', 'Admission Master', 'Varsity Pro', 'Varsity Elite'] },
  { id: 'bcs', icon: '🏛️', bn: 'BCS', en: 'BCS', sub: 'প্রিলি · লিখিত · ভাইভা',
    packs: ['BCS Foundation', 'BCS Core Words', 'Preli Essentials', 'Preli Booster', 'Preli Power Words',
      'Written Essentials', 'Written Booster', 'Written Master', 'Viva English', 'Cadre Elite'] },
  { id: 'ielts', icon: '🌍', bn: 'IELTS', en: 'IELTS', sub: 'Academic / General',
    packs: ['IELTS Foundation', 'Everyday Topic Words', 'Speaking Booster', 'Reading & Listening Words', 'Band 6 Power Words',
      'Band 6.5 Essentials', 'Band 7 Booster', 'Band 7+ Master', 'Band 8 Academic', 'IELTS Elite'] },
  { id: 'pte', icon: '🎧', bn: 'PTE', en: 'PTE', sub: 'PTE Academic',
    packs: ['PTE Foundation', 'PTE Core Words', 'Read Aloud Words', 'Reading & Listening Words', 'PTE 50+ Power Words',
      'PTE 58+ Essentials', 'PTE 65+ Booster', 'PTE 79+ Master', 'PTE Academic Pro', 'PTE Elite'] },
  { id: 'job', icon: '💼', bn: 'চাকরি / ব্যাংক', en: 'Jobs / Bank', sub: 'ব্যাংক · সরকারি · প্রাইভেট চাকরি',
    packs: ['Job Prep Foundation', 'Job Core Words', 'Bank Job Essentials', 'Recruitment Booster', 'Job Power Words',
      'Bank & Govt Essentials', 'Written Test Booster', 'Interview Master', 'Office English', 'Corporate Elite'] },
  { id: 'spoken', icon: '🗣️', bn: 'স্পোকেন ইংলিশ', en: 'Spoken English', sub: 'কথা বলায় আত্মবিশ্বাস',
    packs: ['Daily Talk Starter', 'Everyday Conversation', 'Smart Talk', 'Confident Speaker', 'Power Speaker',
      'Fluent Words', 'Impressive English', 'Advanced Speaker', 'Office English', 'Elite Speaker'] },
  { id: 'general', icon: '✨', bn: 'শুধু শব্দভান্ডার বাড়াতে', en: 'Just grow my vocabulary', sub: 'কোনো নির্দিষ্ট পরীক্ষা নয়',
    packs: ['Foundation', 'Smart Start', 'Word Booster', 'Skill Builder', 'Power Words',
      'Exam Essentials', 'Advanced Booster', 'Word Master', 'Pro English', 'Elite English'] }
];

/** পরীক্ষা কবে — দিনের সংখ্যা (null = ঠিক হয়নি) */
export const TIMELINES = [
  { id: '1m', bn: '১ মাসের মধ্যে', en: 'Within 1 month', days: 30 },
  { id: '3m', bn: '৩ মাসের মধ্যে', en: 'Within 3 months', days: 90 },
  { id: '6m', bn: '৬ মাসের মধ্যে', en: 'Within 6 months', days: 180 },
  { id: 'na', bn: 'এখনো ঠিক হয়নি', en: 'Not decided yet', days: null }
];

export const goalOf = id => GOALS.find(g => g.id === id) || null;
export const myGoal = () => goalOf(state.goal?.id);
export const hasGoal = () => !!myGoal();

/** ধাপের নাম: "WordPack 3 · Speaking Booster" (লক্ষ্য না থাকলে সাধারণ নাম) */
export function packName(stage) {
  const g = myGoal() || goalOf('general');
  return g.packs[(Number(stage) - 1) % g.packs.length] || '';
}
export const packTitle = stage => `WordPack ${stage} · ${packName(stage)}`;

/** বাকি লেসন ÷ বাকি দিন = দিনে কয়টি লেসন (কমপক্ষে ১) */
export function dailyPlan(lessonsLeft) {
  const t = TIMELINES.find(x => x.id === state.goal?.time);
  if (!t || !t.days) return { perDay: 1, days: lessonsLeft, fixed: false };
  const since = state.goal.at ? Math.floor((Date.now() - state.goal.at) / 864e5) : 0;
  const daysLeft = Math.max(1, t.days - since);
  return { perDay: Math.max(1, Math.ceil(lessonsLeft / daysLeft)), days: daysLeft, fixed: true };
}

export const goalLabel = g => tr(g.bn, g.en);
