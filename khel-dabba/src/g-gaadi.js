// Gaadi Race: a short road race through traffic. Finish in the top three to pass.
import { THREE, Stage, M, tex, mesh, rnd, lerp, clamp, pick, TAU } from './stage.js';
import { engine } from './audio.js';

const LW = 2.35, HALF = LW * 1.5 + .25, LANES = [-LW, 0, LW];
const THEMES = [
  { sky: '#bfe6f5', ground: ['#8cc653', '#7fba48'], hemi: ['#f3fbff', '#6f9a4c', 1.35], sun: 2.4, leaf: ['#3f9a4a', '#57b04f'], hill: '#86bf6a' },
  { sky: '#ffcf99', ground: ['#e0b169', '#d6a55c'], hemi: ['#fff0d8', '#b08045', 1.3], sun: 2.4, leaf: ['#7d9a3f', '#95a94a'], hill: '#d69a5e' },
  { sky: '#f3a5a0', ground: ['#8fa458', '#84994e'], hemi: ['#ffe3dc', '#8a6a60', 1.25], sun: 2.0, leaf: ['#4d8a52', '#6b9c50'], hill: '#a97f86' },
  { sky: '#1f2a52', ground: ['#2f5a4a', '#295143'], hemi: ['#9fb4ff', '#2c3a50', 1.5], sun: 1.1, leaf: ['#2c6a50', '#35785a'], hill: '#2b3d63', night: true },
];
// Bends the far road sideways and down, so a straight track looks like a winding one.
const bend = { value: new THREE.Vector2() };
const bent = m => { if (m.userData.bent) return m; m.userData.bent = 1; m.onBeforeCompile = sh => { sh.uniforms.uBend = bend; sh.vertexShader = 'uniform vec2 uBend;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.xy += uBend * mvPosition.z * mvPosition.z; gl_Position = projectionMatrix * mvPosition;'); }; m.customProgramCacheKey = () => 'bend'; return m; };
const bendAll = o => { o.traverse(c => { if (c.material) { [].concat(c.material).forEach(bent); c.frustumCulled = false; } }); return o; };

