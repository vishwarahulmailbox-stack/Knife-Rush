// All sounds are synthesised, so there are no audio files to load.
let ctx, master, musicBus, noiseBuf, timer, step = 0, next = 0;
export const prefs = { sound: true, music: true, vibrate: true };

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = .8;
    const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = .16; musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * .5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    timer = setInterval(schedule, 60);
  }
  if (ctx.state === 'suspended') ctx.resume();
}
export function suspend() { if (ctx) ctx.suspend(); }
export function resume() { if (ctx) ctx.resume(); }

function tone(f, t, dur, vol, type = 'sine', f2, bus = master) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + .02);
}
function noise(t, dur, vol, type, freq, q = 1, bus = master) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * .2); s.stop(t + dur);
}
const on = () => ctx && prefs.sound && ctx.state === 'running';

export const sfx = {
  shoot() { if (!on()) return; const t = ctx.currentTime; noise(t, .12, .55, 'lowpass', 1800); tone(260, t, .1, .4, 'square', 60); },
  bow() { if (!on()) return; const t = ctx.currentTime; tone(190, t, .16, .4, 'triangle', 90); noise(t, .14, .22, 'bandpass', 1400, .8); },
  thud() { if (!on()) return; const t = ctx.currentTime; tone(150, t, .12, .6, 'sine', 60); noise(t, .05, .4, 'bandpass', 900, 1); },
  glass() { if (!on()) return; const t = ctx.currentTime; noise(t, .2, .4, 'highpass', 4200); for (const f of [2300, 3100, 4300]) tone(f * (.9 + Math.random() * .2), t + Math.random() * .03, .16, .1, 'triangle'); },
  clay() { if (!on()) return; const t = ctx.currentTime; noise(t, .13, .5, 'bandpass', 1300, .8); tone(330 * (.9 + Math.random() * .2), t, .09, .35, 'triangle', 140); },
  pop(n = 0) { if (!on()) return; const t = ctx.currentTime; tone(420 * Math.pow(1.09, n), t, .08, .28, 'sine', 900 * Math.pow(1.06, n)); },
  good(n = 0) { if (!on()) return; const t = ctx.currentTime; const f = 587 * Math.pow(2, Math.min(n, 12) / 12); tone(f, t, .12, .2, 'triangle'); tone(f * 1.5, t + .05, .14, .15, 'triangle'); },
  bad() { if (!on()) return; const t = ctx.currentTime; tone(190, t, .22, .3, 'sawtooth', 110); },
  flip() { if (!on()) return; noise(ctx.currentTime, .05, .22, 'bandpass', 2400, 1.5); },
  tick() { if (!on()) return; tone(1400, ctx.currentTime, .03, .12, 'sine'); },
  chop(hit) {
    if (!on()) return; const t = ctx.currentTime, r = .92 + Math.random() * .16;
    tone(210 * r, t, .07, hit ? .5 : .28, 'sine', 85);
    noise(t, .03, hit ? .35 : .18, 'bandpass', 1900 * r, 1.2);
    if (hit) noise(t, .075, .3, 'highpass', 3600 * r);
  },
  clang() { if (!on()) return; const t = ctx.currentTime; for (const [f, v] of [[523, .25], [1318, .22], [2093, .16], [3322, .1]]) tone(f * 1.02, t, .7, v, 'triangle'); noise(t, .2, .6, 'highpass', 2500); tone(120, t, .25, .6, 'sine', 45); },
  combo(n) { if (!on()) return; const t = ctx.currentTime, b = [0, 523, 659, 784, 1046][n] || 1046; tone(b, t, .16, .22, 'triangle'); tone(b * 1.5, t + .07, .22, .2, 'triangle'); },
  perfect() { if (!on()) return; const t = ctx.currentTime; tone(1175, t, .12, .12, 'sine'); tone(1760, t + .05, .18, .1, 'sine'); },
  click() { if (!on()) return; tone(520, ctx.currentTime, .06, .2, 'triangle', 760); },
  win() { if (!on()) return; const t = ctx.currentTime;[523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, t + i * .1, .35, .22, 'triangle')); },
  star(i) { if (!on()) return; tone(880 * [1, 1.25, 1.5][i], ctx.currentTime, .4, .25, 'triangle'); },
  lose() { if (!on()) return; const t = ctx.currentTime;[392, 330, 262, 196].forEach((f, i) => tone(f, t + i * .14, .35, .22, 'triangle')); },
};
// Engine hum for the racing game. rev is 0 to 1; call with null to stop.
let eng;
export function engine(rev) {
  if (rev === null || !on()) { if (eng) { const e = eng; eng = null; e.g.gain.setTargetAtTime(0, ctx.currentTime, .05); e.a.stop(ctx.currentTime + .3); e.b.stop(ctx.currentTime + .3); } return; }
  if (!eng) { const a = ctx.createOscillator(), b = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; g.gain.value = 0; a.connect(f); b.connect(f); f.connect(g); g.connect(master); a.start(); b.start(); eng = { a, b, f, g }; }
  const t = ctx.currentTime, h = 48 + rev * 92; eng.a.frequency.setTargetAtTime(h, t, .06); eng.b.frequency.setTargetAtTime(h * .502, t, .06); eng.f.frequency.setTargetAtTime(260 + rev * 620, t, .08); eng.g.gain.setTargetAtTime(.05 + rev * .045, t, .08);
}
export function buzz(p) { if (prefs.vibrate && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } }

// A light marimba + hand-drum loop.
const scale = [0, 2, 4, 7, 9, 12, 14, 16], mel = [0, -1, 4, 3, -1, 2, 3, -1, 5, -1, 4, 2, -1, 3, 2, 1], mel2 = [2, -1, 5, 4, -1, 3, 4, -1, 6, 5, -1, 4, 3, -1, 1, -1], root = [0, 0, -3, -5];
function schedule() {
  if (!ctx || ctx.state !== 'running') return;
  if (!prefs.music) { next = 0; return; }
  if (next < ctx.currentTime) next = ctx.currentTime + .05;
  while (next < ctx.currentTime + .18) {
    const i = step % 16, bar = (step >> 4) % 4, hz = n => 261.6 * Math.pow(2, n / 12), m = (bar % 2 ? mel2 : mel)[i];
    if (m >= 0) tone(hz(scale[m]), next, .28, .5, 'sine', 0, musicBus), tone(hz(scale[m]) * 4, next, .06, .12, 'sine', 0, musicBus);
    if (i % 8 === 0 || i === 6) tone(hz(root[bar] - 24), next, .3, .9, 'triangle', 0, musicBus);
    if (i % 4 === 0) tone(150, next, .12, .7, 'sine', 70, musicBus);
    if (i % 4 === 2) noise(next, .04, .35, 'bandpass', 2600, 2, musicBus);
    if (i === 11 || i === 14) tone(330, next, .07, .35, 'sine', 240, musicBus);
    next += .135; step++;
  }
}
