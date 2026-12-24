/* Arena sound V1 — every blow has a sound with weight in it.
   No recordings: all sounds are worked out here from small physical models (ringing modes that die away,
   filtered noise, falling low notes) while the page is idle, and then only played back.
   - A clash is the clack of both blades (steel, heavy steel, stone, wood, glass) plus a low thump that grows
     with the energy of the blow. Heavy tops sound deeper; soft touches are dull, hard ones bright.
   - Landings thud, the wall clangs, the rail zings, a leaning top scrapes, spinning tops hum with their speed.
   - Slow motion muffles everything for a moment, so a big hit is also heard as a stop.
   Starts with the first tap (browsers require that), rests while the page is hidden, and the speaker button
   in the arena corner switches it off; the choice is remembered. Listens to the battle, never changes it. */
(() => {
  const AC = window.AudioContext || window.webkitAudioContext, { sin, cos, exp, PI, min, max, abs, pow, hypot, tanh, floor } = Math, rand = window.ArenaDet?.native?.random || Math.random.bind(Math);
  const KEY = 'spinarena.sound', SR = 32000, clamp = (v, a, b) => max(a, min(b, v)), rr = (a, b) => a + rand() * (b - a);
  let on = true; try { on = localStorage.getItem(KEY) !== 'off'; } catch (_) { }

  /* ------------------------------------------------ making the sounds ------------------------------------------------ */
  let seed = 77; const q = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, vary = (v, k) => v * (1 + (q() - .5) * 2 * k);
  // one ringing mode: frequency, loudness, seconds until it has died to a third
  function mode(b, f, a, tau, at = 0) { const w = 2 * PI * f / SR, r = exp(-1 / (tau * SR)), c = 2 * r * cos(w), r2 = r * r, i0 = floor(at * SR), n = min(b.length, i0 + floor(tau * SR * 7)); let y1 = 0, y2 = -a * sin(w) / r; for (let i = i0; i < n; i++) { const y = c * y1 - r2 * y2; b[i] += y; y2 = y1; y1 = y; } }
  // noise between lo and hi Hz with an attack and a decay
  function hiss(b, a, tau, lo, hi, at = 0, attack = .0004) { const kl = 1 - exp(-2 * PI * hi / SR), kh = 1 - exp(-2 * PI * lo / SR), i0 = floor(at * SR), n = min(b.length, i0 + floor((tau * 7 + attack) * SR)); let l = 0, h = 0; for (let i = i0; i < n; i++) { const t = (i - i0) / SR; l += (q() * 2 - 1 - l) * kl; h += (l - h) * kh; b[i] += (l - h) * a * min(1, t / attack) * exp(-t / tau); } }
  // a note that falls (or rises) from f0 to f1; drive adds the harmonics a small phone speaker can play
  function fall(b, f0, f1, tf, a, tau, at = 0, drive = 0, attack = .001) { let p = 0; const i0 = floor(at * SR), n = min(b.length, i0 + floor(tau * SR * 7)); for (let i = i0; i < n; i++) { const t = (i - i0) / SR; p += 2 * PI * (f1 + (f0 - f1) * exp(-t / tf)) / SR; let y = sin(p); if (drive) y = tanh(y * drive) / tanh(drive); b[i] += y * a * min(1, t / attack) * exp(-t / tau); } }
  // a gust: noise whose pitch and loudness follow curves of 0…1
  function gust(b, a, dur, fc, env, at = 0, width = .7) { const i0 = floor(at * SR), n = min(b.length - i0, floor(dur * SR)); let l = 0, m = 0; for (let i = 0; i < n; i++) { const u = i / n, f = fc(u), k = 1 - exp(-2 * PI * f / SR), kh = 1 - exp(-2 * PI * f * (1 - width) / SR); l += (q() * 2 - 1 - l) * k; m += (l - m) * kh; b[i0 + i] += (l - m) * a * env(u); } }
  const clack = (b, base, taus, amps, ratio, wob = .05, at = 0) => ratio.forEach((r, i) => mode(b, vary(base * r, wob), amps[i] * vary(1, .25), taus[i] * vary(1, .2), at));
  const STEEL = [1, 1.34, 1.61, 2.09, 2.63, 3.31, 4.12], BELL = [1, 2.01, 2.76, 4.07, 5.43];
  const RECIPES = {
    metal: [4, .42, b => { clack(b, 2140, [.060, .050, .066, .040, .032, .024, .016], [.42, .75, .60, .52, .40, .30, .20], STEEL); hiss(b, 1.5, .0035, 1500, 14000); mode(b, vary(640, .06), 1.7, .015); mode(b, vary(1010, .06), 1.3, .012); fall(b, 330, 210, .02, .9, .034, 0, 1.6); }],
    heavy: [4, .60, b => { clack(b, 1290, [.105, .088, .100, .060, .046, .034, .022], [.60, .80, .62, .46, .34, .24, .16], STEEL); hiss(b, 1.3, .005, 800, 11000); mode(b, vary(410, .06), 1.6, .024); mode(b, vary(705, .06), 1.1, .018); fall(b, 230, 120, .03, 1.1, .060, 0, 2); }],
    stone: [3, .40, b => { hiss(b, 3.4, .018, 220, 1900); mode(b, vary(235, .08), 1.8, .028); mode(b, vary(388, .08), 1.5, .022); mode(b, vary(830, .08), .8, .011); fall(b, 160, 88, .03, .8, .05, 0, 1.8); for (let i = 0; i < 9; i++) hiss(b, vary(.26, .5), .004, 700, 4200, .02 + q() * .22); }],
    wood: [3, .30, b => { clack(b, 418, [.040, .028, .022, .014, .009], [1, .75, .55, .32, .2], [1, 1.86, 2.93, 4.4, 6.2], .07); hiss(b, 1.1, .004, 500, 6000); fall(b, 170, 120, .02, .5, .035); }],
    glass: [3, .70, b => { clack(b, 2760, [.17, .13, .10, .075, .05], [.6, .55, .45, .3, .2], [1, 1.47, 1.93, 2.51, 3.22], .05); hiss(b, .8, .003, 3000, 15000); mode(b, vary(880, .05), .35, .012); }],
    thump: [2, .50, b => { fall(b, 176, 50, .034, 1, .115, 0, 4.5); hiss(b, 1.6, .012, 90, 900); mode(b, vary(228, .03), .85, .042); mode(b, vary(342, .03), .7, .030); mode(b, vary(497, .03), .45, .018); }],   // the upper notes carry it on a phone speaker
    land: [3, .36, b => { fall(b, vary(150, .05), 64, .024, .8, .062, 0, 3.4); hiss(b, 2.6, .020, 140, 1100); mode(b, vary(270, .06), 1.0, .030); mode(b, vary(424, .06), .7, .020); hiss(b, .5, .05, 1500, 7000, .008, .01); }],
    wall: [3, .85, b => { clack(b, 334, [.18, .15, .12, .09, .07, .05, .035], [.55, .7, .62, .5, .42, .3, .2], [1, 1.55, 2.38, 3.55, 5.1, 7.4, 10.6], .04); fall(b, 140, 62, .035, 1, .11, 0, 1.8); hiss(b, 1.2, .006, 400, 8000); }],
    ridge: [3, .10, b => { hiss(b, 1.5, .007, 500, 4500); mode(b, vary(690, .12), .7, .012); mode(b, vary(1480, .1), .3, .008); }],
    burst: [1, 1.5, b => { fall(b, 190, 36, .06, 1.4, .24, 0, 3); gust(b, 2.6, .9, u => 7500 * pow(1 - u, 2.4) + 180, u => min(1, u * 120) * exp(-u * 6)); clack(b, 1500, [.12, .10, .11, .08, .06, .05, .03], [.5, .6, .5, .4, .3, .2, .15], STEEL); for (let i = 0; i < 17; i++) { const at = .05 + pow(q(), 1.4) * .95, k = (1 - at * .7) * vary(.34, .5), f = 1700 + q() * 2600; clack(b, f, [.05, .04, .03, .02], [k, k * .8, k * .6, k * .4], [1, 1.43, 2.1, 2.9], .06, at); mode(b, f * .3, k * .5, .012, at); } }],
    out: [1, 1.0, b => { gust(b, 2.2, .9, u => 380 + 2100 * sin(min(1, u * 1.35) * PI), u => pow(sin(min(1, u * 1.05) * PI), 1.6), 0, .55); fall(b, 520, 150, .22, .28, .2, .03); }],
    dash: [2, .55, b => { gust(b, 1.2, .5, u => 1500 + 4200 * u, u => min(1, u * 14) * pow(1 - u, 1.2), 0, .5); let p = 0; const n = floor(.42 * SR); for (let i = 0; i < n; i++) { const u = i / n, f = 210 + 470 * pow(u, .7); p += f / SR; b[i] += ((p % 1) * 2 - 1) * .30 * min(1, u * 20) * (1 - u) * (.6 + .4 * sin(2 * PI * f * .125 * i / SR)); } }],
    whip: [2, .32, b => gust(b, 2.4, .26, u => 700 + 3400 * sin(u * PI), u => pow(sin(u * PI), 1.7), 0, .5)],
    launch: [1, .60, b => { let p = 0; const n = floor(.34 * SR); for (let i = 0; i < n; i++) { const u = i / n; p += (70 + 230 * u * u) / SR; const c = p % 1; b[i] += (q() * 2 - 1) * exp(-c * 9) * .55 * (.3 + .7 * u) * min(1, u * 30); } gust(b, 1.3, .55, u => 500 + 2600 * u, u => u * pow(1 - u, .8) * 2, .04, .5); }],
    rise: [1, .75, b => { gust(b, 1.0, .7, u => 300 + 5200 * u * u, u => u * u * min(1, (1 - u) * 14), 0, .5); let p = 0; const n = floor(.7 * SR); for (let i = 0; i < n; i++) { const u = i / n; p += (110 + 420 * u * u) / SR; b[i] += tanh(sin(2 * PI * p) * 2 + sin(4.02 * PI * p)) * .26 * u * min(1, (1 - u) * 16); } }],
    boom: [1, 1.1, b => { fall(b, 120, 32, .07, 1.3, .26, 0, 3); gust(b, 3, 1, u => 900 * (1 - u) + 90, u => min(1, u * 60) * exp(-u * 4.2)); for (let i = 0; i < 8; i++) hiss(b, .9 * q(), .01, 200, 2200, .06 + q() * .5); }],
    chime: [1, 1.3, b => [[0, 1046], [.075, 1318], [.15, 1568], [.225, 2093]].forEach(([at, f], i) => clack(b, f, [.32, .2, .14, .08, .05], [.34, .16, .11, .06, .03], BELL, .002, at))],
    gong: [1, 1.8, b => { clack(b, 164, [.62, .5, .42, .34, .28, .2, .15], [.7, .55, .5, .4, .3, .22, .16], [1, 1.48, 2.02, 2.57, 3.3, 4.23, 5.4], .01); hiss(b, .35, .02, 400, 5000); }],
    tock: [1, .60, b => [0, .14, .28, .42].forEach((at, i) => { mode(b, i % 2 ? 1750 : 2300, .7, .012, at); mode(b, i % 2 ? 690 : 880, .6, .016, at); hiss(b, .5, .002, 2000, 12000, at); })],
    freeze: [1, 1.0, b => { for (let i = 0; i < 22; i++) { const at = pow(q(), 1.6) * .5; clack(b, 3000 + q() * 3600, [.09, .06, .04], [.13, .09, .05], [1, 1.41, 2.2], .03, at); } gust(b, .7, .6, u => 7000 - 4000 * u, u => min(1, u * 30) * exp(-u * 4), 0, .4); }],
    blade: [2, .55, b => { gust(b, 2, .2, u => 1800 + 5200 * u, u => pow(sin(u * PI), 1.3), 0, .4); clack(b, 3300, [.12, .09, .07, .05], [.22, .18, .12, .08], [1, 1.52, 2.13, 2.7], .03, .05); }],
    morph: [1, .55, b => { [0, .06, .11, .17, .25].forEach(at => { mode(b, vary(950, .3), .6, .010, at); mode(b, vary(2300, .2), .4, .008, at); hiss(b, .6, .003, 900, 9000, at); }); fall(b, 240, 520, .1, .25, .12, .08); }],
    roar: [1, .95, b => { let p = 0, s = 0; const n = floor(.9 * SR); for (let i = 0; i < n; i++) { const u = i / n; p += (74 + 40 * sin(u * PI)) / SR; s += (q() * 2 - 1 - s) * .12; b[i] += tanh((((p % 1) * 2 - 1) + s * 2.4) * 2.2) * .5 * pow(sin(min(1, u * 1.08) * PI), .8); } }],
    /* for the moves of the tops: water, thunder, fire, wind, a howl, a chain, bells … */
    splash: [2, .80, b => { gust(b, 2.4, .7, u => 2700 * (1 - u) + 480, u => min(1, u * 26) * exp(-u * 5), 0, .7); fall(b, 210, 80, .05, .6, .09, 0, 2); for (let i = 0; i < 18; i++) { const f = 650 + q() * 900; fall(b, f, f * 1.9, .016, .26 * q(), .011, .05 + pow(q(), 1.3) * .55); } }],
    wave: [1, 1.2, b => { gust(b, 2, 1.15, u => 380 + 2300 * sin(u * PI), u => pow(sin(u * PI), 1.3), 0, .8); fall(b, 96, 60, .3, .35, .5, .08, 2, .15); }],
    thunder: [2, 1.2, b => { hiss(b, 3, .010, 700, 14000); hiss(b, 1.6, .006, 1500, 12000, .045); gust(b, 3.4, 1.15, u => 1500 * pow(1 - u, 2) + 100, u => min(1, u * 80) * exp(-u * 3.6) * (.45 + .55 * abs(sin(u * 27 + 1))), 0, .85); fall(b, 96, 38, .1, .9, .28, .02, 3); }],
    zap: [3, .32, b => { for (let i = 0; i < 13; i++) { const at = pow(q(), 1.2) * .24; hiss(b, 1.1 * (1 - at * 2.4), .0024, 1600, 14000, at); mode(b, 900 + q() * 2600, .5, .006, at); } let p = 0; const n = floor(.28 * SR); for (let i = 0; i < n; i++) { const u = i / n; p += (118 + 60 * u) / SR; b[i] += ((p % 1) * 2 - 1) * .34 * (1 - u) * (floor(u * 26 + 3 * sin(u * 40)) % 2 ? 1 : .25); } }],
    flame: [2, .85, b => { gust(b, 2.6, .8, u => 420 + 2300 * exp(-u * 3.2), u => min(1, u * 16) * exp(-u * 3.2) * (.72 + .28 * sin(u * 71) * sin(u * 23)), 0, .85); for (let i = 0; i < 12; i++) hiss(b, .8 * q(), .003, 900, 8000, .04 + q() * .55); }],
    gale: [2, .90, b => gust(b, 2.4, .88, u => 560 + 1700 * sin(u * PI) + 380 * sin(u * 23), u => pow(sin(u * PI), 1.1), 0, .55)],
    howl: [1, 1.3, b => { for (const [k, at, a] of [[1, 0, 1], [.79, .16, .55]]) { let p = 0; const n = floor(1.05 * SR), i0 = floor(at * SR); for (let i = 0; i < n; i++) { const u = i / n, f = k * (300 + 330 * min(1, u / .24) * (2 - min(1, u / .24)) - 150 * max(0, u - .66) / .34) * (1 + .010 * sin(2 * PI * 5.5 * i / SR) * min(1, u * 3)); p += 2 * PI * f / SR; b[i0 + i] += a * (sin(p) + .42 * sin(2 * p) + .16 * sin(3 * p)) * .5 * min(1, u * 9) * min(1, (1 - u) * 5); } } gust(b, .5, 1.1, () => 1500, u => sin(u * PI) * .5, 0, .5); }],
    chain: [2, .62, b => { for (let i = 0; i < 13; i++) { const at = i * .040 + q() * .012; clack(b, 2500 + q() * 2000, [.034, .026, .020], [.42 * vary(1, .4), .3, .2], [1, 1.53, 2.31], .08, at); hiss(b, .4, .0016, 2000, 12000, at); } }],
    bell: [1, 1.7, b => { clack(b, 523, [.62, .46, .36, .26, .2], [.6, .3, .22, .14, .08], BELL, .002); clack(b, 784, [.5, .38, .3, .2, .14], [.42, .22, .15, .1, .05], BELL, .002, .07); }],
    pop: [3, .26, b => { fall(b, 360, 1300, .018, .9, .024); hiss(b, .7, .003, 1400, 9000); for (let i = 0; i < 5; i++) { const f = 900 + q() * 1100; fall(b, f, f * 1.8, .012, .22, .009, .03 + q() * .14); } }],
    crack: [3, .30, b => { gust(b, 1.5, .11, u => 1300 + 5600 * u * u, u => u * u, 0, .5); hiss(b, 3.4, .0024, 1300, 15000, .105); mode(b, 2100, .8, .007, .105); mode(b, 960, .6, .010, .105); hiss(b, .7, .03, 700, 5000, .11); }],
    beam: [1, .80, b => { let p = 0, p2 = 0; const n = floor(.78 * SR); for (let i = 0; i < n; i++) { const u = i / n; p += (196 - 40 * u) / SR; p2 += (198.6 - 40 * u) / SR; b[i] += tanh((((p % 1) * 2 - 1) + ((p2 % 1) * 2 - 1)) * 1.4) * .5 * min(1, u * 40) * pow(1 - u, 1.3); } gust(b, 1.3, .7, u => 6400 - 3000 * u, u => min(1, u * 60) * pow(1 - u, 1.6), 0, .5); }],
    rewind: [1, .75, b => { for (let i = 0; i < 11; i++) { const at = .62 * pow(i / 11, .62); mode(b, 1500 + i * 130, .3 + i * .05, .010, at); mode(b, 640 + i * 40, .4, .012, at); hiss(b, .35, .002, 2000, 12000, at); } gust(b, 1.2, .74, u => 500 + 5200 * u * u, u => u * u * min(1, (1 - u) * 18), 0, .5); }],
    /* loops: played round and round */
    hum: [1, 1, (b, n) => { for (let k = 1; k < 34; k++) { const f = 24 * k, a = (k % 3 ? .45 : 1) / pow(k, .72) * (k < 4 ? .25 : 1), ph = q() * 6.28, w = 2 * PI * f / SR; for (let i = 0; i < n; i++) b[i] += sin(w * i + ph) * a; } loopNoise(b, n, .9, 900, 3800); }],
    rasp: [1, 1, (b, n) => { loopNoise(b, n, 1.6, 1300, 6500); for (let i = 0; i < n; i++) b[i] *= .55 + .45 * abs(sin(i * PI * 37 / n)) * abs(sin(i * PI * 11 / n)); }]
  };
  function loopNoise(b, n, a, lo, hi) { const kl = 1 - exp(-2 * PI * hi / SR), kh = 1 - exp(-2 * PI * lo / SR), src = new Float32Array(n); let l = 0, h = 0; for (let i = 0; i < n; i++) src[i] = q() * 2 - 1; for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { l += (src[i] - l) * kl; h += (l - h) * kh; if (r) b[i] += (l - h) * a; } }
  const bank = {}, LOOPS = new Set(['hum', 'rasp']);
  function make(name) {
    const [n, dur, fn] = RECIPES[name], list = bank[name] = bank[name] || [], len = floor(dur * SR), b = new Float32Array(len); fn(b, len);
    let peak = 1e-6; for (let i = 0; i < len; i++) peak = max(peak, abs(b[i])); const k = .92 / peak, tail = LOOPS.has(name) ? 0 : floor(.02 * SR); for (let i = 0; i < len; i++) b[i] *= k * (tail && i > len - tail ? (len - i) / tail : 1);
    list.push(b); return list.length >= n;
  }
  // a little at a time, so the page never stutters
  const todo = Object.keys(RECIPES); let making = false;
  function bake() { if (making || !todo.length) return; making = true; const go = () => { const t = performance.now(); while (todo.length && performance.now() - t < 5) if (make(todo[0])) todo.shift(); if (todo.length) setTimeout(go, running ? 60 : 12); else making = false; }; setTimeout(go, 30); }

  /* ------------------------------------------------ playing them ------------------------------------------------ */
  let ac = null, out = null, muffle = null, voices = 0, wantLow = 20000; const ready = {}, lastAt = {};
  function buffer(name, i) { const list = bank[name]; if (!list?.length || !ac) return null; const k = i % list.length, r = ready[name] = ready[name] || []; if (!r[k]) { r[k] = ac.createBuffer(1, list[k].length, SR); r[k].getChannelData(0).set(list[k]); } return r[k]; }
  function wake() {
    if (!on || !AC) return;
    if (!ac) {
      try { ac = new AC({ latencyHint: 'interactive' }); } catch (_) { return; }
      muffle = ac.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 20000; muffle.Q.value = .4;
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .002; comp.release.value = .16; comp.knee.value = 10;
      out = ac.createGain(); out.gain.value = .72; muffle.connect(comp); comp.connect(out); out.connect(ac.destination); bake();
    }
    if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => { });
  }
  function play(name, { gain = 1, rate = 1, pan = 0, low = 0, high = 0, delay = 0, gap = 0, bus = null } = {}) {
    if (!on || !ac || ac.state !== 'running' || gain < .01 || voices > 26) return false; const t = ac.currentTime; if (gap && t - (lastAt[name] ?? -9) < gap) return false;
    const buf = buffer(name, floor(rand() * 8)); if (!buf) return false; lastAt[name] = t;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = clamp(rate, .25, 4); g.gain.value = min(1.6, gain); let end = s;
    if (low) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = clamp(low, 120, 15500); f.Q.value = .5; end.connect(f); end = f; }
    if (high) { const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = high; end.connect(f); end = f; }
    end.connect(g); let last = g; if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -.8, .8); g.connect(p); last = p; }
    last.connect(bus || muffle); voices++; s.onended = () => { voices--; last.disconnect(); }; s.start(t + delay); return true;
  }
  const panOf = x => clamp((x - W / 2) / (W / 2) * .7, -.7, .7), deep = m => pow(1.5 / (m || 1.5), .42);            // heavier → deeper
  const LOUD = { stone: 1.5, glass: .62, wood: 1.05 };
  const matOf = t => { const m = t && window.ArenaShapes?.of?.(t)?.matName; return RECIPES[m] ? m : 'metal'; };

  /* one clash: both blades speak, and the weight behind the blow thumps underneath */
  function clash(e) {
    const a = e.a, b = e.b, k = clamp((e.impact || 0) / 330, .06, 1.35), ma = a?.mass || 1.5, mb = b?.mass || 1.5, heft = clamp(2 * ma * mb / (ma + mb) / 1.5, .7, 1.45), pan = panOf(e.x), bright = 1300 + 15000 * pow(min(1, k), 1.25);
    const [A, B] = [matOf(a), matOf(b)]; play(A, { gain: (.20 + .72 * k) * (LOUD[A] || 1), rate: deep(ma) * rr(.96, 1.05) * (1.05 - .10 * k), pan, low: bright }); if (A !== B || k > .42) play(B, { gain: (.16 + .55 * k) * (LOUD[B] || 1), rate: deep(mb) * rr(.92, 1.0) * (1.02 - .10 * k), pan, low: bright, delay: .004 });
    if (k > .22) play('thump', { gain: clamp(.25 + .85 * k * heft, 0, 1.4), rate: rr(.96, 1.04) / pow(heft, .7), pan: pan * .4 });
    if (e.tier >= 3) { play('heavy', { gain: .5 * k, rate: .62 * rr(.97, 1.03), pan, low: 5200, delay: .008 }); play('whip', { gain: .16 * k, rate: .7, pan, delay: .05 }); }
  }
  const SKILL = { rage: ['roar', .42], breaker: ['blade', .45], sky: ['whip', .8], phase: ['freeze', .35], charm: ['chime', .5], morph: ['morph', .6], taiji: ['gong', .6], sword: ['blade', .5], chrono: ['tock', .7], colossus: ['boom', .9], wooden: ['wood', .7], twin: ['chime', .45] };
  /* the moves: heard when one is wound up, let go, when a part of it happens, and when it strikes. [sound, loudness, pitch] */
  const CALL = { hunt: ['wave', .42, .95], stars: ['bell', .40, 1], lap: ['gale', .5, 1], rise: ['roar', .34, 1.25], storm: ['zap', .5, .8], frost: ['howl', .34, 1], fall: ['gale', .35, 1.3], rebirth: ['flame', .6, .8], maul: ['roar', .5, .78], lance: ['blade', .36, .8], fluke: ['wave', .5, .8], titan: ['boom', .35, .8], chain: ['chain', .45, .9], whip: ['gale', .25, 1.4], orbit: ['chime', .32, 1.2], pincer: ['chime', .38, .9], twister: ['gale', .5, .9], mirage: ['freeze', .3, 1.3], bubble: ['pop', .45, .6], axe: ['roar', .36, 1], prism: ['beam', .3, 1.5], push: ['gong', .45, 1.1], seven: ['blade', .45, .8], rewind: ['rewind', .6, 1], steles: ['gong', .5, .7] };
  const GO = { fin: ['splash', .34, 1.25], halo: ['bell', .34, 1.35], gust: ['gale', .34, 1.5], claws: ['blade', .42, 1], leash: ['zap', .5, 1], stalk: ['whip', .4, .8], embers: ['flame', .34, 1.1], plumes: ['flame', .42, 1.3], shield: ['metal', .2, 1.3], surge: ['wave', .5, 1.35], pillars: ['boom', .35, 1.3], thrust: ['whip', .5, 1], brace: ['metal', .2, 1.2], breathe: ['bell', .24, 1.7], veer: ['gale', .3, 1.6], rebirth: ['flame', .85, .7], rekindle: ['bell', .42, .8], titan: ['boom', .7, .85], prism: ['beam', .62, 1], storm: ['thunder', .5, 1.1], drive: ['dash', .5, .85], lance: ['dash', .5, .8] };
  const PART = { whip: ['crack', .62, 1], fall: ['boom', .95, .9], drop: ['boom', .95, .95], fluke: ['splash', 1, .75], stomp: ['boom', .5, 1.15], tramp: ['boom', .5, 1.2], seven: ['blade', .7, .7], steles: ['boom', .9, .8], rewind: ['bell', .42, 1.2], pulse: ['boom', .4, 1.4], fin: ['whip', .4, 1], hunt: ['splash', .42, 1.1], frost: ['whip', .45, .85], gust: ['whip', .36, 1.2], stalk: ['whip', .45, .9], lap: ['gale', .5, 1.3], mirage: ['whip', .5, .8], triple: ['whip', .5, 1] };
  const STRIKE = { bite: ['heavy', .45, .8], ring: ['bell', .28, 1.6], spear: ['bell', .34, 1.2], pierce: ['heavy', .5, .9], claw: ['blade', .5, 1.1], lift: ['whip', .5, .8], slam: ['boom', .7, 1], bolt: ['thunder', .5, 1.2], ember: ['flame', .4, 1.2], plume: ['flame', .4, 1.4], fire: ['flame', .45, 1], quake: ['thump', .6, .8], throw: ['whip', .4, .9], wave: ['splash', .6, 1], slap: ['splash', .8, .8], erupt: ['stone', .6, .8], pillar: ['stone', .5, .9], sword: ['blade', .4, .9], stele: ['stone', .8, .6], hook: ['chain', .5, 1.1], fang: ['blade', .5, .8], star: ['chime', .26, 1.7], fling: ['whip', .5, .7], prism: ['zap', .3, 1.4], catch: ['pop', .5, .7], pop: ['pop', .9, 1], axe: ['heavy', .5, .75], beam: ['zap', .26, 1.5], flow: ['gong', .4, 1.2], cross: ['chime', .4, .8], topple: ['stone', .8, .6], pulse: ['thump', .5, 1], time: ['tock', .4, 1.2] };
  const THROW = { plume: ['whip', .24, 1.3], fang: ['chain', .4, 1.2], bubble: ['pop', .32, .6], axe: ['whip', .5, .6], star: ['chime', .18, 1.6] }, BUILD = { pillar: ['stone', .5, .8], sword: ['blade', .34, 1.1], stele: ['stone', .75, .6] };
  const TRAIT = {}, ZONE = {}, LANDS = {};                                                              // what a trait does, what is laid on the floor, what comes down (filled by later files)
  const say = (s, pan, k = 1, gap = 0) => { if (s) play(s[0], { gain: s[1] * k, rate: s[2] * rr(.96, 1.05), pan, gap }); };
  function event(e) {
    if (!on || !ac) return; const a = e.a, pan = panOf(e.x ?? a?.x ?? W / 2), m = a?.mass || 1.5;
    switch (e.type) {
      case 'hit': clash(e); break;
      case 'tick': play(matOf(a), { gain: clamp((e.power || 0) / 420, .04, .32), rate: deep(m) * rr(.95, 1.2), pan, low: 5200, gap: .035 }); break;
      case 'land': if (e.first) { play('land', { gain: 1, rate: deep(m) * .84, pan }); play('thump', { gain: .75, rate: .9 * deep(m), pan: pan * .5 }); play(matOf(a), { gain: .22, rate: deep(m) * .8, pan, low: 4200 }); } else if (e.power > 60) play('land', { gain: clamp((e.power - 40) / 230, .05, .85) * pow(m / 1.5, .5), rate: deep(m) * rr(.95, 1.06), pan, low: 900 + e.power * 22, gap: .04 }); break;
      case 'wall': { const k = clamp((e.power || 0) / 260, .1, 1.2); play('wall', { gain: .22 + .6 * k, rate: deep(m) * rr(.96, 1.04), pan, low: 1200 + 9000 * k }); play(matOf(a), { gain: .3 * k, rate: deep(m) * .9, pan, low: 7000 }); if (k > .5) play('thump', { gain: .55 * k, rate: 1.05, pan }); break; }
      case 'rimSave': play('wall', { gain: .7, rate: .86, pan }); play('thump', { gain: .6, pan }); break;
      case 'ridge': play('ridge', { gain: clamp((e.power || 0) / 260, .06, .5), rate: deep(m) * rr(.9, 1.1), pan, gap: .05 }); break;
      case 'mv': if (e.ph === 'wind') { if (e.big) play('rise', { gain: .26, rate: 1.45 * rr(.97, 1.04), pan }); say(CALL[e.id], pan); } else if (e.ph === 'go') say(GO[e.id], pan); else if (e.ph === 'part') { const p = PART[e.id]; say(typeof p === 'function' ? p(e) : p, pan); } break;
      case 'mvHit': say(STRIKE[e.k], pan, clamp((e.dv || 60) / 110, .55, 1.25), .03); break;
      case 'mvShot': say(THROW[e.k], pan, 1, .04); break;
      case 'mvThrow': play('whip', { gain: .26, rate: 1.7 * rr(.95, 1.05), pan }); break;
      case 'mvWall': say(BUILD[e.k], panOf(e.w?.x ?? a?.x ?? W / 2), 1, .05); break;
      case 'trait': { const s = TRAIT[e.k]; if (s) say(typeof s === 'function' ? s(e) : s, pan, 1, .03); break; }
      case 'mvZone': say(ZONE[e.k], pan, 1, .05); break;
      case 'mvLand': if (LANDS[e.k]) { say(LANDS[e.k], pan, 1, .02); break; } play('bell', { gain: .26, rate: 1.4 * rr(.97, 1.05), pan }); play('land', { gain: .5, rate: 1.1, pan }); break;
      case 'mvArc': play('zap', { gain: .30, rate: rr(.95, 1.3), pan, gap: .05 }); break;
      case 'mvBump': play(e.k === 'sword' ? 'metal' : 'stone', { gain: .34, rate: rr(.9, 1.1), pan, gap: .05 }); break;
      case 'mvBlock': play('heavy', { gain: .55, rate: 1.1 * rr(.97, 1.03), pan }); play('bell', { gain: .32, rate: 1.9, pan }); play('thump', { gain: .6, pan }); break;
      case 'mvBreak': play('glass', { gain: .7, rate: .74 * rr(.97, 1.03), pan }); play('glass', { gain: .4, rate: 1.1, pan, delay: .05 }); play('thump', { gain: .9, rate: .85, pan }); break;
      case 'dash': play('dash', { gain: .5, rate: rr(.95, 1.06) * deep(m), pan }); break;
      case 'dashEnd': play('whip', { gain: .5, rate: rr(1, 1.15), pan }); break;
      case 'lunge': play('whip', { gain: .10 + .16 * (e.power || 0), rate: rr(1.1, 1.35) * deep(m), pan, gap: .12 }); break;
      case 'duel': play('dash', { gain: .42, rate: .78, pan: pan * .4 }); play('whip', { gain: .30, rate: .74, pan: pan * .4 }); break;
      case 'repel': play('metal', { gain: .28, rate: 1.35 * rr(.95, 1.05), pan, high: 900 }); break;
      case 'burst': play('burst', { gain: 1.25, rate: pow(deep(m), .6), pan: pan * .5 }); play('thump', { gain: 1.2, rate: .75 }); break;
      case 'out': play('out', { gain: .5, pan }); play('wall', { gain: .8, rate: .8, pan }); play('thump', { gain: .9, rate: .85, pan }); break;
    }
  }
  window.addEventListener('arena-skill-physics', ev => { const d = ev.detail; if (d) pending.push(d); if (pending.length > 12) pending.shift(); });
  const pending = [];

  /* ------------------------------------------------ spinning, scraping, slow motion ------------------------------------------------ */
  const loops = new Map();
  function loopFor(t) {
    let l = loops.get(t); if (l) return l; const hb = buffer('hum', 0), rb = buffer('rasp', 0); if (!hb || !rb) return null;
    const mk = (buf, type, f, qv) => { const s = ac.createBufferSource(), g = ac.createGain(), fl = ac.createBiquadFilter(); s.buffer = buf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = qv; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(muffle); s.start(0, rand() * .5); return { s, g, fl }; };
    l = { hum: mk(hb, 'bandpass', 420, .5), rasp: mk(rb, 'bandpass', 2600, .7), scrape: 0 }; loops.set(t, l); return l;
  }
  function drop(t, l) { const c = ac.currentTime; for (const v of [l.hum, l.rasp]) { v.g.gain.setTargetAtTime(0, c, .05); v.s.stop(c + .4); } loops.delete(t); }
  // nothing may keep humming when the battle is reset, paused or no longer drawn
  let seenAt = 0; setInterval(() => { if (ac && loops.size && (!running || paused || performance.now() - seenAt > 500)) for (const [t, l] of [...loops]) drop(t, l); }, 250);
  let wasRunning = false;
  function frame(events, scale) {                                             // once per drawn frame, from the director
    if (!on || !ac || ac.state !== 'running') { pending.length = 0; return; } const c = ac.currentTime, live = running && !paused; seenAt = performance.now();
    if (running && !wasRunning) play('launch', { gain: .55 }); wasRunning = running;
    for (const e of events) { try { event(e); if ((e.type === 'scrape' || e.type === 'grind') && e.a) for (const t of [e.a, e.type === 'grind' ? e.b : null]) { const l = t && loops.get(t); if (l) l.scrape = min(1, max(l.scrape, e.type === 'grind' ? .55 : clamp((e.power || 0) / 9, .08, .8))); } } catch (err) { console.error(err); } }
    while (pending.length) { const d = pending.shift(), k = SKILL[d.kind]; if (k) play(k[0], { gain: k[1], pan: panOf(+d.x || W / 2) * .6, gap: .12 }); }
    const low = scale > .97 ? 20000 : 520 + 9000 * scale * scale; if (abs(low - wantLow) > 40) { wantLow = low; muffle.frequency.setTargetAtTime(low, c, low < 9000 ? .006 : .05); }
    for (const t of live ? tops : []) {
      if (!t || t.out || t.burst) continue; const l = loopFor(t); if (!l) continue; const w = abs(t.omega || 0), v = hypot(t.vx || 0, t.vy || 0), u = clamp(w / 55, 0, 1.4), air = (t.wtH || 0) > 1 ? .55 : 1;
      const frozen = t.timeFrozenBy ? 0 : 1; l.hum.s.playbackRate.setTargetAtTime(clamp((.30 + .85 * u) * deep(t.mass) * (.45 + .55 * scale), .12, 3), c, .05); l.hum.g.gain.setTargetAtTime(frozen * .050 * pow(u, 1.1) * air * (1 + v / 420), c, .06); l.hum.fl.frequency.setTargetAtTime(260 + 520 * u, c, .1);
      l.scrape *= .90; l.rasp.g.gain.setTargetAtTime(frozen * .16 * l.scrape * (.4 + .6 * scale), c, .02); l.rasp.s.playbackRate.setTargetAtTime(.6 + .7 * u, c, .05); l.rasp.fl.frequency.setTargetAtTime(1500 + 2600 * u * deep(t.mass), c, .05);
    }
    for (const [t, l] of [...loops]) if (!live || t.out || t.burst || !tops.includes(t)) drop(t, l);
  }

  /* ------------------------------------------------ the switch ------------------------------------------------ */
  const ICON = f => `<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z" fill="currentColor"/>${f ? '<path d="M15.2 9a4.2 4.2 0 0 1 0 6M17.9 6.4a8 8 0 0 1 0 11.2"/>' : '<path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/>'}</svg>`;
  let btn = null; function paint() { if (!btn) return; btn.innerHTML = ICON(on); btn.setAttribute('aria-pressed', String(on)); btn.title = on ? '音效開啟中，點一下靜音' : '目前靜音，點一下開啟音效'; btn.setAttribute('aria-label', btn.title); }
  function set(v) { on = !!v; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (_) { } paint(); if (on) wake(); else if (ac) { for (const [t, l] of [...loops]) drop(t, l); ac.suspend().catch(() => { }); } }
  const host = document.querySelector('.arena');
  if (host && AC) {
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sound-btn'; host.appendChild(btn); paint();
    for (const n of ['pointerdown', 'touchstart', 'mousedown']) btn.addEventListener(n, e => e.stopPropagation()); btn.addEventListener('click', e => { e.stopPropagation(); set(!on); });
    const css = document.createElement('style'); css.textContent = '.sound-btn{position:absolute;right:8px;top:48px;z-index:6;width:34px;height:34px;min-width:0;min-height:0;box-sizing:border-box;display:grid;place-items:center;padding:0;border:1px solid #ffffff2e;border-radius:999px;background:#0a1322cc;color:#7f8ea8;cursor:pointer;touch-action:manipulation;transition:opacity .14s}.sound-btn[aria-pressed=true]{color:#a9e6ff;border-color:#5fd0ff77}.sound-btn svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.sound-btn svg path[fill]{stroke:none}.sound-btn::after{content:"";position:absolute;inset:-5px}.arena.cut-in .sound-btn{opacity:0;pointer-events:none}.sound-btn:focus-visible{outline:2px solid #ffd277;outline-offset:2px}'; document.head.appendChild(css);
  }
  for (const n of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) window.addEventListener(n, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => { }); else if (on) ac.resume().catch(() => { }); });

  window.ArenaSound = { frame, play, set, get on() { return on; }, get ready() { return !todo.length; }, recipes: Object.keys(RECIPES), tables: { CALL, GO, PART, STRIKE, THROW, BUILD, TRAIT, ZONE, LANDS }, tools: { mode, hiss, fall, gust, clack, vary, STEEL, BELL, SR, q: () => q() }, add(name, recipe) { RECIPES[name] = recipe; if (!todo.includes(name)) todo.push(name); }, bake, _bank: bank, _make: make, SR };
})();
