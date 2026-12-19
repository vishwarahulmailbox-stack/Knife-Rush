// Bubble Pop: aim, bounce off the walls and match three.
import { rnd, pick, clamp, TAU } from './stage.js';
const COL = ['#ec4034', '#ffc22b', '#27b08b', '#3c8df0', '#b25be0', '#ff8a2b'], COLS = 10;
export function bubble(A) {
  const r0 = Math.random, NC = A.level < 5 ? 3 : A.level < 22 ? 4 : A.level < 60 ? 5 : 6, NEED = A.int(18, 80), SHOTS = Math.round(NEED / A.mix(1.25, 2.8) * (NC === 3 ? .75 : 1)), MISS = A.level < 30 ? 5 : 4;
  const cv = document.getElementById('cv'), g = cv.getContext('2d'); let W, HT, dpr, r, rh, y0, sx, sy, dead, sprites, bg;
  const s = { rows: [], off: 0, cur: 0, nxt: 0, shot: null, aim: null, falls: [], parts: [], miss: 0, board: 0, t: 0, drop: 0, wait: 0, nc: NC, left: SHOTS, popped: 0 };
  const symbol = (c, i, q) => { c.fillStyle = c.strokeStyle = 'rgba(255,255,255,.82)'; c.lineWidth = q * .13; c.beginPath(); if (i === 0) c.arc(0, 0, q * .24, 0, TAU); else if (i === 1) for (let k = 0; k < 10; k++) { const a = k * TAU / 10 - Math.PI / 2, z = k % 2 ? q * .16 : q * .36; c.lineTo(Math.cos(a) * z, Math.sin(a) * z); } else if (i === 2) { c.moveTo(0, -q * .32); c.lineTo(q * .3, q * .22); c.lineTo(-q * .3, q * .22); } else if (i === 3) c.rect(-q * .23, -q * .23, q * .46, q * .46); else if (i === 4) { c.moveTo(0, -q * .34); c.lineTo(q * .27, 0); c.lineTo(0, q * .34); c.lineTo(-q * .27, 0); } else { c.arc(0, 0, q * .24, 0, TAU); c.stroke(); return; } c.fill(); };
  function size() {
    W = innerWidth; HT = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = HT * dpr; const fw = Math.min(W, HT * .62); s.x0 = (W - fw) / 2; r = fw / (COLS * 2 + 1); rh = r * 1.74; y0 = 126; sx = W / 2; sy = HT - 104; s.fw = fw; s.maxR = Math.floor((sy - r * 3.4 - y0) / rh);
    sprites = COL.map((c, i) => { const e = document.createElement('canvas'), q = r * .97; e.width = e.height = Math.ceil(r * 2 * dpr) + 2; const x = e.getContext('2d'); x.scale(dpr, dpr); x.translate(r, r); x.beginPath(); x.arc(0, 0, q, 0, TAU); const gr = x.createRadialGradient(-q * .35, -q * .4, q * .1, 0, 0, q); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.22, c); gr.addColorStop(.78, c); gr.addColorStop(1, 'rgba(30,10,40,.9)'); x.fillStyle = c; x.fill(); x.fillStyle = gr; x.fill(); symbol(x, i, q); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(-q * .36, -q * .52, q * .28, q * .15, -.6, 0, TAU); x.fill(); return e; });
    bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d'); b.scale(dpr, dpr); b.fillStyle = '#2a2150'; b.fillRect(0, 0, W, HT); for (let i = 0; i < 26; i++) { b.fillStyle = i % 2 ? 'rgba(88,72,160,.3)' : 'rgba(64,48,124,.5)'; b.beginPath(); b.arc((i * 97) % W, (i * 173) % HT, 18 + (i * 37) % 60, 0, TAU); b.fill(); } b.fillStyle = '#1d163b'; b.fillRect(0, 0, W, y0 - 6); b.fillStyle = '#ffc233'; b.fillRect(0, y0 - 9, W, 4);
    if (s.x0 > 2) { b.fillStyle = '#1d163b'; b.fillRect(0, 0, s.x0, HT); b.fillRect(W - s.x0, 0, s.x0, HT); }
  }
  const px = (i, j) => [s.x0 + r + j * 2 * r + ((i + s.off) % 2 ? r : 0), y0 + r + i * rh + s.drop];
  const nb = (i, j) => { const o = (i + s.off) % 2 ? 1 : 0; return [[i, j - 1], [i, j + 1], [i - 1, j - 1 + o], [i - 1, j + o], [i + 1, j - 1 + o], [i + 1, j + o]].filter(([a, b]) => a >= 0 && b >= 0 && b < COLS); };
  const at = (i, j) => s.rows[i] && s.rows[i][j] != null ? s.rows[i][j] : null;
  const mkRow = (prev) => Array.from({ length: COLS }, (_, j) => prev && r0() < .42 ? prev[Math.min(COLS - 1, j)] : Math.floor(r0() * s.nc));
  const here = () => { const c = [...new Set(s.rows.flat().filter(v => v != null))]; return c.length ? pick(c) : Math.floor(Math.random() * s.nc); };
  function board() { s.off = 0; s.rows = []; let p = null; for (let i = 0; i < A.int(5, 8); i++) s.rows.push(p = mkRow(p)); s.cur = here(); s.nxt = here(); s.miss = 0; s.drop = -rh * 4; pips(); }
  const pips = () => { A.pips(MISS - s.miss, MISS, 'dot'); A.goal(`${Math.min(s.popped, NEED)} / ${NEED} popped`); A.note(s.left + (s.left === 1 ? ' shot' : ' shots')); };
  size(); board();
  function burst(x, y, c, n) { for (let i = 0; i < n; i++) s.parts.push({ x, y, vx: rnd(-160, 160), vy: rnd(-200, 80), l: rnd(.3, .6), c, z: rnd(2, r * .34) }); }
  function settle(b) {
    let best = null, bd = 1e9; for (let i = 0; i < s.rows.length + 1; i++) for (let j = 0; j < COLS; j++) { if (at(i, j) != null) continue; if (i > 0 && !nb(i, j).some(([a, c]) => at(a, c) != null)) continue; const [x, y] = px(i, j), d = (x - b.x) ** 2 + (y - b.y) ** 2; if (d < bd) { bd = d; best = [i, j]; } }
    const [i, j] = best; while (s.rows.length <= i) s.rows.push(Array(COLS).fill(null)); s.rows[i][j] = b.c;
    const seen = new Set([i + ',' + j]), q = [[i, j]]; while (q.length) { const c = q.pop(); for (const n of nb(...c)) if (at(...n) === b.c && !seen.has(n + '')) { seen.add(n + ''); q.push(n); } }
    if (seen.size >= 3) {
      let k = 0; for (const e of seen) { const [a, c] = e.split(',').map(Number), p = px(a, c); s.rows[a][c] = null; burst(p[0], p[1], COL[b.c], 7); A.sfx.pop(k++); }
      const hold = new Set(), w = []; for (let c = 0; c < COLS; c++) if (at(0, c) != null) { hold.add('0,' + c); w.push([0, c]); } while (w.length) for (const n of nb(...w.pop())) if (at(...n) != null && !hold.has(n + '')) { hold.add(n + ''); w.push(n); }
      let f = 0; s.rows.forEach((row, a) => row.forEach((v, c) => { if (v != null && !hold.has(a + ',' + c)) { const p = px(a, c); s.falls.push({ x: p[0], y: p[1], vx: rnd(-60, 60), vy: rnd(-120, 0), c: v }); row[c] = null; f++; } }));
      s.popped += seen.size + f; const pts = seen.size * 10 + f * 20; A.add(pts, b.x, b.y, f > 2 ? 'Avalanche +' + pts : '+' + pts, f > 2 || seen.size > 4); A.buzz(20); if (f > 2) A.sfx.good(8);
    } else { A.sfx.thud(); s.miss++; if (s.miss >= MISS) { s.miss = 0; s.rows.unshift(mkRow(null)); s.off ^= 1; s.drop = -rh; A.sfx.flip(); } }
    while (s.rows.length && s.rows[s.rows.length - 1].every(v => v == null)) s.rows.pop(); pips();
    if (s.popped >= NEED) { s.over = true; A.win(s.left >= SHOTS * .3 ? 3 : s.left >= SHOTS * .12 ? 2 : 1); return; }
    if (s.left <= 0) { s.over = true; A.lose('Out of shots', `${NEED - s.popped} more bubbles needed`); return; }
    if (!s.rows.length) { s.board++; const b2 = 200; A.add(b2, W / 2, HT * .4, 'Board clear! +200', true); A.sfx.win(); s.wait = 1; return; }
    const live = new Set(s.rows.flat()); if (!live.has(s.cur)) s.cur = here(); if (!live.has(s.nxt)) s.nxt = here();
    if (s.rows.length > s.maxR) { s.over = true; A.flash(); A.sfx.bad(); A.lose('Bubbles reached you', 'Every few misses add a new row'); }
  }
  const dir = () => { const a = clamp(Math.atan2(sy - s.aim.y, s.aim.x - sx), .16, Math.PI - .16); return [Math.cos(a), -Math.sin(a)]; };
  const hits = (x, y) => { if (y < y0 + r) return true; for (let i = Math.max(0, Math.floor((y - y0) / rh) - 2); i < s.rows.length; i++) for (let j = 0; j < COLS; j++) if (at(i, j) != null) { const p = px(i, j); if ((p[0] - x) ** 2 + (p[1] - y) ** 2 < (r * 1.72) ** 2) return true; } return false; };
  function path() { let [vx, vy] = dir(), x = sx, y = sy; const out = []; for (let i = 0; i < 400; i++) { x += vx * 6; y += vy * 6; if (x < s.x0 + r) { x = 2 * (s.x0 + r) - x; vx *= -1; } if (x > s.x0 + s.fw - r) { x = 2 * (s.x0 + s.fw - r) - x; vx *= -1; } if (hits(x, y)) { out.end = [x, y]; break; } if (i % 4 === 3) out.push([x, y]); } return out; }
  const spr = (c, x, y, k = 1) => { const q = sprites[c], w = r * 2 * k; g.drawImage(q, x - w / 2, y - w / 2, w, w); };
  return {
    s, resize: size,
    down(x, y) { if (s.shot || s.wait > 0 || s.over) return; if (y > sy - r * 1.6) { if (x < sx - r * 2) { [s.cur, s.nxt] = [s.nxt, s.cur]; A.sfx.flip(); return; } s.aim = { x: sx, y: sy - 100 }; } else s.aim = { x, y }; },
    move(x, y) { if (s.aim) s.aim = { x, y: Math.min(y, sy - 20) }; },
    up(x, y, cancel) { if (!s.aim) return; if (!cancel) { const [vx, vy] = dir(); s.left--; pips(); s.shot = { x: sx, y: sy, vx, vy, c: s.cur }; s.cur = s.nxt; s.nxt = here(); A.sfx.pop(0); } s.aim = null; },
    update(dt) {
      s.t += dt; s.drop += (0 - s.drop) * Math.min(1, dt * 10); if (Math.abs(s.drop) < .3) s.drop = 0;
      if (s.shot) { const b = s.shot, n = Math.ceil(HT * 1.5 * dt / (r * .5)); for (let i = 0; i < n; i++) { const d = HT * 1.5 * dt / n; b.x += b.vx * d; b.y += b.vy * d; if (b.x < s.x0 + r) { b.x = 2 * (s.x0 + r) - b.x; b.vx *= -1; } if (b.x > s.x0 + s.fw - r) { b.x = 2 * (s.x0 + s.fw - r) - b.x; b.vx *= -1; } if (hits(b.x, b.y)) { s.shot = null; settle(b); break; } } }
      for (const f of s.falls) { f.vy += 1500 * dt; f.x += f.vx * dt; f.y += f.vy * dt; } s.falls = s.falls.filter(f => f.y < HT + 50);
      for (const p of s.parts) { p.l -= dt; p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } s.parts = s.parts.filter(p => p.l > 0);
      if (s.wait > 0 && (s.wait -= dt) <= 0) board();
    },
    render() {
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const dl = y0 + s.maxR * rh + r * .4; g.setLineDash([10, 9]); g.strokeStyle = s.rows.length > s.maxR - 3 ? '#ff6a5c' : 'rgba(255,255,255,.28)'; g.lineWidth = 3; g.beginPath(); g.moveTo(s.x0, dl); g.lineTo(s.x0 + s.fw, dl); g.stroke(); g.setLineDash([]);
      g.save(); g.beginPath(); g.rect(0, y0 - 5, W, HT); g.clip(); s.rows.forEach((row, i) => row.forEach((c, j) => { if (c != null) { const p = px(i, j); spr(c, p[0], p[1]); } })); g.restore();
      if (s.aim) { const p = path(); g.fillStyle = '#fff'; p.forEach(([x, y], i) => { g.globalAlpha = Math.max(.25, 1 - i / 34); g.beginPath(); g.arc(x, y, 3.4, 0, TAU); g.fill(); }); g.globalAlpha = .4; if (p.end) spr(s.cur, ...p.end); g.globalAlpha = 1; }
      // launcher
      g.fillStyle = '#ffc233'; g.strokeStyle = '#1a1030'; g.lineWidth = 4; g.beginPath(); g.arc(sx, sy + r * .3, r * 1.75, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#e8e0ff'; g.beginPath(); g.arc(sx, sy, r * 1.22, 0, TAU); g.fill(); g.stroke(); if (!s.shot) spr(s.cur, sx, sy, 1.06);
      const nx = sx - r * 5; g.fillStyle = '#fff6e6'; g.beginPath(); g.arc(nx, sy + r * .4, r * 1.15, 0, TAU); g.fill(); g.stroke(); spr(s.nxt, nx, sy + r * .4, .8); g.font = '700 15px Baloo'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('Swap', nx, sy + r * .4 + r * 1.15 + 19);
      if (s.shot) spr(s.shot.c, s.shot.x, s.shot.y); for (const f of s.falls) spr(f.c, f.x, f.y); for (const p of s.parts) { g.globalAlpha = Math.min(1, p.l * 3); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.z, 0, TAU); g.fill(); } g.globalAlpha = 1;
    },
    bot() { if (s.shot || s.wait > 0 || s.over || s.falls.length) return; let best = null, bn = 0; for (let a = .2; a < 2.95; a += .05) { s.aim = { x: sx + Math.cos(a) * 200, y: sy - Math.sin(a) * 200 }; const e = path().end; if (!e) continue; const n = s.rows.flatMap((row, i) => row.map((c, j) => { const p = px(i, j); return c === s.cur && (p[0] - e[0]) ** 2 + (p[1] - e[1]) ** 2 < (r * 2.3) ** 2 ? 1 : 0; })).reduce((x, y) => x + y, 0); if (n > bn || !best) { bn = n; best = s.aim; } } s.aim = best; if (!this.hold) this.up(); },
  };
}
