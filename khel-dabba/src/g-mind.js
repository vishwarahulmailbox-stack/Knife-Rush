// Three brain games built from ordinary page elements.
import { rnd, pick, shuffle } from './stage.js';
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const root = (cls) => { const d = document.getElementById('dom'); d.className = cls; d.innerHTML = ''; return d; };
const hearts = (A, n) => A.pips(n, 3, 'heart');
const mid = e => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };

// ---------- Jodi: find the pairs ----------
const PICS = ['carrot', 'tomato', 'cucumber', 'mushroom', 'eggplant', 'capsicum', 'corn', 'onion', 'tomato-cut', 'capsicum-cut'];
export function jodi(A) {
  const d = root('jodi'), grid = el('<div class="cards"></div>'); d.append(grid);
  const R = [[3, 6, 35], [4, 8, 50], [4, 10, 65]], s = { r: 0, T: 0, max: 1, open: [], left: 0, lock: 0, peek: 0, combo: 0, cards: [] };
  function round() {
    const [cols, n, t] = R[Math.min(s.r, 2)]; s.max = s.T = Math.max(t * .55, t - Math.max(0, s.r - 2) * 6); s.left = n; s.open = []; s.lock = 0; grid.innerHTML = ''; grid.style.gridTemplateColumns = `repeat(${cols},1fr)`; grid.style.maxWidth = cols === 3 ? 'min(330px,48vh)' : '';
    s.cards = shuffle(shuffle([...PICS]).slice(0, n).flatMap(p => [p, p])).map((p, i) => { const b = el(`<button aria-label="Card ${i + 1}"><span class="in"><span class="bk"></span><span class="fr"><img src="img/${p}.webp" alt="${p}"></span></span></button>`), c = { p, b }; b.onclick = () => tap(c); grid.append(b); return c; });
    s.peek = 1.5; setTimeout(() => s.cards.forEach(c => c.b.classList.add('open')), 60); A.label('Round ' + (s.r + 1));
  }
  function tap(c) {
    if (s.peek > 0 || s.lock > 0 || c.done || s.open.includes(c) || s.over || s.wait > 0) return; c.b.classList.add('open'); A.sfx.flip(); s.open.push(c); if (s.open.length < 2) return;
    const [a, b] = s.open; if (a.p === b.p) { a.done = b.done = true; s.open = []; s.left--; s.combo++; const n = 10 + s.combo * 5; setTimeout(() => { for (const k of [a, b]) k.b.classList.add('done'); }, 200); A.add(n, ...mid(b.b), '+' + n, s.combo > 1); A.sfx.good(s.combo * 2); A.buzz(20); if (!s.left) { const bonus = Math.ceil(s.T) * 2; s.wait = 1.4; A.add(bonus, innerWidth / 2, innerHeight * .45, 'Time bonus +' + bonus, true); A.sfx.win(); } }
    else { s.lock = .75; s.combo = 0; setTimeout(() => { for (const k of [a, b]) k.b.classList.add('no'); }, 260); }
  }
  round();
  return { s, tap, resize() { }, update(dt) {
    if (s.peek > 0) { if ((s.peek -= dt) <= 0) s.cards.forEach(c => c.b.classList.remove('open')); return; }
    if (s.lock > 0 && (s.lock -= dt) <= 0) { for (const c of s.open) c.b.classList.remove('open', 'no'); s.open = []; }
    if (s.wait > 0) { if ((s.wait -= dt) <= 0) { s.wait = 0; s.r++; round(); } return; }
    s.T -= dt; A.bar(s.T / s.max, s.T < 8); if (s.T <= 0 && !s.over) { s.over = true; s.cards.forEach(c => c.b.classList.add('open')); A.end("Time's up", 1.6); }
  }, bot() { if (s.lock > 0 || s.peek > 0 || (s.bt = (s.bt || 0) + 1) % 25) return; const c = s.cards.filter(c => !c.done && !s.open.includes(c)); if (!c.length) return; const m = s.open[0] && Math.random() < .5 && c.find(k => k.p === s.open[0].p); tap(m || pick(c)); } };
}

