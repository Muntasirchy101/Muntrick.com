/* ==========================================================
   core/i18n-dict.js — ইংরেজি ভার্সনের অনুবাদ-তালিকা
   DICT : পুরো লেখা হুবহু মিললে  (বাংলা → English)
   RULES: সংখ্যা/নাম থাকা লেখা   ([regex, ফল])
   নতুন বাংলা লেবেল যোগ করলে এখানে তার ইংরেজি দিন।
   (শেখার কনটেন্ট — বাংলা অর্থ, গল্প — ইচ্ছে করে এখানে নেই)
   ========================================================== */

/* গল্পের পর্বের নাম (লেসনের শিরোনাম) */
export const TITLES = {
  'চিড়িয়াখানার স্বেচ্ছাসেবক': 'The Zoo Volunteer', 'দাদুর লাইব্রেরির রহস্য': "The Mystery of Grandpa's Library",
  'জাফর চৌধুরীর ছায়া': "Jafar Chowdhury's Shadow", 'গ্রাম সভা': 'The Village Meeting', 'দাদুর পাম্প': "Grandpa's Pump",
  'মেলার মঞ্চে': 'On the Fair Stage', 'নদীর ধারে জাল কাগজ': 'Forged Papers by the River', 'ভূমি অফিসের ফাইল': 'The Land Office File',
  'মিস নীলার ক্লাব': "Miss Nila's Club", 'শালবনের এক রাত': 'A Night in the Sal Forest', 'দ্বিধার রাত': 'A Night of Doubt',
  'পত্রিকার পাতায়': 'In the Newspaper', 'শালবনের মিথ্যা অভিশাপ': 'The False Curse on the Sal Forest', 'কামরানের দল': "Kamran's Gang",
  'কামরানের মুখোমুখি': 'Face to Face with Kamran', 'ঘূর্ণিঝড়': 'The Cyclone', 'সবচেয়ে অন্ধকার দিন': 'The Darkest Day',
  'শহরের প্রথম দিন': 'First Day in the City', 'ড. হকের ল্যাব': "Dr. Haque's Lab", 'উদ্বেগজনক ফল': 'Alarming Results',
  'মহামারির বিরতি': 'The Pandemic Break', 'স্কুলের দেয়ালচিত্র': 'The School Mural', 'জাফরের ভোজসভা': "Jafar's Banquet",
  'বন্ধুত্বে ফাটল': 'A Crack in Friendship', 'কামরানের মা': "Kamran's Mother", 'কামরানের বিবেক': "Kamran's Conscience",
  'দাদুর চিঠি': "Grandpa's Letter", 'অনলাইন প্রচারণা': 'The Online Campaign', 'রিপোর্ট জমা': 'Submitting the Report',
  'টিভি বিতর্ক': 'The TV Debate', 'বাবার মুখোমুখি কামরান': 'Kamran Confronts His Father', 'সাময়িক যুদ্ধবিরতি': 'A Temporary Truce',
  'দাদুর ডায়েরি': "Grandpa's Diary", 'পুরোনো দলিল': 'The Old Deed', 'ঢাকার আদালত': 'The Dhaka Court', 'টাকার পথ': 'Follow the Money',
  'বিজ্ঞাপনের যুদ্ধ': 'The Advertising War', 'আদালতের পরিদর্শন': "The Court's Inspection", 'মন্ত্রণালয়ের দরজা': "The Ministry's Door",
  'কুৎসার ঝড়': 'A Storm of Slander', 'আগুনের অপরাধী': 'The Arsonists', 'কামরানের সাক্ষ্য': "Kamran's Testimony",
  'নয়াপাড়ার সমাবেশ': 'The Nayapara Rally', 'মেয়েদের কণ্ঠ': "Women's Voices", 'জাফরের শেষ চাল': "Jafar's Last Move",
  'রায়ের দিন': 'Verdict Day', 'বন্যা আর বদান্যতা': 'Flood and Generosity', 'লাইসেন্স বাতিল': 'Licence Revoked',
  'নতুন করে গড়া': 'Rebuilding', 'দাদুর লাইব্রেরি': "Grandpa's Library",
  'লাইব্রেরির ক্লাস': "The Library Class", 'নতুন ক্যাম্পাস': "The New Campus", 'পাহাড়ে বুলডোজার': "Bulldozers on the Hill", 'রায়হানের প্রস্তাব': "Raihan's Offer", 'গ্রামসভা': "The Village Assembly", 'সুমি আপার রিপোর্ট': "Sumi Apa's Report", 'ড. হকের জরিপ': "Dr. Haque's Survey", 'জাফরের সাক্ষ্য': "Jafar's Testimony", 'আদালতে শুনানি': "The Court Hearing", 'সবুজ পাহাড়': "The Green Hill",
  'সাগরের ডাক': "The Call of the Sea", 'সোনাদিয়ার ঘাট': "Sonadia Jetty", 'প্রথম টহল': "The First Patrol", 'ডিমের বাসা': "The Nest of Eggs", 'জেলেদের দুঃখ': "The Fishermen's Sorrow", 'রাতের ট্রলার': "The Night Trawler", 'ঝড়ের সংকেত': "The Storm Signal", 'আশ্রয়কেন্দ্রে': "In the Cyclone Shelter", 'ঝড়ের পরে': "After the Storm", 'প্রথম ছানা': "The First Hatchlings", 'ভূতুড়ে জাল': "The Ghost Nets", 'জুঁইয়ের ম্যাপ': "Jui's Map", 'সেলিমের ফাঁদ': "Selim's Trap", 'দপ্তরে দপ্তরে': "Office to Office", 'রাহাতের ভুল': "Rahat's Mistake", 'মাঝরাতের অভিযান': "The Midnight Raid", 'সেলিমের পতন': "Selim's Fall", 'জেলেদের সমিতি': "The Fishermen's Cooperative", 'কচ্ছপের মেলা': "The Turtle Fair", 'সাগরে ফেরা': "Back to the Sea"
};
const T = s => TITLES[s?.trim()] || s;

