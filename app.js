/* =========================================================
   ✏️  EDIT THIS PART — everything personal lives here
   ========================================================= */
const CONFIG = {
  name: "Love",                  // her name
  from: "",                      // optional signature under the letter
  greeting: "I can't be there today, so I made you this instead. Open it slowly, there's a cake, some photos and a letter inside.",

  reasons: [
    // taken from your own letter
    { text: "You are the happiness of my life" },
    { text: "You are my peace" },
    { text: "You are my favourite reason to smile" },
    { text: "Miles apart, and still always close to my heart" },
    { text: "No distance can change how much I love you" },
    { text: "Forever my Kallummmaaa" },
  ],

  // Put your photos in a "photos" folder next to index.html.
  // Missing photos show a cute placeholder instead.
  memories: [
    { src: "photos/1.jpg", caption: "My favourite smile" },
    { src: "photos/2.jpg", caption: "My Kallummmaaa" },
    { src: "photos/3.jpg", caption: "My peace" },
    { src: "photos/4.jpg", caption: "Close to my heart" },
    { src: "photos/5.jpg", caption: "My happiness" },
    { src: "photos/6.jpg", caption: "Miles apart, still us" },
    { src: "photos/7.jpg", caption: "Forever mine" },
    { src: "photos/8.jpg", caption: "Golden hour" },
    { src: "photos/9.jpg", caption: "Carried away" },
    { src: "photos/10.jpg", caption: "That smile" },
    { src: "photos/11.jpg", caption: "My favourite selfie" },
    { src: "photos/12.jpg", caption: "Just us" },
  ],

  letter:
`Happy Birthday, my Love ❤️🎂

Even though we are miles apart, you are always close to my heart. I wish I could be beside you today, holding you tight and making you feel how special you are to me. You are the happiness of my life, my peace, and my favourite reason to smile. No distance can ever change how much I love you.

I wish your life to be filled with endless happiness, beautiful moments, and everything your heart wishes for. Until the day I can celebrate your birthdays beside you, I'll keep loving you from here, with the same heart and the same love.

Forever My Kallummmaaa ❤️

Happy Birthday, my love. I love you endlessly. 🫂❤️`,

  // The song: "Love Story" by Taylor Swift, played from her official YouTube video.
  // To use your own audio file instead, put its name here (e.g. "music.mp3").
  // If neither can play, a soft music-box "Happy Birthday" plays instead.
  youtube: "8xg3vE8Ie_E",
  music: "",
};

/* YouTube player for the song (hidden; it only provides the sound) */
let ytPlayer = null, ytReady = false, ytFailed = false;
window.onYouTubeIframeAPIReady = () => {
  if (!CONFIG.youtube || location.protocol === "file:") return;
  ytPlayer = new YT.Player("yt", {
    width: 200, height: 200, videoId: CONFIG.youtube,
    playerVars: { controls: 0, disablekb: 1, loop: 1, playlist: CONFIG.youtube, playsinline: 1, rel: 0, origin: location.origin },
    events: {
      onReady: () => { ytReady = true; },
      onError: () => { ytFailed = true; if (Music.mode === "yt") { Music.mode = null; Music.startSynth(); } },
    },
  });
};

/* =========================================================
   Music
   ========================================================= */
