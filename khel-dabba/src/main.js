import { GAMES } from './games.js';
import { sfx, buzz, unlock, suspend, resume, prefs } from './audio.js';
import { lowerQuality, clamp, lerp } from './stage.js';
import { ease, seeded, LAST } from './level.js';

const $ = id => document.getElementById(id);
let save = { levels: {}, plays: {}, prefs: {} };
try { save = Object.assign(save, JSON.parse(localStorage.getItem('khel-dabba') || '{}')); } catch (e) { }
Object.assign(prefs, save.prefs);
const store = () => { save.prefs = { ...prefs }; try { localStorage.setItem('khel-dabba', JSON.stringify(save)); } catch (e) { } };
const knife = () => { try { return JSON.parse(localStorage.getItem('knife-rush') || '{}'); } catch (e) { return {}; } };

const prog = id => save.levels[id] || (save.levels[id] = { open: 1, stars: [] }), sum = a => a.reduce((x, y) => x + (y || 0), 0);
const S = { state: 'home', level: 1, def: null, inst: null, score: 0, shown: 0, howT: 0 };
const STARP = '<path d="M12 2.600l2.900 6 6.500.9-4.700 4.600 1.100 6.500L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.9z"/>';
const star = on => `<svg viewBox="0 0 24 24" class="st ${on ? 'on' : ''}">${STARP}</svg>`;

// ---------- what each game can use ----------
const last = {};
const put = (k, v, f) => { if (last[k] !== v) { last[k] = v; f(v); } };
export const A = {
  sfx, buzz, get score() { return S.score; }, get level() { return S.level; },
  d: 0, // difficulty of this level, 0 to 1
  mix(a, b, pow = 1) { return lerp(a, b, Math.pow(A.d, pow)); }, int(a, b, pow) { return Math.round(A.mix(a, b, pow)); },
  add(n, x, y, text, gold) { S.score = Math.max(0, S.score + n); if (x !== undefined) A.pop(text || (n > 0 ? '+' + n : '' + n), x, y, gold); },
  goal(t) { put('goal', t, v => { $('goal').textContent = v; $('goal').hidden = !v; }); },
  bar(f, low) { $('barBox').hidden = f == null; if (f != null) { $('bar').style.transform = `scaleX(${clamp(f, 0, 1)})`; $('bar').classList.toggle('low', !!low); } },
  pips(n, total, kind = 'dot') { put('pips', n + '/' + total + kind, () => { $('pips').innerHTML = Array.from({ length: total }, (_, i) => `<i class="${kind} ${i < n ? '' : 'gone'}"></i>`).join(''); }); },
  note(html) { put('note', html || '', v => { $('note').innerHTML = v; $('note').hidden = !v; }); },
  pop(text, x, y, gold) {
    const box = $('pops'); if (box.children.length > 7) box.firstChild.remove(); const e = document.createElement('div');
    e.className = 'pop' + (gold ? ' gold' : ''); e.textContent = text; e.style.left = clamp(x, 60, innerWidth - 60) + 'px'; e.style.top = clamp(y, 130, innerHeight - 40) + 'px'; e.onanimationend = () => e.remove(); box.append(e);
  },
  cross(x, y, on) { const c = $('cross'); c.hidden = !on; if (on) c.style.transform = `translate(${x}px,${y}px)`; },
  flash() { const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); },
  win(stars, delay = .9) { if (S.state !== 'play') return; S.state = 'ending'; S.endT = delay; S.stars = clamp(Math.round(stars), 1, 3); sfx.win(); },
  lose(title, msg = '', delay = .9) { if (S.state !== 'play') return; S.state = 'ending'; S.endT = delay; S.stars = 0; S.title = title; S.msg = msg; },
};

