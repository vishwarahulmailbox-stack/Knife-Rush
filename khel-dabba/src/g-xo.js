// Zero Kaata: tic tac toe against the computer. 3x3 first, then 4 in a row on bigger boards.
import { rnd, pick } from './stage.js';

const lineCache = {};
function linesFor(n, k) {
  const key = n + '-' + k; if (lineCache[key]) return lineCache[key]; const L = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) { const ex = x + dx * (k - 1), ey = y + dy * (k - 1); if (ex < 0 || ex >= n || ey >= n) continue; L.push(Array.from({ length: k }, (_, i) => (y + dy * i) * n + x + dx * i)); }
  return lineCache[key] = L;
}
export const winner = (b, L) => L.find(l => b[l[0]] && l.every(i => b[i] === b[l[0]]));
const free = b => b.map((v, i) => v ? -1 : i).filter(i => i >= 0);

function minimax(b, L, me, turn, depth) { // 3x3 only
  const w = winner(b, L); if (w) return b[w[0]] === me ? 10 - depth : depth - 10; const f = free(b); if (!f.length) return 0;
  let best = turn === me ? -99 : 99; for (const i of f) { b[i] = turn; const v = minimax(b, L, me, 3 - turn, depth + 1); b[i] = 0; best = turn === me ? Math.max(best, v) : Math.min(best, v); } return best;
}
// How good each empty square is: win, block, make two threats at once, then build lines.
function rate(b, L, n, me) {
  const f = free(b), you = 3 - me, sc = new Map(f.map(i => [i, -Math.hypot(i % n - (n - 1) / 2, Math.floor(i / n) - (n - 1) / 2) * .4])), th = new Map();
  for (const l of L) { let m = 0, y = 0; for (const i of l) { if (b[i] === me) m++; else if (b[i] === you) y++; } if (m && y) continue; const k = l.length, c = m || y, g = c === k - 1 ? (m ? 1e6 : 1e5) : c === k - 2 ? (m ? 60 : 52) : c === k - 3 ? 8 : 1; for (const i of l) if (!b[i]) { sc.set(i, sc.get(i) + g); if (c === k - 2) { const t = th.get(i) || [0, 0]; t[m ? 0 : 1]++; th.set(i, t); } } }
  for (const [i, [a, d]] of th) { if (a > 1) sc.set(i, sc.get(i) + 5e4); if (d > 1) sc.set(i, sc.get(i) + 2e4); }
  return [...sc].sort((p, q) => q[1] - p[1]);
}
export function think(b, n, k, me, err) {
  const f = free(b), L = linesFor(n, k); if (Math.random() < err) { const r = rate(b, L, n, me); return n === 3 ? pick(f) : r[Math.min(r.length - 1, Math.floor(rnd(0, 7)))][0]; }
  if (n === 3) { if (f.length === 9) return pick([0, 2, 4, 6, 8]); let best = -99, o = []; for (const i of f) { b[i] = me; const v = minimax(b, L, me, 3 - me, 0); b[i] = 0; if (v > best) { best = v; o = [i]; } else if (v === best) o.push(i); } return pick(o); }
  const r = rate(b, L, n, me); return pick(r.filter(x => x[1] >= r[0][1] - .5))[0];
}

const X = '<svg viewBox="0 0 40 40"><path pathLength="1" d="M8 9C15 16 24 24 32 32"/><path pathLength="1" class="b" d="M32 8C25 16 16 24 8 32"/></svg>', O = '<svg viewBox="0 0 40 40"><path pathLength="1" d="M21 7C11 6 6 14 7 22 8 31 17 35 25 32 33 29 35 20 32 13 30 8 25 6 19 8"/></svg>';
export function xo(A) {
  const lv = A.level, n = lv <= 10 ? 3 : lv <= 40 ? 5 : 6, k = n === 3 ? 3 : 4, L = linesFor(n, k), NEED = lv < 6 ? 1 : lv < 60 ? 2 : 3;
  const ERR = lv <= 10 ? .8 - (lv - 1) * .035 : lv <= 40 ? .5 - (lv - 11) * .0085 : .3 - (lv - 41) * .0042, MOVE = lv < 6 ? 0 : A.mix(22, 6);
  const d = document.getElementById('dom'); d.className = 'xo'; d.innerHTML = `<div class="turn"></div><div class="board" style="--n:${n}"></div><div class="rule">${k} in a row wins. You are X</div>`;
  const bd = d.querySelector('.board'), turn = d.querySelector('.turn'), s = { b: [], you: 0, hearts: 3, round: 0, turn: 1, wait: 0, T: 0, over: false };
  const hud = () => { A.goal(`${s.you} / ${NEED} won`); A.pips(s.hearts, 3, 'heart'); };
  function round() {
    s.b = Array(n * n).fill(0); s.end = false; bd.innerHTML = ''; s.cells = s.b.map((_, i) => { const c = document.createElement('button'); c.setAttribute('aria-label', `Row ${Math.floor(i / n) + 1}, column ${i % n + 1}, empty`); c.onclick = () => tap(i); bd.append(c); return c; });
    s.turn = (n < 6 || lv >= 70) && s.round % 2 ? 2 : 1; s.round++; go();
  }
  function go() { s.T = MOVE; s.wait = s.turn === 2 ? rnd(.45, .8) : 0; turn.textContent = s.turn === 1 ? 'Your turn' : 'Computer is thinking'; turn.className = 'turn ' + (s.turn === 1 ? 'me' : ''); }
  function put(i, who) {
    s.b[i] = who; const c = s.cells[i]; c.innerHTML = who === 1 ? X : O; c.className = who === 1 ? 'x' : 'o'; c.setAttribute('aria-label', who === 1 ? 'X, you' : 'O, computer'); s.cells.forEach(q => q.classList.remove('last')); c.classList.add('last'); A.sfx.flip(); if (who === 1) A.buzz(12);
    const w = winner(s.b, L); if (w) { w.forEach(j => s.cells[j].classList.add('win')); s.end = true; s.next = 1.5; if (who === 1) { s.you++; A.add(50); A.pop('You win!', innerWidth / 2, innerHeight * .3, true); A.sfx.good(8); } else { s.hearts--; A.sfx.bad(); A.flash(); A.pop('Computer wins', innerWidth / 2, innerHeight * .3); } hud(); turn.textContent = who === 1 ? 'You got the line!' : 'Computer got the line'; if (s.you >= NEED) { s.over = true; A.win(s.hearts, 1.5); } else if (s.hearts <= 0) { s.over = true; A.lose('Computer wins', 'Block its lines before they are complete', 1.5); } return; }
    if (!s.b.includes(0)) { s.end = true; s.next = 1.3; turn.textContent = 'Draw, play again'; A.pop('Draw', innerWidth / 2, innerHeight * .3); return; }
    s.turn = 3 - who; go();
  }
  function tap(i) { if (s.over || s.end || s.turn !== 1 || s.b[i]) return; put(i, 1); }
  hud(); round();
  return { s, tap, resize() { }, update(dt) {
    if (s.over) return; if (s.end) { if ((s.next -= dt) <= 0) round(); return; }
    if (s.turn === 2) { if ((s.wait -= dt) <= 0) put(think(s.b, n, k, 2, ERR), 2); return; }
    if (MOVE) { s.T -= dt; A.bar(s.T / MOVE, s.T < 3); if (s.T <= 0) { A.pop('Too slow!', innerWidth / 2, innerHeight * .3); A.sfx.bad(); s.turn = 2; go(); } }
  }, bot(t, e = 1) { if (s.over || s.end || s.turn !== 1) return; tap(think(s.b, n, k, 1, .1 * e)); } };
}

