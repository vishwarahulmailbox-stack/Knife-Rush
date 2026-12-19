// Nishana: a fairground shooting stall. Tap a target to shoot it.
import { THREE, Stage, M, tex, mesh, lathe, rnd, pick, TAU, wood } from './stage.js';

const ROWS = [-1.05, .2, 1.45, 2.7], HALF = 2.5, TIME = 40;
export function nishana(A) {
  const NEED = A.int(10, 31), FAST = A.mix(.62, 2), BOMB = A.level < 2 ? 0 : A.mix(.05, .27), MAG = A.level < 40 ? 6 : 5;
  const st = new Stage({ sky: '#5b2340', fog: null, hemi: ['#fff1dc', '#a8573f', 1.5], sun: [-3, 6, 9], sunI: 2.2, at: [0, 1, 0], box: 6, cam: [0, 1.35, 6.6], look: [0, 1.2, 0], hf: 33, floor: -2.2 });
  const board = tex(512, 512, wood(['#2c7f86', '#25737a', '#318991', '#276f78'], '10,40,50'), 2, 2);
  st.add(mesh(new THREE.PlaneGeometry(9, 12), new THREE.MeshStandardMaterial({ map: board, roughness: .8 }), 0, 1, -1.1, false));
  const shelfT = tex(512, 128, wood(['#e0a765'], '110,62,24'), 2, 1), shelfM = new THREE.MeshStandardMaterial({ map: shelfT, roughness: .6 });
  for (const y of ROWS) { st.add(mesh(new THREE.BoxGeometry(7, .16, 1.1), shelfM, 0, y - .08, -.2)); st.add(mesh(new THREE.BoxGeometry(7, .2, .06), M('#e63b2e', .5), 0, y - .1, .38)); for (let i = -6; i < 7; i++) st.add(mesh(new THREE.SphereGeometry(.055, 10, 8), M('#ffe9a8', .4, 0, { emissive: '#ffcf5a', emissiveIntensity: .9 }), i * .5, y - .1, .43, false)); }
  for (let i = -7; i < 8; i++) { const m = M(i % 2 ? '#e63b2e' : '#fff6e6', .7, 0, { side: THREE.DoubleSide }); const a = mesh(new THREE.BoxGeometry(.52, 1.3, .05), m, i * .52, 4.85, .75); a.rotation.x = -.55; const b = mesh(new THREE.CylinderGeometry(.26, .26, .05, 20, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), m, i * .52, 4.3, 1.1); st.add(a, b); }
  const counter = mesh(new THREE.BoxGeometry(8, 1.6, .8), new THREE.MeshStandardMaterial({ map: shelfT, roughness: .6 }), 0, -3.05, 1.6); st.add(counter);

  const glass = c => M(c, .12, .1, { transparent: true, opacity: .86 }), G = [glass('#2fae5c'), glass('#e08a1e'), glass('#3b8ee0')], steel = M('#cfd8de', .25, .85);
  const bp = [[0, 0], [.17, 0], [.19, .04], [.19, .42], [.16, .52], [.075, .62], [.07, .78], [.09, .79], [.09, .84], [0, .84]];
  const canT = ['#e63b2e', '#2b5fc4', '#e58a12'].map(c => tex(256, 128, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = '#fff6e6'; for (const x of [0, 128]) { g.beginPath(); g.ellipse(x + 64, 64, 44, 30, -.2, 0, TAU); g.fill(); g.fillStyle = c; g.font = '800 34px Baloo'; g.textAlign = 'center'; g.fillText('COLA', x + 64, 76); g.fillStyle = '#fff6e6'; } }));
  const kinds = {
    bottle: { pts: 10, r: .34, cy: .42, make() { const g = new THREE.Group(); g.add(lathe(bp, pick(G), 18)); const l = mesh(new THREE.CylinderGeometry(.196, .196, .2, 18, 1, true), M('#fff6e6', .6), 0, .26, 0); g.add(l); return g; }, hit: ['#7fe0a0', '#c9ffe0', '#f7d08a'], snd: 'glass' },
    can: { pts: 10, r: .32, cy: .27, make() { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(.2, .2, .48, 22, 1, true), new THREE.MeshStandardMaterial({ map: pick(canT), roughness: .3, metalness: .4 }), 0, .27, 0), mesh(new THREE.CylinderGeometry(.18, .2, .04, 22), steel, 0, .53, 0), mesh(new THREE.CylinderGeometry(.2, .18, .04, 22), steel, 0, .02, 0)); return g; }, snd: 'clay', knock: 1 },
    duck: { pts: 20, r: .38, cy: .36, make() { const g = new THREE.Group(), y = M('#ffc81f', .35), b = mesh(new THREE.SphereGeometry(.3, 20, 14), y, 0, .28, 0); b.scale.set(1.2, .85, .8); const t = mesh(new THREE.ConeGeometry(.14, .3, 12), y, -.36, .42, 0); t.rotation.z = .9; const w = mesh(new THREE.SphereGeometry(.17, 14, 10), M('#f2ab0c', .4), -.04, .3, .2); w.scale.set(1.2, .7, .4); const k = mesh(new THREE.ConeGeometry(.075, .2, 10), M('#f2661c', .4), .47, .6, 0); k.rotation.z = -Math.PI / 2; g.add(b, t, w, k, mesh(new THREE.SphereGeometry(.185, 18, 12), y, .24, .62, 0), mesh(new THREE.SphereGeometry(.032, 8, 6), M('#2b2430', .2), .31, .67, .155)); return g; }, hit: ['#ffc81f', '#fff0b0'], snd: 'pop' },
    star: { pts: 50, r: .34, cy: .42, make() { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + Math.PI / 2, r = i % 2 ? .16 : .36; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.Group(), m = mesh(new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .03 }), M('#ffc22e', .22, .7, { emissive: '#8a5200', emissiveIntensity: .5 }), 0, .42, -.05); g.add(m); g.userData.spin = m; return g; }, hit: ['#ffd95a', '#fff6c8'], snd: 'good' },
    bomb: { pts: -20, r: .34, cy: .3, make() { const g = new THREE.Group(); g.add(mesh(new THREE.SphereGeometry(.28, 22, 16), M('#2a2533', .3, .2), 0, .28, 0), mesh(new THREE.CylinderGeometry(.08, .1, .1, 12), M('#58505f', .4, .5), .08, .56, 0)); const f = mesh(new THREE.TorusGeometry(.11, .018, 6, 12, 2), M('#e8d3a8', .9), .16, .62, 0); g.add(f); const s = mesh(new THREE.IcosahedronGeometry(.06, 0), M('#ffb02e', .5, 0, { emissive: '#ff7a00', emissiveIntensity: 2 }), .1, .74, 0); g.add(s); g.userData.spin = s; for (const x of [-.09, .09]) g.add(mesh(new THREE.SphereGeometry(.055, 10, 8), M('#fff', .4), x, .33, .25)); return g; }, hit: ['#ff7a1f', '#ffd23e', '#3a3340'], snd: 'shoot' },
  };
  const s = { T: TIME, ammo: MAG, rel: 0, t: 0, combo: 0, obj: [], next: [0, .5, 1, 1.5], hits: 0, shots: 0 };
  const speed = r => (r % 2 ? -1 : 1) * (.62 + r * .17) * FAST;
  function spawn(r, x) {
    const p = Math.random(), k = p < .07 ? 'star' : p < .07 + BOMB ? 'bomb' : p < .52 ? 'duck' : p < .78 ? 'bottle' : 'can';
    const g = kinds[k].make(); g.position.set(x, ROWS[r], -.1); if (k === 'duck' && speed(r) < 0) g.rotation.y = Math.PI; st.add(g); s.obj.push({ k, r, g, x, kd: kinds[k] });
  }
  for (let r = 0; r < 4; r++) for (let x = -2; x < 2.6; x += rnd(1, 1.5)) spawn(r, x);
  const flashL = new THREE.PointLight('#ffd27a', 0, 9); flashL.position.set(0, 1, 3); st.add(flashL);
  const holes = []; const holeM = new THREE.MeshBasicMaterial({ color: '#12343a' });
  const goal = () => A.goal(`${Math.min(s.hits, NEED)} / ${NEED} hits`); goal(); A.pips(MAG, MAG, 'ammo');
  return {
    s, st, resize: () => st.resize(),
    down(x, y) {
      if (s.rel > 0 || s.T <= 0 || s.hits >= NEED) return; s.ammo--; s.shots++; A.pips(s.ammo, MAG, 'ammo'); A.sfx.shoot(); A.buzz(18); st.shake = .12; flashL.intensity = 26;
      let best = null, bd = 1; for (const o of s.obj) { if (o.dead) continue; const c = st.toScreen(o.g.position.x, o.g.position.y + o.kd.cy, 0), e = st.toScreen(o.g.position.x + o.kd.r, o.g.position.y, 0), d = Math.hypot(c[0] - x, c[1] - y) / (Math.abs(e[0] - c[0]) + 8); if (d < bd) { bd = d; best = o; } }
      if (best) {
        const o = best, k = o.kd; o.dead = true; const gx = o.g.position.x, gy = o.g.position.y + k.cy; if (k.hit) st.burst(k.hit, o.k === 'bomb' ? 40 : 22, gx, gy, .2, { power: o.k === 'bomb' ? 1.6 : 1 }); A.sfx[k.snd](o.k === 'duck' ? 5 : 4);
        if (k.knock) o.fall = { vx: rnd(-1.5, 1.5), vy: 3.6, t: 0 }; else st.remove(o.g);
        if (o.k === 'bomb') { s.combo = 0; s.T = Math.max(.1, s.T - 5); A.add(k.pts, x, y - 30, '−5 sec'); A.flash(); A.sfx.bad(); st.shake = .5; }
        else { s.hits += o.k === 'star' ? 2 : 1; goal(); s.combo++; const m = s.combo >= 10 ? 3 : s.combo >= 5 ? 2 : 1; A.add(k.pts * m, x, y - 30, '+' + k.pts * m, m > 1 || k.pts > 20); if (s.combo === 5 || s.combo === 10) A.pop(m + 'x points!', innerWidth / 2, innerHeight * .3, true); }
      } else { s.combo = 0; const p = st.onPlane(x, y, -1.08); const h = mesh(new THREE.CircleGeometry(.06, 12), holeM, p.x, p.y, -1.085, false); st.add(h); holes.push(h); if (holes.length > 18) st.remove(holes.shift()); st.burst('#e0a765', 5, p.x, p.y, -.9, { power: .5, size: .6 }); }
      if (s.ammo <= 0) s.rel = .85;
    },
    update(dt) {
      s.t += dt; s.T -= dt; flashL.intensity *= Math.pow(.0001, dt); st.update(dt);
      const sec = Math.max(0, Math.ceil(s.T)); A.bar(s.T / TIME, s.T < 10); if (sec <= 5 && sec !== s.ls && sec > 0) { s.ls = sec; A.sfx.tick(); }
      if (s.rel > 0) { s.rel -= dt; const n = Math.floor((1 - s.rel / .85) * MAG); if (s.rel <= 0) { s.ammo = MAG; A.note(''); A.sfx.flip(); } else A.note('Reloading'); A.pips(s.rel <= 0 ? MAG : n, MAG, 'ammo'); }
      A.note(s.rel > 0 ? 'Reloading' : s.combo >= 5 ? (s.combo >= 10 ? '3x points' : '2x points') : '');
      for (let i = s.obj.length - 1; i >= 0; i--) {
        const o = s.obj[i], v = speed(o.r);
        if (o.fall) { const f = o.fall; f.t += dt; f.vy -= 12 * dt; o.g.position.x += f.vx * dt; o.g.position.y += f.vy * dt; o.g.position.z += 2.2 * dt; o.g.rotation.x += 9 * dt; o.g.rotation.z += 7 * dt; if (f.t > 1.3) { st.remove(o.g); s.obj.splice(i, 1); } continue; }
        o.g.position.x += v * dt; if (o.k === 'duck') { o.g.position.y = ROWS[o.r] + Math.abs(Math.sin(s.t * 5 + o.x)) * .07; o.g.rotation.z = Math.sin(s.t * 5 + o.x) * .07; } if (o.g.userData.spin) o.g.userData.spin.rotation.y += dt * 3;
        if (o.dead || Math.abs(o.g.position.x) > HALF + .6) { st.remove(o.g); s.obj.splice(i, 1); }
      }
      for (let r = 0; r < 4; r++) { s.next[r] -= dt * Math.abs(speed(r)); if (s.next[r] <= 0) { s.next[r] = rnd(.95, 1.5); spawn(r, -Math.sign(speed(r)) * (HALF + .4)); } }
      if (s.hits >= NEED) { if (!s.done) { s.done = 1; st.confetti(0, 2, 1); A.win(s.T > TIME * .4 ? 3 : s.T > TIME * .18 ? 2 : 1); } } else if (s.T <= 0) A.lose("Time's up", `${NEED - s.hits} more hit${NEED - s.hits > 1 ? 's' : ''} needed`, .5);
    },
    render: () => st.render(), dispose: () => st.dispose(),
    bot(t, e = 1) { if (s.rel > 0 || (s.bt = (s.bt || 0) - 1 / 60) > 0) return; s.bt = rnd(.45, .8) * e; const o = pick(s.obj.filter(o => !o.dead && o.k !== 'bomb' && Math.abs(o.g.position.x) < 1.6)); if (o) { const p = st.toScreen(o.g.position.x, o.g.position.y + o.kd.cy, 0), off = Math.random() < .12 * e + FAST * .05 ? 60 : 0; this.down(p[0] + off, p[1] + off); } },
  };
}
