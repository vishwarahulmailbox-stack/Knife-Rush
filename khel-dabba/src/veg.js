// Vegetables are described by a cross-section radius R(s, a) along their length, so any
// part [s0, s1] can be rebuilt as a real closed mesh. That is what makes true slicing work.
import * as THREE from 'three';

const TAU = Math.PI * 2, RAD = 24;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const round = (s, p = 2) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * s - 1), p)), 1 / p);
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };

function canvasTex(draw, size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.translate(size / 2, size / 2); g.scale(size / 2, size / 2);
  draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const disc = (g, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); };
const ring = (g, r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
function seeds(g, n, r, rx, ry, c, off = 0) {
  g.fillStyle = c;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + off;
    g.save(); g.rotate(a); g.translate(r, 0); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fill(); g.restore();
  }
}
const base = (g, c) => { g.fillStyle = c; g.fillRect(-1, -1, 2, 2); };

const C = (h) => new THREE.Color(h);
const mix = (a, b, t, out) => out.copy(a).lerp(b, t);

export const VEG = {
  carrot: {
    L: 3.5, juice: '#ff9a3c', rough: .55, top: 'leaf', ground: 1,
    R: (s, a) => (.1 + .4 * Math.pow(s, .62)) * Math.sqrt(smooth(-.015, .05, s)) * Math.sqrt(1 - smooth(.93, 1.02, s) * .75) * (1 + .022 * Math.sin(s * 64 + Math.sin(a * 2)) ),
    col: (() => { const a = C('#ff7a14'), b = C('#e65a05'); return (s, an, o) => mix(a, b, smooth(.72, 1, Math.sin(s * 64 + Math.sin(an * 2)) * .5 + .5) * .7, o); })(),
    face: (g) => { base(g, '#f2690d'); disc(g, .93, '#ff9130'); disc(g, .55, '#ffab4d'); g.strokeStyle = '#ffc470'; g.lineWidth = .03; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * .2, Math.sin(a) * .2); g.lineTo(Math.cos(a) * .82, Math.sin(a) * .82); g.stroke(); } ring(g, .52, .035, '#f57f1c'); disc(g, .18, '#ffd08a'); },
  },
  cucumber: {
    L: 3.3, juice: '#b9f08a', rough: .38, ground: 0,
    R: (s, a) => .46 * round(s, 5) * (1 + .018 * Math.cos(a * 8)),
    col: (() => { const a = C('#1f7a34'), b = C('#79c04a'); return (s, an, o) => mix(a, b, smooth(.55, 1, Math.cos(an * 8) * .5 + .5) * (.35 + .4 * hash(Math.floor(s * 18), Math.round(an * 8 / TAU))), o); })(),
    face: (g) => { base(g, '#2c8a3c'); disc(g, .92, '#c9ee9d'); disc(g, .72, '#e4f8c4'); for (let k = 0; k < 3; k++) { g.save(); g.rotate(k * TAU / 3); g.fillStyle = '#c7ea9c'; g.beginPath(); g.ellipse(.34, 0, .24, .3, 0, 0, TAU); g.fill(); g.restore(); } seeds(g, 15, .44, .09, .035, '#fbffe6'); seeds(g, 9, .26, .07, .03, '#fbffe6', .2); },
  },
  tomato: {
    L: 1.25, juice: '#ff4b3a', rough: .22, top: 'star', ground: 0,
    R: (s, a) => .68 * round(s, 2.3) * (1 + .03 * Math.cos(a * 5) * smooth(.4, 1, s)),
    col: (() => { const a = C('#e3231b'), b = C('#ff5a2a'); return (s, an, o) => mix(a, b, smooth(.6, 1, s) * .6, o); })(),
    face: (g) => { base(g, '#d51f18'); disc(g, .92, '#f2493a'); for (let k = 0; k < 5; k++) { g.save(); g.rotate(k * TAU / 5); g.fillStyle = '#c92a1c'; g.beginPath(); g.ellipse(.52, 0, .26, .2, 0, 0, TAU); g.fill(); g.fillStyle = '#ffd777'; for (const [x, y] of [[.42, .08], [.55, -.09], [.64, .07], [.48, -.02]]) { g.beginPath(); g.ellipse(x, y, .05, .03, .4, 0, TAU); g.fill(); } g.restore(); } disc(g, .2, '#ff8a70'); },
  },
  mushroom: {
    L: 1.2, juice: '#f7e6cb', rough: .7, ground: 0, cy: .62,
    // Lies on its side and is cut lengthwise, so each slice has the classic mushroom outline.
    R: (s, a) => {
      const d = 2 * s - 1, x = Math.cos(a), y = Math.sin(a), k = Math.sqrt(Math.max(0, 1 - d * d));
      const cap = (x < 0 ? 1 / Math.sqrt((x / .62) ** 2 + (y / .62) ** 2) : 1 / Math.sqrt((x / .16) ** 2 + (y / .62) ** 2)) * k;
      const w = .24 * Math.sqrt(Math.max(0, 1 - (d / .42) ** 2));
      const stem = x > 0 && w > 0 ? Math.min(.72 / x, w / Math.max(.001, Math.abs(y))) : 0;
      return Math.max(cap, stem);
    },
    rad: 48,
    col: (() => { const a = C('#8a5230'), b = C('#f3e3cb'), c = C('#a86b42'); return (s, an, o) => Math.cos(an) > .12 ? o.copy(b) : mix(a, c, hash(Math.floor(s * 9), Math.floor(an * 5)) * .5, o); })(),
    face: (g) => { base(g, '#fff3dd'); g.strokeStyle = '#8a5230'; g.lineWidth = .16; g.beginPath(); g.arc(0, 0, .97, Math.PI * .46, Math.PI * 1.54); g.stroke(); g.strokeStyle = '#c99f74'; g.lineWidth = .035; g.beginPath(); g.ellipse(.02, 0, .22, .68, 0, Math.PI * .55, Math.PI * 1.45); g.stroke(); g.strokeStyle = '#ead3b0'; for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(-.2, i * .1); g.lineTo(0, i * .11); g.stroke(); } },
  },
  eggplant: {
    L: 3.1, juice: '#efe6b5', rough: .16, top: 'cap', ground: .75,
    R: (s) => (.62 - .3 * smooth(.3, .95, s)) * Math.sqrt(Math.max(0, 1 - Math.pow(1 - clamp(s / .28, 0, 1), 2))) * Math.sqrt(1 - smooth(.95, 1.01, s) * .8),
    col: (() => { const a = C('#4a1461'), b = C('#6d2587'); return (s, an, o) => mix(a, b, smooth(.7, 1, s), o); })(),
    face: (g) => { base(g, '#4a1461'); disc(g, .93, '#f7f1cf'); disc(g, .74, '#efe5b4'); seeds(g, 16, .5, .055, .028, '#b99a5a'); seeds(g, 10, .3, .05, .025, '#b99a5a', .3); },
  },
  capsicum: {
    L: 1.75, juice: '#8fe36b', rough: .2, top: 'stem', ground: 0,
    R: (s, a) => .68 * Math.pow(round(clamp(s, 0, 1), 3.2), .9) * (1 + .085 * Math.cos(a * 4) * (.6 + .4 * Math.abs(2 * s - 1))),
    col: (() => { const a = C('#1f9b35'), b = C('#56c43f'); return (s, an, o) => mix(a, b, smooth(.4, 1, Math.cos(an * 4) * .5 + .5) * .55, o); })(),
    face: (g) => { base(g, '#1f9b35'); disc(g, .9, '#a6e07a'); for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * TAU / 4 + TAU / 8); g.fillStyle = '#3f8f32'; g.beginPath(); g.ellipse(.44, 0, .32, .27, 0, 0, TAU); g.fill(); g.restore(); } disc(g, .2, '#eaf7c2'); seeds(g, 12, .24, .05, .04, '#fff6cf'); },
  },
  corn: {
    L: 3.0, juice: '#ffe36b', rough: .35, top: 'husk', ground: 0, rings: 60, rad: 36,
    R: (s, a) => .5 * Math.pow(round(.5 + s * .5, 2.4), .8) * .999 * Math.sqrt(smooth(-.03, .12, 1 - s) * .5 + .5) * (1 + .05 * Math.abs(Math.cos(a * 6)) * Math.abs(Math.sin(s * 44))),
    flip: true,
    col: (() => { const a = C('#ffcf24'), b = C('#e79a08'); return (s, an, o) => mix(b, a, smooth(.05, .55, Math.abs(Math.cos(an * 6)) * Math.abs(Math.sin(s * 44))), o); })(),
    face: (g) => { base(g, '#f5b914'); disc(g, .98, '#ffd42e'); g.strokeStyle = '#dd9a10'; g.lineWidth = .035; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * .55, Math.sin(a) * .55); g.lineTo(Math.cos(a), Math.sin(a)); g.stroke(); } disc(g, .58, '#f6e7ae'); ring(g, .55, .05, '#e2c271'); disc(g, .24, '#fffbe4'); },
  },
  onion: {
    L: 1.35, juice: '#f2c7e6', rough: .3, top: 'root', ground: 0,
    R: (s) => .68 * (round(s, 2) * (1 - .1 * smooth(.75, 1, s)) + .1 * smooth(.9, 1, s) * (1 - smooth(.985, 1, s))),
    col: (() => { const a = C('#a82a62'), b = C('#d9699a'); return (s, an, o) => mix(a, b, smooth(.5, 1, Math.cos(an * 12) * .5 + .5) * .6, o); })(),
    face: (g) => { base(g, '#a82a62'); disc(g, .94, '#fbeaf4'); for (let r = .84; r > .12; r -= .15) ring(g, r, .035, '#c9578f'); disc(g, .1, '#f3cfe2'); },
  },
};

