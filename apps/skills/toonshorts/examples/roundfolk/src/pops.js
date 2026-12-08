// Emotion pops drawn on a 2D canvas over the 3D frame: "!" "?" sweat drop, heart, anger mark.
// They pop in over ~0.12 s with a small overshoot, bob, and pop out at the end. Every pop is a pure function of
// (t - at). The film resolves `who` to a screen point above that person's head.
const INK = '#1e2030', TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);

export function drawPop(ctx, ev, a, x, y) {
  const dur = ev.dur ?? 0.9;
  if (a < 0 || a > dur) return;
  const s = (ev.size ?? 1) * (a < 0.12 ? easeOut(a / 0.12) * 1.25 : a < 0.2 ? 1.25 - 0.25 * (a - 0.12) / 0.08 : 1) * (1 - clamp((a - dur + 0.1) / 0.1));
  ctx.save(); ctx.translate(x, y + Math.sin(a * 12) * 6); ctx.scale(s, s); ctx.lineJoin = 'round';
  if (ev.icon === 'sweat') {
    ctx.fillStyle = '#7ec8f0'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(0, -60); ctx.bezierCurveTo(30, -10, 34, 20, 0, 34); ctx.bezierCurveTo(-34, 20, -30, -10, 0, -60); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(-9, 6, 6, 11, -0.3, 0, TAU); ctx.fill();
  } else if (ev.icon === 'heart') {
    ctx.fillStyle = '#ff5a7a'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(0, 30); ctx.bezierCurveTo(-60, -10, -30, -60, 0, -30); ctx.bezierCurveTo(30, -60, 60, -10, 0, 30); ctx.fill(); ctx.stroke();
  } else if (ev.icon === 'anger') {
    ctx.strokeStyle = '#e8302a'; ctx.lineWidth = 15; ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) { ctx.save(); ctx.rotate(k * Math.PI / 2 + 0.785); ctx.beginPath(); ctx.moveTo(10, -38); ctx.quadraticCurveTo(14, -14, 38, -10); ctx.stroke(); ctx.restore(); }
  } else {
    const txt = ev.icon || '!';
    ctx.font = '900 130px "Arial Black", "Arial Rounded MT Bold", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 22; ctx.strokeStyle = INK; ctx.strokeText(txt, 0, 0);
    ctx.fillStyle = txt === '?' ? '#5ab4ff' : '#ff4a3a'; ctx.fillText(txt, 0, 0);
  }
  ctx.restore();
}