const tyre = M('#23202b', .85), hub = M('#d5dde2', .3, .7), glass = M('#26324a', .12, .4), red = M('#ff3b30', .4, 0, { emissive: '#ff2a1a', emissiveIntensity: .9 }), lamp = M('#fff4cf', .3, 0, { emissive: '#ffe9a0', emissiveIntensity: .8 }), dark = M('#2b2834', .6), chrome = M('#e2e9ed', .22, .8);
const paint = {}; const P = c => paint[c] || (paint[c] = M(c, .25, .15));
const slab = (pts, w, bev = .07) => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => s[i ? 'lineTo' : 'moveTo'](-z, y)); const g = new THREE.ExtrudeGeometry(s, { depth: w - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3 }); g.translate(0, 0, -w / 2 + bev); g.rotateY(-Math.PI / 2); return g; };
const wheelG = new THREE.CylinderGeometry(.27, .27, .2, 18).rotateZ(Math.PI / 2), hubG = new THREE.CylinderGeometry(.15, .15, .22, 12).rotateZ(Math.PI / 2), tailG = new THREE.BoxGeometry(.28, .12, .05);
function wheels(g, x, zs, front) { g.userData.w = g.userData.w || []; for (const z of zs) for (const sx of front ? [0] : [-x, x]) { const w = new THREE.Group(); w.add(mesh(wheelG, tyre), mesh(hubG, hub)); w.position.set(sx, .27, z); g.add(w); g.userData.w.push(w); } }
// Cars face -z, so z grows towards the back.
const G = { body: slab([[-1.25, .24], [-1.28, .46], [-.6, .62], [1.1, .66], [1.22, .56], [1.2, .24]], 1.22), cab: slab([[-.55, .62], [-.12, 1.0], [.62, 1.0], [1.0, .64]], 1.0, .06), roof: slab([[-.1, .98], [-.06, 1.06], [.56, 1.06], [.6, .98]], .92, .03), hb: slab([[-1.0, .24], [-1.03, .56], [-.55, .7], [.98, .74], [1.02, .24]], 1.16), hc: slab([[-.6, .7], [-.25, 1.14], [.82, 1.14], [.96, .72]], 1.0, .06), hr: slab([[-.22, 1.12], [-.18, 1.2], [.78, 1.2], [.82, 1.12]], .94, .03) };
export function raceCar(c, stripe = '#fff6e6') {
  const g = new THREE.Group(); g.add(mesh(G.body, P(c)), mesh(G.cab, glass), mesh(G.roof, P(c)));
  g.add(mesh(new THREE.BoxGeometry(.26, .02, .74), P(stripe), 0, 1.095, .26), mesh(new THREE.BoxGeometry(1.2, .05, .28), P(c), 0, 1.0, 1.2), mesh(new THREE.BoxGeometry(.07, .34, .16), dark, -.42, .84, 1.17), mesh(new THREE.BoxGeometry(.07, .34, .16), dark, .42, .84, 1.17), mesh(new THREE.BoxGeometry(1.02, .13, .06), dark, 0, .32, 1.27));
  for (const x of [-.42, .42]) g.add(mesh(tailG, red, x, .54, 1.28), mesh(tailG, lamp, x, .46, -1.33), mesh(new THREE.CylinderGeometry(.05, .05, .1, 10).rotateX(Math.PI / 2), chrome, x * .4, .32, 1.31)); wheels(g, .58, [-.78, .78]); return g;
}
const hatch = c => { const g = new THREE.Group(); g.add(mesh(G.hb, P(c)), mesh(G.hc, glass), mesh(G.hr, P(c)), mesh(new THREE.BoxGeometry(1.06, .12, .06), chrome, 0, .34, 1.07), mesh(new THREE.BoxGeometry(.4, .14, .03), P('#fff6e6'), 0, .5, 1.09)); for (const x of [-.44, .44]) g.add(mesh(tailG, red, x, .6, 1.08)); wheels(g, .54, [-.64, .66]); g.userData.hl = 1.1; return g; };
const auto = () => { const g = new THREE.Group(), y = P('#ffc21f'), gr = P('#1f8a46'); g.add(mesh(slab([[-.95, .24], [-.98, .5], [-.7, .72], [.85, .72], [.88, .24]], 1.04), gr), mesh(slab([[-.72, .7], [-.5, 1.32], [.78, 1.32], [.86, .7]], .98, .05), glass), mesh(slab([[-.62, 1.26], [-.5, 1.44], [.78, 1.44], [.88, 1.26]], 1.06, .05), y), mesh(new THREE.BoxGeometry(1.0, .5, .06), y, 0, .92, .9), mesh(new THREE.BoxGeometry(.46, .22, .03), glass, 0, 1.0, .94)); for (const x of [-.4, .4]) g.add(mesh(tailG, red, x, .58, .95)); wheels(g, .48, [.55]); wheels(g, 0, [-.75], true); g.userData.hl = 1; return g; };
let truckT;
const truck = () => { const g = new THREE.Group(); truckT = truckT || [0, 1].map(k => tex(256, 256, (c, w) => { c.fillStyle = k ? '#e86a1c' : '#1f6fb5'; c.fillRect(0, 0, w, w); c.strokeStyle = '#ffd23e'; c.lineWidth = 12; c.strokeRect(12, 12, w - 24, w - 24); c.fillStyle = '#fff6e6'; c.font = '800 40px Baloo'; c.textAlign = 'center'; c.fillText('HORN OK', 128, 78); c.fillText('PLEASE', 128, 226); for (let i = 0; i < 8; i++) { c.save(); c.translate(128, 138); c.rotate(i * TAU / 8); c.fillStyle = i % 2 ? '#ffd23e' : '#e63b2e'; c.beginPath(); c.ellipse(0, -28, 10, 22, 0, 0, TAU); c.fill(); c.restore(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(128, 138, 11, 0, TAU); c.fill(); })); const k = Math.random() < .5 ? 1 : 0, side = P(k ? '#e86a1c' : '#1f6fb5'), back = new THREE.MeshStandardMaterial({ map: truckT[k], roughness: .6 });
  g.add(mesh(new THREE.BoxGeometry(1.5, 1.5, 2.7), [side, side, P('#fff6e6'), side, back, side], 0, 1.25, .55), mesh(slab([[-1.75, .3], [-1.78, 1.1], [-1.5, 1.75], [-.85, 1.75], [-.85, .3]], 1.42), P(k ? '#1f8a46' : '#e63b2e')), mesh(new THREE.BoxGeometry(1.5, .16, .1), chrome, 0, .4, 1.92)); for (const x of [-.6, .6]) g.add(mesh(tailG, red, x, .56, 1.94)); wheels(g, .66, [-1.2, .7, 1.35]); g.userData.hl = 1.9; g.userData.hw = .78; return g; };
const barrier = () => { const g = new THREE.Group(), t = tex(128, 32, c => { c.fillStyle = '#fff6e6'; c.fillRect(0, 0, 128, 32); c.fillStyle = '#e63b2e'; for (let i = -1; i < 5; i++) { c.beginPath(); c.moveTo(i * 32, 32); c.lineTo(i * 32 + 16, 32); c.lineTo(i * 32 + 32, 0); c.lineTo(i * 32 + 16, 0); c.fill(); } }); for (const y of [.5, .85]) g.add(mesh(new THREE.BoxGeometry(1.8, .24, .1), new THREE.MeshStandardMaterial({ map: t, roughness: .5 }), 0, y, 0)); for (const x of [-.7, .7]) g.add(mesh(new THREE.BoxGeometry(.1, 1, .4), dark, x, .5, 0), mesh(new THREE.SphereGeometry(.1, 10, 8), lamp, x, 1.08, 0)); g.userData.hl = .2; g.userData.hw = .85; return g; };
const bolt = () => { const s = new THREE.Shape(); [[.1, .55], [-.32, -.08], [-.04, -.08], [-.14, -.55], [.32, .1], [.04, .1], [.22, .55]].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); const g = new THREE.Group(), m = mesh(new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: true, bevelSize: .03, bevelThickness: .03 }), M('#ffc81f', .25, .3, { emissive: '#ff9a00', emissiveIntensity: .6 }), 0, .95, -.07); g.add(m); g.userData.spin = m; return g; };