const Music = {
  el: null, ctx: null, master: null, timer: null, mode: null, muted: false,

  start() {
    if (!CONFIG.music) return this.startYouTube();
    this.el = new Audio(CONFIG.music);
    this.el.loop = true;
    this.el.volume = 0;
    let fellBack = false;
    const fallback = () => { if (!fellBack && this.mode !== "file") { fellBack = true; this.startYouTube(); } };
    this.el.addEventListener("error", fallback, { once: true });
    this.el.play()
      .then(() => { this.mode = "file"; gsap.to(this.el, { volume: 0.8, duration: 2 }); })
      .catch(fallback);
  },

  startYouTube(tries = 0) {
    if (!CONFIG.youtube || ytFailed || location.protocol === "file:") return this.startSynth();
    if (!ytReady || !ytPlayer) {
      if (tries < 25) return setTimeout(() => this.startYouTube(tries + 1), 200);
      return this.startSynth();
    }
    this.mode = "yt";
    ytPlayer.setVolume(0); ytPlayer.unMute(); ytPlayer.playVideo();
    const v = { n: 0 };
    gsap.to(v, { n: 85, duration: 3, onUpdate: () => ytPlayer.setVolume(v.n) });
    // if YouTube hasn't started after a few seconds (blocked or offline), use the music box
    setTimeout(() => {
      if (this.mode === "yt" && ytPlayer.getPlayerState && ytPlayer.getPlayerState() !== YT.PlayerState.PLAYING && ytPlayer.getPlayerState() !== YT.PlayerState.BUFFERING) {
        ytPlayer.stopVideo(); this.mode = null; this.startSynth();
      }
    }, 6000);
  },

  startSynth() {
    this.mode = "synth";
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;
    this.master.gain.exponentialRampToValueAtTime(0.5, this.ctx.currentTime + 1.5);

    // soft reverb-ish echo
    const delay = this.ctx.createDelay(); delay.delayTime.value = 0.28;
    const fb = this.ctx.createGain(); fb.gain.value = 0.28;
    delay.connect(fb); fb.connect(delay);
    this.master.connect(this.ctx.destination);
    this.master.connect(delay); delay.connect(this.ctx.destination);

    this.loop(this.ctx.currentTime + 0.2);
  },

  freq(n) {
    const map = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    const oct = +n.slice(-1), name = n[0];
    const midi = 12 * (oct + 1) + map[name];
    return 440 * Math.pow(2, (midi - 69) / 12);
  },

  bell(f, t, dur, vol) {
    const c = this.ctx;
    [[1, 1], [2, 0.25], [3, 0.08]].forEach(([mul, g]) => {
      const o = c.createOscillator(), gn = c.createGain();
      o.type = "sine"; o.frequency.value = f * mul;
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(vol * g, t + 0.012);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(gn); gn.connect(this.master);
      o.start(t); o.stop(t + dur + 0.05);
    });
  },

  pad(f, t, dur, vol) {
    const c = this.ctx, o = c.createOscillator(), gn = c.createGain();
    o.type = "triangle"; o.frequency.value = f;
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(vol, t + 0.05);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  },

  loop(t0) {
    const beat = 0.55;
    // "Happy Birthday to You" (public domain), [note, beats]
    const mel = [
      ["G4", .75], ["G4", .25],
      ["A4", 1], ["G4", 1], ["C5", 1], ["B4", 2],
      ["G4", .75], ["G4", .25],
      ["A4", 1], ["G4", 1], ["D5", 1], ["C5", 2],
      ["G4", .75], ["G4", .25],
      ["G5", 1], ["E5", 1], ["C5", 1], ["B4", 1], ["A4", 2],
      [null, 2], ["F5", .75], ["F5", .25],
      ["E5", 1], ["C5", 1], ["D5", 1], ["C5", 3],
    ];
    let t = t0;
    mel.forEach(([n, b]) => {
      if (n) this.bell(this.freq(n), t, Math.max(1.2, b * beat * 1.6), 0.35);
      t += b * beat;
    });
    // bass, one chord root per bar after the 1-beat pickup
    const roots = ["C3", "G2", "G2", "C3", "C3", "F2", "F2", "G2", "C3"];
    roots.forEach((r, i) => {
      const bt = t0 + (1 + i * 3) * beat, f = this.freq(r);
      this.pad(f, bt, beat * 2.6, 0.12);
      this.pad(f * 1.5, bt + beat, beat * 0.9, 0.05);
      this.pad(f * 1.5, bt + beat * 2, beat * 0.9, 0.05);
    });
    const total = 28 * beat + 1.5; // little breath before repeating
    this.timer = setTimeout(() => this.loop(t0 + total), (t0 + total - this.ctx.currentTime - 0.5) * 1000);
  },

  toggle() {
    this.muted = !this.muted;
    if (this.mode === "file") this.el.muted = this.muted;
    if (this.mode === "yt") this.muted ? ytPlayer.mute() : ytPlayer.unMute();
    if (this.mode === "synth") this.muted ? this.ctx.suspend() : this.ctx.resume();
    return this.muted;
  },
};

/* =========================================================
   Three.js scene
   ========================================================= */
const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x2a040c, 0.03);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
camera.position.set(0, 0.6, 9);

/* --- glow (bloom). Bloom can't keep a see-through canvas, so the velvet
       background is painted into the 3D scene itself. --- */
function velvetBackground() {
  const c = document.createElement("canvas");
  c.width = Math.max(2, Math.round(innerWidth / 2)); c.height = Math.max(2, Math.round(innerHeight / 2));
  const g = c.getContext("2d"), W = c.width, H = c.height;
  const lin = g.createLinearGradient(0, 0, 0, H);
  lin.addColorStop(0, "#2e0b12"); lin.addColorStop(1, "#1c060b"); // same quiet wine as the page
  g.fillStyle = lin; g.fillRect(0, 0, W, H);
  const spot = (x, y, r, col) => { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, col); rg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = rg; g.fillRect(0, 0, W, H); };
  spot(W * 0.5, H * 0.55, Math.max(W, H) * 0.45, "rgba(226,180,95,.06)"); // faint candlelight on the table
  const t = new THREE.CanvasTexture(c);
  return t;
}
let composer = null, bloom = null;
const hasBloom = !!(THREE.EffectComposer && THREE.RenderPass && THREE.UnrealBloomPass);
if (hasBloom) {
  scene.background = velvetBackground();
  composer = new THREE.EffectComposer(renderer);
  composer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  composer.setSize(innerWidth, innerHeight);
  composer.addPass(new THREE.RenderPass(scene, camera));
  bloom = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.45, 0.35, 0.97);
  composer.addPass(bloom);
}