export const DICT = {
  ...TITLES,
  /* ---- header / common ---- */
  'উচ্চারণ': 'Pronunciation', 'মোট পয়েন্ট': 'Total points', 'লোড হচ্ছে…': 'Loading…',
  'স্বাগতম,': 'Welcome,', 'স্বাগতম': 'Welcome', 'মোট': 'Total', 'দিন': 'Day', 'নতুন': 'New', 'অর্থ': 'Meaning',
  'বাংলা অর্থ': 'Bangla meaning', 'বাংলা': 'Bangla', 'সম্পন্ন': 'done', 'শুরু করুন': 'Start', 'শুরু করুন →': 'Start →',
  'চালিয়ে যান': 'Continue', 'দেখুন →': 'View →', 'রিভিশন': 'Revision', 'রিভিশন →': 'Revise →', 'পরীক্ষা দিন': 'Take the exam',
  'পরীক্ষা দিন →': 'Take the test →', '← সব কোর্স': '← All courses', '← সব লেসন': '← All lessons', '← ফিরে যান': '← Go back',
  '← আগের': '← Previous', 'পরেরটি →': 'Next →', 'শেখা শুরু করুন →': 'Start learning →', '📚 আমার কোর্স': '📚 My courses',
  'সাইন আউট': 'Sign out', 'আমার অ্যাকাউন্ট': 'My account', 'মতামত দিন': 'give feedback', 'সর্বশেষ আপডেট:': 'Latest update:',
  '⭐ পয়েন্ট': '⭐ points', 'বাংলায় দেখুন': 'বাংলায় দেখুন',

  /* ---- welcome ---- */
  'ট্রিকে ট্রিকে ইংরেজি — মুখস্থ নয়, মাথায় গেঁথে যাবে।': 'English, trick by trick — no cramming, it simply sticks.',
  'শব্দটা শুনতে কেমন — চেনা শব্দে হুক': 'how the word sounds — hooked to a familiar word',
  'মজার একটা ছবি-বাক্য, ভুলবেন না': 'a fun picture-sentence you won’t forget',
  '১০০ পর্বের একটানা কাহিনিতে প্রতিটি শব্দ': 'every word inside one 100-episode story',
  '১, ২, ৪, ৭… দিন পর পর নিজে থেকে ফিরে আসে': 'comes back by itself after 1, 2, 4, 7… days',
  '📖 গল্প': '📖 Story', '🔁 রিভিশন': '🔁 Revision', 'সাইন ইন': 'Sign in', 'সাইন আপ': 'Sign up',
  'আবার স্বাগতম!': 'Welcome back!', 'নতুন অ্যাকাউন্ট খুলুন': 'Create your account',
  'আপনার অ্যাকাউন্টে ঢুকে শেখা চালিয়ে যান।': 'Sign in to continue learning.',
  'এক মিনিটে ফ্রি অ্যাকাউন্ট — আপনার অগ্রগতি সেভ থাকবে।': 'A free account in one minute — your progress is saved.',
  'আপনার নাম': 'Your name', 'যেমন: Muntasir': 'e.g. Muntasir', 'ইমেইল': 'Email', 'পাসওয়ার্ড': 'Password', '(কমপক্ষে ৬ অক্ষর)': '(at least 6 characters)',
  'সাইন ইন →': 'Sign in →', 'অ্যাকাউন্ট খুলুন →': 'Create account →', 'পাসওয়ার্ড ভুলে গেছেন?': 'Forgot password?',
  'নতুন এখানে?': 'New here?', 'ফ্রি অ্যাকাউন্ট খুলুন': 'Create a free account', 'আগেই অ্যাকাউন্ট আছে?': 'Already have an account?', 'সাইন ইন করুন': 'Sign in',
  '🎯 ডেমো অ্যাকাউন্ট': '🎯 Demo account', 'ইমেইল:': 'Email:', 'পাসওয়ার্ড:': 'Password:', 'এক ক্লিকে ঢুকুন →': 'One-click sign in →',
  'ডেমো: অ্যাকাউন্ট এই ব্রাউজারেই সেভ হচ্ছে। আসল সাইটে ডেটাবেস (Supabase) যুক্ত হলে যেকোনো ডিভাইস থেকে লগইন করা যাবে।':
    'Demo: accounts are saved in this browser only. With the database (Supabase) connected, you can sign in from any device.',
  '⏳ সাইন ইন হচ্ছে…': '⏳ Signing in…', '⏳ অ্যাকাউন্ট খোলা হচ্ছে…': '⏳ Creating account…', '✅ স্বাগতম!': '✅ Welcome!',
  '🎉 অ্যাকাউন্ট খোলা হয়েছে!': '🎉 Account created!', '❌ ইমেইল বা পাসওয়ার্ড ভুল': '❌ Wrong email or password',
  '❌ ইমেইল আর পাসওয়ার্ড দিন': '❌ Enter email and password', '❌ আপনার নাম লিখুন': '❌ Enter your name',
  '❌ পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন': '❌ Password must be at least 6 characters', '❌ সঠিক ইমেইল লিখুন': '❌ Enter a valid email',
  '❌ এই ইমেইলে আগেই অ্যাকাউন্ট আছে — সাইন ইন করুন': '❌ This email already has an account — sign in',
  'সাইন আউট হয়েছে': 'Signed out', '🛒 আগে কোর্সটি কিনুন': '🛒 Please buy the course first',
  'ডেমো অ্যাকাউন্ট: অগ্রগতি এই ব্রাউজারে সেভ হচ্ছে। আসল সাইটে ডেটাবেস যুক্ত হলে যেকোনো ডিভাইস থেকে একই অগ্রগতি পাবেন।':
    'Demo account: progress is saved in this browser. With the database connected, you get the same progress on any device.',
  'আপনার অগ্রগতি অনলাইনে সেভ হচ্ছে — যেকোনো ডিভাইস থেকে লগইন করলে একই অগ্রগতি পাবেন।': 'Your progress is saved online — sign in on any device to continue.',

  /* ---- course dashboard ---- */
  'ইংরেজি ভোকাবুলারি': 'English Vocabulary', 'শেখা শব্দ': 'Words learned', '📅 আজকের রুটিন': '📅 Today’s routine',
  'যা শিখেছেন যাচাই করুন': 'Test what you learned', 'মিশ্র পরীক্ষা': 'Mixed test', 'ভুল করা শব্দ': 'Mistaken words',
  'প্রথম লেসন পাস করলে খুলবে': 'Opens after you pass lesson 1', '✅ আজ রিভিশন নেই': '✅ No revision today',
  'সব লেসন শেষ 🏆': 'All lessons done 🏆', 'সহজ ও দরকারি শব্দ দিয়ে শুরু': 'Start with easy, useful words',
  'মাঝারি কঠিন শব্দ': 'Moderately difficult words', 'উচ্চতর শব্দ (GRE / IELTS / BCS)': 'Advanced words (GRE / IELTS / BCS)',
  'বিগিনার (Beginner)': 'Beginner', 'ইন্টারমিডিয়েট (Intermediate)': 'Intermediate', 'অ্যাডভান্সড (Advanced)': 'Advanced', 'এক্সাম এসেনশিয়ালস (Exam Essentials)': 'Exam Essentials', 'এক্সাম মাস্টার (Exam Master)': 'Exam Master', 'IELTS ব্যান্ড ৭+ / GRE / BCS লিখিত পরীক্ষার শব্দ': 'Words for IELTS Band 7+ / GRE / BCS written exams', 'IELTS / BCS / চাকরির পরীক্ষার বাছাই শব্দ': 'Top words for IELTS / BCS / job exams',
  'প্রথম লেসনের পরীক্ষায় পাস করলে এই পরীক্ষা খুলবে': 'Pass the first lesson’s exam to unlock this test',
  '🙏 এটি পরীক্ষামূলক সংস্করণ — সব লেসন খোলা। কয়েকটি লেসন ব্যবহার করে': '🙏 This is a trial version — all lessons are open. Try a few lessons and',

  /* ---- lesson page ---- */
  '🎬 এই লেসনের ভিডিও': '🎬 Lesson video', '🎥 প্রতিটি শব্দের ভিডিও': '🎥 Video for every word', 'ভিডিও শীঘ্রই আসছে': 'Video coming soon',
  '▶ ভিডিও দেখুন': '▶ Watch video', '🎬 ভিডিও শীঘ্রই': '🎬 Video soon', 'শব্দগুলো শিখুন — সব কার্ড দেখুন': 'Learn the words — see every card',
  'শব্দ ও অর্থ মেলান': 'Match words and meanings', 'খালি জায়গায় সঠিক শব্দ বসান': 'Fill in the blank with the right word',
  'গল্পে শিখুন': 'Learn through the story', 'গল্পে শিখি': 'Learn through the story', '🧠 ঝালাই শব্দ': '🧠 Recall words',
  'খালি জায়গায় সঠিক শব্দ': 'Fill in the blank', 'কার্ডে ট্যাপ করে অর্থ দেখুন': 'Tap the card to see the meaning',
  '✓ জানি': '✓ I know it', 'আবার দেখব': 'Review again', '🇬🇧 শুনুন': '🇬🇧 Listen', '🇺🇸 শুনুন': '🇺🇸 Listen',
  'Category Phrase ও Example': 'Category, Phrase & Example', 'এই Keyword ও Memory Link কোন শব্দের?': 'Which word has this Keyword & Memory Link?',
  'কোন শব্দের অর্থ এটি?': 'Which word has this meaning?', '✅ সঠিক!': '✅ Correct!', '❌ সঠিক উত্তর:': '❌ Correct answer:',
  'বাম পাশের শব্দে ক্লিক করুন, তারপর ডান পাশের সঠিক অর্থে। প্রথম চেষ্টায় সঠিক হলে +5 ⭐': 'Click a word on the left, then its meaning on the right. Right on the first try: +5 ⭐',
  'সময় নির্ধারণ করুন': 'Set the time', 'পরীক্ষা শুরু ▶': 'Start exam ▶', 'পাস নম্বর:': 'Pass mark:',
  '✓ গল্প পড়া শেষ — পরীক্ষায় যান': '✓ Finished the story — go to the exam', '👥 গল্পের চরিত্রগুলো': '👥 Characters',
  '🧠 আগের পর্বের শব্দ মনে আছে?': '🧠 Remember words from earlier episodes?', 'পরের পর্বে:': 'Next episode:',

  /* ---- story cast ---- */
  'নাফিস': 'Nafis', 'দাদু আবদুর রহমান': 'Grandpa Abdur Rahman', 'তিথি': 'Tithi', 'রাহাত': 'Rahat', 'জুঁই': 'Jui', 'মিস নীলা': 'Miss Nila',
  'সুমি আপা': 'Sumi Apa', 'ড. হক': 'Dr. Haque', 'জাফর চৌধুরী': 'Jafar Chowdhury', 'কামরান': 'Kamran',
  'নায়ক, প্রাণিবিদ্যা পড়তে চায়': 'The hero, wants to study zoology', 'অবসরপ্রাপ্ত শিক্ষক, পুরোনো লাইব্রেরির মালিক': 'Retired teacher, owner of the old library',
  'নাফিসের ছোট বোন, আঁকিয়ে': "Nafis's little sister, an artist", 'নাফিসের মজার বন্ধু': "Nafis's funny friend", 'স্বল্পভাষী ম্যাপ-আঁকিয়ে': 'A quiet map-maker',
  'ইংরেজি শিক্ষিকা, গুরু': 'English teacher and mentor', 'সাংবাদিক': 'Journalist', 'বিশ্ববিদ্যালয়ের অধ্যাপক': 'University professor',
  'লোভী ব্যবসায়ী': 'A greedy businessman', 'জাফরের ছেলে': "Jafar's son",

  /* ---- daily routine ---- */
  'দিন টানা শেখা': 'day streak', 'লেসন রিভিশন সূচিতে': 'lessons in the revision plan', 'আজ রিভিশন বাকি': 'revisions due today',
  '① আজকের রিভিশন (আগে এটা করুন)': '① Today’s revision (do this first)', '② আজকের নতুন লেসন': '② Today’s new lesson',
  '🗓 সামনের ৭ দিনের রিভিশন সূচি': '🗓 Revision plan for the next 7 days', 'রিভিশনে আসবে': 'Comes up for revision', '+ ১টি নতুন লেসন': '+ 1 new lesson',
  'এই রুটিন কীভাবে কাজ করে?': 'How does this routine work?', 'একটা লেসন পাস করার পর সেটা': 'After you pass a lesson, it comes back after',
  'দিন পর পর আবার আসে। যেমন:': 'days. For example:', 'নতুন লেসন': 'New lesson',
  '✅ আজ কোনো রিভিশন বাকি নেই। প্রথম লেসনের পরীক্ষায় পাস করলে কাল থেকে রিভিশন শুরু হবে।': '✅ No revision due today. Pass your first lesson and revision starts tomorrow.',
  'প্রতিবার ভুলে যাওয়ার ঠিক আগে শব্দটা আবার দেখা হয় — তাই অল্প সময়ে শব্দ স্থায়ীভাবে মাথায় গেঁথে যায়। এছাড়া প্রতিটি নতুন লেসনেও আগের লেসনের কয়েকটি':
    'You see each word again just before you would forget it — so words stick for good. Every new lesson also brings back a few',
  'আর ভুল করা শব্দ আবার আসে।': 'and your mistaken words.', 'রিভিশন সম্পন্ন': 'Revision complete',

  /* ---- review ---- */
  '📇 রিভিশন ফ্লাশকার্ড': '📇 Revision flashcards', '⚡ রিভিশন কুইজ': '⚡ Revision quiz', 'রিভিশন ফ্লাশকার্ড': 'Revision flashcards', 'রিভিশন কুইজ': 'Revision quiz',
  'কতবার ভুল': 'Times wrong', 'এই শব্দের বাংলা অর্থ কী?': 'What is the Bangla meaning of this word?',
  'যে শব্দগুলো ভুল করেছেন বা "আবার দেখব" চেপেছেন, সেগুলো এখানে থাকে। রিভিশন কুইজে সঠিক উত্তর দিলে ধীরে ধীরে তালিকা থেকে সরে যাবে। এগুলো পরের লেসনগুলোতেও আবার আসবে।':
    'Words you got wrong or marked "Review again" stay here. Answer them correctly in the revision quiz and they gradually leave the list. They also come back in later lessons.', 'শেখা হয়েছে': 'Learned', 'বাকি আছে': 'Remaining', 'রিভিশনে আছে': 'In revision',
  'যে শব্দগুলো ভুল করেছেন বা "আবার দেখব" চেপেছেন, সেগুলো এখানে থাকে। রিভিশন কুইজে সঠিক উত্তর দিলে ধীরে ধীরে তালিকা থেকে সরে যাবে। এগুলো পরের লেসনের কুইজ ও পরীক্ষাতেও আবার আসবে।':
    'Words you got wrong or marked "Review again" stay here. Answer them correctly in the revision quiz and they leave the list. They also come back in later lessons’ quizzes and exams.',

  /* ---- intro / method ---- */
  'সাইটটা কীভাবে কাজ করে': 'How the site works', 'পদ্ধতিটা কী? (৫ ধাপে)': 'The method (5 steps)', 'মুখস্থ নয় —': 'No cramming —',
  'শব্দের শব্দ, ছবি আর গল্প': 'the sound, picture and story of a word', 'দিয়ে ইংরেজি শব্দ মনে রাখার একটি সহজ পদ্ধতি। একবার শিখলে সহজে ভুলবেন না।':
    '— a simple method to remember English words. Learn once, rarely forget.', '-এ স্বাগতম': ' — welcome!',
  'শব্দ, ছবি ও অর্থ চিনুন': 'Meet the word, picture and meaning',
  'প্রথমে শব্দটি, তার রঙিন ছবি-কার্ড, বাংলা অর্থ আর ইংরেজি অর্থ দেখুন। 🇬🇧 British আর 🇺🇸 American — দুই উচ্চারণেই শব্দ শুনুন।':
    'First see the word, its picture card, the Bangla and English meaning. Hear it in both 🇬🇧 British and 🇺🇸 American accents.',
  'Keyword — শব্দটা শুনতে কেমন?': 'Keyword — what does the word sound like?',
  'কঠিন শব্দটাকে শুনে বা দেখে যে চেনা সহজ শব্দের মতো লাগে, সেটাই': 'The familiar, easy word that the hard word sounds or looks like is the',
  '। এটা মস্তিষ্কে "হুক"-এর কাজ করে।': '. It works as a "hook" in your brain.', '(গাধা + করে)': '(donkey + does)',
  'Memory Link — Keyword আর অর্থ জুড়ে দিন': 'Memory Link — join the Keyword and the meaning', 'একটি মজার বাক্য, যেখানে': 'A fun sentence that holds both the',
  'আর': 'and', 'দুটোই থাকে। চোখ বন্ধ করে দৃশ্যটা ৫ সেকেন্ড কল্পনা করুন।': '. Close your eyes and picture the scene for 5 seconds.',
  'শব্দ যে শব্দজোটে বেশি ব্যবহার হয় সেভাবে শিখুন, তারপর আসল বাক্যে দেখুন।': 'Learn the word in the phrases it is used in most, then see it in a real sentence.',
  'প্রতি লেসনের ১০টি শব্দ দিয়ে একটি বাস্তব জীবনের গল্প। গল্প মনে থাকলে শব্দগুলোও মনে থাকবে।': 'A real-life story built from each lesson’s 10 words. Remember the story and you remember the words.',
  '🔒 60% নিয়ম': '🔒 The 60% rule', '🔁 ভুল শব্দ ফিরে আসবে': '🔁 Mistakes come back', '📊 অগ্রগতি': '📊 Progress', '🔔 আপডেট': '🔔 Updates',
  'যে শব্দ ভুল করবেন সেটা রিভিশনে যাবে, আর পরের লেসনগুলোর কুইজ ও পরীক্ষায় আবার আসবে।': 'Any word you get wrong goes to revision and comes back in later quizzes and exams.',
  'কতটি শব্দ শেখা হয়েছে, কতটি বাকি, কতটি রিভিশনে আছে — সব প্রথম পাতায়।': 'How many words you learned, how many are left, how many are in revision — all on the dashboard.',
  'নতুন অধ্যায় বা শব্দ যোগ হলে নিচের নোটিশ বোর্ডে জানানো হবে।': 'New lessons and words are announced on the notice board below.',
  'প্রতি লেসনে ক্রমানুসারে: ফ্লাশকার্ড, অর্থ মেলানো, বাক্যে ব্যবহার, গল্প, তারপর সময় বাঁধা পরীক্ষা।': 'Each lesson in order: flashcards, matching, sentences, story, then a timed exam.',
  '🔔 নোটিশ ও আপডেট': '🔔 Notices & updates',

  /* ---- feedback ---- */
  '💬 আপনার মতামত দিন': '💬 Share your feedback', '✅ মতামতের বার্তা তৈরি করুন': '✅ Create feedback message',
  'কয়েকটি লেসন ব্যবহার করার পর নিচের প্রশ্নগুলোর উত্তর দিন। শেষে বাটন চাপলে উত্তরগুলো একটি বার্তা হিসেবে তৈরি হবে — সেটা WhatsApp/Messenger-এ পাঠিয়ে দিন।':
    'After trying a few lessons, answer the questions below. The button turns your answers into one message — send it on WhatsApp/Messenger.',
  '1. সার্বিকভাবে সাইটটি কেমন লেগেছে?': '1. How did you like the site overall?', '2. Keyword আর Memory Link কি শব্দ মনে রাখতে সাহায্য করেছে?': '2. Did Keyword and Memory Link help you remember words?',
  '3. গল্পগুলো কেমন লেগেছে?': '3. How were the stories?', '4. ফ্লাশকার্ড, ম্যাচিং আর পরীক্ষা ব্যবহার করা কি সহজ ছিল?': '4. Were flashcards, matching and exams easy to use?',
  '5. কোন জিনিসটা সবচেয়ে ভালো লেগেছে?': '5. What did you like most?', '6. কী ভালো লাগেনি বা কোথায় সমস্যা হয়েছে?': '6. What didn’t you like, or where did you face problems?',
  '7. কোন ফিচার যোগ করলে ভালো হয়?': '7. Which feature should we add?', '8. এর জন্য টাকা দিতে হলে কত টাকা পর্যন্ত দিতে রাজি? (একবারে/মাসিক)': '8. How much would you pay for this? (one-time/monthly)',
  '9. আপনার নাম (ঐচ্ছিক)': '9. Your name (optional)'
};

