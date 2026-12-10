/* ==========================================================
   MunTrick — three-bg.js
   পেছনে Three.js দিয়ে ক্লাসি, নীলচে অ্যানিমেশন — একেক সময় একেক রকম।
   ৫টি দৃশ্য পালা করে আসে (প্রতিটি ~২০ সেকেন্ড, নরম ক্রস-ফেড):
     ১) ম্যাট কাচের ভাসমান ব্লব
     ২) কণার ঢেউ (particle wave)
     ৩) তারের গ্লোব (wire globe)
     ৪) জাইরোস্কোপ রিং
     ৫) তারামণ্ডল (constellation)
   • মাউস/টাচে হালকা প্যারালাক্স • থিম বদলালে রং বদলায়
   • ট্যাব লুকালে থামে • reduced-motion হলে একটি স্থির দৃশ্য
   • Three.js লোড না হলে কিছু ভাঙে না — CSS-এর আলো থেকে যায়
   ========================================================== */
const CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const HOLD = 20;   // প্রতিটি দৃশ্য কত সেকেন্ড
const FADE = 3;    // ক্রস-ফেড কত সেকেন্ড

const PALETTE = {
  light: { a: 0x4f8cff, b: 0x5cc8ff, c: 0x8a9cff, blobs: [0x7fb0ff, 0x9fd8ff, 0xa9b8ff], key: 0xffffff, rim: 0x7cc8ff, amb: 0.85, k: 0.85 },
  dark:  { a: 0x5b8cff, b: 0x2bd4ff, c: 0x7a7cff, blobs: [0x3d6bff, 0x22b8f0, 0x5a5cff], key: 0xbfd6ff, rim: 0x2bd4ff, amb: 0.45, k: 1.0 },
};

