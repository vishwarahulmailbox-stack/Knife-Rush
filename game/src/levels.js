// Levels are generated from a fixed seed, so each level is the same every time it is played.
const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const LEN = { carrot: 3.5, cucumber: 3.3, tomato: 1.25, mushroom: 1.2, eggplant: 3.1, capsicum: 1.75, corn: 3, onion: 1.35 };
export const HURDLE = { tray: { half: .8, h: .36, amp: 0 }, stone: { half: .5, h: .75, amp: 0 }, belan: { half: .3, h: .62, amp: .75 } };

// Easy to medium over levels 1-10, then steadily harder up to level 100.
export const ease = l => l <= 10 ? .25 * (l - 1) / 9 : .25 + .75 * Math.pow((l - 10) / 90, .85);
const INTRO = [['carrot', 'tomato'], ['carrot', 'mushroom', 'tomato'], ['cucumber', 'mushroom', 'carrot'], ['capsicum', 'cucumber', 'tomato', 'onion'], ['corn', 'onion', 'capsicum', 'carrot'], ['eggplant', 'corn', 'mushroom', 'tomato'], ['eggplant', 'cucumber', 'onion', 'capsicum'], ['carrot', 'corn', 'mushroom', 'eggplant'], ['cucumber', 'eggplant', 'onion', 'tomato', 'corn']];
// speed: track units per second, gap: seconds of free time on each side of a hurdle,
// n: groups of vegetables, dbl: chance of two hurdles in a row, pass: share that must be chopped
export const LEVELS = Array.from({ length: 100 }, (_, i) => {
  const l = i + 1, d = ease(l);
  return { speed: 4 + d * 4.3, gap: .62 - .36 * Math.pow(d, .7), n: Math.round(7 + d * 19), dbl: l < 5 ? 0 : .1 + d * .35, pass: .5 + d * .25, veg: INTRO[i] || Object.keys(LEN), hurdle: l < 3 ? ['tray'] : l < 5 ? ['tray', 'stone'] : ['belan', 'stone', 'tray'] };
});

export class Course {
  constructor(level) { // null = endless
    this.endless = level === null; this.r = rng(this.endless ? (Math.random() * 1e9) | 0 : 1000 + level * 77);
    this.cfg = this.endless ? { speed: 4.4, gap: .52, veg: Object.keys(LEN), hurdle: ['tray'] } : LEVELS[level];
    this.items = []; this.d = 13; this.k = 0; this.last = '';
    if (!this.endless) { for (let i = 0; i < this.cfg.n; i++) this.chunk(i === this.cfg.n - 1); this.end = this.d + 1.5; }
  }
  speedAt(d) { return this.endless ? Math.min(8, 4.4 + d / 190) : this.cfg.speed; }
  pick(a) { let v; do v = a[Math.floor(this.r() * a.length)]; while (a.length > 1 && v === this.last); return this.last = v; }
  chunk(lastOne) {
    const r = this.r, c = this.cfg, sp = this.speedAt(this.d), k = this.k++;
    if (this.endless) { c.gap = Math.max(.31, .52 - this.d / 1600); c.hurdle = k < 4 ? ['tray'] : k < 9 ? ['tray', 'stone'] : ['tray', 'stone', 'belan']; }
    const v = this.pick(c.veg), n = LEN[v] > 2 ? 1 + (r() < .45 ? 1 : 0) : 2 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) { this.items.push({ kind: 'veg', type: v, d: this.d, L: LEN[v] }); this.d += LEN[v] + .3 + r() * .3; }
    if (lastOne) return;
    const hs = k > 2 && r() < (c.dbl ?? .22) ? 2 : 1;
    for (let i = 0; i < hs; i++) {
      const h = c.hurdle[Math.floor(r() * c.hurdle.length)], H = HURDLE[h], pad = H.half + H.amp + c.gap * sp;
      this.d += pad - (i ? c.gap * sp * .6 : 0); this.items.push({ kind: 'hurdle', type: h, d: this.d, ph: r() * 6 }); this.d += pad;
    }
  }
  fill(to) { if (this.endless) while (this.d < to) this.chunk(); }
}
