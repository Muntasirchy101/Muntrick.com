/* ==========================================================
   core/goals.js — শিক্ষার্থীর লক্ষ্য (কোন পরীক্ষার জন্য শিখছে)
   ----------------------------------------------------------
   কোর্সে প্রথমবার ঢুকলে জিজ্ঞেস করা হয়: কোন পরীক্ষার প্রস্তুতি, আর পরীক্ষা কবে।
   যেটা বাছবে, সেই অনুযায়ী ১০টা ধাপের (WordPack) নাম বদলে যায়।
   শব্দ আর লেসনের ক্রম সবার জন্য একই — শুধু নাম ও পরিকল্পনা আলাদা।
   মোট ২০টা WordPack-এর নাম রাখা আছে (এখন ১–১০ চালু, ১১–২০ পরে আসবে)।
   নতুন লক্ষ্য যোগ করতে GOALS-এ একটা সারি দিন (packs-এ ঠিক ২০টা নাম)।
   ========================================================== */
import { state } from './store.js';
import { tr } from './lang.js';

export const GOALS = [
  { id: 'ssc', icon: '📗', bn: 'SSC', en: 'SSC', sub: 'এসএসসি / দাখিল',
    packs: [
      'SSC Starter', 'SSC Core Words', 'SSC Paragraph Words', 'SSC Composition Booster', 'SSC Comprehension Words',
      'SSC A+ Power Words', 'SSC A+ Essentials', 'SSC Golden A+', 'HSC Ready', 'HSC Booster',
      'Admission Head Start', 'Spoken Bonus', 'Smart Reader', 'Confident Writer', 'IELTS Head Start',
      'Word Champion', 'Pro Bonus', 'Scholar Words', 'Elite Bonus', 'SSC Legend'] },
  { id: 'hsc', icon: '📘', bn: 'HSC', en: 'HSC', sub: 'এইচএসসি / আলিম',
    packs: [
      'HSC Starter', 'HSC Core Words', 'HSC Writing Words', 'HSC Comprehension Booster', 'HSC Essay Words',
      'HSC A+ Power Words', 'HSC A+ Essentials', 'HSC Golden A+', 'Admission Ready', 'Admission Booster',
      'Varsity Level', 'Varsity Power Words', 'Spoken Bonus', 'IELTS Head Start', 'Advanced Reader',
      'Confident Writer', 'Word Champion', 'Scholar Words', 'Pro Bonus', 'HSC Legend'] },
  { id: 'admission', icon: '🎓', bn: 'বিশ্ববিদ্যালয় ভর্তি', en: 'University Admission', sub: 'ঢাবি · জাবি · IBA · মেডিকেল · গুচ্ছ',
    packs: [
      'Admission Starter', 'Admission Core', 'Admission Essentials', 'Admission Booster', 'Synonym Power',
      'Admission Power Words', 'Top Scorer Words', 'IBA Booster', 'Merit List Booster', 'Admission Master',
      'Varsity-Level Words', 'Medical & Engineering English', 'Varsity Ready', 'Varsity Pro', 'First Year Essentials',
      'Academic Reader', 'Scholar Words', 'Top 10 Booster', 'Merit Topper', 'Varsity Elite'] },
  { id: 'bcs', icon: '🏛️', bn: 'BCS', en: 'BCS', sub: 'প্রিলি · লিখিত · ভাইভা',
    packs: [
      'BCS Foundation', 'BCS Core Words', 'Preli Essentials', 'Preli Booster', 'Preli Power Words',
      'Preli Master', 'Written Essentials', 'Written Booster', 'Translation Words', 'Essay & Composition Words',
      'Written Power Words', 'Written Master', 'Editorial English', 'Viva Essentials', 'Viva Booster',
      'Viva Master', "Officer’s English", 'Admin English', 'Cadre Ready', 'Cadre Elite'] },
  { id: 'ielts', icon: '🌍', bn: 'IELTS', en: 'IELTS', sub: 'Academic / General',
    packs: [
      'IELTS Foundation', 'Everyday Topic Words', 'Speaking Booster', 'Reading & Listening Words', 'Band 6 Power Words',
      'Band 6.5 Essentials', 'Band 7 Booster', 'Band 7 Writing Words', 'Band 7+ Master', 'Task 2 Essay Words',
      'Academic Reading Pro', 'Band 7.5 Booster', 'Speaking Part 3 Pro', 'Band 8 Lexical Power', 'Band 8 Academic',
      'Band 8 Writing Master', 'Band 8.5 Booster', 'Native-like Words', 'Band 9 Master', 'IELTS Elite'] },
  { id: 'pte', icon: '🎧', bn: 'PTE', en: 'PTE', sub: 'PTE Academic',
    packs: [
      'PTE Foundation', 'PTE Core Words', 'Read Aloud Words', 'Reading & Listening Words', 'PTE 50+ Power Words',
      'PTE 58+ Essentials', 'Describe Image Words', 'PTE 65+ Booster', 'Essay Writing Words', 'PTE 65+ Master',
      'Summarize Text Pro', 'PTE 73+ Booster', 'Retell Lecture Pro', 'PTE 79+ Power Words', 'PTE 79+ Master',
      'Academic Writing Pro', 'PTE 85+ Booster', 'Superior Words', 'PTE 90 Master', 'PTE Elite'] },
  { id: 'job', icon: '💼', bn: 'চাকরি / ব্যাংক', en: 'Jobs / Bank', sub: 'ব্যাংক · সরকারি · প্রাইভেট চাকরি',
    packs: [
      'Job Prep Foundation', 'Job Core Words', 'Bank Job Essentials', 'Recruitment Booster', 'Job Power Words',
      'Bank & Govt Essentials', 'MCQ Master', 'Written Test Booster', 'Translation Words', 'Interview Essentials',
      'Interview Master', 'Office English', 'Email & Report Words', 'Meeting English', 'Corporate Words',
      'Business English', 'Leadership English', 'Negotiation Words', 'Executive English', 'Corporate Elite'] },
  { id: 'spoken', icon: '🗣️', bn: 'স্পোকেন ইংলিশ', en: 'Spoken English', sub: 'কথা বলায় আত্মবিশ্বাস',
    packs: [
      'Daily Talk Starter', 'Everyday Conversation', 'Smart Talk', 'Confident Speaker', 'Friendly Chat Words',
      'Power Speaker', 'Fluent Words', 'Storyteller Words', 'Impressive English', 'Advanced Speaker',
      'Debate Words', 'Presentation English', 'Office Talk', 'Travel & Abroad English', 'Social Media English',
      'Persuasive Speaker', 'Public Speaker', 'Native-like Talk', 'Master Speaker', 'Elite Speaker'] },
  { id: 'general', icon: '✨', bn: 'শুধু শব্দভান্ডার বাড়াতে', en: 'Just grow my vocabulary', sub: 'কোনো নির্দিষ্ট পরীক্ষা নয়',
    packs: [
      'Foundation', 'Smart Start', 'Word Booster', 'Skill Builder', 'Power Words',
      'Exam Essentials', 'Advanced Booster', 'Word Master', 'Pro English', 'Word Champion',
      'Scholar Words', 'Academic Power', 'Expert Words', 'Rare Gems', 'GRE Booster',
      'Lexicon Pro', 'Word Wizard', 'Grandmaster Words', 'Legend Words', 'Elite English'] }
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

/** মোট কতগুলো WordPack পরিকল্পনায় আছে (এখন চালু: stageNumbers()) */
export const TOTAL_PACKS = 20;

/** বাকি লেসন ÷ বাকি দিন = দিনে কয়টি লেসন (কমপক্ষে ১) */
export function dailyPlan(lessonsLeft) {
  const t = TIMELINES.find(x => x.id === state.goal?.time);
  if (!t || !t.days) return { perDay: 1, days: lessonsLeft, fixed: false };
  const since = state.goal.at ? Math.floor((Date.now() - state.goal.at) / 864e5) : 0;
  const daysLeft = Math.max(1, t.days - since);
  return { perDay: Math.max(1, Math.ceil(lessonsLeft / daysLeft)), days: daysLeft, fixed: true };
}

export const goalLabel = g => tr(g.bn, g.en);