async function start() {
  let THREE;
  try { THREE = await import(CDN); } catch (e) { return; } // অফলাইন/ব্লক — CSS ব্যাকগ্রাউন্ডই থাকবে

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 720px)').matches;

  const canvas = document.createElement('canvas');
  canvas.id = 'bg3d';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !small, powerPreference: 'low-power' });
  } catch (e) { canvas.remove(); return; } // WebGL নেই
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.25 : 1.6));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 12);

  const amb = new THREE.AmbientLight(0xffffff, 0.8);
  const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(-4, 6, 8);
  const rim = new THREE.PointLight(0x7cc8ff, 30, 30); rim.position.set(6, -3, 4);
  scene.add(amb, key, rim);

  // একটা ম্যাটেরিয়ালকে ফেড-যোগ্য করে রাখা
  const fadeable = (mat, base) => { mat.transparent = true; mat.userData.base = base; mat.opacity = 0; return mat; };
  const SIDE = small ? 0 : 4.2;   // ডেস্কটপে কনটেন্টের পাশে রাখি

  // ---------- ১) ম্যাট কাচের ব্লব ----------
  function makeBlobs() {
    const g = new THREE.Group(), mats = [];
    const detail = small ? 3 : 4;
    const spots = small
      ? [[-2.6, 3.6, -1, 1.7], [2.8, -3.4, -2, 2.0], [2.6, 3.9, -4, 1.0]]
      : [[-6.2, 2.6, -1, 2.2], [6.0, -2.4, -2, 2.6], [3.6, 3.4, -5, 1.3]];
    const blobs = spots.map(([x, y, z, r], i) => {
      const geo = new THREE.IcosahedronGeometry(r, detail);
      const mat = fadeable(new THREE.MeshPhysicalMaterial({
        color: 0x88aaff, roughness: 0.42, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.55,
        sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffffff),
      }), 0.55);
      mats.push(mat);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.userData = { base: geo.attributes.position.array.slice(), r, seed: i * 1.7, home: [x, y, z] };
      g.add(m);
      return m;
    });
    function morph(m, t) {
      const { base, r, seed } = m.userData, a = m.geometry.attributes.position, arr = a.array;
      for (let i = 0; i < arr.length; i += 3) {
        const x = base[i], y = base[i + 1], z = base[i + 2];
        const k = 1 + 0.09 * Math.sin(x * 2.6 / r + t * 0.7 + seed) + 0.07 * Math.sin(y * 3.4 / r + t * 0.9 + seed * 2) + 0.05 * Math.sin(z * 4.2 / r + t * 0.6);
        arr[i] = x * k; arr[i + 1] = y * k; arr[i + 2] = z * k;
      }
      a.needsUpdate = true; m.geometry.computeVertexNormals();
    }
    return {
      g, mats,
      theme: p => blobs.forEach((b, i) => b.material.color.setHex(p.blobs[i % 3])),
      update: t => blobs.forEach((b, i) => {
        const [hx, hy, hz] = b.userData.home;
        b.position.set(hx + Math.sin(t * 0.25 + i) * 0.4, hy + Math.sin(t * 0.35 + i * 2) * 0.35, hz);
        b.rotation.x = t * 0.06 * (i + 1); b.rotation.y = t * 0.08 * (i % 2 ? -1 : 1);
        morph(b, t);
      }),
    };
  }

  // ---------- ২) কণার ঢেউ ----------
  function makeWave() {
    const g = new THREE.Group();
    const X = small ? 56 : 96, Z = small ? 30 : 44, N = X * Z;
    const pos = new Float32Array(N * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = fadeable(new THREE.PointsMaterial({ size: small ? 0.07 : 0.06, sizeAttenuation: true, depthWrite: false }), 0.85);
    const pts = new THREE.Points(geo, mat);
    pts.position.set(0, -2.6, -2);
    pts.rotation.x = -1.12;
    g.add(pts);
    return {
      g, mats: [mat],
      theme: p => mat.color.setHex(p.a),
      update: t => {
        let i = 0;
        for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) {
          const px = (x / (X - 1) - 0.5) * 26, pz = (z / (Z - 1) - 0.5) * 14;
          pos[i++] = px;
          pos[i++] = pz;
          pos[i++] = Math.sin(px * 0.45 + t * 0.9) * 0.55 + Math.cos(pz * 0.6 + t * 0.7) * 0.45 + Math.sin((px + pz) * 0.25 + t * 0.4) * 0.3;
        }
        geo.attributes.position.needsUpdate = true;
      },
    };
  }

  // ---------- ৩) তারের গ্লোব ----------
  function makeGlobe() {
    const g = new THREE.Group();
    const R = small ? 2.4 : 3.0;
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(R, 2)),
      fadeable(new THREE.LineBasicMaterial(), 0.35));
    const n = small ? 500 : 900, sp = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {                 // ফিবোনাচি গোলক
      const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996;
      sp[i * 3] = Math.cos(a) * r * R * 0.82; sp[i * 3 + 1] = y * R * 0.82; sp[i * 3 + 2] = Math.sin(a) * r * R * 0.82;
    }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const dots = new THREE.Points(dg, fadeable(new THREE.PointsMaterial({ size: 0.05, depthWrite: false }), 0.9));
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(R * 1.35, 0.012, 8, 200), fadeable(new THREE.MeshBasicMaterial(), 0.5));
    orbit.rotation.x = 1.25;
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), fadeable(new THREE.MeshBasicMaterial(), 1));
    g.add(wire, dots, orbit, moon);
    g.position.set(SIDE, small ? 2.2 : 0.3, -1);
    return {
      g, mats: [wire.material, dots.material, orbit.material, moon.material],
      theme: p => { wire.material.color.setHex(p.a); dots.material.color.setHex(p.b); orbit.material.color.setHex(p.c); moon.material.color.setHex(p.b); },
      update: t => {
        wire.rotation.y = t * 0.12; wire.rotation.x = 0.3 + Math.sin(t * 0.2) * 0.1;
        dots.rotation.y = -t * 0.08;
        const a = t * 0.5, rr = R * 1.35;
        const v = new THREE.Vector3(Math.cos(a) * rr, Math.sin(a) * rr, 0).applyEuler(orbit.rotation);
        moon.position.copy(v);
      },
    };
  }

  // ---------- ৪) জাইরোস্কোপ রিং ----------
  function makeRings() {
    const g = new THREE.Group(), rings = [], mats = [];
    const R = small ? 2.2 : 2.8;
    [1, 0.82, 0.64, 0.46].forEach((s, i) => {
      const mat = fadeable(new THREE.MeshStandardMaterial({ metalness: 0.55, roughness: 0.28 }), 0.9);
      const m = new THREE.Mesh(new THREE.TorusGeometry(R * s, 0.045 - i * 0.006, 16, 220), mat);
      mats.push(mat); rings.push(m); g.add(m);
    });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 32),
      fadeable(new THREE.MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 1, emissive: 0x2244aa, emissiveIntensity: 0.4 }), 1));
    mats.push(core.material); g.add(core);
    g.position.set(SIDE, small ? 2.2 : 0.2, -1);
    return {
      g, mats,
      theme: p => { rings.forEach((r, i) => r.material.color.setHex([p.a, p.b, p.c, p.a][i])); core.material.color.setHex(p.b); },
      update: t => rings.forEach((r, i) => {
        r.rotation.x = t * (0.18 + i * 0.07) + i;
        r.rotation.y = t * (0.12 + i * 0.05) * (i % 2 ? -1 : 1);
      }),
    };
  }

  // ---------- ৫) তারামণ্ডল ----------
  function makeConstellation() {
    const g = new THREE.Group();
    const N = small ? 46 : 80, P = [], pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) P.push({ x: (Math.random() - 0.5) * 22, y: (Math.random() - 0.5) * 13, z: (Math.random() - 0.5) * 6 - 1, vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25 });
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pmat = fadeable(new THREE.PointsMaterial({ size: 0.09, depthWrite: false }), 0.95);
    const MAXL = N * 6, lpos = new Float32Array(MAXL * 6);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lpos, 3));
    const lmat = fadeable(new THREE.LineBasicMaterial(), 0.28);
    g.add(new THREE.Points(pg, pmat), new THREE.LineSegments(lg, lmat));
    let last = 0;
    return {
      g, mats: [pmat, lmat],
      theme: p => { pmat.color.setHex(p.b); lmat.color.setHex(p.a); },
      update: t => {
        const dt = Math.min(t - last, 0.1); last = t;
        P.forEach((p, i) => {
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < -11 || p.x > 11) p.vx *= -1;
          if (p.y < -6.5 || p.y > 6.5) p.vy *= -1;
          pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
        });
        let L = 0;
        for (let i = 0; i < N && L < MAXL; i++) for (let j = i + 1; j < N && L < MAXL; j++) {
          const dx = P[i].x - P[j].x, dy = P[i].y - P[j].y;
          if (dx * dx + dy * dy < 6.2) {
            lpos.set([P[i].x, P[i].y, P[i].z, P[j].x, P[j].y, P[j].z], L * 6); L++;
          }
        }
        pg.attributes.position.needsUpdate = true;
        lg.attributes.position.needsUpdate = true;
        lg.setDrawRange(0, L * 2);
      },
    };
  }

  const SCENES = [makeBlobs(), makeWave(), makeGlobe(), makeRings(), makeConstellation()];
  SCENES.forEach(s => { s.g.visible = false; scene.add(s.g); });

  // ---- থিম অনুযায়ী রং ----
  let pal = PALETTE.light;
  function applyTheme() {
    pal = PALETTE[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'];
    SCENES.forEach(s => s.theme(pal));
    key.color.setHex(pal.key); rim.color.setHex(pal.rim); amb.intensity = pal.amb;
  }
  applyTheme();
  new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // ---- কোন দৃশ্য কতটা দেখা যাবে (০–১) ----
  // প্রতিবার সাইট খুললে আলাদা দৃশ্য দিয়ে শুরু
  let offset = 0;
  try { offset = (Number(sessionStorage.getItem('muntrick.bg3d')) + 1) % SCENES.length || 0; sessionStorage.setItem('muntrick.bg3d', offset); } catch (e) {}
  function weights(t) {
    const cyc = HOLD + FADE, k = Math.floor(t / cyc), f = t - k * cyc;
    const cur = (k + offset) % SCENES.length, nxt = (cur + 1) % SCENES.length;
    const w = SCENES.map(() => 0);
    if (f < HOLD) w[cur] = 1;
    else { const x = (f - HOLD) / FADE, e = x * x * (3 - 2 * x); w[cur] = 1 - e; w[nxt] = e; }
    return w;
  }

  // ---- সাইজ ----
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize, { passive: true });

  // ---- মাউস প্যারালাক্স ----
  let mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; }, { passive: true });

  const clock = new THREE.Clock();
  let running = true, last = -1;
  function frame() {
    if (!running) return;
    const t = clock.getElapsedTime();
    if (small && t - last < 1 / 30) { requestAnimationFrame(frame); return; } // ফোনে ~৩০fps
    last = t;
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    const sy = Math.min(scrollY / 900, 1);
    camera.position.x = mx * 1.4;
    camera.position.y = -my * 1.0 - sy * 1.2;
    camera.lookAt(0, -sy * 1.2, 0);

    const w = reduce ? SCENES.map((_, i) => (i === offset ? 1 : 0)) : weights(t);
    SCENES.forEach((s, i) => {
      s.g.visible = w[i] > 0.001;
      if (!s.g.visible) return;
      s.mats.forEach(m => { m.opacity = m.userData.base * w[i] * pal.k; });
      s.update(t);
    });
    renderer.render(scene, camera);
    if (!reduce) requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running && !reduce) requestAnimationFrame(frame);
  });
  frame();
  requestAnimationFrame(() => canvas.classList.add('on'));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