// ---------- flow ----------
function stop() { if (S.inst) { S.inst.dispose && S.inst.dispose(); S.inst = null; } $('dom').innerHTML = ''; $('dom').className = ''; $('pops').innerHTML = ''; A.cross(0, 0, false); }
function play(def, level = prog(def.id).open, duo = false) {
  stop(); Object.assign(S, { def, level, duo, score: 0, shown: -1, state: 'play' }); A.d = ease(level); A.rng = seeded(level * 7919 + def.id.length * 131 + def.id.charCodeAt(0));
  for (const k in last) delete last[k];
  const m = def.mode; $('gl').hidden = m !== '3d'; $('cv').hidden = m !== '2d'; $('dom').hidden = m !== 'dom'; $('pad').hidden = m === 'dom';
  $('home').hidden = $('levels').hidden = true; show(null); $('label').textContent = duo ? '2 players' : 'Level ' + level; $('hud').hidden = false; A.goal(''); A.bar(null); A.pips(0, 0); A.note('');
  save.plays[def.id] = (save.plays[def.id] || 0) + 1; store();
  $('how').textContent = def.how; S.msg = ''; $('how').className = def.quiet || save.plays[def.id] > 4 ? '' : 'on' + (m === '3d' ? ' hi' : ''); S.howT = m === 'dom' ? 3 : 5; $('hud').className = duo ? 'duo' : m === '2d' ? 'flat' : '';
  try { S.inst = (duo ? def.duo : def.make)(A); } catch (e) { console.error(e); S.state = 'err'; $('hud').hidden = true; show('err'); return; }
  frame = 0;
}
function finish() {
  S.state = 'over'; const { def, level, stars: n } = S, p = prog(def.id), ok = n > 0;
  if (ok) { p.stars[level - 1] = Math.max(p.stars[level - 1] || 0, n); p.open = Math.max(p.open, Math.min(LAST, level + 1)); } store();
  $('rTitle').textContent = ok ? `Level ${level} done!` : S.title; $('stars').hidden = !ok;
  const msg = ok ? (level === LAST ? 'You finished all 100 levels!' : n < 3 ? def.tip : '') : S.msg; $('rMsg').textContent = msg; $('rMsg').hidden = !msg;
  S.more = ok && level < LAST; $('againBtn').textContent = S.more ? 'Next level' : ok ? 'Play again' : 'Try again'; $('replayBtn').hidden = !S.more;
  $('stars').innerHTML = star(0).repeat(3); $('hud').hidden = true; A.cross(0, 0, false); show('result');
  if (!ok) sfx.lose(); for (let i = 0; i < n; i++) setTimeout(() => { if (S.state === 'over') { $('stars').children[i].classList.add('on'); sfx.star(i); buzz(20); } }, 320 + i * 260);
}
function show(id) { for (const s of ['pause', 'result', 'err']) $(s).hidden = s !== id; }
function pause() { if (S.state !== 'play') return; S.state = 'pause'; if (S.inst.hush) S.inst.hush(); S.inst.up && S.inst.up(-1, -1, true); $('pHow').textContent = S.duo ? 'Take turns on the same phone' : S.def.how; show('pause'); }
function unpause() { S.state = 'play'; show(null); frame = 0; }
function leave() { stop(); show(null); $('hud').hidden = true; for (const c of ['gl', 'cv', 'dom', 'pad', 'home', 'levels']) $(c).hidden = true; }
function home() {
  leave(); S.state = 'home'; $('home').hidden = false; const k = knife();
  $('list').innerHTML = [...new Set(GAMES.map(g => g.group))].map(gr => `<h2>${gr}</h2><div class="grid">${GAMES.filter(g => g.group === gr).map(g => {
    const p = g.page ? { open: k.unlocked || 1, stars: k.stars || [] } : prog(g.id), n = sum(p.stars), info = 'Level ' + p.open;
    return `<button class="tile" data-id="${g.id}" style="--c:${g.tint}" aria-label="${g.name}, ${g.sub}. ${info}, ${n} stars"><img src="img/${g.id}.webp" alt="" loading="lazy"><span class="tx"><b>${g.name}</b><small>${g.sub}</small><em>${info}<u>${star(n > 0)}${n}</u></em></span></button>`;
  }).join('')}</div>`).join('');
  document.querySelectorAll('.tog').forEach(sync);
}
function levels(def) {
  if (def.page) { location.href = def.page; return; }
  leave(); S.state = 'levels'; S.def = def; $('levels').hidden = false; $('levels').style.setProperty('--c', def.tint); const p = prog(def.id);
  $('lName').textContent = def.name; $('lStars').innerHTML = star(1) + sum(p.stars) + ' / 300'; $('lPlay').textContent = (def.duo ? 'Play computer, level ' : 'Play level ') + p.open; $('lDuo').hidden = !def.duo;
  $('lGrid').innerHTML = Array.from({ length: LAST }, (_, i) => { const l = i + 1, open = l <= p.open, n = p.stars[i] || 0; return `<button data-l="${l}" ${open ? '' : 'disabled'} class="${l === p.open ? 'now' : ''}" aria-label="Level ${l}, ${open ? n + ' stars' : 'locked'}">${l}${open ? `<span>${[1, 2, 3].map(k => star(k <= n)).join('')}</span>` : ''}</button>`; }).join('');
  const now = $('lGrid').querySelector('.now'); $('lGrid').scrollTop = Math.max(0, now.offsetTop - $('lGrid').clientHeight / 2);
}
$('lGrid').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { unlock(); sfx.click(); play(S.def, +b.dataset.l); } });
const sync = b => { const on = prefs[b.dataset.p]; b.classList.toggle('off', !on); b.setAttribute('aria-pressed', on); };
$('list').addEventListener('click', e => { const t = e.target.closest('.tile'); if (t) { unlock(); sfx.click(); levels(GAMES.find(g => g.id === t.dataset.id)); } });
const click = (id, f) => $(id).addEventListener('click', () => { unlock(); sfx.click(); f(); });
click('pauseBtn', pause); click('resumeBtn', unpause); click('restartBtn', () => play(S.def, S.level, S.duo)); click('lDuo', () => play(S.def, 1, true)); click('replayBtn', () => play(S.def, S.level));
click('againBtn', () => play(S.def, S.more ? S.level + 1 : S.level)); click('lPlay', () => play(S.def)); click('lBack', home);
document.querySelectorAll('[data-levels]').forEach(b => b.addEventListener('click', () => { sfx.click(); levels(S.def); }));
document.querySelectorAll('[data-home]').forEach(b => b.addEventListener('click', () => { sfx.click(); home(); }));
document.querySelectorAll('.tog').forEach(b => b.addEventListener('click', () => { const p = b.dataset.p; prefs[p] = !prefs[p]; store(); unlock(); sfx.click(); if (p === 'vibrate') buzz(40); sync(b); }));