scene.add(new THREE.AmbientLight(0xffe2d4, 0.55));
const key = new THREE.DirectionalLight(0xfff1e6, 0.6); key.position.set(4, 6, 6); scene.add(key);
const rim = new THREE.PointLight(0xff4058, 1.5, 30); rim.position.set(-5, 2, 3); scene.add(rim);
const rim2 = new THREE.PointLight(0xffb08a, 0.7, 30); rim2.position.set(5, -2, 2); scene.add(rim2);

const isMobile = innerWidth < 600;
const fitScale = () => (innerWidth / innerHeight < 0.75 ? 0.72 : 1);

/* --- stars --- */
{
  const g = new THREE.BufferGeometry(), N = 1400, p = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 30 + Math.random() * 60, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    p[i * 3] = r * Math.sin(ph) * Math.cos(th);
    p[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
    p[i * 3 + 2] = -Math.abs(r * Math.cos(ph));
  }
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  var stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, transparent: true, opacity: 0.85, fog: false }));
  scene.add(stars);
}

/* --- heart geometry --- */
function heartGeometry(depth = 0.35) {
  const s = new THREE.Shape();
  s.moveTo(0.5, 0.5);
  s.bezierCurveTo(0.5, 0.5, 0.4, 0, 0, 0);
  s.bezierCurveTo(-0.6, 0, -0.6, 0.7, -0.6, 0.7);
  s.bezierCurveTo(-0.6, 1.1, -0.3, 1.54, 0.5, 1.9);
  s.bezierCurveTo(1.2, 1.54, 1.6, 1.1, 1.6, 0.7);
  s.bezierCurveTo(1.6, 0.7, 1.6, 0, 1.0, 0);
  s.bezierCurveTo(0.7, 0, 0.5, 0.5, 0.5, 0.5);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 6, curveSegments: 24 });
  g.center(); g.rotateZ(Math.PI);
  return g;
}
const HEART = heartGeometry();
const heartColors = [0xb3122e, 0xe0384f, 0x8a0f24, 0xf2b8b5, 0xd42a45];

/* --- floating hearts --- */
const hearts = [];
for (let i = 0; i < 0; i++) { // floating hearts removed: the gift, cake, photos and book carry each screen
  const m = new THREE.Mesh(HEART, new THREE.MeshPhysicalMaterial({
    color: heartColors[i % heartColors.length], roughness: 0.08, metalness: 0.05,
    clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.55,
    emissive: heartColors[i % heartColors.length], emissiveIntensity: 0.12,
  }));
  const s = 0.15 + Math.random() * 0.35;
  m.scale.setScalar(s);
  m.position.set((Math.random() - 0.5) * 22, (Math.random() - 0.5) * 16, -4 - Math.random() * 14);
  m.userData = { speed: 0.004 + Math.random() * 0.012, spin: (Math.random() - 0.5) * 0.02, phase: Math.random() * 10 };
  scene.add(m); hearts.push(m);
}

/* --- gift box --- */
const gift = new THREE.Group();
{
  const boxMat = new THREE.MeshPhysicalMaterial({ color: 0xa3142c, roughness: 0.12, metalness: 0.05, clearcoat: 1, transparent: true, opacity: 0.82, emissive: 0x4a0613, emissiveIntensity: 0.4 });
  const ribMat = new THREE.MeshStandardMaterial({ color: 0xe8d8c6, roughness: 0.45, metalness: 0.1, emissive: 0x000000, emissiveIntensity: 0.3 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(2, 1.7, 2), boxMat); box.position.y = -0.35;
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(2.02, 1.72, 0.32), ribMat); r1.position.y = -0.35;
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.72, 2.02), ribMat); r2.position.y = -0.35;
  gift.add(box, r1, r2);

  const lid = new THREE.Group(); lid.position.y = 0.62;
  const lidBox = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 2.2), boxMat);
  const l1 = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.44, 0.32), ribMat);
  const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 2.22), ribMat);
  const bowG = new THREE.TorusGeometry(0.34, 0.11, 16, 40);
  const b1 = new THREE.Mesh(bowG, ribMat); b1.position.set(-0.32, 0.48, 0); b1.rotation.set(0, Math.PI / 2, Math.PI / 4);
  const b2 = new THREE.Mesh(bowG, ribMat); b2.position.set(0.32, 0.48, 0); b2.rotation.set(0, Math.PI / 2, -Math.PI / 4);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 20), ribMat); knot.position.y = 0.3;
  lid.add(lidBox, l1, l2, b1, b2, knot);
  gift.add(lid);
  gift.userData.lid = lid;

  // inner glow that shines out when opened
  const glow = new THREE.PointLight(0xffd9c2, 0, 12); glow.position.y = 0.3; gift.add(glow);
  gift.userData.glow = glow;

  gift.rotation.set(0.35, 0.6, 0);
  gift.scale.setScalar(fitScale());
  scene.add(gift);
}

