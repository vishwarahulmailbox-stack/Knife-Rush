// Scene, lights, track, scenery, knife, hurdles and particles.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const TRACK_W = 3.3;
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;

export function tex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
const M = (color, roughness = .6, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

const woodTex = () => tex(512, 512, (g, w, h) => {
  const tones = ['#e9c18a', '#dfb177', '#edc994', '#d9a96d', '#e5ba82'];
  const pw = w / 5;
  for (let i = 0; i < 5; i++) {
    g.fillStyle = tones[i]; g.fillRect(i * pw, 0, pw, h);
    for (let k = 0; k < 16; k++) {
      const x = i * pw + rnd(4, pw - 4), a = rnd(1, 5); g.strokeStyle = `rgba(140,82,34,${rnd(.06, .2)})`; g.lineWidth = rnd(.7, 2.4); g.beginPath();
      for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y / h * TAU * 2 + k) * a, y); g.stroke();
    }
    g.fillStyle = 'rgba(96,52,18,.4)'; g.fillRect(i * pw - 1.5, 0, 3, h);
    const jy = (i * 211 + 60) % h; g.fillRect(i * pw, jy, pw, 3);
  }
});
const tileTex = () => tex(256, 256, (g) => {
  const tile = (x, y, flip) => {
    g.save(); g.translate(x, y);
    g.fillStyle = flip ? '#1c8b86' : '#23a09a'; g.fillRect(0, 0, 128, 128);
    g.translate(64, 64); g.fillStyle = flip ? '#2aada5' : '#f4e4c4';
    for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -27, 11, 22, 0, 0, TAU); g.fill(); }
    g.fillStyle = '#ffb84a'; g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.fill();
    g.restore(); g.strokeStyle = '#0f6f6c'; g.lineWidth = 4; g.strokeRect(x, y, 128, 128);
  };
  tile(0, 0, 0); tile(128, 0, 1); tile(0, 128, 1); tile(128, 128, 0);
});

export class World {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.02;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.quality = Math.min(window.devicePixelRatio || 1, 2);
    const s = this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .42; pm.dispose();
    s.fog = new THREE.Fog('#ffd9a6', 15, 36);
    s.background = new THREE.Color('#ffd9a6');
    this.camera = new THREE.PerspectiveCamera(46, 1, .1, 60);
    this.shakeT = 0;

