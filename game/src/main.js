import * as THREE from 'three';
import { World } from './world.js';
import { VEG, materials, partGeometry, centreY, topper } from './veg.js';
import { Course, LEVELS, HURDLE } from './levels.js';
import { sfx, buzz, unlock, suspend, resume, prefs } from './audio.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);
const MULT = [1, 2, 3, 5], TOP = 1.95, starsAt = p => [p, (p + .95) / 2, .95];
const COLORS = { tray: '#cfd8de', stone: '#8a8d95', belan: '#8c4a26' };

// ---------- saved progress ----------
let save = { unlocked: 1, stars: [], best: 0, prefs: {} };
try { save = Object.assign(save, JSON.parse(localStorage.getItem('knife-rush') || '{}')); } catch (e) { }
Object.assign(prefs, save.prefs);
while (save.unlocked < LEVELS.length && save.stars[save.unlocked - 1]) save.unlocked++; // levels added in an update
const store = () => { save.prefs = { ...prefs }; try { localStorage.setItem('knife-rush', JSON.stringify(save)); } catch (e) { } };

let world;
try { world = new World($('c')); } catch (e) { $('err').hidden = false; throw e; }

// ---------- game state ----------
const G = { state: 'home', level: 0, objs: [], slices: [] };
const K = { y: TOP, p: -1, top: TOP, hold: false, cut: false, tap: false, tilt: 0, enter: 1, safe: 0 };

function clear() {
  for (const o of G.objs) drop(o); for (const s of G.slices) { world.scene.remove(s.m); s.m.geometry.dispose(); }
  G.objs = []; G.slices = [];
}
function drop(o) { world.scene.remove(o.g); if (o.mesh) o.mesh.geometry.dispose(); }

function start(level, demo = false) {
  clear();
  Object.assign(G, { level, demo, course: new Course(level), dist: 0, next: 0, score: 0, lives: 3, mult: 0, gauge: 0, slicesN: 0, cutLen: 0, passLen: 0, slow: 0, t: 0, ending: 0, bestMult: 1, coached: 0 });
  Object.assign(K, { y: TOP, p: -1, top: TOP, hold: false, enter: 1, safe: 0 });
  if (!demo) { G.state = 'play'; show(null); $('lvl').textContent = level === null ? 'Endless' : 'Level ' + (level + 1); hud(true); }
}

function spawn(it) {
  const o = { ...it, g: null };
  if (it.kind === 'veg') {
    const v = VEG[it.type]; o.v = v; o.s0 = 0; o.cuts = 0; o.g = new THREE.Group();
    o.mesh = new THREE.Mesh(partGeometry(v, 0, 1), materials(v)); o.mesh.castShadow = o.mesh.receiveShadow = true;
    o.g.add(o.mesh); o.mesh.position.set(0, centreY(v, .5), -.5 * v.L);
    if (v.top) { o.topper = topper(v); o.topper.position.set(0, centreY(v, .97), -v.L * .985); o.g.add(o.topper); }
    o.x = 0;
  } else { o.g = world.hurdle[it.type](); o.H = HURDLE[it.type]; }
  world.scene.add(o.g); G.objs.push(o);
}

function chop() {
  let hit = null;
  for (const o of G.objs) {
    if (o.kind !== 'veg') continue;
    const s = o.z / o.v.L; if (s <= o.s0 + .02 || s >= 1) continue;
    hit = o; const v = o.v, th = (s - o.s0) * v.L;
    // the cut piece
    const mid = (o.s0 + s) / 2, m = new THREE.Mesh(partGeometry(v, o.s0, s), materials(v)); m.castShadow = m.receiveShadow = true;
    const y0 = centreY(v, mid), R = y0, flat = th < .95;
    m.position.set(0, y0, o.z - mid * v.L); world.scene.add(m);
    G.slices.push({ m, t: 0, y0, z: m.position.z, x: 0, flat, ang: flat ? rnd(1.12, 1.34) : 0, R, th, dx: rnd(-.3, .3), dz: flat ? R * .85 + rnd(.1, .5) : .12, yaw: rnd(-.35, .35), n: G.slicesN });
    // what is left
    o.s0 = s; o.cuts++; o.mesh.geometry.dispose(); o.mesh.geometry = partGeometry(v, s, 1);
    const mm = (s + 1) / 2; o.mesh.position.set(0, centreY(v, mm), -mm * v.L);
    world.burst(v.juice, flat ? 7 : 4, 0, y0 * .7, .1, .8);
    if (flat) o.good = (o.good || 0) + th; score(o, th, s);
  }
  sfxIf(() => sfx.chop(!!hit)); if (hit && !G.demo) buzz(12);
}
const sfxIf = f => { if (!G.demo) f(); };