/* --- cake --- */
const cake = new THREE.Group();
const flames = [];
{
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.2, 0.12, 64), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.45 }));
  plate.position.y = -1.3;
  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 1.1, 64), new THREE.MeshStandardMaterial({ color: 0x6a0a1b, roughness: 0.95 }));
  t1.position.y = -0.7;
  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.9, 64), new THREE.MeshStandardMaterial({ color: 0x6a0a1b, roughness: 0.95 }));
  t2.position.y = 0.3;
  const icingMat = new THREE.MeshStandardMaterial({ color: 0xe8d8c6, roughness: 0.7 });
  const ic1 = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.13, 16, 80), icingMat); ic1.rotation.x = Math.PI / 2; ic1.position.y = -0.15;
  const ic2 = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.11, 16, 80), icingMat);
  ic2.rotation.x = Math.PI / 2; ic2.position.y = 0.75;
  cake.add(plate, t1, t2, ic1, ic2);
  // cream-cheese frosting: a top coat on each tier and a filling band through the middle
  const coat = (r, h, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64), icingMat); m.position.y = y; cake.add(m); };
  coat(1.83, 0.14, -0.2); coat(1.82, 0.12, -0.72); coat(1.28, 0.14, 0.7); coat(1.27, 0.1, 0.28);

  // sprinkles / berries
  const berryMat = new THREE.MeshPhysicalMaterial({ color: 0x9e0f22, roughness: 0.15, clearcoat: 1 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 16), berryMat);
    b.position.set(Math.cos(a) * 1.55, -0.08, Math.sin(a) * 1.55); cake.add(b);
  }
  const sprColors = [0x5a0a16, 0x8a0f24, 0x3a0510, 0xd9b36c];
  for (let i = 0; i < 60; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * 1.15;
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 6),
      new THREE.MeshStandardMaterial({ color: sprColors[i % 4] }));
    sp.position.set(Math.cos(a) * r, 0.8, Math.sin(a) * r); sp.rotation.set(Math.PI / 2, 0, Math.random() * 3);
    cake.add(sp);
  }

  // candles
  const candleColors = [0xf7ebdd, 0xf2b8b5, 0xf7ebdd, 0xf2b8b5, 0xf7ebdd];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3, r = i === 4 ? 0 : 0.7;
    const x = i === 4 ? 0 : Math.cos(a) * r, z = i === 4 ? 0 : Math.sin(a) * r;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 16), new THREE.MeshStandardMaterial({ color: candleColors[i], roughness: 0.5 }));
    c.position.set(x, 1.1, z); cake.add(c);
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 6), new THREE.MeshBasicMaterial({ color: 0x222222 }));
    wick.position.set(x, 1.49, z); cake.add(wick);
    const f = new THREE.Group(); f.position.set(x, 1.62, z);
    const outer = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), new THREE.MeshBasicMaterial({ color: 0xffc25a, transparent: true, opacity: 0.95 }));
    outer.scale.set(1, 1.9, 1);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfff6c8 }));
    inner.scale.set(1, 1.6, 1); inner.position.y = -0.03;
    const light = new THREE.PointLight(0xffa340, 0.6, 4);
    f.add(outer, inner, light); cake.add(f); flames.push(f);
  }
  cake.position.set(0, -0.4, 0);
  cake.rotation.x = 0.32;
  cake.visible = false;
  scene.add(cake);
}

/* --- particles: heart burst + confetti --- */
const particles = [];
function heartBurst(origin, count = 40) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(HEART, new THREE.MeshStandardMaterial({ color: heartColors[i % 5], emissive: heartColors[i % 5], emissiveIntensity: 0.3, transparent: true }));
    m.scale.setScalar(0.08 + Math.random() * 0.14);
    m.position.copy(origin);
    const a = Math.random() * Math.PI * 2, up = 0.06 + Math.random() * 0.12;
    m.userData = { v: new THREE.Vector3(Math.cos(a) * 0.08 * Math.random() + (Math.random() - .5) * .05, up, Math.sin(a) * 0.08 * Math.random() + 0.03), life: 1, decay: 0.006 + Math.random() * 0.006, g: 0.0018, spin: (Math.random() - .5) * .2 };
    scene.add(m); particles.push(m);
  }
}
const CONFETTI_GEO = new THREE.PlaneGeometry(0.12, 0.22);
const confColors = [0xb3122e, 0xe9d6c3, 0xf2b8b5, 0xd9b36c, 0xe0384f, 0xd98c8f];
function confetti(count = 80) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(CONFETTI_GEO, new THREE.MeshBasicMaterial({ color: confColors[i % 6], side: THREE.DoubleSide, transparent: true }));
    m.position.set((Math.random() - 0.5) * 12, 6 + Math.random() * 5, (Math.random() - 0.5) * 4);
    m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    m.userData = { v: new THREE.Vector3((Math.random() - .5) * .03, -0.02 - Math.random() * 0.03, 0), life: 1, decay: 0.0025, g: 0.0002, spin: (Math.random() - .5) * .3, flutter: Math.random() * 10 };
    scene.add(m); particles.push(m);
  }
}