// ---------- input: one finger at a time ----------
let finger = null; const pad = $('pad'), live = () => S.state === 'play' && S.inst;
pad.addEventListener('pointerdown', e => { e.preventDefault(); unlock(); if (finger !== null || !live()) return; finger = e.pointerId; S.inst.down && S.inst.down(e.clientX, e.clientY); });
window.addEventListener('pointermove', e => { if (e.pointerId === finger && live() && S.inst.move) S.inst.move(e.clientX, e.clientY); });
for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, e => { if (e.pointerId !== finger) return; finger = null; if (live() && S.inst.up) S.inst.up(e.clientX, e.clientY, n === 'pointercancel'); });
window.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('resize', () => { if (S.inst && S.inst.resize) { S.inst.resize(); S.inst.render && S.inst.render(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { finger = null; pause(); suspend(); } else { resume(); frame = 0; } });
// Android back button. Returns false when the app should close.
window.onAndroidBack = () => { if (S.state === 'play') pause(); else if (S.state === 'pause') unpause(); else if (S.state === 'ending') return true; else if (S.state === 'home') return false; else if (S.state === 'over') levels(S.def); else home(); return true; };

// ---------- loop ----------
let frame = 0, slow = 0, frames = 0;
function step(dt) {
  S.inst.update(dt);
  if (S.howT > 0 && (S.howT -= dt) <= 0) $('how').classList.remove('on');
  if (S.shown !== S.score) { S.shown = S.score; $('score').textContent = S.score; }
  if (S.state === 'ending' && (S.endT -= dt) <= 0) finish();
}
function loop(t) {
  requestAnimationFrame(loop); if (window.__manual) return;
  const raw = frame ? (t - frame) / 1000 : .016; frame = t;
  if ((S.state === 'play' || S.state === 'ending') && S.inst) {
    const dt = Math.min(.05, raw), n = dt > .02 ? 2 : 1; for (let i = 0; i < n; i++) if (S.state === 'play' || S.state === 'ending') step(dt / n);
    if (S.inst.render) S.inst.render();
    if (S.def.mode === '3d' && raw < .2) { frames++; if (raw > .024) slow++; if (frames >= 90) { if (slow > 50) { lowerQuality(); S.inst.resize(); } frames = slow = 0; } }
  }
}
home(); requestAnimationFrame(loop);
if (location.hash === '#test') window.__kd = { S, A, GAMES, play, step, home, levels, save, finish };
