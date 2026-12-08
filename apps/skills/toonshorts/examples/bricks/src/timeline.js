// Shared story timing (pure JS, no three) — used by the film and by score.js so picture and sound agree.
export const POSE_FPS = 12;                       // characters move on 2s
export const quant = (t) => Math.floor(t * POSE_FPS + 1e-4) / POSE_FPS;

export const STEP_PLANTS = [0.5, 1.1, 1.7, 2.3];  // stomp walk: foot plants (L, R, L, R)
export const STEP_LEN = 0.55;                     // swing time before each plant
export const SNIFFS = [2.92, 3.3, 3.62];          // three sniff-backs
export const REAR = 3.72;                         // big rear back
export const SNEEZE = 4.0;                        // head snaps forward
export const BURST = 4.08;                        // bricks fly
export const ROCK = [5.05, 5.6];                  // one brick rocks in the silence
export const REBUILD = [5.7, 7.95];               // click-in window
export const HOP = 0.3;                           // hop time for a returning brick
export const BLINK = [8.1, 9.05];
export const LOOK = 8.3, SHRUG = 8.95, WADDLE = 9.3;
export const STRAY_HOPS = [9.45, 9.7, 9.95];      // the forgotten brick hops after it

// landing (click) time of the k-th of n returning bricks: slow single hops at first, then a quick run;
// the last few (legs on top, arm on the nose) get their own beats.
export function clickTime(k, n, nSpecial) {
  const nr = n - nSpecial;
  if (k < nr) { const u = k / Math.max(1, nr - 1); return REBUILD[0] + 0.12 + 1.55 * Math.pow(u, 0.62); }
  const j = k - nr;
  return 7.5 + j * (0.45 / Math.max(1, nSpecial - 1));
}
