// Gulel: pull the slingshot and break every matka.
import { THREE, Stage, M, tex, mesh, lathe, rnd, clamp, TAU, wood, meadow } from './stage.js';

const PR = .4, G = 13, V0 = 17.5, TZ = -7, TOP = 1.0, GAP = .86;
const row = (n, y, x0 = 0) => Array.from({ length: n }, (_, i) => [x0 + (i - (n - 1) / 2), y]);
// Builds the stack for a level: wider, taller and with tougher pots as d grows.
function layout(l, d, r) {
  const b = l < 4 ? 2 : l < 12 ? 3 : Math.min(4, 2 + Math.round(d * 2 + r())), h = l < 3 ? 1 : Math.min(b, 2 + Math.round(d * 1.6)), kind = l < 4 ? 0 : Math.floor(r() * 4);
  if (kind === 1) return Array.from({ length: Math.min(3, b) }, (_, i, n = Math.min(3, b)) => Array.from({ length: h }, (_, y) => [(i - (n - 1) / 2) * 1.75, y])).flat();
  if (kind === 2) return Array.from({ length: b }, (_, i) => Array.from({ length: i % 2 ? h : Math.max(1, h - 1) }, (_, y) => [i - (b - 1) / 2, y])).flat();
  if (kind === 3) return [...row(b, 0), ...Array.from({ length: h }, (_, y) => [-(b - 1) / 2, y + 1]).slice(0, h - 1), ...Array.from({ length: h }, (_, y) => [(b - 1) / 2, y + 1]).slice(0, h - 1)];
  return Array.from({ length: h }, (_, y) => row(b - y, y)).flat();
}
export function gulel(A) {
  const r0 = A.rng, MOVE = A.level < 12 ? 0 : A.mix(.2, 1.2), FREQ = A.mix(.8, 2.3), DOTS = A.int(17, 5), STEEL = A.level < 25 ? 0 : A.d < .65 ? 1 : 2;
  const st = new Stage({ sky: '#ffd7a1', fog: [26, 90], hemi: ['#fff3dd', '#8a7a45', 1.3], sun: [-6, 10, 7], at: [0, 1, -5], box: 8, cam: [0, 2.35, 4.6], look: [0, 1.75, -7], hf: 28, gravity: 13, floor: .03 });
  meadow(st, { grass: ['#c9b458', '#bfa94e'] });
  const deck = new THREE.Group(); st.add(deck);
  const top = mesh(new THREE.BoxGeometry(4.3, .16, 1.1), new THREE.MeshStandardMaterial({ map: tex(512, 256, wood(), 1, 1), roughness: .6 }), 0, TOP - .08, TZ); deck.add(top);
  const cloth = tex(256, 64, (g, w, h) => { g.fillStyle = '#e63b2e'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffc233'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 32, h); g.lineTo(i * 32 + 16, h - 26); g.lineTo(i * 32 + 32, h); g.fill(); } g.fillRect(0, 6, w, 6); }, 2, 1);
  deck.add(mesh(new THREE.BoxGeometry(4.32, .5, .03), new THREE.MeshStandardMaterial({ map: cloth, roughness: .9 }), 0, TOP - .33, TZ + .56));
  for (const x of [-1.9, 1.9]) for (const z of [-.4, .4]) deck.add(mesh(new THREE.CylinderGeometry(.09, .07, TOP, 10), M('#8a5a36', .7), x, TOP / 2 - .08, TZ + z));

  const matT = c => tex(256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = '#fff1d6'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(i * 16 + 8, 118, 4.5, 0, TAU); g.fill(); g.beginPath(); g.moveTo(i * 16, 160); g.lineTo(i * 16 + 8, 144); g.lineTo(i * 16 + 16, 160); g.fill(); } g.fillRect(0, 100, w, 5); g.fillRect(0, 166, w, 5); });
  const clay = new THREE.MeshStandardMaterial({ map: matT('#c4562c'), roughness: .75, side: THREE.DoubleSide }), gold = new THREE.MeshStandardMaterial({ map: matT('#eeb02c'), roughness: .3, metalness: .5, side: THREE.DoubleSide });
  const pts = [[0, -.4], [.16, -.395], [.3, -.3], [.4, -.1], [.4, .06], [.31, .23], [.2, .3], [.2, .35], [.27, .4], [.24, .4], [.16, .34]];
  const steelM = M('#b9c6cf', .25, .85, { side: THREE.DoubleSide });
  // slingshot
  const fork = new THREE.Group(), wd = M('#7a4424', .6); fork.position.set(0, 1.02, 2.1); st.add(fork);
  const tube = p => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a => new THREE.Vector3(...a))), 20, .05, 10);
  fork.add(mesh(tube([[0, -1, 0], [0, -.35, 0], [0, -.15, 0]]), wd), mesh(tube([[0, -.22, 0], [-.1, -.1, 0], [-.27, .05, 0], [-.3, .34, 0]]), wd), mesh(tube([[0, -.22, 0], [.1, -.1, 0], [.27, .05, 0], [.3, .34, 0]]), wd));
  for (const x of [-.3, .3]) fork.add(mesh(new THREE.CylinderGeometry(.058, .058, .1, 12), M('#e63b2e', .6), x, .28, 0));
  const bands = [-1, 1].map(() => { const b = mesh(new THREE.CylinderGeometry(.017, .017, 1, 8), M('#d8402f', .6)); fork.add(b); return b; });
  const pouch = mesh(new THREE.SphereGeometry(.085, 14, 10), M('#57341f', .8)); pouch.scale.set(1.3, .9, .5); fork.add(pouch);
  const stoneG = new THREE.IcosahedronGeometry(.1, 1), stoneM = M('#83868f', .85, 0, { flatShading: true }), load = mesh(stoneG, stoneM); fork.add(load);
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(.055, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff6e6', fog: false }), 17); dots.frustumCulled = false; st.add(dots);

  const s = { lv: 0, pots: [], stones: [], left: 0, aim: null, t: 0, wait: 0, chain: 0, mv: 0 }, O = new THREE.Vector3(0, 1.32, 2.0), m4 = new THREE.Matrix4();
  const goal = () => A.goal(`${s.pots.filter(p => !p.dead).length} left`);
  function level() {
    const P = layout(A.level, A.d, r0), base = P.filter(p => p[1] === 0).length, steels = new Set(); while (steels.size < Math.min(STEEL, base - 1)) steels.add(Math.floor(r0() * base) * 1);
    s.mv = MOVE; s.left = base + steels.size + (A.level < 7 ? 3 : A.d < .42 ? 2 : 1); let gi = Math.floor(r0() * P.length), bi = 0;
    s.pots = P.map(([x, y], i) => { const hard = y === 0 && steels.has(bi++), g = lathe(pts, hard ? steelM : i === gi ? gold : clay, 26); g.position.set(x * GAP, TOP + PR + y * .78 + 2.5 + y * .5, TZ); deck.add(g); return { g, x: x * GAP, row: y, y: TOP + PR + y * .78, gold: i === gi && !hard, hp: hard ? 2 : 1, vy: 0 }; });
    for (const p of s.pots) p.sup = s.pots.filter(q => q.row === p.row - 1 && Math.abs(q.x - p.x) < GAP * .7);
    goal(); A.pips(s.left, s.left, 'dot'); s.max = s.left;
  }
  level();
  const vel = () => { const { dx, dy } = s.aim, yaw = clamp(-dx * .0032, -.5, .5), pit = clamp(dy * .0034 - .05, -.05, .8); return new THREE.Vector3(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit)).multiplyScalar(V0); };
  function smash(p, hit) { if (hit && --p.hp > 0) { A.sfx.clang(); A.buzz(15); st.burst('#e8f0f5', 8, p.g.position.x + deck.position.x, p.g.position.y, TZ + .4); p.g.scale.set(1.06, .84, 1.06); p.cool = .25; A.pop('One more hit', ...st.toScreen(p.g.position.x + deck.position.x, p.g.position.y + .5, TZ)); return; } p.dead = true; goal(); s.chain++; const x = p.g.position.x + deck.position.x, y = p.g.position.y; deck.remove(p.g); st.burst(p.gold ? ['#eeb02c', '#ffe08a'] : ['#c4562c', '#e07a48', '#8f3a1b'], 20, x, y, TZ, { power: .9, size: 1.5 }); st.burst('#fffdf5', 8, x, y, TZ, { power: .7 }); A.sfx.clay(); A.buzz(22); const n = (p.gold ? 30 : 10) + (s.chain - 1) * 5, q = st.toScreen(x, y, TZ); A.add(n, q[0], q[1], '+' + n, p.gold || s.chain > 2); }
  const up = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), d = new THREE.Vector3();
  return {
    s, st, resize: () => st.resize(),
    down(x, y) { if (s.left > 0 && !s.wait) s.aim = { x, y, dx: 0, dy: 0 }; },
    move(x, y) { if (s.aim) { s.aim.dx = clamp(x - s.aim.x, -160, 160); s.aim.dy = clamp(y - s.aim.y, -20, 240); } },
    up(x, y, cancel) { if (!s.aim) return; if (!cancel && s.aim.dy > 18) { const v = vel(), m = mesh(stoneG, stoneM); m.position.copy(O); st.add(m); s.stones.push({ m, v, t: 0 }); s.left--; s.chain = 0; A.pips(s.left, s.max, 'dot'); A.sfx.bow(); A.buzz(20); } s.aim = null; },
    update(dt) {
      s.t += dt; st.update(dt); deck.position.x = s.mv ? Math.sin(s.t * FREQ) * .7 * s.mv : 0;
      // bands and pouch
      const px = s.aim ? s.aim.dx * .0016 : 0, py = s.aim ? -Math.max(0, s.aim.dy) * .0022 : 0, pz = s.aim ? Math.max(0, s.aim.dy) * .0028 : .02; pouch.position.set(px, .3 + py, pz); load.position.copy(pouch.position).add(a.set(0, .03, .03)); load.visible = s.left > 0;
      bands.forEach((b, i) => { a.set(i ? .3 : -.3, .3, 0); d.copy(pouch.position).sub(a); const l = d.length(); b.scale.set(1, l, 1); b.position.copy(a).addScaledVector(d, .5); b.quaternion.setFromUnitVectors(up, d.normalize()); });
      dots.visible = !!s.aim && s.aim.dy > 18; if (dots.visible) { const v = vel(); for (let i = 0; i < 17; i++) { const t = (i + 1) * .029, k = i < DOTS ? 1.1 - i * .04 : 0; m4.makeScale(k, k, k); m4.setPosition(O.x + v.x * t, O.y + v.y * t - G / 2 * t * t, O.z + v.z * t); dots.setMatrixAt(i, m4); } dots.instanceMatrix.needsUpdate = true; }
      for (let i = s.stones.length - 1; i >= 0; i--) {
        const o = s.stones[i]; o.t += dt;
        for (let k = 0; k < 4; k++) {
          o.v.y -= G * dt / 4; o.m.position.addScaledVector(o.v, dt / 4);
          for (const p of s.pots) if (!p.dead && !(p.cool > 0) && a.copy(p.g.position).setX(p.g.position.x + deck.position.x).distanceTo(o.m.position) < PR + .12) { smash(p, true); o.v.multiplyScalar(.62); o.v.x += rnd(-1, 1); }
          if (o.m.position.y < TOP + .1 && Math.abs(o.m.position.z - TZ) < .55 && Math.abs(o.m.position.x - deck.position.x) < 2.1 && o.m.position.y > TOP - .3 && o.v.y < 0) { o.v.y *= -.35; o.m.position.y = TOP + .1; o.v.x *= .7; o.v.z *= .7; }
        }
        o.m.rotation.x -= dt * 14; if (o.m.position.y < .08 || o.m.position.z < -30 || o.t > 2.4) { if (o.m.position.y < .2) st.burst('#c9b458', 6, o.m.position.x, .1, o.m.position.z, { power: .5 }); st.remove(o.m); s.stones.splice(i, 1); }
      }
      for (const p of s.pots) {
        if (p.dead) continue; if (p.cool > 0) p.cool -= dt;
        if (!p.fall && p.sup.some(q => q.dead || q.fall)) { p.fall = true; p.vx = p.sup.filter(q => !q.dead && !q.fall).reduce((v, q) => v + (p.x - q.x) * 2, 0); p.wr = rnd(-4, 4); }
        if (p.fall) { p.vy -= 13 * dt; p.g.position.y += p.vy * dt; p.g.position.x += p.vx * dt; p.g.rotation.z += p.wr * dt; if (p.g.position.y < TOP + PR * .9 && (Math.abs(p.g.position.x) < 2.2 ? true : p.g.position.y < PR)) smash(p); }
        else if (p.g.position.y > p.y) { p.vy -= 16 * dt; p.g.position.y = Math.max(p.y, p.g.position.y + p.vy * dt); if (p.g.position.y === p.y) p.vy = 0; }
      }
      if (s.wait) return;
      if (s.pots.every(p => p.dead)) { const b = s.left * 20 + 20; A.add(b, innerWidth / 2, innerHeight * .3, 'Clear! +' + b, true); st.confetti(0, 2.6, TZ + 1); s.wait = 1; s.aim = null; A.win(1 + Math.min(2, s.left)); }
      else if (s.left <= 0 && !s.stones.length && !s.pots.some(p => p.fall && !p.dead)) A.lose('Out of stones', 'Hit the bottom pots, the top ones fall too');
    },
    render: () => st.render(), dispose: () => st.dispose(),
    bot(t, e = 1) {
      if (s.wait || s.left <= 0 || s.stones.length || s.pots.some(p => p.fall && !p.dead) || (s.bt = (s.bt || 0) + 1) < 40) return; s.bt = 0;
      const al = s.pots.filter(p => !p.dead); if (!al.length) return; const low = Math.min(...al.map(p => p.row)), c = al.filter(p => p.row === low).sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0];
      const T = .56, tx = c.x + Math.sin((s.t + T) * FREQ) * .7 * s.mv, yaw = Math.atan2(tx, 9); let best = 0, bd = 9; for (let p = -.05; p < .6; p += .004) { const t = 9 / Math.cos(yaw) / (V0 * Math.cos(p)), y = O.y + V0 * Math.sin(p) * t - G / 2 * t * t, e = Math.abs(y - c.y); if (e < bd) { bd = e; best = p; } }
      this.down(200, 400); s.aim.dx = -yaw / .0032 + rnd(-9, 9) * e; s.aim.dy = (best + .05) / .0034 + rnd(-6, 6) * e; if (this.hold) return; this.up(0, 0);
    },
  };
}
