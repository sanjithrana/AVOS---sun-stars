// Shared story timing (pure JS, no three) — used by the film and by score.js so picture and sound agree.
export const POSE_FPS = 12;                        // clay moves on 2s
export const quant = (t) => Math.floor(t * POSE_FPS + 1e-4) / POSE_FPS;

export const ROLL_STOP = 0.85;                     // ball overshoots here, rolls back, settles by SETTLE
export const SETTLE = 1.45;
export const TRY1 = { scrunch: 1.5, bulge: 1.85, hold: 2.08, eyeSlide: 2.25, eyeDrop: 2.78, sag: 2.67, round: 3.0, end: 3.25 };
export const TRY2 = { scrunch: 3.25, pop: 3.83, hold: 4.05, lookA: 4.2, lookB: 4.75, flap1: 4.5, flap2: 5.05, lookUp: 5.33 };
export const THUMB = { enter: 5.3, touch: 5.92, flat: 6.17, lift: 6.58, gone: 7.0 };
export const POP = { quiver: 7.0, pop: 7.5, land: 7.92, settle: 8.3 };
export const END = { blink1: 8.42, wiggle: 8.6, wiggleEnd: 9.08, quackAntic: 9.08, quack: 9.25, quackEnd: 9.62, blink2: 9.7 };