function score(o, th, s) {
  G.slicesN++; if (G.demo) return;
  G.gauge += .13; if (G.gauge >= 1) {
    if (G.mult < 3) { G.mult++; G.gauge = .35; G.bestMult = Math.max(G.bestMult, MULT[G.mult]); sfx.combo(G.mult + 1); const c = $('combo'); c.classList.remove('up'); void c.offsetWidth; c.classList.add('up'); pop(MULT[G.mult] + 'x Combo!', true, 4.2); } else G.gauge = 1;
  }
  const pts = (th < .95 ? 10 : 5) * MULT[G.mult]; G.score += pts;
  if (o.cuts % 4 === 1) pop('+' + pts, false, 1.2);
}

function smash(o) {
  o.hit = true; o.fade = 0; K.p = -1; K.enter = 0; K.y = TOP; K.top = TOP; K.safe = .9;
  world.shatter(o.H.h); world.burst(COLORS[o.type], 14, 0, o.H.h, 0, 1.1, 3);
  if (G.demo) return;
  G.lives--; G.mult = 0; G.gauge = 0; G.slow = .55; sfx.clang(); buzz([60, 40, 120]);
  const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  if (G.lives <= 0) { G.state = 'ending'; G.ending = 1.1; G.won = false; K.hold = false; }
}

// Used on the home screen, and by the automatic play test.
function bot(sp) {
  let want = false;
  for (const o of G.objs) {
    if (o.kind === 'hurdle' && !o.hit) { const front = o.z + o.H.half + o.H.amp; if (front > -sp * .2 && o.z - o.H.half - o.H.amp < .12) return false; }
    if (o.kind === 'veg' && o.z > 0 && o.z - o.L < 0) want = true;
  }
  return want;
}

function step(real) {
  let dt = real; if (G.slow > 0) { G.slow -= real; dt *= .22; }
  G.t += dt;
  const sp = G.course.speedAt(G.dist), moving = !(G.state === 'over'), d = moving ? sp * dt : 0;
  G.dist += d; world.scroll(d);
  if (G.demo || G.auto) K.hold = bot(sp);

  // spawn and move
  G.course.fill(G.dist + 60);
  while (G.next < G.course.items.length && G.course.items[G.next].d < G.dist + 33) spawn(G.course.items[G.next++]);
  let near = null;
  for (let i = G.objs.length - 1; i >= 0; i--) {
    const o = G.objs[i]; o.z = G.dist - o.d;
    if (o.kind === 'hurdle') {
      if (o.H.amp) { const off = Math.sin(G.t * 3 + o.ph) * o.H.amp; o.z += off; o.g.userData.roll.rotation.x = (off) / .32; }
      if (o.hit) { o.fade += dt; o.g.position.y = -Math.min(2, o.fade * o.fade * 5) * (o.fade > .25 ? 1 : 0); if (o.fade > .8) o.g.visible = false; }
      else if (o.z < 0 && (!near || o.z > near.z)) near = o;
    } else if (!o.done && o.z - o.L > 0) {
      o.done = true; const tail = (1 - o.s0) * o.L; G.passLen += o.L; if (tail < .95 && o.cuts) o.good = (o.good || 0) + tail;
      const r = Math.min(1, (o.good || 0) / o.L); G.cutLen += r * o.L;
      if (!G.demo && G.state === 'play') { if (r > .93 && o.cuts > 2) { G.score += 25 * MULT[G.mult]; pop('Perfect!', true, 2.9); sfx.perfect(); } else if (r < .3) { G.gauge = 0; if (G.mult) G.mult--; } }
    }
    o.g.position.z = o.z;
    if (o.z - (o.L || 1) > 9) { drop(o); G.objs.splice(i, 1); }
  }

  knife(dt, sp);

  for (let i = G.slices.length - 1; i >= 0; i--) {
    const s = G.slices[i], m = s.m; s.t += dt; s.z += d;
    const k = clamp(s.t / .34, 0, 1), e = k * k * (3 - 2 * k), hop = Math.sin(k * Math.PI) * .32, rest = s.flat ? s.R * Math.cos(s.ang) * .55 + s.th * .5 + .05 : s.y0;
    m.position.set(s.dx * e, s.y0 + (rest - s.y0) * e + hop, s.z + s.dz * e); m.rotation.set(s.ang * e, s.yaw * e, 0, 'YXZ');
    if (m.position.z > 8.5) { world.scene.remove(m); m.geometry.dispose(); G.slices.splice(i, 1); }
  }
  world.update(dt, d / Math.max(dt, .0001));

  if (G.demo) return;
  if (G.state === 'play') {
    G.gauge -= dt * .1; if (G.gauge < 0) { if (G.mult > 0) { G.mult--; G.gauge = .6; } else G.gauge = 0; }
    coach(near, sp);
    if (!G.course.endless && G.dist > G.course.end) { G.state = 'ending'; G.ending = .9; G.won = true; K.hold = false; for (let i = 0; i < 4; i++) world.burst(['#ffc233', '#e63b2e', '#2aada5', '#fff6e6'][i], 26, 0, 1.2, 1, 1.7, 4); }
    draw();
  } else if (G.state === 'ending') { draw(); G.ending -= real; if (G.ending <= 0) finish(); }
}

