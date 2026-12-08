// Shared story timing (pure JS) — used by the film and by score.js so picture and sound agree.
export const POSE_FPS = 12;                       // puppets move on 2s
export const quant = (t) => Math.floor(t * POSE_FPS + 1e-4) / POSE_FPS;

export const BLINK = [0.3, 4.9];                  // blinks (eyes open)
export const ANTIC = 0.45;                        // kettle dips (anticipation)
export const RAISE = [0.75, 1.25];                // flourish up, overshoot, settle by 1.45
export const POUR = 1.3;                          // stream leaves the spout
export const POUR_HIT = 1.5;                      // stream hits the glass
export const EYES_CLOSE = 1.75;                   // proud, eyes shut
export const PUSH = [1.8, 2.5];                   // camera in
export const FILL_END = 2.95;                     // glass full
export const OVERFLOW = 3.0;                      // foam spills over the rim
export const PUDDLE = [3.15, 4.2];                // tea spreads along the counter
export const DRIP = [3.55, 4.9];                  // ribbons hang down the counter front
export const PULL = [4.0, 4.8];                   // camera out
export const FLOOD = [4.3, 6.9];                  // wave strips slide in and rise
export const WAVES = [4.35, 4.7, 5.0, 5.3, 5.6, 5.9, 6.2];   // each strip's entry (paper rustle)
export const DOG_WAKE = 5.0, DOG_HOP = [5.4, 5.95], YIP = 5.05;
export const LIFT = [6.75, 7.6];                  // stall lifts off and rocks
export const COW = [6.9, 10], CYC = [7.0, 10];
export const BELL = [7.9, 8.15];
export const MOO = 8.45;
export const SAIL = [7.2, 10];                    // the street slides past
export const ONE_EYE = 8.55;
export const SHRUG = [8.95, 9.45];
