// One difficulty curve for every game: easy to medium over levels 1-10,
// then a steady climb from level 11 to the hardest at level 100.
export const LAST = 100;
export const ease = l => l <= 10 ? .25 * (l - 1) / 9 : .25 + .75 * Math.pow((l - 10) / 90, .85);
// Repeatable random numbers, so a level is the same each time it is played.
export const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