function knife(dt, sp) {
  const period = clamp(.37 / sp, .054, .086);
  K.safe = Math.max(0, K.safe - dt); K.enter = Math.min(1, K.enter + dt * 2.6);
  if (K.p < 0) {
    if ((K.hold || K.tap) && K.enter >= 1 && G.state !== 'ending') { K.p = 0; K.cut = false; K.start = K.y; }
    else { K.y += (TOP - K.y) * Math.min(1, dt * 22); K.tilt += (0.1 - K.tilt) * Math.min(1, dt * 14); }
  }
  if (K.p >= 0) {
    // Letting go before the blade lands lifts it at once, except on a quick tap, which always chops once.
    if (!K.hold && !K.tap && !K.cut) { K.p = -1; }
    else {
      K.p += dt / period;
      if (K.p >= .5 && !K.cut) {
        K.cut = true; K.tap = false; K.y = 0; const h = blocking(); if (h) return smash(h), pose(); chop();
      }
      if (K.p >= 1) { K.y = 1; K.p = -1; }
      else K.y = K.p < .5 ? (K.start || TOP) * (1 - Math.sin(K.p * Math.PI)) : 1 - Math.sin(K.p * Math.PI);
      K.tilt = .1 * K.y;
    }
  }
  const h = blocking(); if (h && K.y < h.H.h - .06) smash(h);
  pose();
}
function blocking() {
  if (K.safe > 0) return null;
  return G.objs.find(o => o.kind === 'hurdle' && !o.hit && Math.abs(o.z) < o.H.half - .05);
}
function pose() {
  const k = world.knife, e = 1 - Math.pow(1 - K.enter, 3);
  k.position.set(.1 + (1 - e) * 5, K.y + .015 + (1 - e) * 1.5, 0); k.rotation.z = K.tilt + (1 - e) * -.5; k.rotation.x = -.04;
}