// Pass and play: two people share one phone. No levels, no timer, just a running score.
let size = 3;
export function xoDuo(A) {
  const d = document.getElementById('dom'), s = { b: [], turn: 1, first: 1, wins: [0, 0, 0], end: false }; d.className = 'xo duo';
  d.innerHTML = '<div class="sizes" role="group" aria-label="Board size">' + [3, 5, 6].map(n => `<button data-n="${n}">${n} x ${n}</button>`).join('') + '</div><div class="vs"><div class="p p1"><small>Player 1</small><b>X</b><i>0</i></div><div class="p dr"><small>Draws</small><i>0</i></div><div class="p p2"><small>Player 2</small><b>O</b><i>0</i></div></div><div class="turn" role="status"></div><div class="board"></div><div class="foot"><div class="rule"></div><button class="btn" hidden>Next round</button></div>';
  const q = c => d.querySelector(c), bd = q('.board'), turn = q('.turn'), rule = q('.rule'), next = q('.foot .btn'); let L, k;
  function show() {
    turn.textContent = s.end ? (s.won ? `Player ${s.won} wins!` : "It's a draw") : `Player ${s.turn}, your turn`; turn.className = 'turn t' + (s.end ? s.won || 0 : s.turn);
    q('.p1').classList.toggle('on', !s.end && s.turn === 1); q('.p2').classList.toggle('on', !s.end && s.turn === 2); ['.p1', '.dr', '.p2'].forEach((c, i) => { q(c + ' i').textContent = s.wins[[1, 0, 2][i]]; }); rule.hidden = s.end; next.hidden = !s.end;
  }
  function round() {
    const n = size; k = n === 3 ? 3 : 4; L = linesFor(n, k); Object.assign(s, { b: Array(n * n).fill(0), end: false, won: 0, turn: s.first }); bd.style.setProperty('--n', n); bd.innerHTML = ''; rule.textContent = k + ' in a row wins';
    s.cells = s.b.map((_, i) => { const c = document.createElement('button'); c.setAttribute('aria-label', `Row ${Math.floor(i / n) + 1}, column ${i % n + 1}, empty`); c.onclick = () => tap(i); bd.append(c); return c; });
    d.querySelectorAll('.sizes button').forEach(b => { b.classList.toggle('on', +b.dataset.n === n); b.setAttribute('aria-pressed', +b.dataset.n === n); }); show();
  }
  function tap(i) {
    if (s.end || s.b[i]) return; const w = s.turn, c = s.cells[i]; s.b[i] = w; c.innerHTML = w === 1 ? X : O; s.cells.forEach(e => e.classList.remove('last')); c.className = (w === 1 ? 'x' : 'o') + ' last'; c.setAttribute('aria-label', w === 1 ? 'X' : 'O'); A.sfx.flip(); A.buzz(12);
    const line = winner(s.b, L); if (line) { line.forEach(j => s.cells[j].classList.add('win')); s.end = true; s.won = w; s.wins[w]++; A.sfx.win(); A.buzz(50); } else if (!s.b.includes(0)) { s.end = true; s.wins[0]++; A.sfx.bad(); } else s.turn = 3 - w;
    if (s.end) s.first = 3 - s.first; show(); // the other player starts the next round
  }
  next.onclick = () => { A.sfx.click(); round(); }; d.querySelectorAll('.sizes button').forEach(b => { b.onclick = () => { if (+b.dataset.n === size) return; size = +b.dataset.n; A.sfx.click(); round(); }; });
  round(); return { s, tap, resize() { }, update() { } };
}
