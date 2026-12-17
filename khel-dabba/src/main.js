import { GAMES } from './games.js';
import { sfx, buzz, unlock, suspend, resume, prefs } from './audio.js';
import { lowerQuality, clamp } from './stage.js';

const $ = id => document.getElementById(id);
let save = { best: {}, plays: {}, prefs: {} };
try { save = Object.assign(save, JSON.parse(localStorage.getItem('khel-dabba') || '{}')); } catch (e) { }
Object.assign(prefs, save.prefs);
const store = () => { save.prefs = { ...prefs }; try { localStorage.setItem('khel-dabba', JSON.stringify(save)); } catch (e) { } };
const knife = () => { try { return JSON.parse(localStorage.getItem('knife-rush') || '{}'); } catch (e) { return {}; } };

const S = { state: 'home', def: null, inst: null, score: 0, shown: 0, howT: 0 };
const STARP = '<path d="M12 2.600l2.900 6 6.500.9-4.700 4.600 1.100 6.500L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.9z"/>';
const star = on => `<svg viewBox="0 0 24 24" class="st ${on ? 'on' : ''}">${STARP}</svg>`;
const starsFor = (def, sc) => def.stars ? def.stars.filter(s => sc >= s).length : 0;

// ---------- what each game can use ----------
const last = {};
const put = (k, v, f) => { if (last[k] !== v) { last[k] = v; f(v); } };
export const A = {
  sfx, buzz, get score() { return S.score; },
  add(n, x, y, text, gold) { S.score = Math.max(0, S.score + n); if (x !== undefined) A.pop(text || (n > 0 ? '+' + n : '' + n), x, y, gold); },
  label(t) { put('label', t, v => { $('label').textContent = v; $('label').hidden = !v; }); },
  bar(f, low) { $('barBox').hidden = f == null; if (f != null) { $('bar').style.transform = `scaleX(${clamp(f, 0, 1)})`; $('bar').classList.toggle('low', !!low); } },
  pips(n, total, kind = 'dot') { put('pips', n + '/' + total + kind, () => { $('pips').innerHTML = Array.from({ length: total }, (_, i) => `<i class="${kind} ${i < n ? '' : 'gone'}"></i>`).join(''); }); },
  note(html) { put('note', html || '', v => { $('note').innerHTML = v; $('note').hidden = !v; }); },
  pop(text, x, y, gold) {
    const box = $('pops'); if (box.children.length > 7) box.firstChild.remove(); const e = document.createElement('div');
    e.className = 'pop' + (gold ? ' gold' : ''); e.textContent = text; e.style.left = clamp(x, 60, innerWidth - 60) + 'px'; e.style.top = clamp(y, 130, innerHeight - 40) + 'px'; e.onanimationend = () => e.remove(); box.append(e);
  },
  cross(x, y, on) { const c = $('cross'); c.hidden = !on; if (on) c.style.transform = `translate(${x}px,${y}px)`; },
  flash() { const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); },
  end(title, delay = .7) { if (S.state !== 'play') return; S.state = 'ending'; S.endT = delay; S.title = title; },
};