    s.add(new THREE.HemisphereLight('#fff4e0', '#4fa59c', 1.15));
    const sun = this.sun = new THREE.DirectionalLight('#fff0d6', 2.5); sun.position.set(-5, 11, 5); sun.target.position.set(0, 0, -3);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 3;
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 13, bottom: -9, near: 1, far: 32 }); s.add(sun, sun.target);

    // Track
    const LEN = 48; this.belt = woodTex(); this.belt.repeat.set(1, LEN / 5);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(TRACK_W, LEN), new THREE.MeshStandardMaterial({ map: this.belt, roughness: .55 }));
    top.rotation.x = -Math.PI / 2; top.position.z = -14; top.receiveShadow = true; s.add(top);
    const body = new THREE.Mesh(new THREE.BoxGeometry(TRACK_W, .5, LEN), M('#a7672f', .7)); body.position.set(0, -.27, -14); body.castShadow = true; s.add(body);
    const railM = M('#c9d3da', .28, .85);
    for (const x of [-1, 1]) { const rail = new THREE.Mesh(new RoundedBoxGeometry(.16, .62, LEN, 2, .06), railM); rail.position.set(x * (TRACK_W / 2 + .08), -.22, -14); rail.castShadow = rail.receiveShadow = true; s.add(rail); }
    // Moving rivets on the rail make speed readable.
    this.rivets = new THREE.InstancedMesh(new THREE.SphereGeometry(.06, 8, 6), M('#ef7d4b', .4), 48); this.rivets.frustumCulled = false; s.add(this.rivets);

    // Counter
    this.tiles = tileTex(); this.tiles.repeat.set(12, 16);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 48), new THREE.MeshStandardMaterial({ map: this.tiles, roughness: .42 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, -1.7, -14); floor.receiveShadow = true; s.add(floor);
    this.props = []; this.buildProps();

    this.knife = this.buildKnife(); s.add(this.knife);
    this.buildHurdles(); this.buildParticles();
    this.m4 = new THREE.Matrix4(); this.resize();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight, a = w / h, c = this.camera;
    this.renderer.setPixelRatio(this.quality); this.renderer.setSize(w, h, false);
    c.aspect = a;
    const hf = 25.5 * Math.PI / 180; // keep the track the same width on every phone
    c.fov = THREE.MathUtils.clamp(2 * Math.atan(Math.tan(hf / 2 * 1.12) / Math.min(a, .8)) * 180 / Math.PI, 30, 68);
    c.updateProjectionMatrix(); this.placeCamera(0);
  }
  placeCamera(dt) {
    this.shakeT = Math.max(0, this.shakeT - dt); const k = this.shakeT * .5;
    this.camera.position.set(-2.7 + rnd(-k, k), 8.6 + rnd(-k, k), 9.4); this.camera.lookAt(.12, 0, -1.7);
  }
  lowerQuality() {
    if (this.quality > 1.3) this.quality = 1.25; else if (this.sun.castShadow && this.quality <= 1) this.sun.castShadow = false; else this.quality = Math.max(.85, this.quality - .25);
    this.renderer.setPixelRatio(this.quality); this.resize();
  }

  buildProps() {
    const steel = M('#d9e0e4', .22, .9), brass = M('#e3a93c', .28, .8), clay = M('#c8643b', .8), cream = M('#fff1d8', .5), coral = M('#ef6f51', .5), navy = M('#2b3a67', .5), leaf = M('#3d9a4a', .7, 0, { side: THREE.DoubleSide });
    const lathe = (pts, m, n = 24) => { const o = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n), m); m.side = THREE.DoubleSide; o.castShadow = o.receiveShadow = true; return o; };
    const bowlPts = [[0, 0], [.5, 0], [.62, .08], [.95, .42], [1.1, .8], [1.04, .8], [.88, .45], [.5, .14], [0, .12]];
    const ball = (c, r) => new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), M(c, .35));
    const bowl = (m, fill, r) => { const g = new THREE.Group(); g.add(lathe(bowlPts, m)); for (let i = 0; i < 7; i++) { const b = ball(fill, r * rnd(.9, 1.1)); const a = i * TAU / 6; b.position.set(i < 6 ? Math.cos(a) * .52 : 0, i < 6 ? .62 : .86, i < 6 ? Math.sin(a) * .52 : 0); b.castShadow = true; g.add(b); } return g; };
    const heap = (m, c) => { const g = new THREE.Group(); g.add(lathe(bowlPts, m)); const h = new THREE.Mesh(new THREE.ConeGeometry(.94, .75, 22), M(c, .95)); h.position.y = .95; h.castShadow = true; g.add(h); g.scale.setScalar(.72); return g; };
    const pot = () => { const g = new THREE.Group(); g.add(lathe([[0, 0], [.95, 0], [1.05, .1], [1.05, 1.15], [1.12, 1.2], [0, 1.2]], steel)); const lid = lathe([[0, 1.5], [.5, 1.42], [1.1, 1.22]], steel); g.add(lid); const k = ball('#2b2430', .15); k.position.y = 1.6; g.add(k); for (const x of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.22, .06, 8, 16), M('#2b2430', .5)); h.position.set(x * 1.12, .85, 0); h.rotation.x = Math.PI / 2; g.add(h); } return g; };
    const jar = (c) => { const g = new THREE.Group(); g.add(lathe([[0, 0], [.5, 0], [.56, .07], [.56, 1.05], [.42, 1.25], [0, 1.25]], M(c, .3))); g.add(lathe([[0, 1.5], [.46, 1.48], [.46, 1.22]], brass)); const b = new THREE.Mesh(new THREE.CylinderGeometry(.572, .572, .4, 24, 1, true), cream); b.position.y = .58; g.add(b); return g; };
    const plant = () => { const g = new THREE.Group(); g.add(lathe([[0, 0], [.5, 0], [.72, .85], [.8, .85], [.8, 1], [0, 1]], clay)); const lg = new THREE.SphereGeometry(.5, 8, 6); lg.scale(.32, .08, 1); lg.translate(0, 0, .45); for (let i = 0; i < 16; i++) { const l = new THREE.Mesh(lg, leaf); l.position.y = 1 + (i % 4) * .16; l.rotation.set(-.35 - (i % 4) * .25, i * 2.4, 0, 'YXZ'); l.castShadow = true; g.add(l); } return g; };
    const plates = () => { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const p = lathe([[0, .04], [.7, .04], [1.05, .16], [1.02, .1], [.7, 0], [0, 0]], i % 2 ? cream : coral); p.position.y = i * .12; g.add(p); } return g; };
    const mk = [() => bowl(cream, '#e8402c', .34), pot, () => heap(brass, '#f0a51c'), () => jar('#2b3a67'), plant, () => heap(steel, '#c7361f'), plates, () => bowl(navy, '#ffc933', .33), () => jar('#ef6f51'), () => heap(clay, '#4d9a3a')];
    let i = 0;
    for (const side of [-1, 1]) for (let k = 0; k < 10; k++) {
      const p = mk[(i++ * 3 + (side > 0 ? 5 : 0)) % mk.length](); p.position.set(side * rnd(3.5, 4.6), -1.7, 8 - k * 4.4 + rnd(-.6, .6)); p.rotation.y = rnd(0, 6); p.scale.multiplyScalar(1.12);
      this.scene.add(p); this.props.push(p);
    }
  }

  buildKnife() {
    const g = new THREE.Group();
    const sh = new THREE.Shape(); // tip on the left, edge at y=0
    sh.moveTo(-2.35, .52); sh.quadraticCurveTo(-1.75, .06, -.7, 0); sh.lineTo(1.95, .03); sh.lineTo(1.95, .86); sh.lineTo(-.6, .86); sh.quadraticCurveTo(-1.7, .82, -2.35, .52);
    const bladeM = M('#eef4f8', .24, .45); bladeM.envMapIntensity = 1.8;
    const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: true, bevelThickness: .02, bevelSize: .015, bevelSegments: 2, curveSegments: 20 }), bladeM); blade.position.z = -.025;
    const ed = new THREE.Shape(); ed.moveTo(-2.3, .5); ed.quadraticCurveTo(-1.72, .05, -.7, -.005); ed.lineTo(1.9, .02); ed.lineTo(1.9, .17); ed.lineTo(-.68, .16); ed.quadraticCurveTo(-1.6, .2, -2.3, .5);
    const edge = new THREE.Mesh(new THREE.ShapeGeometry(ed, 20), M('#ffffff', .35, .4)); edge.position.z = .05; 
    const bol = new THREE.Mesh(new RoundedBoxGeometry(.2, .62, .2, 3, .05), M('#f0b541', .25, .85)); bol.position.set(2, .56, 0);
    const hs = new THREE.Shape(); hs.moveTo(2.05, .32); hs.quadraticCurveTo(2.7, .5, 3.3, .3); hs.quadraticCurveTo(3.95, .1, 3.95, .42); hs.quadraticCurveTo(3.95, .82, 3.5, .84); hs.lineTo(2.05, .84); hs.closePath();
    const han = new THREE.Mesh(new THREE.ExtrudeGeometry(hs, { depth: .14, bevelEnabled: true, bevelThickness: .05, bevelSize: .04, bevelSegments: 3 }), M('#7b2f3b', .45)); han.position.z = -.07;
    g.add(blade, edge, bol, han);
    for (const x of [2.45, 2.95, 3.45]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .3, 10).rotateX(Math.PI / 2), M('#f0b541', .3, .8)); r.position.set(x, .62, 0); g.add(r); }
    g.traverse(o => { if (o.isMesh && o !== edge) o.castShadow = true; });
    return g;
  }

  buildHurdles() {
    const steel = M('#c4d0d8', .3, .75), dark = M('#8ea0ad', .4, .7), red = M('#e63b2e', .4), rock = M('#7d8088', .95, 0, { flatShading: true }), rock2 = M('#666a75', .95, 0, { flatShading: true }), wood = M('#8c4a26', .5), tip = M('#e63b2e', .4);
    const hz = tex(128, 32, (g) => { g.fillStyle = '#fff6e6'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#e63b2e'; for (let i = -1; i < 5; i++) { g.beginPath(); g.moveTo(i * 32, 32); g.lineTo(i * 32 + 16, 32); g.lineTo(i * 32 + 32, 0); g.lineTo(i * 32 + 16, 0); g.fill(); } }, 3, 1);
    const haz = new THREE.MeshStandardMaterial({ map: hz, roughness: .5 });
    const sh = o => { o.traverse(c => { if (c.isMesh) c.castShadow = c.receiveShadow = true; }); return o; };
    this.hurdle = {
      tray: () => {
        const g = new THREE.Group(), W = TRACK_W + .35;
        const b = new THREE.Mesh(new RoundedBoxGeometry(W, .34, 1.6, 3, .1), steel); b.position.y = .2;
        const inn = new THREE.Mesh(new RoundedBoxGeometry(W - .3, .04, 1.3, 2, .02), dark); inn.position.y = .37;
        const st = new THREE.Mesh(new THREE.BoxGeometry(W - .25, .2, .02), haz); st.position.set(0, .2, .8);
        g.add(b, inn, st);
        for (const z of [-.42, .42]) { const s = new THREE.Mesh(new THREE.BoxGeometry(W - .6, .022, .22), haz); s.position.set(0, .392, z); g.add(s); }
        for (const x of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.32, .07, 8, 18, Math.PI), red); h.rotation.set(Math.PI / 2, 0, -x * Math.PI / 2); h.position.set(x * W / 2, .22, 0); g.add(h); }
        return sh(g);
      },
      stone: () => {
        const g = new THREE.Group();
        for (let i = 0; i < 4; i++) {
          const geo = new THREE.IcosahedronGeometry(.56, 1), p = geo.attributes.position;
          const seed = rnd(0, 99); for (let k = 0; k < p.count; k++) { const n = 1 + .16 * Math.sin(p.getX(k) * 7 + seed) * Math.cos(p.getY(k) * 6 + p.getZ(k) * 5 + seed); p.setXYZ(k, p.getX(k) * n, p.getY(k) * n, p.getZ(k) * n); } geo.computeVertexNormals();
          const o = new THREE.Mesh(geo, i % 2 ? rock : rock2); o.position.set(-1.2 + i * .8, .36, rnd(-.1, .1)); o.scale.set(1, rnd(.8, 1), .9); g.add(o);
        }
        return sh(g);
      },
      belan: () => {
        const g = new THREE.Group(), r = new THREE.Group(); r.rotation.z = Math.PI / 2; const roll = new THREE.Group(); roll.add(r); g.add(roll); roll.position.y = .33; g.userData.roll = roll;
        r.add(new THREE.Mesh(new THREE.CapsuleGeometry(.32, 2.1, 6, 20), wood));
        for (const y of [-.75, 0, .75]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.332, .332, .22, 20, 1, true), haz); b.position.y = y; r.add(b); }
        for (const y of [-1, 1]) { const h = new THREE.Mesh(new THREE.CapsuleGeometry(.12, .3, 4, 12), tip); h.position.y = y * 1.55; r.add(h); }
        return sh(g);
      },
    };
  }

  buildParticles() {
    const N = this.pn = 140, m = this.pm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.075, 0), new THREE.MeshStandardMaterial({ roughness: .35 }), N);
    m.frustumCulled = false; this.parts = Array.from({ length: N }, () => ({ life: 0 })); this.pi = 0; const c = new THREE.Color('#fff'); for (let i = 0; i < N; i++) m.setColorAt(i, c); this.scene.add(m);
    const sm = M('#dfe7ec', .2, .9); sm.side = THREE.DoubleSide;
    this.shards = Array.from({ length: 12 }, (_, i) => { const s = new THREE.Shape(); s.moveTo(-.3, 0); s.lineTo(.1 + (i % 3) * .1, -.22); s.lineTo(.32, .16); s.lineTo(-.1, .25); const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false }), sm); o.visible = false; o.castShadow = true; this.scene.add(o); return o; });
  }
  burst(color, n, x, y, z, power = 1, spread = 1) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      const p = this.parts[this.pi]; Object.assign(p, { life: rnd(.4, .85), x: x + rnd(-.45, .45) * spread, y: y + rnd(0, .4), z, vx: rnd(-2, 2) * power, vy: rnd(1.5, 4.6) * power, vz: rnd(-.6, 3) * power, s: rnd(.6, 1.5) });
      this.pm.setColorAt(this.pi, c); this.pi = (this.pi + 1) % this.pn;
    }
    this.pm.instanceColor.needsUpdate = true;
  }
  shatter(y) {
    this.shards.forEach((o, i) => { o.visible = true; o.position.set(-2 + i * .34, y + .4, .1); o.userData = { t: 1.5, v: new THREE.Vector3(rnd(-3, 3), rnd(3, 7), rnd(-1, 4)), w: new THREE.Vector3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)) }; });
    this.burst('#ffd76a', 26, 0, y, 0, 1.5, 3); this.shakeT = .5;
  }

  scroll(d) { // move everything that belongs to the track by d units
    this.belt.offset.y = (this.belt.offset.y + d / 5) % 1; this.tiles.offset.y = (this.tiles.offset.y + d / 3) % 1;
    this.rv = ((this.rv || 0) + d) % 2;
    for (let i = 0; i < 48; i++) { this.m4.makeTranslation((i % 2 ? 1 : -1) * (TRACK_W / 2 + .08), .1, 9 + this.rv - (i >> 1) * 2); this.rivets.setMatrixAt(i, this.m4); } this.rivets.instanceMatrix.needsUpdate = true;
    for (const p of this.props) { p.position.z += d; if (p.position.z > 10) p.position.z -= 44; }
  }
  update(dt, speed) {
    const m = this.m4;
    for (let i = 0; i < this.pn; i++) {
      const p = this.parts[i]; let s = 0;
      if (p.life > 0) { p.life -= dt; p.vy -= 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += (p.vz + speed * .5) * dt; if (p.y < .05 && Math.abs(p.x) < 1.7 && p.vy < 0) { p.y = .05; p.vy *= -.25; p.vx *= .6; } s = p.s * Math.min(1, p.life * 4); }
      m.makeScale(s, s, s); m.setPosition(p.x || 0, p.y || 0, p.z || 0); this.pm.setMatrixAt(i, m);
    }
    this.pm.instanceMatrix.needsUpdate = true;
    for (const o of this.shards) if (o.visible) { const u = o.userData; u.t -= dt; u.v.y -= 13 * dt; o.position.addScaledVector(u.v, dt); o.rotation.x += u.w.x * dt; o.rotation.y += u.w.y * dt; o.rotation.z += u.w.z * dt; if (u.t < 0) o.visible = false; }
    this.placeCamera(dt);
  }
  render() { this.renderer.render(this.scene, this.camera); }
}