export function gaadi(A) {
  const th = THEMES[Math.floor((A.level - 1) / 10) % 4], r0 = A.rng;
  const VMAX = A.mix(25, 41), LEN = A.mix(650, 2000), NR = A.level < 4 ? 3 : A.level < 15 ? 4 : 5, BEST = A.mix(.8, .905, .7), STEP = A.mix(.055, .03), GAP = A.mix(44, 27, .8), TWO = A.level < 8 ? 0 : A.mix(.08, .5), WIND = A.level < 5 ? 0 : A.mix(.3, 1);
  const st = new Stage({ sky: th.sky, fog: [38, 92], hemi: th.hemi, sun: [-6, 12, 6], sunI: th.sun, at: [0, 0, -6], box: 13, cam: [0, 4.1, 7.2], look: [0, .9, -5.5], hf: 44, floor: .05 });
  const roadT = tex(256, 512, (g, w, h) => { g.fillStyle = '#4a4855'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1300; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)'; g.fillRect(rnd(0, w), rnd(0, h), 2, 2); } g.fillStyle = '#fff6e6'; for (const x of [w / 3, w * 2 / 3]) { g.fillRect(x - 3, 40, 6, 170); g.fillRect(x - 3, 296, 6, 170); } g.fillStyle = '#ffc233'; g.fillRect(7, 0, 6, h); g.fillRect(w - 13, 0, 6, h); }, 1, 16);
  const curbT = tex(16, 64, (g) => { g.fillStyle = '#e63b2e'; g.fillRect(0, 0, 16, 32); g.fillStyle = '#fff6e6'; g.fillRect(0, 32, 16, 32); }, 1, 64), grassT = tex(64, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = th.ground[i % 2]; g.fillRect(0, i * 64, w, 64); } for (let i = 0; i < 200; i++) { g.fillStyle = 'rgba(40,60,20,.1)'; g.fillRect(rnd(0, w), rnd(0, h), 2, 4); } }, 8, 8);
  const strip = (w, t, x, y) => { const m = mesh(new THREE.PlaneGeometry(w, 128, 1, 64), new THREE.MeshStandardMaterial({ map: t, roughness: .9 }), x, y, -52, false); m.rotation.x = -Math.PI / 2; st.add(m); };
  strip(90, grassT, 0, -.04); strip(HALF * 2, roadT, 0, 0); strip(.34, curbT, -HALF - .17, .03); strip(.34, curbT, HALF + .17, .03);
  // roadside
  const side = [], trunk = M('#8a5a36', .9), lf = th.leaf.map(c => M(c, .9, 0, { flatShading: true })), wallC = ['#f3c98b', '#ef8f6b', '#8ec5c0', '#f0b3b8', '#cfd58a'];
  const win = th.night ? M('#ffe08a', .5, 0, { emissive: '#ffc94a', emissiveIntensity: .9 }) : M('#4a6a8a', .2, .3);
  const mk = [() => { const t = new THREE.Group(), m = pick(lf); t.add(mesh(new THREE.CylinderGeometry(.14, .2, 1.4, 7), trunk, 0, .7, 0), mesh(new THREE.IcosahedronGeometry(1.1, 1), m, 0, 2, 0), mesh(new THREE.IcosahedronGeometry(.75, 1), m, .55, 1.7, .3)); t.scale.setScalar(rnd(.9, 1.5)); return t; },
    () => { const t = new THREE.Group(), h = rnd(2.4, 5), c = P(pick(wallC)); t.add(mesh(new THREE.BoxGeometry(2.8, h, 2.6), c, 0, h / 2, 0), mesh(new THREE.BoxGeometry(3, .2, 2.8), P('#fff6e6'), 0, h, 0)); for (let y = .9; y < h - .5; y += 1.1) for (const x of [-.8, 0, .8]) t.add(mesh(new THREE.BoxGeometry(.46, .56, .04), win, x, y, 1.31, false)); return t; },
    () => { const t = new THREE.Group(); t.add(mesh(new THREE.CylinderGeometry(.06, .09, 4, 8), dark, 0, 2, 0), mesh(new THREE.BoxGeometry(1.2, .08, .1), dark, .5, 4, 0), mesh(new THREE.BoxGeometry(.5, .08, .22), lamp, 1, 3.94, 0)); return t; }];
  for (let i = 0; i < 34; i++) { const sx = i % 2 ? 1 : -1, kind = i % 4 < 2 ? 0 : i % 8 < 6 ? 1 : 2, o = mk[kind](); o.position.set(sx * (kind === 2 ? HALF + .9 : kind === 1 ? rnd(8.2, 10.5) : rnd(5.6, 9.5)), 0, 6 - i * 3); if (kind === 2) o.rotation.y = sx > 0 ? Math.PI : 0; st.add(o); side.push(o); }
  for (const [x, r] of [[-30, 16], [8, 20], [38, 15]]) { const h = mesh(new THREE.SphereGeometry(r, 22, 12), M(th.hill, 1, 0, { fog: false }), x, -r * .62, -100, false); h.scale.x = 1.6; st.add(h); }

  const me = { x: 0, tx: 0, v: 0, d: 0, spin: 0, boost: 0, g: raceCar('#e63b2e') }; st.add(me.g);
  if (th.night) { const b = new THREE.SpotLight('#fff0c0', 90, 34, .42, .6, 1.4); b.position.set(0, 1.4, -1); b.target.position.set(0, 0, -16); me.g.add(b, b.target); }
  const cols = ['#2b6fe0', '#ffc21f', '#27a05a', '#8a3fd0', '#ff7a1f'];
  const rivals = Array.from({ length: NR }, (_, i) => { const g = raceCar(cols[i], i === 1 ? '#3a1d33' : '#fff6e6'); st.add(g); return { g, x: LANES[i % 3], tx: LANES[i % 3], d: 6 + i * 6, v: 0, pace: VMAX * (BEST - (NR - 1 - i) * STEP), ph: i, done: 0 }; });
  const s = { t: 0, go: -1.9, obs: [], next: 70, boltAt: 120, pos: NR + 1, time: 0, hits: 0 };
  const arch = new THREE.Group(), chk = tex(256, 64, g => { for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#2b2834' : '#fff'; g.fillRect(x * 16, y * 16, 16, 16); } }); const cm = new THREE.MeshStandardMaterial({ map: chk, roughness: .6 }); arch.add(mesh(new THREE.BoxGeometry(HALF * 2 + 1.4, 1.1, .3), cm, 0, 5, 0), mesh(new THREE.BoxGeometry(.4, 5.5, .4), P('#e63b2e'), -HALF - .6, 2.75, 0), mesh(new THREE.BoxGeometry(.4, 5.5, .4), P('#e63b2e'), HALF + .6, 2.75, 0)); const fl = mesh(new THREE.PlaneGeometry(HALF * 2, 1.4), cm, 0, .02, 0, false); fl.rotation.x = -Math.PI / 2; arch.add(fl); st.add(arch);
  bendAll(st.scene); bent(st.pm.material);

  const curve = d => (Math.sin(d * .006) + Math.sin(d * .0137 + 1.3) * .7) * Math.min(1, d / 150);
  const ord = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  function spawn() {
    const d = s.next; s.next += GAP * (.75 + r0() * .5); if (d > LEN - 30) return; const ls = [0, 1, 2].sort(() => r0() - .5), k = r0() < TWO ? 2 : 1;
    for (let i = 0; i < k; i++) { const block = A.level > 6 && r0() < .2, kind = r0(), g = bendAll(block ? barrier() : kind < .25 ? truck() : kind < .55 ? auto() : hatch(pick(['#f2f2ee', '#7fb8d8', '#d98a4a', '#9aa3ad', '#e9a0b0']))); st.add(g); s.obs.push({ g, x: LANES[ls[i]], d: d + i * rnd(0, 3), v: block ? 0 : VMAX * .42, hw: g.userData.hw || .54, hl: g.userData.hl }); }
    if (d > s.boltAt) { s.boltAt = d + 170; const g = bendAll(bolt()); st.add(g); s.obs.push({ g, x: LANES[ls[2]], d, v: 0, bolt: 1, hw: .5, hl: .6 }); }
  }
  function crash(o) {
    s.hits++; me.v *= .3; me.boost = 0; me.spin = .55; st.shake = .45; o.hit = 1; o.vy = 4.5; o.vx = Math.sign(o.x - me.x || rnd(-1, 1)) * 5; o.v = VMAX * .75; A.sfx.clang(); A.buzz([60, 30, 90]); A.flash(); st.burst(['#ffd76a', '#ff8a2b', '#cfd8de'], 26, (me.x + o.x) / 2, .7, -1.4, { power: 1.2 });
  }
  A.goal('Get ready'); A.bar(0);
  return {
    s, st, me, rivals, resize: () => st.resize(), hush: () => engine(null),
    down(x) { s.px = x; }, move(x) { if (s.px === undefined) return; me.tx = clamp(me.tx + (x - s.px) / innerWidth * 11, -HALF + .75, HALF - .75); s.px = x; }, up() { s.px = undefined; },
    update(dt) {
      s.t += dt; const g0 = s.go; s.go += dt; for (const [k, w] of [[-1.8, '3'], [-1.2, '2'], [-.6, '1'], [0, 'GO!']]) if (g0 < k && s.go >= k) { A.pop(w, innerWidth / 2, innerHeight * .36, true); w === 'GO!' ? A.sfx.good(8) : A.sfx.tick(); }
      const run = s.go >= 0;
      if (run) {
        if (!s.fin) s.time += dt; me.boost = Math.max(0, me.boost - dt); const vm = VMAX * (me.boost > 0 ? 1.32 : 1) * (Math.abs(me.x) > HALF - .95 ? .9 : 1); me.v += clamp(vm - me.v, -30 * dt, (me.v < VMAX * .5 ? 17 : 11) * dt); if (s.fin) me.v = Math.max(8, me.v - 16 * dt);
        me.d += me.v * dt;
      }
      const c = curve(me.d); bend.value.set(c * .0052, -.0011);
      const px = me.x; if (run) me.tx = clamp(me.tx - c * WIND * 1.5 * (me.v / VMAX) * dt, -HALF + .75, HALF - .75); me.x += clamp((me.tx - me.x) * Math.min(1, dt * 14), -15 * dt, 15 * dt); const vx = (me.x - px) / Math.max(dt, .001);
      me.spin = Math.max(0, me.spin - dt); me.g.position.set(me.x, Math.abs(Math.sin(s.t * 30)) * .012 * (me.v / VMAX), 0); me.g.rotation.set(0, -vx * .022 - (me.spin > 0 ? Math.sin(me.spin * 22) * .5 * me.spin : 0), vx * .009);
      for (const w of me.g.userData.w) w.rotation.x -= me.v * dt / .27;
      if (me.boost > 0 && Math.random() < .7) st.burst(['#ffb02e', '#ff6a1f', '#fff0b0'], 2, me.x, .35, 1.5, { power: .25, spread: .15 });
      // the world slides past
      const mv = me.v * dt; roadT.offset.y = me.d / 8 % 1; curbT.offset.y = me.d / 2 % 1; grassT.offset.y = me.d / 16 % 1; for (const o of side) { o.position.z += mv; if (o.position.z > 9) o.position.z -= 102; }
      while (s.next < me.d + 105 && s.next < LEN) spawn();
      for (let i = s.obs.length - 1; i >= 0; i--) {
        const o = s.obs[i]; if (run) o.d += o.v * dt; if (o.hit) { o.vy -= 14 * dt; o.x += o.vx * dt; o.g.position.y = Math.max(0, o.g.position.y + o.vy * dt); o.g.rotation.y += o.vx * dt * .9; o.g.rotation.z -= o.vx * dt * .5; o.v *= 1 - dt; }
        const z = me.d - o.d; o.g.position.x = o.x; o.g.position.z = z; if (o.g.userData.spin) o.g.userData.spin.rotation.y += dt * 4; if (o.g.userData.w) for (const w of o.g.userData.w) w.rotation.x -= o.v * dt / .27;
        if (!o.hit && !s.fin && Math.abs(z) < o.hl + 1.15 && Math.abs(o.x - me.x) < o.hw + .5) { if (o.bolt) { me.boost = 1.7; A.add(20, innerWidth / 2, innerHeight * .4, 'Nitro!', true); A.sfx.good(10); A.buzz(30); st.remove(o.g); s.obs.splice(i, 1); continue; } if (me.spin <= 0) crash(o); }
        if (!o.hit && !o.bolt && !o.near && z > o.hl + 1.3) { o.near = 1; if (Math.abs(o.x - me.x) < o.hw + 1.0 && me.v > VMAX * .8) { A.add(5, innerWidth / 2 + (o.x - me.x) * 60, innerHeight * .55, 'Close! +5'); } }
        if (z > 12 || (o.hit && z < -70)) { st.remove(o.g); s.obs.splice(i, 1); }
      }
      let pos = 1; for (const r of rivals) {
        if (run) { const want = r.d > LEN ? 12 : r.pace * (1 + .035 * Math.sin(s.t * .7 + r.ph * 2)); r.v += clamp(want - r.v, -14 * dt, 13 * dt); r.d += r.v * dt; }
        const dang = x => [...s.obs.filter(o => !o.bolt), ...rivals.filter(q => q !== r)].some(o => o.d > r.d - 1.5 && o.d < r.d + (o.pace ? 4 : 15) && Math.abs(o.x - x) < 1.5); if (dang(r.tx)) { const f = LANES.filter(x => !dang(x)).sort((a, b) => Math.abs(a - r.x) - Math.abs(b - r.x))[0]; if (f !== undefined) r.tx = f; }
        const ox = r.x; r.x += clamp((r.tx - r.x) * dt * 6, -8 * dt, 8 * dt); const z = me.d - r.d; r.g.position.set(r.x, 0, z); r.g.rotation.y = -(r.x - ox) / Math.max(dt, .001) * .03; r.g.visible = z > -110 && z < 14; for (const w of r.g.userData.w) w.rotation.x -= r.v * dt / .27;
        if (!s.fin && run && Math.abs(z) < 2.4 && Math.abs(r.x - me.x) < 1.15 && !(r.bump > s.t)) { r.bump = s.t + .6; const dir = Math.sign(me.x - r.x) || 1; me.tx = clamp(me.x + dir * 1.1, -HALF + .75, HALF - .75); if (z > 0) me.v *= 1.02; else me.v *= .84; A.sfx.thud(); A.buzz(25); st.shake = .12; }
        if (r.d > me.d && !s.fin) pos++; }
      if (!s.fin) { if (pos < s.pos && run && s.time > 1) { A.add(15, innerWidth / 2, innerHeight * .34, ord(pos) + ' place!', true); } s.pos = pos; A.goal(run ? `${ord(pos)} of ${NR + 1}` : 'Get ready'); A.bar(me.d / LEN, pos > 3); A.note(Math.round(me.v * 5) + ' km/h'); }
      arch.position.z = me.d - LEN; arch.visible = arch.position.z > -110 && arch.position.z < 14;
      if (me.d >= LEN && !s.fin) { s.fin = 1; if (pos <= 3) { st.confetti(me.x, 2.5, -2, 80); A.pop(ord(pos) + '!', innerWidth / 2, innerHeight * .36, true); A.win(4 - pos, 1.4); } else A.lose(`You came ${ord(pos)}`, 'Finish in the top 3 to pass', 1.2); }
      engine(run ? clamp(me.v / VMAX / 1.32, 0, 1) : .12);
      st.cam.x = lerp(st.cam.x, me.x * .72, Math.min(1, dt * 6)); st.look.x = me.x * .6; st.cam.z = lerp(st.cam.z, me.boost > 0 ? 8 : 7.2, Math.min(1, dt * 3)); st.update(dt);
    },
    render: () => st.render(), dispose() { engine(null); st.dispose(); },
    bot(t, e = 1) { if (s.fin) return; if ((s.bt = (s.bt || 0) - 1 / 60) > 0) return; s.bt = .16 * e; const rel = me.v * .58, see = Math.max(9, rel * .95), cost = x => s.obs.reduce((v, o) => { const g = o.d - me.d; if (g < -3 || g > see * 1.7 || Math.abs(o.x - x) > o.hw + .75) return v; return v + (o.bolt ? -3 : 60 / (4 + g)); }, 0) + rivals.reduce((v, r) => { const g = r.d - me.d; return v + (g > -3 && g < 7 && Math.abs(r.x - x) < 1.3 ? 3 : 0); }, 0) + Math.abs(x - me.x) * .25; if (Math.random() < .03 * e) return; me.tx = LANES.map(x => [cost(x), x]).sort((a, b) => a[0] - b[0])[0][1] + rnd(-.2, .2); },
  };
}
