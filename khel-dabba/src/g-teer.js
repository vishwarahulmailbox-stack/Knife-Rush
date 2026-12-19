// Teer Kamaan: archery with wind, distance and moving targets.
import { THREE, Stage, M, tex, mesh, rnd, clamp, lerp, TAU, meadow } from './stage.js';

const ARROWS = 8;
const face = () => tex(512, 512, (g, w) => {
  const c = w / 2, cols = ['#fdfaf2', '#fdfaf2', '#34313d', '#34313d', '#3aa0dc', '#3aa0dc', '#e63b2e', '#e63b2e', '#ffc93c', '#ffc93c'];
  g.fillStyle = '#c99a5b'; g.fillRect(0, 0, w, w);
  cols.forEach((k, i) => { g.beginPath(); g.arc(c, c, c * (1 - i / 10), 0, TAU); g.fillStyle = k; g.fill(); g.lineWidth = 2.5; g.strokeStyle = i === 3 ? '#fff' : '#34313d'; g.stroke(); });
  g.beginPath(); g.arc(c, c, 7, 0, TAU); g.fillStyle = '#34313d'; g.fill();
});
export function arrowMesh() {
  const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(.018, .018, 1.1, 8).rotateX(Math.PI / 2), M('#f0d9a8', .5), 0, 0, .55));
  g.add(mesh(new THREE.ConeGeometry(.042, .14, 10).rotateX(-Math.PI / 2), M('#cfd8de', .25, .8), 0, 0, -.05));
  for (let i = 0; i < 3; i++) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(.1, .07); s.lineTo(.1, .26); s.lineTo(0, .22); const f = mesh(new THREE.ShapeGeometry(s), M(i ? '#e63b2e' : '#ffc233', .7, 0, { side: THREE.DoubleSide })); f.rotation.set(Math.PI / 2, 0, 0); const h = new THREE.Group(); h.add(f); h.position.z = .84; h.rotation.z = i * TAU / 3 + .5; g.add(h); }
  return g; // tip at z=0 pointing to -z
}
export function teer(A) {
  const k = A.mix(1.1, .84), R = 1.15 * k, FAR = A.mix(10, 21), AMP = A.level < 4 ? 0 : A.mix(.5, 1.9), SPD = A.mix(.7, 1.75), UPD = A.level < 35 ? 0 : A.mix(0, .45), GUST = A.level < 3 ? 0 : A.mix(1, 4.4), NEED = Math.round(ARROWS * A.mix(3.4, 6.2));
  const st = new Stage({ sky: '#bfe6f5', fog: [30, 95], hemi: ['#f3fbff', '#6f9a4c', 1.35], sun: [-5, 12, 7], at: [0, 0, -14], box: 11, cam: [0, 1.75, 3.2], look: [0, 1.55, -12], hf: 27, floor: .03 });
  const land = meadow(st);
  for (let i = 0; i < 9; i++) for (const x of [-1, 1]) st.add(mesh(new THREE.CylinderGeometry(.05, .05, .7, 8), M(i % 2 ? '#e63b2e' : '#fff6e6'), x * 3.1, .35, -2 - i * 2.6));
  const tg = new THREE.Group(), w = M('#9a6236', .8);
  const disc = mesh(new THREE.CylinderGeometry(1.15, 1.15, .3, 48).rotateX(Math.PI / 2), [M('#c99a5b', .95), new THREE.MeshStandardMaterial({ map: face(), roughness: .85 }), M('#c99a5b')], 0, 0, -.15); disc.scale.set(k, k, 1); tg.add(disc);
  for (const [x, rz] of [[-.75, .16], [.75, -.16]]) { const l = mesh(new THREE.BoxGeometry(.13, 3.1, .13), w, x * 1.1, -.35, -.36); l.rotation.z = rz * -1 * -1; tg.add(l); }
  const back = mesh(new THREE.BoxGeometry(.13, 2.3, .13), w, 0, -.9, -.9); back.rotation.x = .42; tg.add(back);
  const pole = mesh(new THREE.CylinderGeometry(.025, .025, .8, 6), w, 0, 1.45, -.2); tg.add(pole);
  const flag = new THREE.Group(); const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.lineTo(.6, -.14); fs.lineTo(0, -.3); flag.add(mesh(new THREE.ShapeGeometry(fs), M('#e63b2e', .7, 0, { side: THREE.DoubleSide }))); flag.position.set(0, 1.84, -.2); tg.add(flag);
  tg.position.set(0, 1.85, -FAR); st.add(tg);
  // Bow
  const bow = new THREE.Group(), tilt = new THREE.Group(); bow.add(tilt); tilt.rotation.z = -.72; bow.position.set(.02, 1.06, 1.25); st.add(bow);
  const limb = s => new THREE.CatmullRomCurve3([[0, 0, 0], [0, s * .16, -.015], [0, s * .34, .05], [0, s * .46, .15], [0, s * .52, .13]].map(p => new THREE.Vector3(...p)));
  for (const s of [-1, 1]) { tilt.add(mesh(new THREE.TubeGeometry(limb(s), 20, .019, 8), M('#8c3f24', .35))); for (const y of [.2, .24, .42]) tilt.add(mesh(new THREE.TorusGeometry(.021, .007, 6, 14).rotateX(Math.PI / 2), M('#ffc233', .4), 0, s * y, y > .3 ? .115 : .005)); }
  tilt.add(mesh(new THREE.CapsuleGeometry(.028, .16, 4, 12), M('#3a1d33', .7)));
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(9, 3)); const string = new THREE.Line(sg, new THREE.LineBasicMaterial({ color: '#fff6e6' })); string.frustumCulled = false; tilt.add(string);
  const nock = arrowMesh(); nock.scale.setScalar(.62); bow.add(nock);

  const s = { n: 0, pull: 0, drag: false, cx: innerWidth / 2, cy: innerHeight * .47, t: 0, hold: 0, wind: 0, fly: null, stuck: [], D: FAR, amp: AMP, spd: SPD, sum: 0, streak: 0, wait: 0 };
  const left = () => ARROWS - s.n, goal = () => A.goal(`${s.sum} / ${NEED} points`);
  function setup() {
    s.wind = Math.round(rnd(0, GUST)) * (Math.random() < .5 ? -1 : 1);
    goal(); A.pips(left(), ARROWS, 'arrow');
    A.note(s.wind ? `<svg viewBox="0 0 24 24"><path d="${s.wind > 0 ? 'M3 12h17M14 6l6 6-6 6' : 'M21 12H4M10 6l-6 6 6 6'}"/></svg>Wind ${Math.abs(s.wind)}` : '');
  }
  setup();
  const aimPoint = () => st.onPlane(s.cx, s.cy, tg.position.z);
  function shoot() {
    const a = aimPoint(), to = a.clone(); to.x += s.wind * .16 * (s.D / 12);
    const m = arrowMesh(); st.add(m); s.fly = { m, t: 0, T: .34 + s.D * .012, from: bow.position.clone().add(new THREE.Vector3(0, 0, -.4)), a, to }; s.n++; s.pull = 0; A.sfx.bow(); A.buzz(25); A.pips(left(), ARROWS, 'arrow');
  }
  function land2() {
    const f = s.fly; s.fly = null; const dx = f.to.x - tg.position.x, dy = f.to.y - tg.position.y, d = Math.hypot(dx, dy);
    if (d < R) {
      const pts = 10 - Math.floor(d / R * 10); st.remove(f.m); tg.add(f.m); f.m.position.set(dx, dy, .02 - .12); f.m.rotation.set(rnd(-.05, .05), rnd(-.05, .05), 0); s.stuck.push(f.m);
      const p = st.toScreen(tg.position.x, tg.position.y + R + .9, tg.position.z); A.sfx.thud(); A.buzz(35);
      s.sum += pts; goal(); if (pts >= 9) { s.streak++; A.add(pts, p[0], p[1], pts === 10 ? 'Bullseye! +10' : '+9', true); st.confetti(f.to.x, f.to.y, tg.position.z + .3, pts === 10 ? 55 : 20); A.sfx.good(s.streak * 2); } else { s.streak = 0; A.add(pts, p[0], p[1]); }
      st.burst('#e8c88c', 10, f.to.x, f.to.y, tg.position.z + .1, { power: .5 }); s.sh = .18;
    } else { s.streak = 0; const p = st.toScreen(f.to.x, f.to.y, tg.position.z); A.pop('Miss', p[0], p[1]); A.sfx.bad(); f.m.userData.miss = 1; s.missed = { m: f.m, t: 0 }; }
    s.wait = .75;
  }
  return {
    s, st, tg, resize: () => st.resize(),
    down(x, y) { if (s.fly || s.wait > 0 || s.n >= ARROWS) return; s.drag = true; s.px = x; s.py = y; s.hold = 0; },
    move(x, y) { if (!s.drag) return; s.cx = clamp(s.cx + (x - s.px) * .75, 20, innerWidth - 20); s.cy = clamp(s.cy + (y - s.py) * .75, innerHeight * .2, innerHeight * .75); s.px = x; s.py = y; },
    up(x, y, cancel) { if (!s.drag) return; s.drag = false; if (s.pull > .45 && !cancel) shoot(); },
    update(dt) {
      s.t += dt; st.update(dt); for (const c of land.userData.clouds) { c.position.x += dt * .5; if (c.position.x > 40) c.position.x = -40; }
      s.pull = s.drag ? Math.min(1, s.pull + dt * 2.4) : Math.max(0, s.pull - dt * 8);
      if (s.drag) { s.hold += dt; const k = Math.min(1, .25 + s.hold * .22) * 15; s.cx += Math.cos(s.t * 2.1) * k * dt; s.cy += Math.sin(s.t * 3.1) * k * dt; }
      tg.position.z = lerp(tg.position.z, -s.D, Math.min(1, dt * 4)); const tx = Math.sin(s.t * s.spd) * s.amp; tg.position.x = tx; tg.position.y = 1.85 + Math.sin(s.t * s.spd * 1.7) * UPD;
      s.sh = Math.max(0, (s.sh || 0) - dt); tg.rotation.x = -s.sh * .3 * Math.sin(s.sh * 60);
      flag.rotation.y = s.wind < 0 ? Math.PI : 0; flag.rotation.z = (s.wind ? -(1 - Math.min(1, Math.abs(s.wind) / 4)) : -1.3) + Math.sin(s.t * 9) * .08; flag.scale.y = 1 + Math.sin(s.t * 11) * .08;
      // bow follows the aim
      const a = aimPoint(), dir = a.clone().sub(bow.position); bow.rotation.set(Math.atan2(dir.y, Math.hypot(dir.x, dir.z)), Math.atan2(-dir.x, -dir.z), 0, 'YXZ');
      const back2 = .13 + s.pull * .33, pa = sg.attributes.position; pa.setXYZ(0, 0, .52, .13); pa.setXYZ(1, 0, 0, back2); pa.setXYZ(2, 0, -.52, .13); pa.needsUpdate = true;
      nock.visible = !s.fly && s.n < ARROWS && s.wait < .3; nock.position.z = back2 - .66;
      A.cross(s.cx, s.cy, !s.fly && s.n < ARROWS && s.wait <= 0);
      if (s.fly) {
        const f = s.fly; f.t += dt; const k = Math.min(1, f.t / f.T), p = v => [lerp(f.from.x, f.a.x, v) + (f.to.x - f.a.x) * v * v, lerp(f.from.y, f.to.y, v) + Math.sin(v * Math.PI) * .55, lerp(f.from.z, tg.position.z, v)];
        f.m.position.set(...p(k)); const q = p(Math.min(1.02, k + .02)); f.m.lookAt(2 * f.m.position.x - q[0], 2 * f.m.position.y - q[1], 2 * f.m.position.z - q[2]); if (k >= 1) land2();
      }
      if (s.missed) { const m = s.missed; m.t += dt; m.m.position.z -= 26 * dt; m.m.position.y -= (2 + m.t * 9) * dt; if (m.t > .8) { st.remove(m.m); s.missed = null; } }
      if (s.wait > 0 && (s.wait -= dt) <= 0) {
        if (s.sum + left() * 10 < NEED || (s.n >= ARROWS && s.sum < NEED)) return A.lose('Not enough points', `You needed ${NEED}, got ${s.sum}`, .3);
        if (s.n >= ARROWS) { const top = (s.sum - NEED) / (ARROWS * 10 - NEED); return A.win(top > .5 ? 3 : top > .22 ? 2 : 1, .3); } setup();
      }
    },
    render: () => st.render(), dispose: () => st.dispose(),
    bot(t, e = 1) { e *= .3; if (s.fly || s.wait > 0) return; if (!s.drag) { this.down(0, 0); return; } const fT = .34 + s.D * .012, ax = Math.sin((s.t + fT) * s.spd) * s.amp - s.wind * .16 * (s.D / 12); const p = st.toScreen(ax + rnd(-e, e) * (.5 + AMP * SPD * .35), 1.85 + Math.sin((s.t + fT) * s.spd * 1.7) * UPD + rnd(-e, e), tg.position.z); s.cx = p[0]; s.cy = p[1]; if (s.pull >= 1) this.up(); },
  };
}