// ---------- interface ----------
const KN = '<svg viewBox="0 0 34 18"><path d="M2 8C7 14 13 15 20 15h1V5H9C6 5 4 6 2 8zM21 6h9a2 2 0 012 2v0a2 2 0 01-2 2h-9z"/></svg>';
const STARP = '<path d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.9z"/>';
const star = on => `<svg viewBox="0 0 24 24" class="st ${on ? 'on' : ''}">${STARP}</svg>`;
$('lives').innerHTML = KN.repeat(3);
const shown = {};
const set = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
function hud(on) { $('hud').hidden = !on; $('pops').innerHTML = ''; if (on) draw(); }
function draw() {
  set('score', G.score); set('mult', MULT[G.mult] + 'x');
  $('ring').style.strokeDashoffset = 163.4 * (1 - clamp(G.gauge, 0, 1));
  $('bar').style.transform = `scaleX(${G.course.endless ? clamp(G.score / Math.max(1, save.best), 0, 1) : clamp(G.dist / G.course.end, 0, 1)})`;
  if (shown.l !== G.lives) { shown.l = G.lives;[...$('lives').children].forEach((e, i) => e.classList.toggle('gone', i >= G.lives)); }
}
const V = new THREE.Vector3();
function pop(text, gold, y) {
  const box = $('pops'); if (box.children.length > 7) box.firstChild.remove();
  V.set(gold ? 0 : rnd(-.8, .8), y, .4).project(world.camera);
  const e = document.createElement('div'); e.className = 'pop' + (gold ? ' gold' : ''); e.textContent = text;
  e.style.left = clamp((V.x + 1) * 50, 18, 82) + '%'; e.style.top = (1 - V.y) * 50 + '%'; e.onanimationend = () => e.remove(); box.append(e);
}
function coach(near, sp) { // first level only
  const c = $('coach'); let t = '', warn = false;
  if (G.level === 0) {
    const gap = near ? (-near.z - near.H.half) / sp : 9;
    const over = G.objs.some(o => o.kind === 'hurdle' && !o.hit && Math.abs(o.z) < o.H.half + .2);
    if (over || gap < .95) { t = 'Release! Let it pass'; warn = true; } else if (G.objs.some(o => o.kind === 'veg' && o.z > -2.5 && o.z - o.L < -.3)) t = 'Hold to chop';
    if (G.passLen > 22) t = '';
  }
  if (shown.coach !== t) { shown.coach = t; if (t) c.textContent = t; c.classList.toggle('on', !!t); c.classList.toggle('warn', warn); }
}

function show(id) { for (const s of ['home', 'levels', 'pause', 'result']) $(s).hidden = s !== id; }
function home() {
  hud(false); G.state = 'home'; const n = Math.min(save.unlocked, LEVELS.length);
  $('playBtn').textContent = 'Play level ' + n; $('best').textContent = 'Endless best: ' + save.best; $('best').hidden = !save.best;
  document.querySelectorAll('.tog').forEach(b => { const on = prefs[b.dataset.p]; b.classList.toggle('off', !on); b.setAttribute('aria-pressed', on); });
  show('home'); start(null, true);
}
function levels() {
  const g = $('grid'); g.innerHTML = '';
  LEVELS.forEach((_, i) => {
    const b = document.createElement('button'), open = i < save.unlocked, n = save.stars[i] || 0; b.disabled = !open; b.className = i === save.unlocked - 1 ? 'now' : '';
    b.setAttribute('aria-label', `Level ${i + 1}, ${open ? n + ' stars' : 'locked'}`);
    b.innerHTML = open ? `${i + 1}<span>${[1, 2, 3].map(k => star(k <= n)).join('')}</span>` : '<svg class="lock" viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0110 0v3h1a1 1 0 011 1v9a1 1 0 01-1 1H6a1 1 0 01-1-1v-9a1 1 0 011-1zm2.500 0h5V7a2.500 2.500 0 00-5 0z"/></svg>';
    b.onclick = () => { unlock(); sfx.click(); start(i); }; g.append(b);
  });
  show('levels'); const now = g.querySelector('.now'); if (now) g.scrollTop = now.offsetTop - g.offsetTop - 120;
}
function finish() {
  G.state = 'over'; hud(false);
  const end = G.course.endless, pc = G.passLen ? G.cutLen / G.passLen : 0, need = end ? 0 : LEVELS[G.level].pass, STAR = starsAt(need), ok = !end && G.won && pc >= need, n = ok ? STAR.filter(s => pc >= s).length : 0;
  let title, msg = '';
  if (end) { const rec = G.score > save.best; if (rec) save.best = G.score; title = rec ? 'New best!' : 'Out of knives'; msg = rec ? '' : 'Best: ' + save.best; }
  else if (ok) { title = 'Level ' + (G.level + 1) + ' done!'; save.stars[G.level] = Math.max(save.stars[G.level] || 0, n); save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, G.level + 2)); msg = n < 3 ? `Chop ${Math.round(STAR[n] * 100)}% for ${n + 1} stars` : 'Every bit chopped. Superb!'; if (G.level === LEVELS.length - 1) msg = `All ${LEVELS.length} levels cleared! Try Endless.`; }
  else { title = G.won ? 'Too much left uncut' : 'Out of knives'; msg = G.won ? `Chop at least ${Math.round(need * 100)}% to pass` : 'Lift the knife before a hurdle'; }
  store(); $('rTitle').textContent = title; $('rMsg').textContent = msg; $('rMsg').hidden = !msg;
  $('rScore').textContent = G.score; $('rSlices').textContent = G.slicesN; $('rCut').textContent = end ? G.bestMult + 'x' : Math.round(pc * 100) + '%'; $('rCutL').textContent = end ? 'Top combo' : 'Chopped';
  const more = ok && G.level < LEVELS.length - 1; $('nextBtn').textContent = more ? 'Next level' : 'Play again'; $('againBtn').hidden = !more; G.more = more;
  $('stars').hidden = end; $('stars').innerHTML = star(0).repeat(3); show('result');
  if (ok) { sfx.win(); for (let i = 0; i < n; i++) setTimeout(() => { if (G.state === 'over') { $('stars').children[i].classList.add('on'); sfx.star(i); buzz(20); } }, 450 + i * 280); } else if (!end || G.score < save.best) sfx.lose(); else sfx.win();
}
function pause() { if (G.state !== 'play') return; G.state = 'pause'; K.hold = false; show('pause'); }
function unpause() { G.state = 'play'; show(null); last = 0; }