/* --- render loop --- */
const mouse = { x: 0, y: 0 };
addEventListener("pointermove", (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; });
const clock = new THREE.Clock();
let giftIdle = true;
let pageTurning = false, frameNo = 0;

function tick() {
  frameNo++;
  if (pageTurning && frameNo % 2) { requestAnimationFrame(tick); return; } // half rate during a page turn
  const t = clock.getElapsedTime();
  hearts.forEach((h) => {
    h.position.y += h.userData.speed;
    h.position.x += Math.sin(t + h.userData.phase) * 0.003;
    h.rotation.y += h.userData.spin + 0.006;
    if (h.position.y > 9) h.position.y = -9;
  });
  stars.rotation.z = t * 0.0015;

  if (gift.visible && giftIdle) {
    gift.rotation.y += 0.008;
    gift.position.y = Math.sin(t * 1.6) * 0.15;
  }
  if (cake.visible) {
    cake.rotation.y = Math.sin(t * 0.4) * 0.5;
    flames.forEach((f, i) => {
      const k = 1 + Math.sin(t * 18 + i * 2) * 0.08 + Math.random() * 0.05;
      f.children[0].scale.set(1, 1.9 * k, 1);
      f.children[2].intensity = f.userData.out ? 0 : 0.5 + Math.random() * 0.25;
    });
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i], d = p.userData;
    d.v.y -= d.g; p.position.add(d.v);
    p.rotation.x += d.spin; p.rotation.y += d.spin * 0.7;
    if (d.flutter !== undefined) p.position.x += Math.sin(t * 3 + d.flutter) * 0.01;
    d.life -= d.decay; p.material.opacity = Math.max(0, Math.min(1, d.life * 2));
    if (d.life <= 0) { scene.remove(p); p.material.dispose(); particles.splice(i, 1); }
  }

  camera.position.x += (mouse.x * 1.2 - camera.position.x) * 0.04;
  camera.position.y += (0.6 - mouse.y * 0.8 - camera.position.y) * 0.04;
  camera.lookAt(0, 0, 0);
  if (composer && !pageTurning) composer.render(); else renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();

addEventListener("resize", () => {
  renderer.setSize(innerWidth, innerHeight);
  if (composer) { composer.setSize(innerWidth, innerHeight); scene.background = velvetBackground(); }
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  gift.scale.setScalar(fitScale());
  cake.scale.setScalar(fitScale());
});

/* =========================================================
   Stage flow
   ========================================================= */
const $ = (s) => document.querySelector(s);
const svg = (d, size = 18) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SPEAKER = '<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/>';
const ICONS = {
  sound: svg(SPEAKER + '<path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.4 18.4a9 9 0 0 0 0-12.8"/>'),
  muted: svg(SPEAKER + '<path d="m22 9-6 6"/><path d="m16 9 6 6"/>'),
  heart: svg('<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>', 20),
};
const EASE = "expo.out"; // one curve for every entrance
const STAGES = ["#stage-gift", "#stage-hello", "#stage-cake", "#stage-reasons", "#stage-memories", "#stage-letter"];
function setProgress(id) {
  const step = STAGES.indexOf(id);
  const bar = $("#progress");
  if (!bar || step < 1) return;
  bar.classList.remove("hidden");
  bar.setAttribute("aria-label", `Step ${step} of ${STAGES.length - 1}`);
  [...bar.children].forEach((d, i) => { d.classList.toggle("done", i < step - 1); d.classList.toggle("now", i === step - 1); });
}
// one screen at a time: fades out whatever is showing, then fades the next one in
function show(id) {
  const next = $(id);
  const leaving = [...document.querySelectorAll(".stage.active")].filter((st) => st !== next);
  gsap.killTweensOf(".stage");
  document.querySelectorAll(".stage").forEach((st) => { if (st !== next && !leaving.includes(st)) gsap.set(st, { opacity: 0 }); });
  leaving.forEach((st) => { st.classList.remove("active"); st.classList.add("leaving"); });
  gsap.to(leaving, { opacity: 0, y: -12, duration: 0.6, ease: "power2.inOut",
    onComplete: () => leaving.forEach((st) => { st.classList.remove("leaving"); gsap.set(st, { y: 0 }); }) });
  next.classList.add("active");
  gsap.fromTo(next, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out", delay: leaving.length ? 0.25 : 0 });
  setProgress(id);
}
// buttons that move the story forward work once, so a double-tap can't skip or repeat a step
function onTap(sel, fn) {
  const el = $(sel);
  el.addEventListener("click", (e) => { if (el.dataset.used) return; el.dataset.used = "1"; fn(e); });
}
// Enter or Space opens things that aren't real buttons (the gift, the envelope)
function keyActivate(el) {
  el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); el.click(); } });
}
gsap.to("#stage-gift", { opacity: 1, duration: 1 });