// A question with a shrinking time bar and three hearts, shared by the next two games.
function quiz(A, cls, opts) {
  const d = root(cls), s = { n: 0, hearts: 3, T: 1, max: 1, wait: 0, streak: 0 }; hearts(A, 3);
  const top = el('<div class="qbox" style="width:100%;display:flex;flex-direction:column;align-items:center;gap:22px"></div>'), bar = el('<div class="tbar"><i></i></div>'), ans = el('<div class="ans"></div>'); d.append(top, bar, ans);
  function ask() { const q = opts.make(s.n); s.q = q; s.max = s.T = opts.time(s.n); s.wait = 0; top.innerHTML = q.html; ans.innerHTML = ''; q.opts.forEach((o) => { const b = el(`<button>${o.html}</button>`); o.b = b; b.onclick = () => choose(o); ans.append(b); }); A.label('Q ' + (s.n + 1)); }
  function choose(o) {
    if (s.wait > 0 || s.over) return; const right = s.q.opts.find(k => k.ok); right.b.classList.add('ok');
    if (o && o.ok) { s.streak++; const n = 10 + Math.round(s.T / s.max * 10) + (s.streak >= 5 ? 5 : 0); A.add(n, ...mid(o.b), '+' + n, s.streak >= 5); A.sfx.good(Math.min(12, s.streak)); A.buzz(15); s.wait = .32; }
    else { s.streak = 0; s.hearts--; hearts(A, s.hearts); if (o) o.b.classList.add('no'); A.sfx.bad(); A.buzz([40, 30, 60]); A.flash(); s.wait = .95; if (s.hearts <= 0) { s.over = true; A.end(opts.over, 1.1); } }
    A.note(s.streak >= 5 ? s.streak + ' in a row' : ''); s.n++;
  }
  ask();
  return { s, choose, resize() { }, update(dt) { if (s.over) return; if (s.wait > 0) { if ((s.wait -= dt) <= 0) ask(); return; } s.T -= dt; bar.firstChild.style.transform = `scaleX(${Math.max(0, s.T / s.max)})`; if (s.T <= 0) choose(null); },
    bot() { if (s.wait > 0 || s.over || s.T > s.max * .65) return; choose(Math.random() < .93 ? s.q.opts.find(o => o.ok) : s.q.opts[0]); } };
}

// ---------- Ginti Rush: quick maths ----------
const ri = (a, b) => Math.floor(rnd(a, b + 1));
export function ginti(A) {
  return quiz(A, 'ginti', { over: 'Class over', time: n => Math.max(3.2, 7.5 - n * .11), make(n) {
    const lv = n < 5 ? 0 : n < 11 ? 1 : n < 19 ? 2 : 3, kind = pick(['+', '-', ...(lv > 0 ? ['×'] : []), ...(lv > 1 ? ['÷', '×'] : []), ...(lv > 2 ? ['?', 'mix'] : [])]), m = [9, 25, 60, 99][lv]; let t, v;
    if (kind === '+') { const a = ri(2, m), b = ri(2, m); t = `${a} + ${b}`; v = a + b; } else if (kind === '-') { const a = ri(5, m + 6), b = ri(1, a - 1); t = `${a} − ${b}`; v = a - b; } else if (kind === '×') { const a = ri(2, 4 + lv * 3), b = ri(2, lv > 2 ? 15 : 10); t = `${a} × ${b}`; v = a * b; } else if (kind === '÷') { const b = ri(2, 10); v = ri(2, 12); t = `${b * v} ÷ ${b}`; } else if (kind === '?') { const a = ri(6, 50), b = ri(6, 49); t = `${a} + ? = ${a + b}`; v = b; } else { const a = ri(2, 9), b = ri(2, 9), c = ri(2, 20); t = `${a} × ${b} + ${c}`; v = a * b + c; }
    const set = new Set([v]); for (const k of shuffle([1, -1, 2, -2, 10, -10, 3, -3, 5])) if (set.size < 4 && v + k >= 0) set.add(v + k);
    return { html: `<div class="q ${t.length > 7 ? 'sm' : ''}">${t}</div>`, opts: shuffle([...set]).map(x => ({ html: x, ok: x === v })) };
  } });
}

// ---------- Rang Dhoka: the word and its ink disagree ----------
const CS = [['Red', '#d92b20'], ['Blue', '#1f6fe0'], ['Green', '#128a3e'], ['Yellow', '#e0a100'], ['Purple', '#8a35c9'], ['Pink', '#e8488f'], ['Black', '#2a2533']];
export function rang(A) {
  let word = false;
  return quiz(A, 'rang', { over: 'Colours won!', time: n => Math.max(1.7, 4.6 - n * .085), make(n) {
    if (n >= 8 && n % 4 === 0) word = !word; const pal = shuffle(CS.slice(0, n < 6 ? 4 : n < 14 ? 5 : 7)), [w, ink] = Math.random() < .12 ? [pal[0], pal[0]] : [pal[0], pal[1]], right = word ? w : ink;
    const o = shuffle([...new Set([w, ink, ...pal])].slice(0, 4));
    return { html: `<div class="rule ${word ? 'word' : ''}">${word ? 'Tap what the WORD says' : 'Tap the INK colour'}</div><div class="slab" style="color:${ink[1]}">${w[0]}</div>`, opts: o.map(c => ({ html: c[0], ok: c === right })) };
  } });
}
