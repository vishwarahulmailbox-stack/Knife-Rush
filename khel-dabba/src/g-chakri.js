// Chakri: throw knives into a spinning wheel without hitting the ones already there.
import { THREE, Stage, M, tex, mesh, rnd, TAU, wood, pick } from './stage.js';

const R = 1.3, CY = 1.75, HIT = .2;
const discs = [
  ['wood', ['#d9a25f', '#8a5128', '#b9793f'], g => { g.fillStyle = '#e2b071'; g.fillRect(-1, -1, 2, 2); for (let r = .94; r > .05; r -= .075) { g.strokeStyle = `rgba(126,72,30,${rnd(.35, .7)})`; g.lineWidth = rnd(.012, .03); g.beginPath(); for (let a = 0; a <= 64; a++) { const t = a / 64 * TAU, q = r + Math.sin(t * 3 + r * 9) * .012; g.lineTo(Math.cos(t) * q, Math.sin(t) * q); } g.stroke(); } g.strokeStyle = '#8a5128'; g.lineWidth = .025; for (const a of [.4, 2.1, 4.6]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * .6, Math.sin(a) * .6); g.stroke(); } }],
  ['melon', ['#e8383f', '#2f9a48', '#f9b0a6'], g => { g.fillStyle = '#2f9a48'; g.fillRect(-1, -1, 2, 2); for (const [r, c] of [[.95, '#dff2c0'], [.87, '#ff8a80'], [.82, '#ef414a']]) { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); } g.fillStyle = '#2f1a20'; for (let i = 0; i < 22; i++) { const a = i * 2.4, r = .25 + (i % 3) * .19; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); g.rotate(a); g.beginPath(); g.ellipse(0, 0, .045, .024, 0, 0, TAU); g.fill(); g.restore(); } }],
  ['orange', ['#ff9a2e', '#f27a0c', '#ffd08a'], g => { g.fillStyle = '#f27a0c'; g.fillRect(-1, -1, 2, 2); g.fillStyle = '#ffe9c2'; g.beginPath(); g.arc(0, 0, .95, 0, TAU); g.fill(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10; g.fillStyle = i % 2 ? '#ffa02e' : '#ff9320'; g.beginPath(); g.moveTo(Math.cos(a + .31) * .1, Math.sin(a + .31) * .1); g.arc(0, 0, .86, a + .05, a + .58); g.closePath(); g.fill(); } }],
  ['roti', ['#f3d9a4', '#c98f47', '#fff0cc'], g => { g.fillStyle = '#dba55c'; g.fillRect(-1, -1, 2, 2); g.fillStyle = '#f1d6a0'; g.beginPath(); g.arc(0, 0, .95, 0, TAU); g.fill(); for (let i = 0; i < 46; i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * .85; g.fillStyle = `rgba(130,74,26,${rnd(.2, .7)})`; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, rnd(.02, .085), rnd(.02, .07), a, 0, TAU); g.fill(); } }],
];
function knife() {
  const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.13, -.16, .13, -.72); s.lineTo(-.12, -.72); s.lineTo(-.12, -.2); s.closePath();
  g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .012 }), M('#eef4f8', .24, .45), 0, 0, -.015));
  g.add(mesh(new THREE.BoxGeometry(.32, .07, .13), M('#f0b541', .3, .8), 0, -.75, 0), mesh(new THREE.CapsuleGeometry(.075, .42, 4, 12), M('#7b2f3b', .45), 0, -1.03, 0), mesh(new THREE.SphereGeometry(.09, 12, 10), M('#f0b541', .3, .8), 0, -1.32, 0)); return g;
}
export function chakri(A) {
  const rr = A.rng, KN = A.int(5, 10), PRE = A.level < 4 ? 0 : A.int(1, 4), SP = A.mix(1.15, 3.5), MODE = A.level < 5 ? 0 : A.level < 9 ? 1 : 1 + Math.floor(rr() * (A.level < 20 ? 2 : 4)), SIGN = rr() < .5 ? -1 : 1;
  const st = new Stage({ sky: '#2c3f6b', fog: null, hemi: ['#e8f0ff', '#8a5a6a', 1.5], sun: [-3, 5, 8], at: [0, 1, 0], box: 5, cam: [0, .75, 8.4], look: [0, .75, 0], hf: 26, floor: -9, gravity: 11 });
  const bt = tex(512, 512, (g, w) => { g.translate(w / 2, w / 2); for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#2c3f6b' : '#344a7c'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, w, i * TAU / 24, (i + 1) * TAU / 24); g.fill(); } });
  const rays = mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshBasicMaterial({ map: bt }), 0, CY, -2.2, false); st.add(rays);
  const sh = mesh(new THREE.PlaneGeometry(14, 16), new THREE.ShadowMaterial({ opacity: .3 }), 0, 0, -1.2, false); st.add(sh);
  const s = { lv: 0, need: 0, rot: 0, w: 0, t: 0, stuck: [], fruit: [], fly: null, hearts: 3, cd: 0, wait: 0, debris: [], bump: 0 };
  const wheel = new THREE.Group(); wheel.position.set(0, CY, 0); st.add(wheel); const hand = knife(); st.add(hand);
  const lemonM = M('#ffdd2e', .4), leafM = M('#3f9a4a', .7);
  function put(group, ang, r, o) { o.position.set(Math.cos(ang) * r, Math.sin(ang) * r, 0); o.rotation.z = ang + Math.PI / 2; group.add(o); }
  function stage() {
    while (wheel.children.length) wheel.remove(wheel.children[0]); s.stuck = []; s.fruit = []; s.d = discs[(A.level - 1) % discs.length];
    const t = tex(512, 512, (g, w) => { g.translate(w / 2, w / 2); g.scale(w / 2, w / 2); s.d[2](g); });
    const b = mesh(new THREE.CylinderGeometry(R, R, .42, 56).rotateX(Math.PI / 2), [M(s.d[1][1], .8), new THREE.MeshStandardMaterial({ map: t, roughness: .7 }), M(s.d[1][0])]); wheel.add(b);
    s.need = KN; s.tot = s.need; 
    const pre = PRE, off = rnd(0, TAU); for (let i = 0; i < pre; i++) stick(off + i * TAU / pre);
    const fr = 1 + (A.level % 3); for (let i = 0; i < fr; i++) { const a = off + (i + .5) * TAU / Math.max(fr, pre || 1) + .1; const l = new THREE.Group(); const m = mesh(new THREE.SphereGeometry(.17, 18, 12), lemonM, 0, -.14, 0); m.scale.set(.9, 1.15, .9); l.add(m, mesh(new THREE.SphereGeometry(.05, 8, 6), leafM, .02, -.35, 0)); put(wheel, a, R, l); s.fruit.push({ a: a % TAU, o: l }); }
    pips();
  }
  const pips = () => { A.goal(`${s.need} to throw`); A.pips(s.need, s.tot, 'arrow'); A.note('<i style="display:flex;gap:5px">' + [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" style="stroke:none;fill:${i < s.hearts ? '#ff6a5c' : '#75586b'}"><path d="M12 21C5 15 2 11.500 2 8a5 5 0 0110-1.500A5 5 0 0122 8c0 3.500-3 7-10 13z"/></svg>`).join('') + '</i>'); };
  function stick(a) { const k = knife(); put(wheel, a, R - .34, k); s.stuck.push(((a % TAU) + TAU) % TAU); }
  stage();
  const diff = (a, b) => Math.abs(((a - b + Math.PI * 3) % TAU) - Math.PI);
  const local = () => ((-Math.PI / 2 - s.rot) % TAU + TAU) % TAU;
  const speed = () => { const b = SP * SIGN; return MODE < 2 ? b : MODE === 2 ? b * (.8 + .6 * Math.sin(s.t * 1.2)) : MODE === 3 ? b * 1.35 * Math.sin(s.t * .85) : b * (Math.sin(s.t * .9) > -.25 ? 1.1 : -.7); };
  function hitWheel() {
    const a = local();
    if (s.stuck.some(k => diff(k, a) < HIT)) { s.fly = { bounce: 1, vy: -5, vx: rnd(-3, 3) }; s.hearts--; pips(); A.sfx.clang(); A.buzz([50, 30, 80]); A.flash(); st.shake = .35; st.burst('#ffd76a', 14, 0, CY - R - .4, .2); if (s.hearts <= 0) A.lose('Knives clashed', `${s.need} knives were left`); return; }
    stick(a); s.fly = null; s.need--; s.bump = .12; A.sfx.thud(); A.buzz(16); st.burst(s.d[1], 10, 0, CY - R, .2, { power: .6 }); const p = st.toScreen(.5, CY - R - .2, 0); A.add(10, p[0], p[1]);
    const f = s.fruit.find(f => !f.x && diff(f.a, a) < .24); if (f) { f.x = 1; wheel.remove(f.o); A.add(25, p[0], p[1] - 50, 'Lemon +25', true); A.sfx.good(6); st.burst(['#ffdd2e', '#fff7b8'], 22, 0, CY - R, .3); }
    pips(); if (s.need <= 0) { s.wait = 1.1; const b = 20 + A.level; A.add(b, innerWidth / 2, innerHeight * .34, 'Cracked! +' + b, true); A.win(s.hearts, 1.1); A.buzz(60); st.shake = .3; burstWheel(); }
  }
  function burstWheel() {
    const kids = [...wheel.children]; for (let i = 0; i < 6; i++) { const t = kids[0].material, m = mesh(new THREE.CylinderGeometry(R, R, .42, 10, 1, false, i * TAU / 6, TAU / 6).rotateX(Math.PI / 2), t); const a = s.rot; m.rotation.z = a; m.position.set(0, CY, 0); st.add(m); s.debris.push({ o: m, vx: Math.sin(i * TAU / 6 + .5 + 0) * 3.4, vy: rnd(1.5, 5), w: rnd(-4, 4) }); }
    for (const k of kids.slice(1)) { const p = new THREE.Vector3(); k.getWorldPosition(p); const r = k.rotation.z + s.rot; wheel.remove(k); st.add(k); k.position.copy(p); k.rotation.z = r; s.debris.push({ o: k, vx: p.x * 3 + rnd(-1, 1), vy: rnd(1, 5), w: rnd(-8, 8) }); }
    while (wheel.children.length) wheel.remove(wheel.children[0]); st.burst(s.d[1], 60, 0, CY, .3, { power: 1.4, spread: .9, size: 1.5 });
  }
  return {
    s, st, resize: () => st.resize(),
    down() { if (s.fly || s.wait > 0 || s.cd > 0 || s.need <= 0 || s.hearts <= 0) return; s.fly = { y: -2.1 }; s.cd = .09; A.sfx.flip(); },
    update(dt) {
      s.t += dt; s.cd -= dt; st.update(dt); rays.rotation.z -= dt * .06; s.rot += speed() * dt * (s.wait > 0 ? 0 : 1); wheel.rotation.z = s.rot; s.bump = Math.max(0, s.bump - dt); wheel.position.y = CY + s.bump * .7;
      if (s.fly && s.fly.bounce) { const f = s.fly; f.vy -= 14 * dt; hand.position.y += f.vy * dt; hand.position.x += f.vx * dt; hand.rotation.z += 13 * dt; if (hand.position.y < -4.5) { s.fly = null; hand.position.x = 0; hand.rotation.z = 0; s.rise = 0; } }
      else if (s.fly) { s.fly.y += 34 * dt; hand.position.set(0, s.fly.y, 0); if (s.fly.y >= CY - R + .3) { hitWheel(); if (!s.fly) s.rise = 0; } }
      if (!s.fly) { s.rise = Math.min(1, (s.rise || 0) + dt * 9); hand.position.set(0, -3.1 + s.rise, 0); hand.visible = s.need > 0 && s.wait <= 0; }
      for (let i = s.debris.length - 1; i >= 0; i--) { const d = s.debris[i]; d.vy -= 13 * dt; d.o.position.x += d.vx * dt; d.o.position.y += d.vy * dt; d.o.position.z += dt; d.o.rotation.z += d.w * dt; if (d.o.position.y < -7) { st.remove(d.o); s.debris.splice(i, 1); } }
      
    },
    render: () => st.render(), dispose: () => st.dispose(),
    bot(t, e = 1) { s.idle = s.fly ? 0 : (s.idle || 0) + 1; if (s.fly || s.wait > 0 || s.cd > 0) return; const a = ((-Math.PI / 2 - s.rot - speed() * (.09 + rnd(-.035, .035) * e)) % TAU + TAU) % TAU; if (s.stuck.every(k => diff(k, a) > (s.idle > 240 ? .23 : .3)) && Math.random() < .12) this.down(); },
  };
}