/* --- 0 → open gift --- */
let opened = false;
$("#stage-gift").addEventListener("click", () => {
  if (opened) return; opened = true;
  Music.start();
  $("#muteBtn").classList.remove("hidden");
  giftIdle = false;
  const lid = gift.userData.lid;
  document.querySelectorAll("#stage-gift .hint").forEach((h) => h.classList.remove("pulse"));
  gsap.to("#stage-gift .hint", { autoAlpha: 0, duration: 0.3 });
  const tl = gsap.timeline();
  tl.to(gift.rotation, { x: 0.25, y: gift.rotation.y + Math.PI * 2, duration: 1.1, ease: "power2.inOut" })
    .to(gift.position, { y: 0, duration: 0.3 }, 0)
    .to(gift.scale, { x: "*=1.08", y: "*=0.9", z: "*=1.08", duration: 0.15, yoyo: true, repeat: 3 }, 0.5)
    .to(lid.position, { y: 4.5, x: 1.5, duration: 1.0, ease: "power3.out" }, 1.1)
    .to(lid.rotation, { z: -1.2, x: 0.6, duration: 1.0, ease: "power3.out" }, 1.1)
    .to(gift.userData.glow, { intensity: 4, duration: 0.4 }, 1.1)
    .add(() => { heartBurst(new THREE.Vector3(0, 0.6, 0), isMobile ? 20 : 35); confetti(isMobile ? 45 : 75); }, 1.15)
    .to(gift.scale, { x: 0, y: 0, z: 0, duration: 0.7, ease: "back.in(1.5)" }, 2.2)
    .add(() => { gift.visible = false; startHello(); }, 2.9);
});

keyActivate($("#stage-gift"));
keyActivate($("#envelope"));
$("#muteBtn").addEventListener("click", (e) => {
  e.stopPropagation();
  const muted = Music.toggle();
  e.currentTarget.setAttribute("aria-label", muted ? "Play music" : "Mute music");
  e.currentTarget.innerHTML = muted ? ICONS.muted : ICONS.sound;
});

/* --- 1: hello --- */
function buildTitle() {
  const title = $("#title");
  const words = [["Happy", ""], ["birthday,", ""], [CONFIG.name, "name"]];
  title.innerHTML = words.map(([w, cls]) =>
    `<span class="word ${cls}">${w}</span>`
  ).join(" ");
}
let skipTyping = false;
function typeText(el, text, speed = 45) {
  el.textContent = ""; el.classList.remove("done");
  let i = 0; const chars = [...text];
  return new Promise((res) => {
    (function step() {
      if (skipTyping && i < chars.length) { el.textContent = text; i = chars.length; }
      if (i < chars.length) { el.textContent += chars[i++]; setTimeout(step, speed); }
      else { el.classList.add("done"); res(); }
    })();
  });
}
$("#stage-hello").addEventListener("click", (e) => { if (!e.target.closest("button")) skipTyping = true; });
function startHello() {
  skipTyping = false;
  buildTitle();
  gsap.set("#toCake", { autoAlpha: 0 });
  show("#stage-hello");
  gsap.from("#title .word", { opacity: 0, y: 12, stagger: 0.06, duration: 0.5, ease: EASE, delay: 0.2 });
  setTimeout(() => typeText($("#greeting"), CONFIG.greeting).then(() => gsap.to("#toCake", { autoAlpha: 1, y: 0, duration: 0.6 })), 1600);
}

/* --- 2: cake --- */
onTap("#toCake", () => {
  show("#stage-cake");
  cake.visible = true;
  cake.scale.setScalar(0.001);
  gsap.to(cake.scale, { x: fitScale(), y: fitScale(), z: fitScale(), duration: 0.9, ease: EASE, delay: 0.3 });
});
onTap("#blowBtn", () => {
  $("#blowBtn").classList.add("hidden");
  flames.forEach((f, i) => {
    gsap.to(f.scale, { x: 0, y: 0, z: 0, duration: 0.35, delay: i * 0.12, ease: "power2.in", onComplete: () => (f.userData.out = true) });
  });
  setTimeout(() => {
    confetti(isMobile ? 70 : 120);
    heartBurst(new THREE.Vector3(0, 1.5, 0), 20);
    gsap.to(rim, { intensity: 3, duration: 0.3, yoyo: true, repeat: 1 });
    $("#cakeTitle").textContent = "Your wish is on its way";
    gsap.fromTo("#cakeTitle", { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.5, ease: EASE });
    $("#toReasons").classList.remove("hidden");
    gsap.from("#toReasons", { opacity: 0, y: 20, duration: 0.6, delay: 0.6 });
  }, 900);
});