// ---------- flow ----------
function stop() { if (S.inst) { S.inst.dispose && S.inst.dispose(); S.inst = null; } $('dom').innerHTML = ''; $('dom').className = ''; $('pops').innerHTML = ''; A.cross(0, 0, false); }
function play(def) {
  if (def.page) { location.href = def.page; return; }
  stop(); Object.assign(S, { def, score: 0, shown: -1, state: 'play' });
  for (const k in last) delete last[k];
  const m = def.mode; $('gl').hidden = m !== '3d'; $('cv').hidden = m !== '2d'; $('dom').hidden = m !== 'dom'; $('pad').hidden = m === 'dom';
  $('home').hidden = true; show(null); $('hud').hidden = false; A.label(''); A.bar(null); A.pips(0, 0); A.note('');
  save.plays[def.id] = (save.plays[def.id] || 0) + 1; store();
  $('how').textContent = def.how; $('how').className = def.quiet ? '' : 'on' + (m === '3d' ? ' hi' : ''); S.howT = save.plays[def.id] < 4 ? 5 : 2.2;
  try { S.inst = def.make(A); } catch (e) { console.error(e); S.state = 'err'; $('hud').hidden = true; show('err'); return; }
  frame = 0;
}
function finish() {
  S.state = 'over'; const { def, score } = S, old = save.best[def.id] || 0, rec = score > old, n = starsFor(def, score);
  if (rec) save.best[def.id] = score; store();
  $('rTitle').textContent = rec && old ? 'New best!' : S.title || 'Game over'; $('rScore').textContent = score;
  $('rMsg').textContent = n < 3 ? `${def.stars[n]} points for ${n + 1} star${n ? 's' : ''}${old && !rec ? ' · Best ' + old : ''}` : rec ? 'All 3 stars!' : 'Best ' + old;
  $('stars').innerHTML = star(0).repeat(3); $('hud').hidden = true; A.cross(0, 0, false); show('result');
  n ? sfx.win() : sfx.lose(); for (let i = 0; i < n; i++) setTimeout(() => { if (S.state === 'over') { $('stars').children[i].classList.add('on'); sfx.star(i); buzz(20); } }, 420 + i * 260);
}
function show(id) { for (const s of ['pause', 'result', 'err']) $(s).hidden = s !== id; }
function pause() { if (S.state !== 'play') return; S.state = 'pause'; S.inst.up && S.inst.up(-1, -1, true); $('pHow').textContent = S.def.how; show('pause'); }
function unpause() { S.state = 'play'; show(null); frame = 0; }
function home() {
  stop(); S.state = 'home'; show(null); $('hud').hidden = true; for (const c of ['gl', 'cv', 'dom', 'pad']) $(c).hidden = true; $('home').hidden = false;
  const k = knife(), groups = [...new Set(GAMES.map(g => g.group))];
  $('list').innerHTML = groups.map(gr => `<h2>${gr}</h2><div class="grid">${GAMES.filter(g => g.group === gr).map(g => {
    const b = g.id === 'knife' ? 0 : save.best[g.id] || 0, n = starsFor(g, b);
    const info = g.id === 'knife' ? (k.unlocked > 1 ? 'Level ' + k.unlocked : 'New') : b ? 'Best ' + b : 'New';
    return `<button class="tile" data-id="${g.id}" style="--c:${g.tint}" aria-label="${g.name}, ${g.sub}. ${info}"><img src="img/${g.id}.webp" alt="" loading="lazy"><span class="tx"><b>${g.name}</b><small>${g.sub}</small><em>${info}${g.stars && b ? `<u>${[0, 1, 2].map(i => star(i < n)).join('')}</u>` : ''}</em></span></button>`;
  }).join('')}</div>`).join('');
  document.querySelectorAll('.tog').forEach(sync);
}
const sync = b => { const on = prefs[b.dataset.p]; b.classList.toggle('off', !on); b.setAttribute('aria-pressed', on); };
$('list').addEventListener('click', e => { const t = e.target.closest('.tile'); if (t) { unlock(); sfx.click(); play(GAMES.find(g => g.id === t.dataset.id)); } });
const click = (id, f) => $(id).addEventListener('click', () => { unlock(); sfx.click(); f(); });
click('pauseBtn', pause); click('resumeBtn', unpause); click('restartBtn', () => play(S.def)); click('againBtn', () => play(S.def));
click('otherBtn', () => { const l = GAMES.filter(g => !g.page); play(l[(l.indexOf(S.def) + 1) % l.length]); });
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
window.onAndroidBack = () => { if (S.state === 'play') pause(); else if (S.state === 'pause') unpause(); else if (S.state === 'ending') return true; else if (S.state === 'home') return false; else home(); return true; };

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
if (location.hash === '#test') window.__kd = { S, A, GAMES, play, step, home, save, finish };
