// Voice timing for a film page: shot times and word-by-word captions from voice.json.
// Load it with classic script tags BEFORE your film code:
//   <script src="voice.js"></script>       (made by scripts/voice.py; sets window.VOICE)
//   <script src="lib/timing.js"></script>  (this file; sets window.Timing)
// Works the same from ES modules (read window.Timing). Everything here is a pure function of t.
//
//   const T = Timing.create(window.VOICE, { hold: 1.2 });
//   window.DUR = T.dur;                    // voice length + held end pose (hold 1.2 s by default)
//   const s = T.shot('jump');              // { start, end, text } of the line named "jump" in the script
//   const k = T.progress('walk', t);       // 0..1 across that line (clamped), for moves that follow a line
//   Timing.drawCaption(ctx, T, t, { y: 1320 });   // big 1-3 word captions synced to the voice
//
// Shot names come from script.json ("shot": "jump") or script.txt ("[jump] He jumps."). Lines without a
// name are line1, line2, ... When the script changes, run voice.py again: the film follows by itself.
(function () {
  'use strict';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const easeOutBack = (k, s = 1.7) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);

  function create(V, opt = {}) {
    if (!V || !V.lines) throw new Error('window.VOICE is missing: run scripts/voice.py and load voice.js before lib/timing.js');
    const off = opt.offset || 0;                         // voice starts this many seconds into the film
    const lines = V.lines.map((l) => ({ ...l, start: l.start + off, end: l.end + off,
      words: l.words.map((w) => ({ ...w, start: w.start + off, end: w.end + off })) }));
    const byShot = {};
    lines.forEach((l) => { byShot[l.shot] = l; });
    const maxWords = opt.maxWords || 3;
    // caption chunks: up to maxWords words, broken after punctuation and at the end of each line
    const chunks = [];
    lines.forEach((l) => {
      let cur = [];
      l.words.forEach((w, i) => {
        cur.push(w);
        const last = i === l.words.length - 1;
        if (cur.length >= maxWords || /[.,!?;:।]$/.test(w.w) || last) {
          chunks.push({ words: cur, start: cur[0].start, line: l });
          cur = [];
        }
      });
    });
    chunks.forEach((c, i) => {
      const next = chunks[i + 1];
      const lineEnd = c.line.end + 0.35;
      c.end = next && next.line === c.line ? next.start : Math.min(lineEnd, next ? next.start : lineEnd);
    });
    const T = {
      voice: V, lines, chunks,
      dur: +(((V.duration || 0) + off + (opt.hold != null ? opt.hold : 1.2)).toFixed(3)),
      shot(name) {
        const l = byShot[name];
        if (!l) throw new Error(`no line named "${name}" in voice.json (names: ${Object.keys(byShot).join(', ')})`);
        return l;
      },
      line(i) { return lines[i]; },
      progress(name, t, lead = 0, tail = 0) { const l = T.shot(name); return clamp((t - (l.start - lead)) / ((l.end + tail) - (l.start - lead))); },
      // the caption chunk on screen at time t (null between lines)
      captionAt(t) {
        for (const c of chunks) if (t >= c.start && t < c.end) {
          let k = 0;
          c.words.forEach((w, i) => { if (t >= w.start) k = i; });
          return { chunk: c, active: k, age: t - c.start };
        }
        return null;
      },
    };
    return T;
  }

  // Big word-by-word captions for a 1080x1920 canvas, kept inside x 90-990 and y 450-1450.
  // opt: y (centre, default 1320), maxW (820), size (110), minSize (60), font ('900 {px}px system-ui, ...'),
  //      fill, active (colour of the word being spoken), stroke, strokeW, upper (true), pop (0.12 s)
  function drawCaption(ctx, T, t, opt = {}) {
    const c = T.captionAt(t);
    if (!c) return;
    const o = Object.assign({ y: 1320, maxW: 820, size: 110, minSize: 60, fill: '#ffffff', active: '#ffd34d',
      stroke: '#111111', strokeW: 14, upper: true, pop: 0.12,
      font: (px) => `900 ${px}px "Arial Black", "Helvetica Neue", Arial, system-ui, sans-serif` }, opt);
    const words = c.chunk.words.map((w) => (o.upper ? w.w.toUpperCase() : w.w));
    ctx.save();
    let px = o.size, lines;
    const layout = () => {
      ctx.font = o.font(px);
      const space = ctx.measureText(' ').width;
      const L = [[]]; let wNow = 0;
      words.forEach((w, i) => {
        const ww = ctx.measureText(w).width;
        if (L[L.length - 1].length && wNow + space + ww > o.maxW) { L.push([]); wNow = 0; }
        L[L.length - 1].push(i); wNow += (L[L.length - 1].length > 1 ? space : 0) + ww;
      });
      return L;
    };
    for (;;) {                                   // shrink until it fits in two lines
      lines = layout();
      const widest = Math.max(...lines.map((L) => L.reduce((s, i) => s + ctx.measureText(words[i] + ' ').width, 0)));
      if ((lines.length <= 2 && widest <= o.maxW + ctx.measureText(' ').width) || px <= o.minSize) break;
      px -= 4;
    }
    const k = clamp(c.age / o.pop);
    const s = c.age < o.pop ? 0.6 + 0.4 * easeOutBack(k) : 1;
    const lh = px * 1.12;
    const top = o.y - (lines.length * lh) / 2 + lh / 2;
    ctx.translate(540, o.y); ctx.scale(s, s); ctx.translate(-540, -o.y);
    ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.font = o.font(px);
    const space = ctx.measureText(' ').width;
    lines.forEach((L, r) => {
      const widths = L.map((i) => ctx.measureText(words[i]).width);
      let x = 540 - (widths.reduce((a, b) => a + b, 0) + space * (L.length - 1)) / 2;
      const y = top + r * lh;
      L.forEach((i, j) => {
        ctx.lineWidth = o.strokeW; ctx.strokeStyle = o.stroke; ctx.strokeText(words[i], x, y);
        ctx.fillStyle = i === c.active ? o.active : o.fill; ctx.fillText(words[i], x, y);
        x += widths[j] + space;
      });
    });
    ctx.restore();
  }

  window.Timing = { create, drawCaption };
})();