const skinMat = {}, faceMat = {};
for (const k in VEG) VEG[k].name = k;

export function materials(v) {
  if (!skinMat[v.name]) {
    skinMat[v.name] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: v.rough, metalness: 0 });
    faceMat[v.name] = new THREE.MeshStandardMaterial({ map: canvasTex(v.face), roughness: .45 });
  }
  return [skinMat[v.name], faceMat[v.name]];
}

const Rat = (v, s, a) => v.flip ? v.R(1 - s, a) : v.R(s, a);
export function centreY(v, s) {
  if (v.cy) return v.cy;
  if (v.max === undefined) { v.max = 0; for (let i = 0; i <= 40; i++) v.max = Math.max(v.max, Rat(v, i / 40, -Math.PI / 2)); }
  return v.max + (Rat(v, clamp(s, .02, .98), -Math.PI / 2) - v.max) * v.ground;
}

// Closed mesh of the part s0..s1. The origin is the centre of the part: z=0 is its middle, y=0 its axis.
export function partGeometry(v, s0, s1) {
  const rad = v.rad || RAD, n = Math.max(1, Math.ceil((s1 - s0) * (v.rings || 26)));
  const mid = (s0 + s1) / 2, cm = centreY(v, mid);
  const pos = [], col = [], uv = [], idx = [], c = new THREE.Color();
  for (let i = 0; i <= n; i++) {
    const s = s0 + (s1 - s0) * i / n, z = (mid - s) * v.L, dy = centreY(v, s) - cm;
    for (let j = 0; j <= rad; j++) {
      const a = -Math.PI / 2 + j / rad * TAU, r = Math.max(.004, Rat(v, s, a));
      pos.push(Math.cos(a) * r, Math.sin(a) * r + dy, z);
      v.col(s, a, c); col.push(c.r, c.g, c.b); uv.push(0, 0);
    }
  }
  const w = rad + 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < rad; j++) {
    const a = i * w + j, b = a + 1, d = a + w, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  const skinCount = idx.length;
  const g = new THREE.BufferGeometry();
  // Smooth skin normals are computed first; flat caps are appended after.
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const nor = Array.from(g.attributes.normal.array);
  for (let i = 0; i <= n; i++) { // weld the seam
    const a = i * w * 3, b = a + rad * 3;
    for (let k = 0; k < 3; k++) nor[a + k] = nor[b + k] = (nor[a + k] + nor[b + k]) / 2;
  }
  for (const [s, dir] of [[s0, 1], [s1, -1]]) {
    const z = (mid - s) * v.L, dy = centreY(v, s) - cm, o = pos.length / 3;
    pos.push(0, dy, z); nor.push(0, 0, dir); col.push(1, 1, 1); uv.push(.5, .5);
    for (let j = 0; j <= rad; j++) {
      const a = -Math.PI / 2 + j / rad * TAU, r = Math.max(.004, Rat(v, s, a));
      pos.push(Math.cos(a) * r, Math.sin(a) * r + dy, z); nor.push(0, 0, dir); col.push(1, 1, 1);
      uv.push(.5 + Math.cos(a) * .5, .5 + Math.sin(a) * .5);
      if (j) dir > 0 ? idx.push(o, o + j, o + j + 1) : idx.push(o, o + j + 1, o + j);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(idx); out.addGroup(0, skinCount, 0); out.addGroup(skinCount, idx.length - skinCount, 1);
  g.dispose();
  return out;
}

const std = (color, roughness = .6) => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide });
const leafM = std('#3fa535'), darkLeaf = std('#2c7d2c'), huskM = std('#9ccb52'), rootM = std('#d8b98a');
const leafG = (() => { const g = new THREE.SphereGeometry(.5, 8, 6); g.scale(.28, .12, 1); g.translate(0, 0, -.45); return g; })();
const starG = (() => { const g = new THREE.SphereGeometry(.5, 6, 4); g.scale(.22, .08, .75); g.translate(0, 0, .3); return g; })();
const stemG = new THREE.CylinderGeometry(.07, .1, .34, 8).rotateX(Math.PI / 2).translate(0, 0, -.14);
const capG = new THREE.ConeGeometry(.36, .5, 10, 1, true).rotateX(-Math.PI / 2).translate(0, 0, .05);

