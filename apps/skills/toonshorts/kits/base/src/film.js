// Starter film: a seeded test scene that follows the page/seek contract. Replace the scene, keep the contract.
//
// Contract (the render tools depend on it):
//   window.DUR      length in seconds
//   window.seek(t)  draws the frame for time t and returns a Promise that resolves when it is drawn
//   1080x1920 canvas, 30 fps, and every frame is a pure function of t: no Date.now(), no unseeded
//   Math.random(), nothing carried over from the previous frame (frames are drawn in any order, and the
//   browser restarts every 150 frames).
// Open film.html?guides=1 in a browser to see the safe area. Guides are never drawn in a render.
(function () {
  'use strict';
  const W = 1080, H = 1920, DUR = 6;
  const cv = document.getElementById('c');
  const g = cv.getContext('2d');
  const GUIDES = /guides=1/.test(location.search);

  // ---------- helpers (copy these into any film) ----------
  function mulberry32(a) {                       // seeded random: same seed, same numbers, every run
    return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const easeOutBack = (k, s = 1.7) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);   // overshoot then settle
  const onTwos = (t, fps = 12) => Math.floor(t * fps) / fps;   // hold drawings (12 fps look); camera stays at 30
  // a blink: eyes close for 0.12 s at each listed time
  const blink = (t, times) => times.some((b) => t > b && t < b + 0.12) ? 0.1 : 1;
  // anticipation -> move -> overshoot -> settle, for a jump of height h between t0 and t1
  function hop(t, t0, t1, h) {
    if (t < t0 - 0.25) return { y: 0, squash: 1 };
    if (t < t0) { const k = smooth(t0 - 0.25, t0, t); return { y: 0, squash: 1 - 0.18 * k }; }   // crouch
    if (t < t1) { const k = (t - t0) / (t1 - t0); return { y: -4 * h * k * (1 - k), squash: 1 + 0.12 * Math.sin(Math.PI * k) }; }
    const k = clamp((t - t1) / 0.35);                                                              // land, settle
    return { y: 0, squash: 1 - 0.2 * Math.exp(-6 * k) * Math.cos(10 * k) * (1 - k) };
  }

  // ---------- built once at load from a fixed seed ----------
  const rnd = mulberry32(1234);
  const hills = Array.from({ length: 3 }, (_, layer) =>
    Array.from({ length: 9 }, (_, i) => ({ x: i * 140 - 40, h: 120 + rnd() * 160 + layer * 40 })));
  const grass = Array.from({ length: 260 }, () => ({ x: rnd() * W, y: 1380 + rnd() * 520, s: 0.6 + rnd() * 0.8, p: rnd() * 6.28 }));
  const motes = Array.from({ length: 40 }, () => ({ x: rnd() * W, y: 500 + rnd() * 900, p: rnd() * 6.28, r: 2 + rnd() * 4 }));
  const grain = (() => {                                   // paper/film grain tile made in code
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'), im = x.createImageData(256, 256), r = mulberry32(99);
    for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (r() - 0.5) * 70; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 22; }
    x.putImageData(im, 0, 0); return c;
  })();

  // ---------- one frame ----------
  function draw(t) {
    // sky
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#f6c48a'); sky.addColorStop(0.45, '#f3dcb2'); sky.addColorStop(1, '#cfe0b8');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // sun with a slow pulse (something is always moving)
    g.fillStyle = 'rgba(255,240,200,0.9)'; g.beginPath(); g.arc(780, 560, 110 + 6 * Math.sin(t * 2), 0, 7); g.fill();
    // hills, far to near, paler when far (depth)
    const cols = ['#b9c99a', '#93b07a', '#6f9460'];
    hills.forEach((row, L) => {
      g.fillStyle = cols[L]; g.beginPath(); g.moveTo(0, H);
      const base = 1000 + L * 170, drift = (t * (6 + L * 10)) % 140;
      row.forEach((p, i) => g.lineTo(p.x - drift, base - p.h));
      g.lineTo(W + 200, base); g.lineTo(W, H); g.closePath(); g.fill();
    });
    g.fillStyle = '#5c8450'; g.fillRect(0, 1380, W, H - 1380);
    // grass blades sway in the wind
    g.strokeStyle = '#3f6a3a'; g.lineWidth = 3;
    for (const b of grass) {
      const sway = 10 * Math.sin(t * 2.2 + b.p + b.x * 0.01) * b.s;
      g.beginPath(); g.moveTo(b.x, b.y); g.quadraticCurveTo(b.x + sway * 0.4, b.y - 20 * b.s, b.x + sway, b.y - 36 * b.s); g.stroke();
    }
    // the character: walks in (0-2 s), hops (2.6-3.6 s), lands with a squash, holds a happy end pose
    const walkK = smooth(0, 2.2, t);
    const x = lerp(260, 560, walkK);
    const h = hop(t, 2.7, 3.6, 260);
    const bob = t < 2.2 ? Math.abs(Math.sin(t * 9)) * 14 : 0;
    const cy = 1330 + h.y - bob;
    g.save(); g.translate(x, 1340); // shadow
    g.fillStyle = 'rgba(30,50,30,0.35)'; g.beginPath(); g.ellipse(0, 0, 120 * (1 + h.y / 900), 22, 0, 0, 7); g.fill(); g.restore();
    g.save(); g.translate(x, cy); g.scale(1 / h.squash, h.squash);
    g.fillStyle = '#e8573f'; g.strokeStyle = '#2a1a14'; g.lineWidth = 10;
    g.beginPath(); g.ellipse(0, -150, 140, 150, 0, 0, 7); g.fill(); g.stroke();         // body
    const eyeOpen = blink(t, [1.3, 4.9]);
    const look = t > 4.2 ? 18 : 6 * Math.sin(t * 1.5);
    for (const ex of [-50, 50]) {
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, -190, 34, 40 * eyeOpen, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#2a1a14'; g.beginPath(); g.ellipse(ex + look, -186, 14, 16 * eyeOpen, 0, 0, 7); g.fill();
    }
    const smile = t > 4.0 ? 1 : 0.3;                                                      // end pose: big smile
    g.beginPath(); g.arc(0, -120, 50, 0.15 * Math.PI, (1 - 0.15) * Math.PI); g.lineWidth = 8 + 4 * smile; g.stroke();
    g.restore();
    // one surprise: a giant flower pops up where it lands (easeOutBack = overshoot and settle)
    const pk = clamp((t - 3.7) / 0.6);
    if (pk > 0) {
      const s = easeOutBack(pk);
      g.save(); g.translate(820, 1350); g.scale(s, s);
      g.strokeStyle = '#2f5a2a'; g.lineWidth = 16; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-30, -200, 0, -420); g.stroke();
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2 + t * 0.6;
        g.fillStyle = '#ffd34d'; g.beginPath(); g.ellipse(Math.cos(a) * 70, -420 + Math.sin(a) * 70, 60, 30, a, 0, 7); g.fill();
      }
      g.fillStyle = '#7a4a1f'; g.beginPath(); g.arc(0, -420, 48, 0, 7); g.fill();
      g.restore();
    }
    // floating motes
    g.fillStyle = 'rgba(255,255,230,0.6)';
    for (const m of motes) { g.beginPath(); g.arc(m.x + 20 * Math.sin(t + m.p), m.y - (t * 30 + m.p * 40) % 300, m.r, 0, 7); g.fill(); }
    // grain shifts every frame from a seed based on the frame number (still deterministic)
    const fr = Math.floor(t * 30), off = mulberry32(fr + 7);
    g.save(); g.translate(-off() * 256, -off() * 256); g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W + 256, H + 256); g.restore();
    // soft vignette
    const v = g.createRadialGradient(W / 2, H / 2, 500, W / 2, H / 2, 1200);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,20,10,0.35)'); g.fillStyle = v; g.fillRect(0, 0, W, H);

    if (GUIDES) {                                         // safe area for Shorts/Reels
      g.strokeStyle = 'rgba(255,0,80,0.9)'; g.lineWidth = 4; g.strokeRect(90, 450, 900, 1000);
      g.fillStyle = 'rgba(255,0,80,0.15)'; g.fillRect(0, 0, W, 250); g.fillRect(0, 1480, W, H - 1480);
    }
  }

  window.DUR = DUR;
  window.seek = function (t) {
    draw(Math.max(0, Math.min(DUR, t)));
    // wait two animation frames so the canvas is on screen before the screenshot
    return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  };
  window.seek(0);
})();
