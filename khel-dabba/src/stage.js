// Shared 3D stage: one renderer for every 3D game, plus lights, particles and helpers.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
export { THREE };
export const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; };
export const M = (color, roughness = .6, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
export function tex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
export const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; return o; };
export const lathe = (pts, mat, n = 28) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n), mat);
export const wood = (base = ['#d9a96d', '#cf9c5e', '#e0b47b'], line = '110,62,24') => (g, w, h) => {
  const n = base.length, ph = h / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = base[i]; g.fillRect(0, i * ph, w, ph);
    for (let k = 0; k < 14; k++) { const y = i * ph + rnd(3, ph - 3); g.strokeStyle = `rgba(${line},${rnd(.06, .22)})`; g.lineWidth = rnd(.7, 2.3); g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / w * TAU * 2 + k) * rnd(.5, 2)); g.stroke(); }
    g.fillStyle = `rgba(${line},.55)`; g.fillRect(0, i * ph - 1.5, w, 3);
  }
};

let R, env, quality = Math.min(window.devicePixelRatio || 1, 2), shadows = true;
export function renderer() {
  if (R) return R;
  R = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: true, powerPreference: 'high-performance' });
  R.toneMapping = THREE.NeutralToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  const pm = new THREE.PMREMGenerator(R); env = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  return R;
}
export function lowerQuality() { if (quality > 1.3) quality = 1.25; else if (shadows) shadows = false; else quality = Math.max(.8, quality - .2); }