/* --- 3: reasons --- */
onTap("#toReasons", () => {
  gsap.to(cake.scale, { x: 0, y: 0, z: 0, duration: 0.6, ease: "back.in(1.4)", onComplete: () => (cake.visible = false) });
  const wrap = $("#cards");
  wrap.innerHTML = CONFIG.reasons.map((r, i) => `
    <button type="button" class="card" data-i="${i}" aria-label="Turn over reason ${i + 1}">
      <span class="card-inner">
        <span class="face front" aria-hidden="true">${ICONS.heart}</span>
        <span class="face back">${r.text}</span>
      </span>
    </button>`).join("");
  let flipped = 0;
  wrap.querySelectorAll(".card").forEach((c) => c.addEventListener("click", (e) => {
    if (c.classList.contains("flipped")) return;
    c.classList.add("flipped");
    c.setAttribute("aria-label", CONFIG.reasons[+c.dataset.i].text);
    heartBurst(new THREE.Vector3((e.clientX / innerWidth - 0.5) * 8, -(e.clientY / innerHeight - 0.5) * 5, 2), 6);
    if (++flipped === CONFIG.reasons.length) {
      $("#toMemories").classList.remove("hidden");
      gsap.from("#toMemories", { opacity: 0, y: 20, duration: 0.6 });
    }
  }));
  show("#stage-reasons");
  gsap.from("#cards .card", { opacity: 0, y: 10, stagger: 0.05, duration: 0.5, ease: EASE, delay: 0.4 });
});

/* --- 4: memories --- */
const pastel = ["#f2b8b5", "#e9d6c3", "#d98c8f", "#f5d9cf", "#c9505f", "#efc7bd"];
const phEmoji = ["💑", "🌸", "🥰", "📸", "🌙", "💞", "🎀", "🌈"];
let carRot = 0, carVel = 0.25, dragging = false, lastX = 0, ringRunning = false;
onTap("#toMemories", () => {
  const car = $("#carousel");
  const n = CONFIG.memories.length;
  const w = isMobile ? 150 : 190;
  const radius = Math.round((w / 2) / Math.tan(Math.PI / n)) + 30;
  car.innerHTML = CONFIG.memories.map((m, i) => `
    <figure class="photo" data-i="${i}" style="transform: rotateY(${(360 / n) * i}deg) translateZ(${radius}px)">
      <img src="${m.src}" alt="" draggable="false"
        onerror="this.outerHTML='<div class=&quot;ph&quot; style=&quot;background:${pastel[i % pastel.length]}&quot;></div>'">
      <figcaption>${m.caption}</figcaption>
    </figure>`).join("");
  car.dataset.radius = radius;
  show("#stage-memories");
  ringRunning = true;
  (function spin() {
    if (!dragging) { carRot += carVel; carVel += (0.25 - carVel) * 0.02; }
    car.style.transform = `translateZ(-${radius}px) rotateX(-8deg) rotateY(${carRot}deg)`;
    if (ringRunning) requestAnimationFrame(spin);
  })();
});
const cw = $("#carouselWrap");
let downX = 0, moved = 0;
cw.addEventListener("pointerdown", (e) => { dragging = true; lastX = downX = e.clientX; moved = 0; cw.setPointerCapture(e.pointerId); });
cw.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX; lastX = e.clientX; moved = Math.max(moved, Math.abs(e.clientX - downX));
  carRot += dx * 0.4; carVel = dx * 0.4;
});
cw.addEventListener("pointerup", (e) => {
  dragging = false;
  if (moved > 6) return; // that was a spin, not a tap
  const fig = document.elementFromPoint(e.clientX, e.clientY)?.closest(".photo");
  if (fig) openPhoto(+fig.dataset.i);
});
cw.addEventListener("pointercancel", () => (dragging = false));

// full-screen viewer (PhotoSwipe); uses each photo's real size so nothing is stretched
function openPhoto(index) {
  const imgs = [...document.querySelectorAll("#carousel .photo")];
  const items = CONFIG.memories.map((m, i) => {
    const img = imgs[i]?.querySelector("img");
    return { src: m.src, width: img?.naturalWidth || 1200, height: img?.naturalHeight || 1600, alt: m.caption };
  }).filter((_, i) => imgs[i]?.querySelector("img"));
  if (!window.openGallery || !items.length) return;
  carVel = 0;
  window.openGallery(items, Math.min(index, items.length - 1));
}

