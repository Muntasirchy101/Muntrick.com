"""index.html-এ import map বসায়: প্রতিটা JS মডিউলের পাশে তার কনটেন্ট-হ্যাশ (?v=xxxx)।
ফাইল বদলালে শুধু সেই ফাইলের হ্যাশ বদলায়, তাই ব্রাউজার পুরনো মডিউল ক্যাশ থেকে মিশিয়ে ফেলতে পারে না।"""
import hashlib, json, os, re, sys
root = sys.argv[1]
js = os.path.join(root, 'assets/js')
imports = {}
for d, _, fs in os.walk(js):
    for f in sorted(fs):
        if f.endswith('.js'):
            p = os.path.join(d, f)
            rel = './' + os.path.relpath(p, root).replace(os.sep, '/')
            h = hashlib.md5(open(p, 'rb').read()).hexdigest()[:8]
            imports[rel] = rel + '?v=' + h
idx = os.path.join(root, 'index.html')
s = open(idx, encoding='utf-8').read()
block = '<!--IMPORTMAP-->\n  <script type="importmap">' + json.dumps({'imports': imports}, separators=(',', ':')) + '</script>\n  <!--/IMPORTMAP-->'
if '<!--IMPORTMAP-->' in s:
    s = re.sub(r'<!--IMPORTMAP-->.*?<!--/IMPORTMAP-->', lambda m: block, s, flags=re.S)
else:
    s = s.replace('<script type="module" src="assets/js/main.js', block + '\n  <script type="module" src="assets/js/main.js', 1)
s = re.sub(r'assets/js/main\.js\?v=[^"]+', 'assets/js/main.js?v=' + imports['./assets/js/main.js'].split('=')[1], s)
s = re.sub(r'assets/js/three-bg\.js\?v=[^"]+', 'assets/js/three-bg.js?v=' + imports['./assets/js/three-bg.js'].split('=')[1], s)
open(idx, 'w', encoding='utf-8').write(s)
print(len(imports), 'modules stamped')
