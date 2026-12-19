// Mithai Tower: drop each slab of mithai on the stack. What hangs over is cut off.
import { THREE, Stage, M, tex, mesh, rnd, lerp, TAU } from './stage.js';
const H = .46, W0 = 2.5;
const FLAV = [['#a9cf6a', '#d7e8ab'], ['#f3a0b4', '#fbd3dc'], ['#f5a637', '#ffd58c'], ['#fff1d8', '#f2d9ae'], ['#9a5a34', '#c98b5c'], ['#f7d24a', '#fff0a8']];
export function tower(A) {
  const GOAL = A.int(6, 26), V = A.mix(2.2, 5.7), TOL = A.mix(.15, .085);
  const st = new Stage({ sky: '#f4b8a0', fog: [16, 34], hemi: ['#fff6ea', '#c77a6a', 1.35], sun: [5, 10, 4], at: [0, 0, 0], box: 6, cam: [5.6, 5.8, 5.6], look: [0, .2, 0], hf: 35, floor: -60 });
  const top = FLAV.map(([c, l]) => tex(256, 256, (g, w) => { g.fillStyle = c; g.fillRect(0, 0, w, w); for (let i = 0; i < 420; i++) { g.fillStyle = i % 2 ? l : 'rgba(120,60,30,.16)'; g.beginPath(); g.arc(rnd(0, w), rnd(0, w), rnd(1, 3.2), 0, TAU); g.fill(); } g.fillStyle = 'rgba(240,244,247,.85)'; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = rnd(30, 62); g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill(); g.fillStyle = '#5f9a35'; for (let i = 0; i < 7; i++) { g.save(); g.translate(rnd(40, 216), rnd(40, 216)); g.rotate(rnd(0, 6)); g.beginPath(); g.ellipse(0, 0, 11, 5, 0, 0, TAU); g.fill(); g.restore(); } }));
  const mats = FLAV.map(([c], i) => { const s = M(c, .7), t = new THREE.MeshStandardMaterial({ map: top[i], roughness: .6 }); return [s, s, t, s, s, s]; });
  const plate = new THREE.Group(); const pl = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [2, 0], [2.6, .22], [2.66, .22], [2.1, -.1], [.7, -.14], [.5, -1.6], [1.5, -2], [0, -2]].map(p => new THREE.Vector2(...p)), 48), M('#e3a93c', .28, .8, { side: THREE.DoubleSide })); pl.receiveShadow = pl.castShadow = true; plate.add(pl); plate.position.y = -.02; st.add(plate);
  const tbl = mesh(new THREE.CylinderGeometry(9, 9, .3, 60), M('#d9695a', .8), 0, -2.2, 0, false); st.add(tbl);
  const s = { n: 0, stack: [], cur: null, chips: [], t: 0, combo: 0, cy: 0, dead: false };
  const box = (w, d, i) => { const o = mesh(new THREE.BoxGeometry(w, H, d), mats[i % 6]); return o; };
  const b0 = { x: 0, z: 0, w: W0, d: W0, o: box(W0, W0, 0) }; b0.o.position.y = H / 2; st.add(b0.o); s.stack.push(b0);
  function next() { const p = s.stack[s.stack.length - 1], i = s.stack.length, ax = i % 2 ? 'x' : 'z', o = box(p.w, p.d, i); s.cur = { x: p.x, z: p.z, w: p.w, d: p.d, o, ax, ph: 0, y: i * H + H / 2 }; s.cur[ax] = -3.6; o.position.set(s.cur.x, s.cur.y, s.cur.z); st.add(o); }
  next(); const goal = () => A.goal(`${s.n} / ${GOAL} high`); goal();
  return {
    s, st, resize: () => st.resize(),
    down() {
      const c = s.cur; if (!c || s.dead || s.n >= GOAL) return; const p = s.stack[s.stack.length - 1], k = c.ax, sz = k === 'x' ? 'w' : 'd', off = c[k] - p[k], len = p[sz] - Math.abs(off);
      if (len <= .04) { s.dead = true; s.stack.forEach(q => { q.o.visible = true; }); s.chips.push({ o: c.o, vy: 0, vx: 0, vz: 0, w: rnd(1, 3) }); s.cur = null; A.sfx.bad(); A.buzz([60, 40, 60]); A.lose('It slipped off', `${GOAL - s.n} more slab${GOAL - s.n > 1 ? 's' : ''} needed`, 1); return; }
      if (Math.abs(off) < TOL) {
        c[k] = p[k]; s.combo++; A.sfx.good(s.combo); A.buzz(25); if (s.combo >= 3 && c[sz] < W0) { c[sz] = Math.min(W0, c[sz] + .16); c.o.geometry.dispose(); c.o.geometry = new THREE.BoxGeometry(c.w, H, c.d); }
        const q = st.toScreen(0, c.y + .6, 0); A.add(2, q[0], q[1], s.combo >= 3 ? 'Perfect x' + s.combo : 'Perfect!', true); st.burst(['#fff6e6', '#ffc233'], 12, c.x, c.y, c.z, { power: .8, spread: c.w * .4 });
      } else {
        s.combo = 0; const dir = Math.sign(off), cut = Math.abs(off); c[sz] = len; c[k] = p[k] + off / 2; c.o.geometry.dispose(); c.o.geometry = new THREE.BoxGeometry(c.w, H, c.d);
        const ch = box(k === 'x' ? cut : c.w, k === 'x' ? c.d : cut, s.stack.length); ch.position.set(c.x, c.y, c.z); ch.position[k] = c[k] + dir * (len + cut) / 2; st.add(ch); s.chips.push({ o: ch, vy: 0, vx: k === 'x' ? dir * 1.4 : 0, vz: k === 'z' ? dir * 1.4 : 0, w: dir * 3, k }); A.sfx.chop(true); A.buzz(15); A.add(1);
      }
      c.o.position.set(c.x, c.y, c.z); s.stack.push(c); s.n++; if (s.stack.length > 26) s.stack[s.stack.length - 27].o.visible = false; goal(); A.bar(s.n / GOAL);
      if (s.n >= GOAL) { s.cur = null; const a = c.w * c.d / (W0 * W0); st.confetti(c.x, c.y + 1, c.z); A.win(a > .5 ? 3 : a > .2 ? 2 : 1, 1.3); } else next();
    },
    update(dt) {
      s.t += dt; st.update(dt); const c = s.cur;
      if (c) { c.ph += dt * V * (1 + s.n * .006); const A0 = 3.6, u = (c.ph % (A0 * 4)), v = u < A0 * 2 ? -A0 + u : A0 * 3 - u; c[c.ax] = s.stack[s.stack.length - 1][c.ax] * 0 + v; c.o.position[c.ax] = c[c.ax]; }
      const ty = s.dead ? Math.max(0, s.n * H * .5) : Math.max(0, (s.n - 1) * H); s.cy = lerp(s.cy, ty, Math.min(1, dt * 3.5)); const z = s.dead ? 1 + Math.min(2.2, s.n * .035) : 1; s.z = lerp(s.z || 1, z, Math.min(1, dt * 3));
      st.cam.set(5.6 * s.z, 5.8 * s.z + s.cy, 5.6 * s.z); st.look.set(0, .3 + s.cy, 0); st.sun.position.set(5, 10 + s.cy, 4); st.sun.target.position.set(0, s.cy, 0);
      for (let i = s.chips.length - 1; i >= 0; i--) { const h = s.chips[i]; h.vy -= 13 * dt; h.o.position.x += h.vx * dt; h.o.position.z += h.vz * dt; h.o.position.y += h.vy * dt; h.o.rotation[h.k === 'x' ? 'z' : 'x'] -= h.w * dt * (h.k === 'x' ? 1 : -1); if (h.o.position.y < s.cy - 14) { st.remove(h.o); s.chips.splice(i, 1); } }
    },
    render: () => st.render(), dispose: () => st.dispose(),
    bot(t, e = 1) { const c = s.cur; if (!c) return; const d = c[c.ax] - s.stack[s.stack.length - 1][c.ax]; if (s.aimN !== s.n) { s.aimN = s.n; s.err = (rnd(-1, 1) + rnd(-1, 1)) * .026 * V * e; } const k = d - s.err; const hit = s.ldn === s.n && Math.sign(k) !== Math.sign(s.ld); s.ld = k; s.ldn = s.n; if (hit) this.down(); },
  };
}