/* --- 5: letter → page-turning book (StPageFlip) --- */
function buildBook() {
  const paras = CONFIG.letter.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const [heading, ...body] = paras;
  const photos = CONFIG.memories.map((m) => m.src.replace("photos/", "photos/small/")); // lighter copies turn smoothly
  const pages = [];
  pages.push(`<div class="page cover" data-density="hard"><div class="page-inner">
      <p class="cover-small">For ${CONFIG.name}</p>
      <h3 class="cover-title">${heading}</h3>
      <p class="cover-hint">Turn the page</p></div></div>`);
  body.forEach((text, i) => {
    pages.push(`<div class="page"><div class="page-inner text-page"><p>${text}</p></div></div>`);
    const src = photos[i % photos.length];
    if (src) pages.push(`<div class="page"><div class="page-inner photo-page"><img src="${src}" alt="" draggable="false"></div></div>`);
  });
  // a closed book needs an even page count; pad with a photo before the back cover
  if (pages.length % 2 === 0) pages.push(`<div class="page"><div class="page-inner photo-page"><img src="${photos[photos.length - 1]}" alt="" draggable="false"></div></div>`);
  pages.push(`<div class="page cover back" data-density="hard"><div class="page-inner"><p class="cover-title">♥</p>${CONFIG.from ? `<p class="cover-small">${CONFIG.from}</p>` : ""}</div></div>`);
  $("#book").innerHTML = pages.join("");

  if (!window.St || !St.PageFlip) { // library failed to load: fall back to the plain letter
    $("#bookWrap").classList.add("hidden"); return null;
  }
  const portrait = innerWidth < 760;
  // size the pages to the space we have, so the book never covers the page buttons
  const room = Math.max(300, Math.min(640, $("#bookWrap").clientHeight));
  const pf = new St.PageFlip($("#book"), {
    width: 340, height: 480, size: "stretch",
    minWidth: 220, maxWidth: Math.round(room * 340 / 480), minHeight: 300, maxHeight: room,
    showCover: true, usePortrait: portrait, mobileScrollSupport: false,
    maxShadowOpacity: 0.3, flippingTime: 800,
  });
  pf.loadFromHTML(document.querySelectorAll("#book .page"));
  const total = pf.getPageCount();
  const count = () => { $("#pageCount").textContent = `${pf.getCurrentPageIndex() + 1} / ${total}`; };
  pf.on("changeState", (e) => { pageTurning = e.data !== "read"; });
  pf.on("flip", (e) => {
    count();
    if (e.data === total - 1) { confetti(60); heartBurst(new THREE.Vector3(0, 0, 1), 20); }
  });
  count();
  $("#prevPage").onclick = () => pf.flipPrev();
  $("#nextPage").onclick = () => pf.flipNext();
  return pf;
}

onTap("#toLetter", () => {
  ringRunning = false;
  $("#letterText").textContent = CONFIG.letter.split(/\n\s*\n/)[0];
  $("#sign").textContent = "";
  show("#stage-letter");
  gsap.from("#envelope", { y: 24, opacity: 0, duration: 0.6, ease: EASE, delay: 0.3 });
});
let envOpen = false;
$("#envelope").addEventListener("click", () => {
  if (envOpen) return; envOpen = true;
  $("#envelope").classList.add("open");
  $("#envHint").classList.remove("pulse");
  gsap.to("#envHint", { autoAlpha: 0, duration: 0.3, onComplete: () => $("#envHint").classList.add("hidden") });
  const tl = gsap.timeline({ delay: 0.7 });
  tl.to("#letter", { y: -170, duration: 0.8, ease: "power2.out" })
    .to("#envelope", { autoAlpha: 0, scale: 0.85, duration: 0.6, ease: "power2.in" }, "+=0.2")
    .add(() => {
      $("#envelope").classList.add("hidden");
      $("#bookWrap").classList.remove("hidden");
      const pf = buildBook();
      if (pf) {
        $("#bookNav").classList.remove("hidden");
        gsap.from("#bookWrap", { autoAlpha: 0, y: 40, rotateX: 20, duration: 0.9, ease: "power3.out" });
      } else {
        showPlainLetter();
      }
      heartBurst(new THREE.Vector3(0, -1, 1), 25);
      confetti(50);
      $("#replay").classList.remove("hidden");
      gsap.from("#replay", { opacity: 0, y: 20, duration: 0.6, delay: 0.6 });
    });
});
function showPlainLetter() {
  // fallback if the book library can't load: the whole message on one sheet
  const env = $("#envelope"), L = $("#letter");
  env.classList.remove("hidden"); gsap.set(env, { autoAlpha: 1, scale: 1 });
  $("#letterText").textContent = CONFIG.letter;
  const r = L.getBoundingClientRect(), E = env.getBoundingClientRect();
  const w = Math.min(600, innerWidth - 32), side = (E.width - w) / 2;
  gsap.set(L, { zIndex: 6 });
  gsap.to(L, { y: `+=${20 - r.top}`, height: innerHeight - 120, left: side, right: side, duration: 0.9 });
}
$("#replay").addEventListener("click", () => {
  confetti(110);
  heartBurst(new THREE.Vector3(-3, 0, 0), 15);
  heartBurst(new THREE.Vector3(3, 0, 0), 15);
});