const WD = { 'রবি': 'Sun', 'সোম': 'Mon', 'মঙ্গল': 'Tue', 'বুধ': 'Wed', 'বৃহঃ': 'Thu', 'শুক্র': 'Fri', 'শনি': 'Sat' };
const LV = { 'বিগিনার (Beginner)': 'Beginner', 'ইন্টারমিডিয়েট (Intermediate)': 'Intermediate', 'অ্যাডভান্সড (Advanced)': 'Advanced', 'এক্সাম এসেনশিয়ালস (Exam Essentials)': 'Exam Essentials', 'এক্সাম মাস্টার (Exam Master)': 'Exam Master' };

/* সংখ্যা/নাম থাকা লেখা — ক্রম গুরুত্বপূর্ণ (প্রথম মিলটা নেয়) */
export const RULES = [
  [/^([−\-+\s]*৳[\d,]+(?:\s*→)?)$/, x => x],
  [/^(.*?)\s*·\s*৳([\d,]+)(\s*→)?$/, (a, n, ar) => `${a} · ৳${n}${ar || ''}`],
  [/^[L\d০-৯,\s]+$/, null],
  [/^Lesson ([\d০-৯]+)$/, n => `Lesson ${n}`],
  [/^Lesson ([\d০-৯]+) পরীক্ষা$/, n => `Lesson ${n} Exam`],
  [/^নতুন: Lesson ([\d০-৯]+)$/, n => `New: Lesson ${n}`],
  [/^দিন ([\d০-৯]+)$/, n => `Day ${n}`],
  [/^([\d০-৯]+)$/, n => n],
  [/^([\d০-৯]+) মিনিট$/, n => `${n} min`],
  [/^([\d০-৯]+)টি প্রশ্ন$/, n => `${n} questions`],
  [/^([\d০-৯]+)টি শব্দ$/, n => `${n} words`],
  [/^⭐ ([\d০-৯]+) পয়েন্ট$/, n => `⭐ ${n} points`],
  [/^(রবি|সোম|মঙ্গল|বুধ|বৃহঃ|শুক্র|শনি), (.+)$/, (d, x) => `${WD[d]}, ${x}`],
  [/^ধাপ ([\d০-৯]+) · ([\d০-৯]+)টি লেসন প্যাক · ([\d০-৯]+)টি শব্দ$/, (a, b, c) => `Step ${a} · ${b} lesson packs · ${c} words`],
  [/^প্রশ্ন ([\d০-৯]+) \/ ([\d০-৯]+) · সঠিক ([\d০-৯]+)$/, (a, b, c) => `Question ${a} / ${b} · Correct ${c}`],
  [/^রিভিশনের শব্দ \(([\d০-৯]+)\)$/, n => `Revision words (${n})`],
  [/^সময় বাঁধা পরীক্ষা · পাস ([\d০-৯]+)%$/, n => `Timed exam · pass ${n}%`],
  [/^লেসনের পরীক্ষায় কমপক্ষে ([\d০-৯]+)% পেলে তবেই পরের লেসন খুলবে।$/, n => `Score at least ${n}% in a lesson’s exam to unlock the next lesson.`],
  [/^প্রতিটি সঠিক উত্তরে পয়েন্ট, পরীক্ষায় পাস করলে বোনাস ([\d০-৯]+) পয়েন্ট।$/, n => `Points for every correct answer, plus a ${n}-point bonus for passing the exam.`],
  [/^· প্রতি সঠিক উত্তরে \+([\d০-৯]+) ⭐ · পাস করলে বোনাস \+([\d০-৯]+) ⭐$/, (a, b) => `· +${a} ⭐ per correct answer · +${b} ⭐ bonus for passing`],
  [/^আগের লেসনে ([\d০-৯]+)% পেলে খুলবে$/, n => `Opens at ${n}% in the previous lesson`],
  [/^🔒 আগের লেসনের পরীক্ষায় ([\d০-৯]+)% পেলে খুলবে$/, n => `🔒 Opens when you score ${n}% in the previous lesson’s exam`],
  [/^🔁 ([\d০-৯]+)টি লেসন রিভিশন বাকি$/, n => `🔁 ${n} lesson(s) to revise`],
  [/^(🌱|🌿|🌳|🎯|🏆) (.+?) · গল্পের পর্ব ([\d০-৯]+)$/, (i, l, n) => `${i} ${LV[l] || l} · Story episode ${n}`],
  [/^📚 নয়াপাড়ার নদী · পর্ব ([\d০-৯]+) \/ ([\d০-৯]+)$/, (a, b) => `📚 The River of Nayapara · Episode ${a} / ${b}`],
  [/^· পর্ব ([\d০-৯]+)$/, n => `· Episode ${n}`],
  [/^পর্ব ([\d০-৯]+) · (.+)$/, (n, t) => `Episode ${n} · ${T(t)}`],
  [/^· (.+)$/, t => (TITLES[t] ? '· ' + TITLES[t] : null)],
  [/^রিভিশন · Lesson ([\d০-৯]+) · (.+)$/, (n, t) => `Revision · Lesson ${n} · ${T(t)}`],
  [/^আগের পর্বে \((.+)\):$/, t => `Previously (${T(t)}):`],
  [/^(.+) — (.+)$/, (t, rest) => (TITLES[t] ? `${TITLES[t]} — ` + rest : null)],
  [/^বাংলা: (.+)$/, s => `Bangla: ${s}`],
  [/^🔁 আগের লেসনগুলোর$/, '🔁 From earlier lessons:'],
  [/^\(ঝালাই(?: \+ ([\d০-৯]+)টি ভুল শব্দ)?\) এই লেসনের ফ্লাশকার্ড, কুইজ আর পরীক্ষায় আবার আসবে — যেন বারবার দেখে মাথায় গেঁথে যায়।$/,
    n => `(recall${n ? ` + ${n} mistaken word(s)` : ''}) come back in this lesson’s flashcards, quiz and exam — so they stick.`],
  [/^([\d০-৯]+)টি শব্দ$/, n => `${n} words`],
  [/^\(এই লেসনের ([\d০-৯]+)টি\)।\s*প্রশ্নের ধরন: .*$/, n => `(${n} from this lesson). Question types: choose the meaning, choose the word, fill in the blank, spot the Keyword.`]
];