// Leaves, stalks and husks at the far end. Placed relative to the end of the vegetable.
export function topper(v) {
  const g = new THREE.Group(), add = (geo, m, fn) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; fn && fn(o); g.add(o); return o; };
  if (v.top === 'leaf') for (let i = 0; i < 7; i++) add(leafG, i % 2 ? leafM : darkLeaf, o => { o.rotation.set(.25 + (i % 3) * .22, (i - 3) * .24, 0); o.scale.setScalar(1 + (i % 3) * .18); });
  if (v.top === 'star') { for (let i = 0; i < 6; i++) add(starG, darkLeaf, o => { const p = new THREE.Group(); p.rotation.z = i / 6 * TAU; o.rotation.x = -Math.PI / 2 + .35; o.position.z = -.02; p.add(o); g.add(p); }); add(stemG, leafM); }
  if (v.top === 'stem') add(stemG, darkLeaf, o => o.scale.set(1.3, 1.3, 1.4));
  if (v.top === 'cap') { add(capG, leafM, o => { o.position.z = .12; o.scale.set(1.15, 1.15, 1.1); }); add(stemG, darkLeaf, o => o.position.z = -.12); }
  if (v.top === 'husk') for (let i = 0; i < 8; i++) add(leafG, i % 2 ? huskM : leafM, o => { const a = i / 8 * TAU; o.position.set(Math.cos(a) * .26, Math.sin(a) * .26, .35); o.rotation.set(Math.sin(a) * .22, -Math.cos(a) * .22, a + Math.PI / 2, 'ZYX'); o.rotation.set(Math.sin(a) * .25, -Math.cos(a) * .25, 0); o.scale.set(1.5, 2.2, 1.15); });
  if (v.top === 'root') for (let i = 0; i < 6; i++) add(starG, rootM, o => { o.rotation.set(Math.PI + (i % 3 - 1) * .4, (i - 2.5) * .22, 0); o.scale.set(.3, .5, .7); });
  return g;
}
