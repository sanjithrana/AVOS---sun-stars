// Narrated example: the starter scene, but every beat follows the voice. Shot times come from voice.js
// (made by scripts/voice.py from script.json), so a new voice or a new script moves the animation with it.
// Contract as always: window.DUR, window.seek(t), 1080x1920, a pure function of t.
(function () {
  'use strict';
  const W = 1080, H = 1920;
  const T = Timing.create(window.VOICE, { hold: 1.2 });      // DUR = voice length + 1.2 s held end pose
  const DUR = T.dur;
  const cv = document.getElementById('c');
  const g = cv.getContext('2d');
  const GUIDES = /guides=1/.test(location.search);

  function mulberry32(a) {
    return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const easeOutBack = (k, s = 1.7) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);

  // beat times, all read from the voice
  const S = { meet: T.shot('meet'), walk: T.shot('walk'), jump: T.shot('jump'), flower: T.shot('flower'), end: T.shot('end') };
  const BLINKS = [S.meet.start + 1.1, S.walk.end - 0.2, S.end.start + 0.6, DUR - 0.5];

  const rnd = mulberry32(1234);
  const hills = Array.from({ length: 3 }, (_, layer) =>
    Array.from({ length: 9 }, () => ({ h: 120 + rnd() * 160 + layer * 40 })));
  const grass = Array.from({ length: 260 }, () => ({ x: rnd() * W, y: 1300 + rnd() * 620, s: 0.6 + rnd() * 0.8, p: rnd() * 6.28 }));
  const motes = Array.from({ length: 40 }, () => ({ x: rnd() * W, y: 500 + rnd() * 900, p: rnd() * 6.28, r: 2 + rnd() * 4 }));

  function hero(x, y, squash, eyeOpen, look, smile, scale) {
    g.save(); g.translate(x, y); g.scale(scale / squash, scale * squash);
    g.fillStyle = '#e8573f'; g.strokeStyle = '#2a1a14'; g.lineWidth = 10;
    g.beginPath(); g.ellipse(0, -150, 140, 150, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#3f8a3a'; g.beginPath();                                  // leafy top: reads as a tomato
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5; g.ellipse(Math.cos(a) * 40, -300 + Math.sin(a) * 10, 34, 12, a, 0, 7); }
    g.fill();
    for (const ex of [-50, 50]) {
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, -190, 34, 40 * eyeOpen, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#2a1a14'; g.beginPath(); g.ellipse(ex + look[0], -186 + look[1], 14, 16 * eyeOpen, 0, 0, 7); g.fill();
    }
    g.beginPath(); g.arc(0, -120, 50, 0.15 * Math.PI, 0.85 * Math.PI); g.lineWidth = 8 + 6 * smile; g.stroke();
    g.restore();
  }

  function draw(t) {
    // camera: slow push in during the climb, tilt up with the flower
    const rise = smooth(S.flower.start, S.flower.end, t);
    // the camera follows the flower up, so the hero stays low in frame and the captions stay clear
    const fk0 = clamp((t - S.flower.start) / 1.6);
    const camY = Math.max(520 * rise, fk0 > 0 ? 0.95 * 560 * easeOutBack(fk0, 1.2) : 0);
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#f6c48a'); sky.addColorStop(0.45, '#f3dcb2'); sky.addColorStop(1, '#cfe0b8');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.save(); g.translate(0, camY);
    // sun: pulses, and gets bigger as he rises
    const sunR = 110 + 6 * Math.sin(t * 2) + 40 * rise;
    g.fillStyle = 'rgba(255,240,200,0.95)'; g.beginPath(); g.arc(800, 300 - camY * 0.85, sunR, 0, 7); g.fill();
    const cols = ['#b9c99a', '#93b07a', '#6f9460'];
    hills.forEach((row, L) => {
      g.fillStyle = cols[L]; g.beginPath(); g.moveTo(0, H);
      const base = 1000 + L * 150, drift = (t * (6 + L * 10)) % 140;
      row.forEach((p, i) => g.lineTo(i * 140 - 40 - drift, base - p.h));
      g.lineTo(W + 200, base); g.lineTo(W, H); g.closePath(); g.fill();
    });
    g.fillStyle = '#5c8450'; g.fillRect(0, 1300, W, H - 1300 + 600);
    g.strokeStyle = '#3f6a3a'; g.lineWidth = 3;
    for (const b of grass) {
      const sway = 10 * Math.sin(t * 2.2 + b.p + b.x * 0.01) * b.s;
      g.beginPath(); g.moveTo(b.x, b.y); g.quadraticCurveTo(b.x + sway * 0.4, b.y - 20 * b.s, b.x + sway, b.y - 36 * b.s); g.stroke();
    }

    // the hero's path: stands (meet), walks right (walk), crouches and jumps (jump), rides the flower up
    const walkK = T.progress('walk', t);
    let x = lerp(330, 560, smooth(0, 1, walkK));
    let y = 1330, squash = 1;
    if (t < S.walk.end) y -= Math.abs(Math.sin(walkK * Math.PI * 6)) * 16 * (walkK > 0 && walkK < 1 ? 1 : 0);
    const j0 = S.jump.start + 0.35, j1 = j0 + 0.8;               // crouch on "He", up on "jumps"
    if (t > j0 - 0.3 && t < j0) squash = 1 - 0.2 * smooth(j0 - 0.3, j0, t);
    if (t >= j0 && t < j1) { const k = (t - j0) / (j1 - j0); y -= 4 * 200 * k * (1 - k); squash = 1 + 0.12 * Math.sin(Math.PI * k); }
    if (t >= j1 && t < j1 + 0.4) { const k = (t - j1) / 0.4; squash = 1 - 0.2 * Math.exp(-6 * k) * Math.cos(10 * k) * (1 - k); }
    // the flower grows under him on "flower" (overshoot and settle) and carries him up
    const fk = clamp((t - S.flower.start) / 1.6);
    const pk = fk > 0 ? easeOutBack(fk, 1.2) : 0;           // overshoot, then settle
    const stem = 560 * pk;
    if (fk > 0) {
      g.strokeStyle = '#2f5a2a'; g.lineWidth = 26;
      g.beginPath(); g.moveTo(x, 1340); g.quadraticCurveTo(x - 40, 1340 - stem * 0.5, x, 1340 - stem); g.stroke();
      for (const side of [-1, 1]) {
        g.fillStyle = '#3f7a35'; g.beginPath(); g.ellipse(x + side * 60, 1340 - stem * 0.45, 70 * pk, 26 * pk, side * 0.5, 0, 7); g.fill();
      }
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2 + t * 0.4;
        g.fillStyle = i % 2 ? '#ffd34d' : '#ffc233';
        g.beginPath(); g.ellipse(x + Math.cos(a) * 130 * pk, 1340 - stem + 20 + Math.sin(a) * 44 * pk, 86 * pk, 36 * pk, a, 0, 7); g.fill();
      }
      g.fillStyle = '#7a4a1f'; g.beginPath(); g.ellipse(x, 1340 - stem + 20, 74 * pk, 28 * pk, 0, 0, 7); g.fill();
      y = Math.min(y, 1330 - stem);
    }
    g.fillStyle = 'rgba(30,50,30,0.3)'; g.beginPath(); g.ellipse(x, 1342, 120, 22, 0, 0, 7); g.fill();
    const eyeOpen = BLINKS.some((b) => t > b && t < b + 0.12) ? 0.1 : 1;
    const lookUp = t < S.walk.start ? smooth(S.meet.start + 1.6, S.meet.start + 2.2, t) : (t > S.end.start ? 1 : 0.3);
    const smile = t > S.end.start + 0.8 ? 1 : (t > S.jump.start + 1.2 && t < S.flower.start ? 0 : 0.4);
    hero(x, y, squash, eyeOpen, [14 * lookUp, -18 * lookUp], smile, 1.35);
    g.fillStyle = 'rgba(255,255,230,0.6)';
    for (const m of motes) { g.beginPath(); g.arc(m.x + 20 * Math.sin(t + m.p), m.y - (t * 30 + m.p * 40) % 300, m.r, 0, 7); g.fill(); }
    g.restore();
    const v = g.createRadialGradient(W / 2, H / 2, 500, W / 2, H / 2, 1200);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,20,10,0.35)'); g.fillStyle = v; g.fillRect(0, 0, W, H);

    // word-by-word captions from the voice, at the top of the safe area (the hero stays below it)
    Timing.drawCaption(g, T, t, { y: 640, size: 104 });

    if (GUIDES) {
      g.strokeStyle = 'rgba(255,0,80,0.9)'; g.lineWidth = 4; g.strokeRect(90, 450, 900, 1000);
      g.fillStyle = 'rgba(255,0,80,0.15)'; g.fillRect(0, 0, W, 250); g.fillRect(0, 1480, W, H - 1480);
    }
  }

  window.DUR = DUR;
  window.seek = function (t) {
    draw(clamp(t, 0, DUR - 1e-4));
    return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  };
  window.seek(0);
})();
