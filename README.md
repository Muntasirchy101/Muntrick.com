# MunTrick — muntrick.com

বাংলায় ইংরেজি শব্দ শেখার সাইট (Keyword + Memory Link + গল্প)।
English vocabulary for Bangla learners.

## GitHub Pages-এ চালু করা
1. এই ফোল্ডারের সব ফাইল রিপোজিটরির **রুটে** রাখুন (index.html যেন সবার উপরে থাকে)।
2. Settings → Pages → Source: **Deploy from a branch** → Branch: `main`, Folder: `/ (root)` → Save।
3. ১–২ মিনিট পর সাইট চালু: `https://<username>.github.io/<repo>/`

## নিজের ডোমেইন (muntrick.com)
- Settings → Pages → Custom domain-এ `muntrick.com` লিখে Save দিন (GitHub নিজেই CNAME ফাইল বানাবে)।
- ডোমেইনের DNS-এ: A রেকর্ড → 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153; আর `www` এর CNAME → `<username>.github.io`
- DNS চালু হলে **Enforce HTTPS** টিক দিন।

## সেটিংস
সব সেটিংস `assets/js/config.js`-এ (মোড, পাস মার্ক, দাম, কুপন, ডেমো অ্যাকাউন্ট, Supabase)।

⚠ `service_role` key কখনো এই রিপোজিটরিতে রাখবেন না। কুপন আসল বিক্রির সময় সার্ভারে যাচাই করুন।