export class Stage {
  constructor({ sky = '#ffd9a6', fog = [20, 60], hemi = ['#fff4e0', '#7a8f6a', 1.2], sun = [-5, 11, 6], sunI = 2.4, at = [0, 0, 0], box = 8, cam = [0, 2, 8], look = [0, 1, 0], hf = 34, gravity = 12, floor = -99 }) {
    renderer(); const s = this.scene = new THREE.Scene(); s.environment = env; s.environmentIntensity = .42;
    s.background = new THREE.Color(sky); if (fog) s.fog = new THREE.Fog(sky, ...fog);
    s.add(new THREE.HemisphereLight(...hemi));
    const d = this.sun = new THREE.DirectionalLight('#fff0d6', sunI); d.position.set(at[0] + sun[0], at[1] + sun[1], at[2] + sun[2]); d.target.position.set(...at);
    d.castShadow = shadows; d.shadow.mapSize.set(1024, 1024); d.shadow.bias = -.0006; d.shadow.normalBias = .03; d.shadow.radius = 3;
    Object.assign(d.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: .5, far: 40 }); s.add(d, d.target);
    this.camera = new THREE.PerspectiveCamera(50, 1, .05, 160); this.cam = new THREE.Vector3(...cam); this.look = new THREE.Vector3(...look); this.hf = hf; this.shake = 0;
    const N = this.N = 150; this.pm = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.1, 0), M('#fff', .5), N); this.pm.frustumCulled = false; this.ps = Array.from({ length: N }, () => ({ life: 0, x: 0, y: 0, z: 0 })); this.pi = 0;
    const w = new THREE.Color('#fff'); for (let i = 0; i < N; i++) this.pm.setColorAt(i, w); s.add(this.pm);
    this.gravity = gravity; this.floor = floor; this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.v = new THREE.Vector3(); this.sv = new THREE.Vector3(); this.ray = new THREE.Raycaster(); this.resize();
  }
  add(...o) { this.scene.add(...o); return o[0]; }
  remove(o) { // also frees graphics memory; anything used again is simply uploaded again
    this.scene.remove(o); o.traverse(m => { if (m.geometry) m.geometry.dispose(); });
  }
  resize() {
    const w = innerWidth, h = innerHeight, a = w / h; R.setPixelRatio(quality); R.setSize(w, h, false);
    this.camera.aspect = a; this.camera.fov = 2 * Math.atan(Math.tan(this.hf * Math.PI / 360) / Math.min(a, .62)) * 180 / Math.PI; this.camera.updateProjectionMatrix(); this.place(0);
  }
  place(dt) { this.shake = Math.max(0, this.shake - dt); const k = this.shake * .35; this.camera.position.set(this.cam.x + rnd(-k, k), this.cam.y + rnd(-k, k), this.cam.z); this.camera.lookAt(this.look); this.camera.updateMatrixWorld(); }
  toScreen(x, y, z) { this.v.set(x, y, z).project(this.camera); return [(this.v.x + 1) / 2 * innerWidth, (1 - this.v.y) / 2 * innerHeight]; }
  // Where the line of sight through a screen point meets the plane at depth z.
  onPlane(px, py, z) { this.ray.setFromCamera({ x: px / innerWidth * 2 - 1, y: 1 - py / innerHeight * 2 }, this.camera); const o = this.ray.ray.origin, d = this.ray.ray.direction, t = (z - o.z) / d.z; return new THREE.Vector3(o.x + d.x * t, o.y + d.y * t, z); }
  burst(color, n, x, y, z, { power = 1, spread = .3, size = 1, up = 1 } = {}) {
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) { c.set(Array.isArray(color) ? pick(color) : color); Object.assign(this.ps[this.pi], { life: rnd(.45, 1), x: x + rnd(-spread, spread), y: y + rnd(-spread, spread), z: z + rnd(-.1, .1), vx: rnd(-3, 3) * power, vy: rnd(-.5, 5) * power * up, vz: rnd(-1, 3) * power, s: rnd(.6, 1.7) * size, r: rnd(0, 6), w: rnd(-9, 9) }); this.pm.setColorAt(this.pi, c); this.pi = (this.pi + 1) % this.N; }
    this.pm.instanceColor.needsUpdate = true;
  }
  confetti(x, y, z, n = 50) { this.burst(['#ffc233', '#e63b2e', '#2aada5', '#fff6e6', '#f27ba5'], n, x, y, z, { power: 1.5, spread: .5 }); }
  update(dt) {
    for (let i = 0; i < this.N; i++) {
      const p = this.ps[i]; let s = 0;
      if (p.life > 0) { p.life -= dt; p.vy -= this.gravity * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt; if (p.y < this.floor) { p.y = this.floor; p.vy *= -.3; p.vx *= .6; p.w *= .5; } s = p.s * Math.min(1, p.life * 4); }
      this.m4.compose(this.v.set(p.x, p.y, p.z), this.q.setFromEuler(this.e.set(p.r || 0, (p.r || 0) * .7, 0)), this.sv.setScalar(s)); this.pm.setMatrixAt(i, this.m4);
    }
    this.pm.instanceMatrix.needsUpdate = true; this.place(dt);
  }
  render() { R.render(this.scene, this.camera); }
  dispose() { this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) for (const m of [].concat(o.material)) { if (m.map) m.map.dispose(); m.dispose(); } }); this.sun.shadow.dispose(); this.pm.dispose(); }
}
// Outdoor backdrop used by two games.
export function meadow(st, { grass = ['#8cc653', '#7fba48'], far = -70, width = 60 } = {}) {
  const g = new THREE.Group(); const gt = tex(64, 256, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = grass[i % 2]; c.fillRect(0, i * 32, w, 32); } for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(40,90,20,${rnd(.04, .16)})`; c.fillRect(rnd(0, w), rnd(0, h), 1.5, rnd(2, 5)); } }, 12, 5);
  const f = mesh(new THREE.PlaneGeometry(width * 2, 100), new THREE.MeshStandardMaterial({ map: gt, roughness: 1 }), 0, 0, -40, false); f.rotation.x = -Math.PI / 2; g.add(f);
  for (const [x, z, r, c] of [[-16, far + 8, 13, '#6fae5a'], [6, far, 17, '#86bf6a'], [24, far + 10, 12, '#5f9f55'], [-34, far + 4, 16, '#7db865']]) { const h = mesh(new THREE.SphereGeometry(r, 24, 14), M(c, 1), x, -r * .45, z, false); h.scale.set(1.5, 1, .6); g.add(h); }
  const trunk = M('#8a5a36', .9), l1 = M('#3f9a4a', .9, 0, { flatShading: true }), l2 = M('#57b04f', .9, 0, { flatShading: true });
  for (let i = 0; i < 16; i++) { const t = new THREE.Group(), s = rnd(.9, 1.5), side = i % 2 ? 1 : -1; t.add(mesh(new THREE.CylinderGeometry(.16, .24, 1.4, 7), trunk, 0, .7, 0)); const m = i % 3 ? l1 : l2; t.add(mesh(new THREE.IcosahedronGeometry(1.15, 1), m, 0, 2.1, 0), mesh(new THREE.IcosahedronGeometry(.8, 1), m, .6, 1.8, .3), mesh(new THREE.IcosahedronGeometry(.7, 1), m, -.6, 2.4, -.2)); t.scale.setScalar(s); t.position.set(side * rnd(5.2, 11), 0, -10 - i * 2.4); g.add(t); }
  const cl = M('#ffffff', 1, 0, { fog: false, emissive: '#ffffff', emissiveIntensity: .25 }); g.userData.clouds = [];
  for (let i = 0; i < 5; i++) { const c = new THREE.Group(); for (let k = 0; k < 4; k++) c.add(mesh(new THREE.SphereGeometry(rnd(1.4, 2.4), 14, 10), cl, k * 2 - 3, rnd(-.3, .6), 0, false)); c.scale.y = .6; c.position.set(-24 + i * 12, 21 + (i % 3) * 6, far + 4); g.add(c); g.userData.clouds.push(c); }
  st.add(g); return g;
}