const click = (id, f) => $(id).addEventListener('click', () => { unlock(); sfx.click(); f(); });
click('playBtn', () => start(Math.min(save.unlocked, LEVELS.length) - 1)); click('endlessBtn', () => start(null)); click('levelsBtn', levels);
click('pauseBtn', pause); click('resumeBtn', unpause); click('restartBtn', () => start(G.level));
click('nextBtn', () => start(G.more ? G.level + 1 : G.level)); click('againBtn', () => start(G.level));
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { sfx.click(); home(); }));
document.querySelectorAll('.tog').forEach(b => b.addEventListener('click', () => { const p = b.dataset.p; prefs[p] = !prefs[p]; store(); unlock(); sfx.click(); if (p === 'vibrate') buzz(40); b.classList.toggle('off', !prefs[p]); b.setAttribute('aria-pressed', prefs[p]); }));

const down = () => { unlock(); if (G.state === 'play') { K.hold = true; K.tap = true; } }, up = () => { K.hold = false; };
$('c').addEventListener('pointerdown', e => { e.preventDefault(); down(); });
for (const n of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(n, up);
window.addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && G.state === 'play') { e.preventDefault(); down(); } }); window.addEventListener('keyup', e => e.code === 'Space' && up());
window.addEventListener('contextmenu', e => e.preventDefault()); window.addEventListener('resize', () => { world.resize(); world.render(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); suspend(); } else { resume(); last = 0; } });
// Called by the Android back button. Returns false when the app should close.
window.onAndroidBack = () => { if (G.state === 'play') return pause(), true; if (G.state === 'pause') return unpause(), true; if (G.state === 'ending') return true; if (!$('home').hidden) return false; home(); return true; };

// ---------- main loop ----------
let last = 0, slow = 0, frames = 0;
function loop(t) {
  requestAnimationFrame(loop); if (window.__manual) return;
  const raw = last ? (t - last) / 1000 : .016; last = t; const dt = Math.min(.05, raw);
  if (G.state !== 'pause') {
    // two half steps keep fast chops accurate on slow phones
    const n = dt > .02 ? 2 : 1; for (let i = 0; i < n; i++) if (G.state !== 'pause') step(dt / n);
    world.render();
  }
  if (raw < .2) { frames++; if (raw > .024) slow++; if (frames >= 90) { if (slow > 50) world.lowerQuality(); frames = slow = 0; } }
}
home(); requestAnimationFrame(loop);
if (location.hash === '#test') window.__kr = { G, K, step, world, start, home, finish, down, up, save };
