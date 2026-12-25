/* Arena sound V1 — every blow has a sound with weight in it.
   No recordings: all sounds are worked out here from small physical models (ringing modes that die away,
   filtered noise, falling low notes) while the page is idle, and then only played back.
   - A clash is the clack of both blades (steel, heavy steel, stone, wood, glass) plus a low thump that grows
     with the energy of the blow. Heavy tops sound deeper; soft touches are dull, hard ones bright.
   - Landings thud, the wall clangs, the rail zings, a leaning top scrapes, spinning tops hum with their speed.
   - It all happens in one room: a steel bowl under a roof answers every blow with its echo.
   - Slow motion muffles everything around a big hit, but not the hit itself, and the humming steps back for it.
   - Low notes carry overtones, so the weight is heard on the small speaker of a phone, too.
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
  // brings the quiet parts of a sound up to its peak: fuller, not higher
  function fat(b, k) { let p = 1e-6; for (let i = 0; i < b.length; i++) p = max(p, abs(b[i])); const n = tanh(k), f = k / p; for (let i = 0; i < b.length; i++) b[i] = tanh(b[i] * f) / n; }
  // loose bits that rattle on afterwards
  function bits(b, n, from, to, f0, f1, a, tau = .005) { for (let i = 0; i < n; i++) { const u = pow(q(), 1.5), at = from + u * (to - from), k = a * (1 - .75 * u) * vary(.65, .5), f = f0 + q() * (f1 - f0); mode(b, f, k, tau * vary(1.6, .5), at); hiss(b, k * 1.3, tau, f * .5, f * 3.2, at); } }
  // brass: a stack of saws behind a filter that opens and closes. notes: [Hz, loudness]; open(u): the filter in Hz; env(u): loudness
  function brass(b, notes, dur, at, open, env, drive = 2, bend = null, growl = 0) { const i0 = floor(at * SR), n = min(b.length - i0, floor(dur * SR)), P = notes.map(() => q()); let l = 0, m = 0, k = 0, z = 1, e = 0; for (let i = 0; i < n; i++) { const u = i / n; if (!(i & 15)) { k = 1 - exp(-2 * PI * open(u) / SR); z = bend ? bend(u) : 1; e = env(u); } let y = 0; for (let j = 0; j < P.length; j++) { P[j] += notes[j][0] * z / SR; P[j] -= floor(P[j]); y += (P[j] * 2 - 1) * notes[j][1]; } l += (y - l) * k; m += (l - m) * k; b[i0 + i] += tanh(m * drive) * e * (growl ? 1 - growl * .5 * (1 + sin(2 * PI * 27 * i / SR + 2 * sin(2 * PI * 6.3 * i / SR))) : 1); } }
  const RECIPES = {
    metal: [4, .56, b => { clack(b, 2040, [.074, .060, .078, .048, .036, .026, .018], [.44, .75, .62, .52, .40, .30, .20], STEEL); clack(b, 905, [.090, .074, .062, .046], [.62, .55, .42, .30], [1, 1.47, 2.09, 2.83]); clack(b, 3120, [.24, .20, .15, .10], [.060, .055, .045, .035], [1, 1.37, 1.94, 2.6]); hiss(b, 1.6, .0035, 1500, 14000); hiss(b, 1.3, .013, 300, 2600); mode(b, vary(430, .06), 1.6, .028); fall(b, 330, 160, .022, 1.2, .048, 0, 2.2); fat(b, 1.5); }],
    heavy: [4, .85, b => { clack(b, 1210, [.125, .104, .118, .074, .056, .040, .026], [.60, .80, .62, .46, .34, .24, .16], STEEL); clack(b, 268, [.150, .125, .100, .080], [.75, .70, .55, .40], [1, 1.55, 2.24, 3.1]); hiss(b, 1.5, .005, 800, 11000); hiss(b, 1.7, .020, 160, 1700); mode(b, vary(410, .06), 1.6, .032); fall(b, 230, 88, .03, 1.4, .085, 0, 2.8); fat(b, 1.8); }],
    stone: [3, .55, b => { hiss(b, 3.6, .020, 200, 2100); mode(b, vary(172, .08), 1.7, .050); mode(b, vary(262, .08), 1.7, .036); mode(b, vary(408, .08), 1.4, .026); mode(b, vary(830, .08), .8, .012); fall(b, 170, 72, .03, 1.2, .070, 0, 2.6); bits(b, 13, .02, .40, 500, 2300, .34); fat(b, 1.7); }],
    wood: [3, .36, b => { clack(b, 418, [.046, .032, .025, .016, .010], [1, .75, .55, .32, .2], [1, 1.86, 2.93, 4.4, 6.2], .07); clack(b, 214, [.055, .040], [.7, .45], [1, 1.7], .05); hiss(b, 1.2, .004, 500, 6000); fall(b, 180, 104, .02, .8, .045, 0, 1.8); fat(b, 1.4); }],
    glass: [3, .80, b => { clack(b, 2760, [.19, .15, .11, .08, .055], [.6, .55, .45, .3, .2], [1, 1.47, 1.93, 2.51, 3.22], .05); hiss(b, 1, .003, 3000, 15000); mode(b, vary(880, .05), .55, .020); fall(b, 300, 170, .02, .55, .035, 0, 1.6); fat(b, 1.3); }],
    thump: [3, .66, b => { fall(b, 205, 47, .036, 1.1, .135, 0, 5); fall(b, 100, 56, .05, .75, .17, .004, 3); hiss(b, 1.9, .011, 90, 1300); mode(b, vary(228, .03), .95, .046); mode(b, vary(342, .03), .8, .034); mode(b, vary(497, .03), .55, .021); fat(b, 2.1); }],   // the upper notes carry it on a phone speaker
    crunch: [4, .30, b => { for (let i = 0; i < 15; i++) hiss(b, vary(1.5, .5), .0036, 320 + q() * 800, 2600 + q() * 6500, pow(q(), 1.6) * .12); mode(b, vary(610, .1), .9, .014); mode(b, vary(1130, .1), .7, .010); fall(b, 210, 92, .02, 1.1, .034, 0, 3); fat(b, 2.3); }],                   // something gives way
    clang: [3, 1.5, b => { clack(b, 372, [.36, .32, .28, .23, .18, .13, .09, .06], [.50, .62, .58, .50, .42, .34, .26, .18], [1, 1.52, 2.21, 2.93, 3.86, 5.1, 6.7, 8.9], .035); clack(b, 186, [.22, .16], [.55, .40], [1, 1.36], .03); clack(b, 1710, [.17, .14, .11, .08], [.42, .38, .30, .22], STEEL); hiss(b, 2.3, .006, 900, 12000); hiss(b, 1.8, .028, 160, 1600); fall(b, 260, 74, .03, 1.4, .10, 0, 3); fat(b, 1.8); }],                                 // the anvil under the heaviest blows
    land: [3, .60, b => { fall(b, vary(160, .05), 54, .026, 1.1, .092, 0, 3.8); hiss(b, 2.8, .020, 130, 1200); mode(b, vary(118, .05), .9, .070); mode(b, vary(270, .06), 1.1, .036); mode(b, vary(424, .06), .8, .024); hiss(b, .5, .05, 1500, 7000, .008, .01); bits(b, 5, .03, .28, 700, 2400, .16); fat(b, 1.9); }],
    wall: [3, 1.5, b => { clack(b, 236, [.34, .28, .23, .18, .14, .10, .07, .05], [.60, .72, .64, .52, .44, .32, .22, .16], [1, 1.55, 2.38, 3.55, 5.1, 7.4, 10.6, 14.2], .04); mode(b, vary(118, .03), .8, .20); fall(b, 150, 50, .04, 1.3, .14, 0, 2.8); hiss(b, 1.5, .007, 400, 9000); hiss(b, 1.2, .03, 140, 1400); fat(b, 1.8); }],
    ridge: [3, .10, b => { hiss(b, 1.5, .007, 500, 4500); mode(b, vary(690, .12), .7, .012); mode(b, vary(1480, .1), .3, .008); }],
    burst: [2, 2.3, b => { hiss(b, 2.6, .006, 700, 15000); fall(b, 210, 30, .07, 1.7, .38, 0, 3.6); fall(b, 92, 40, .12, .9, .45, .05, 3); gust(b, 3.1, 1.5, u => 8200 * pow(1 - u, 2.6) + 130, u => min(1, u * 140) * exp(-u * 6.5)); clack(b, 1420, [.13, .11, .12, .09, .07, .05, .03], [.5, .6, .5, .4, .3, .2, .15], STEEL); clack(b, 296, [.26, .20, .15], [.6, .5, .4], [1, 1.52, 2.4]); for (let i = 0; i < 26; i++) { const at = .05 + pow(q(), 1.4) * 1.5, k = (1 - at * .55) * vary(.34, .5), f = 1500 + q() * 2700; clack(b, f, [.055, .045, .03, .02], [k, k * .8, k * .6, k * .4], [1, 1.43, 2.1, 2.9], .06, at); mode(b, f * .28, k * .7, .014, at); } fat(b, 2.1); }],
    out: [1, 1.0, b => { gust(b, 2.2, .9, u => 380 + 2100 * sin(min(1, u * 1.35) * PI), u => pow(sin(min(1, u * 1.05) * PI), 1.6), 0, .55); fall(b, 520, 150, .22, .28, .2, .03); fall(b, 120, 44, .10, .6, .25, .02, 3); fat(b, 1.5); }],
    dash: [2, .55, b => { gust(b, 1.2, .5, u => 1500 + 4200 * u, u => min(1, u * 14) * pow(1 - u, 1.2), 0, .5); let p = 0; const n = floor(.42 * SR); for (let i = 0; i < n; i++) { const u = i / n, f = 210 + 470 * pow(u, .7); p += f / SR; b[i] += ((p % 1) * 2 - 1) * .30 * min(1, u * 20) * (1 - u) * (.6 + .4 * sin(2 * PI * f * .125 * i / SR)); } }],
    whip: [2, .32, b => gust(b, 2.4, .26, u => 700 + 3400 * sin(u * PI), u => pow(sin(u * PI), 1.7), 0, .5)],
    launch: [1, 1.0, b => { let p = 0; const n = floor(.36 * SR); for (let i = 0; i < n; i++) { const u = i / n; p += (64 + 250 * u * u) / SR; const c = p % 1; b[i] += ((q() * 2 - 1) * .55 + sin(c * 40) * .35) * exp(-c * 8) * (.3 + .7 * u) * min(1, u * 30); } gust(b, 1.7, .75, u => 420 + 4200 * u, u => u * u * pow(1 - u, .7) * 3.2, .04, .5); fall(b, 200, 52, .05, 1, .16, .36, 3.4); clack(b, 720, [.10, .08, .06], [.4, .35, .25], STEEL, .05, .36); fat(b, 1.7); }],
    rise: [1, .75, b => { gust(b, 1.0, .7, u => 300 + 5200 * u * u, u => u * u * min(1, (1 - u) * 14), 0, .5); let p = 0; const n = floor(.7 * SR); for (let i = 0; i < n; i++) { const u = i / n; p += (110 + 420 * u * u) / SR; b[i] += tanh(sin(2 * PI * p) * 2 + sin(4.02 * PI * p)) * .26 * u * min(1, (1 - u) * 16); } }],
    boom: [2, 1.8, b => { fall(b, 150, 30, .07, 1.5, .36, 0, 3.6); fall(b, 74, 38, .15, .8, .45, .03, 3); hiss(b, 2.2, .012, 200, 5200); gust(b, 3, 1.3, u => 1300 * pow(1 - u, 2) + 90, u => min(1, u * 80) * exp(-u * 5)); mode(b, vary(212, .04), .8, .07); mode(b, vary(318, .04), .7, .05); bits(b, 16, .05, .95, 300, 1900, .30); fat(b, 2); }],
    chime: [1, 1.3, b => [[0, 1046], [.075, 1318], [.15, 1568], [.225, 2093]].forEach(([at, f], i) => clack(b, f, [.32, .2, .14, .08, .05], [.34, .16, .11, .06, .03], BELL, .002, at))],
    gong: [1, 1.8, b => { clack(b, 164, [.62, .5, .42, .34, .28, .2, .15], [.7, .55, .5, .4, .3, .22, .16], [1, 1.48, 2.02, 2.57, 3.3, 4.23, 5.4], .01); hiss(b, .35, .02, 400, 5000); }],
    tock: [1, .60, b => [0, .14, .28, .42].forEach((at, i) => { mode(b, i % 2 ? 1750 : 2300, .7, .012, at); mode(b, i % 2 ? 690 : 880, .6, .016, at); hiss(b, .5, .002, 2000, 12000, at); })],
    freeze: [1, 1.0, b => { for (let i = 0; i < 22; i++) { const at = pow(q(), 1.6) * .5; clack(b, 3000 + q() * 3600, [.09, .06, .04], [.13, .09, .05], [1, 1.41, 2.2], .03, at); } gust(b, .7, .6, u => 7000 - 4000 * u, u => min(1, u * 30) * exp(-u * 4), 0, .4); }],
    blade: [2, .55, b => { gust(b, 2, .2, u => 1800 + 5200 * u, u => pow(sin(u * PI), 1.3), 0, .4); clack(b, 3300, [.12, .09, .07, .05], [.22, .18, .12, .08], [1, 1.52, 2.13, 2.7], .03, .05); }],
    morph: [1, .55, b => { [0, .06, .11, .17, .25].forEach(at => { mode(b, vary(950, .3), .6, .010, at); mode(b, vary(2300, .2), .4, .008, at); hiss(b, .6, .003, 900, 9000, at); }); fall(b, 240, 520, .1, .25, .12, .08); }],
    roar: [2, 1.15, b => { brass(b, [[74, 1], [111.5, .55], [148.6, .45], [75.1, .8]], 1.08, 0, u => 260 + 1500 * sin(min(1, u * 1.1) * PI), u => pow(sin(min(1, u * 1.06) * PI), .7), 3.2, u => .84 + .36 * sin(u * PI), .55); gust(b, .9, 1.05, u => 500 + 1500 * sin(u * PI), u => pow(sin(u * PI), 1.1) * .8, 0, .7); fat(b, 1.5); }],
    /* the big moments of a battle: a cut-in, the heart when little spin is left, how it ends */
    cut: [1, 1.25, b => { gust(b, 1.7, .15, u => 700 + 7600 * u, u => u * u, 0, .5); hiss(b, 1.6, .012, 200, 9000, .14); fall(b, 170, 41, .05, 1.2, .20, .14, 3.6); brass(b, [[65.4, 1], [65.9, .9], [98.2, .75], [130.8, .55], [196, .35]], 1.05, .13, u => 200 + 2900 * exp(-u * 5), u => min(1, u * 50) * pow(1 - u, 1.7), 2.6); clack(b, 1568, [.20, .14, .10], [.10, .07, .05], BELL, .002, .14); fat(b, 1.6); }],
    beat: [1, .50, b => { for (const [at, k] of [[0, 1], [.17, .72]]) { fall(b, 118, 52, .030, k * .8, .050, at, 4.4); mode(b, 226, k * .85, .036, at); mode(b, 341, k * .75, .028, at); mode(b, 473, k * .45, .020, at); hiss(b, k * .9, .012, 140, 1100, at); } fat(b, 1.6); }],
    win: [1, 2.6, b => { const hit = (n, at, dur, k) => brass(b, n.map((f, i) => [f, k / (1 + i * .22)]), dur, at, u => 700 + 3400 * exp(-u * 3), u => min(1, u * 34) * pow(1 - u, .9), 1.5); hit([196, 246.9, 293.7, 392], 0, .17, .62); hit([196, 246.9, 293.7, 392], .19, .17, .62); hit([261.6, 329.6, 392, 523.3, 130.8, 131.3], .38, 2.0, .8); [[.38, 1046.5], [.47, 1318.5], [.56, 1568], [.65, 2093]].forEach(([at, f]) => clack(b, f, [.42, .26, .18, .10, .06], [.42, .20, .13, .07, .04], BELL, .002, at)); fall(b, 130, 52, .05, 1, .22, .38, 3); fat(b, 1.3); }],
    lose: [1, 2.3, b => { const hit = (n, at, dur, k) => brass(b, n.map((f, i) => [f, k / (1 + i * .25)]), dur, at, u => 260 + 1100 * exp(-u * 3), u => min(1, u * 22) * pow(1 - u, 1.1), 1.6, u => 1 - .015 * u); hit([220, 261.6, 329.6], 0, .34, .7); hit([196, 233.1, 293.7], .32, .34, .7); hit([174.6, 207.7, 261.6, 87.3, 87.7], .64, 1.55, .9); fall(b, 96, 40, .08, .9, .30, .64, 3); fat(b, 1.3); }],
    tap: [2, .07, b => { mode(b, vary(1720, .04), .55, .0062); mode(b, vary(860, .04), .55, .0095); hiss(b, .45, .0022, 1200, 9000); }],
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
  const bank = {}, LOOPS = new Set(['hum', 'rasp']), CORE = new Set(['metal', 'heavy', 'stone', 'wood', 'glass', 'thump', 'crunch', 'clang', 'land', 'wall', 'burst', 'boom', 'roar', 'out', 'launch', 'cut', 'beat', 'win', 'lose', 'tap']);
  // the last touches: a little fuller (what is thick already excepted), the peak where it belongs, a clean end
  function finish(b, loop, core) { const len = b.length; if (!loop && !core) fat(b, 1.4); let peak = 1e-6; for (let i = 0; i < len; i++) peak = max(peak, abs(b[i])); const k = .92 / peak, tail = loop ? 0 : floor(.02 * SR); for (let i = 0; i < len; i++) b[i] *= k * (tail && i > len - tail ? (len - i) / tail : 1); }
  function make(name) { const [n, dur, fn] = RECIPES[name], list = bank[name] = bank[name] || [], b = new Float32Array(floor(dur * SR)); fn(b, b.length); finish(b, LOOPS.has(name), CORE.has(name)); list.push(b); return list.length >= n; }
  /* A second thread does the work while the page is looked at: it gets the source of the tools and of one recipe after
     the other. Where that is not possible it is done here, a little at a time, so the page never stutters */
  const todo = Object.keys(RECIPES), lent = {}, idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 160 }) : f => setTimeout(f, 12); let making = false, hand = null, by = '', alone = !window.Worker || !window.Blob; const given = new Set();
  function helper() {
    const src = `const{sin,cos,exp,PI,min,max,abs,pow,hypot,tanh,floor,sqrt}=Math,SR=${SR},STEEL=${JSON.stringify(STEEL)},BELL=${JSON.stringify(BELL)};let seed=77;const q=${q},vary=${vary},clack=${clack};${[mode, hiss, fall, gust, fat, bits, brass, loopNoise, finish].join('\n')}\n${Object.entries(lent).map(([k, f]) => `const ${k}=${f};`).join('\n')}\nonmessage=e=>{const{name,n,dur,src,loop,core}=e.data,out=[];try{const f=(0,eval)('('+src+')');for(let i=0;i<n;i++){const b=new Float32Array(floor(dur*SR));f(b,b.length);finish(b,loop,core);out.push(b)}postMessage({name,out},out.map(b=>b.buffer))}catch(x){postMessage({name,bad:String(x)})}};`;
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), w = new Worker(url); setTimeout(() => URL.revokeObjectURL(url), 4000);
    w.onmessage = e => { const { name, out, bad } = e.data, i = todo.indexOf(name); given.delete(name); by = 'thread'; if (bad) { console.error('sound', name, bad); while (!make(name)); } else bank[name] = out; if (i >= 0) todo.splice(i, 1); pass(); };
    w.onerror = e => { e.preventDefault?.(); w.terminate(); hand = null; given.clear(); alone = true; bake(); }; return w;
  }
  function pass() { if (!hand) return; if (!todo.length) { hand.terminate(); hand = null; return; } for (const name of todo) { if (given.size > 3) break; if (given.has(name)) continue; given.add(name); const [n, dur, fn] = RECIPES[name]; hand.postMessage({ name, n, dur, src: String(fn), loop: LOOPS.has(name), core: CORE.has(name) }); } }
  function bake() {
    if (!todo.length) return; if (!alone) { try { hand = hand || helper(); return pass(); } catch (_) { hand = null; alone = true; } }
    if (making) return; making = true; const go = () => { const t = performance.now(); while (todo.length && performance.now() - t < 5) if (make(todo[0])) todo.shift(); if (!todo.length) making = false; else if (running) setTimeout(go, 60); else idle(go); }; setTimeout(go, 30);
  }
  const sooner = name => { const i = todo.indexOf(name); if (i > 0 && !given.has(name)) { todo.splice(i, 1); todo.unshift(name); } };                                   // asked for before it was made
  addEventListener('load', () => setTimeout(() => { if (on) bake(); }, alone ? 2600 : 900));                                          // ready by the first tap

  /* ------------------------------------------------ playing them ------------------------------------------------ */
  const MIX = { drive: .50, out: .94, wet: .85, send: .15 };
  /* bed (humming, scraping) ─┐
     voices ──────────────────┴→ muffle ─┐
     hits ────────────────────→ clear ───┴→ sum ─→ glue → drive → soft clip → limiter → out
                                              └──→ room (the echo) ─→ glue */
  let ac = null, out = null, muffle = null, clear = null, bed = null, room = null, voices = 0, wantLow = 20000; const ready = {}, lastAt = {}, each = [];
  function buffer(name, i) { const list = bank[name]; if (!list?.length || !ac) { sooner(name); return null; } const k = i % list.length, r = ready[name] = ready[name] || []; if (!r[k]) { r[k] = ac.createBuffer(1, list[k].length, SR); r[k].getChannelData(0).set(list[k]); if (!window.__keepBank) list[k] = { length: list[k].length }; } return r[k]; }      // handed over: no need to keep it twice
  // the room itself: first echoes off the wall and the roof, then a tail that loses its highs
  function echoes() {
    const sr = ac.sampleRate, n = floor(sr * 1.45), ir = ac.createBuffer(2, n, sr), i0 = floor(.011 * sr);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c); let l = 0, k = 0, e = 0; for (let i = i0; i < n; i++) { if ((i - i0) % 64 === 0) { const t = i / sr; k = 1 - exp(-2 * PI * (700 + 6800 * exp(-t * 4.4)) / sr); e = exp(-t * 4.5) * (1 - exp(-(t - .010) * 70)); } l += (rand() * 2 - 1 - l) * k; d[i] = l * e; }
      [[.013, .60], [.021, -.46], [.031, .40], [.043, -.33], [.058, .27], [.079, -.21], [.104, .16]].forEach(([at, a], j) => { const q0 = floor(at * (c ? 1.17 : 1) * sr); for (let m = 0; m < 40; m++) d[q0 + m] += a * exp(-m / 7) * .8; });
    }
    return ir;
  }
  const weak = () => (navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 2;
  function wake() {
    if (!on || !AC) return;
    if (!ac) {
      try { ac = new AC({ latencyHint: 'interactive' }); } catch (_) { return; }
      const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; }, comp = (th, ratio, at, rel, knee) => { const c = ac.createDynamicsCompressor(); c.threshold.value = th; c.ratio.value = ratio; c.attack.value = at; c.release.value = rel; c.knee.value = knee; return c; };
      muffle = ac.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 20000; muffle.Q.value = .4; bed = gain(1); clear = gain(1); const sum = gain(1), rumble = ac.createBiquadFilter(), glue = comp(-15, 2.6, .006, .16, 12), drive = gain(MIX.drive), clip = ac.createWaveShaper(), limit = comp(-3.2, 20, .001, .07, 3); out = gain(MIX.out);
      const N = 2049, curve = new Float32Array(N); for (let i = 0; i < N; i++) { const x = (i / (N - 1) * 2 - 1) * 1.3; curve[i] = tanh(x) / tanh(1.3) * .97; } clip.curve = curve;
      bed.connect(muffle); muffle.connect(sum); clear.connect(sum); rumble.type = 'highpass'; rumble.frequency.value = 50; rumble.Q.value = .75; sum.connect(rumble); rumble.connect(glue);          // below that no speaker plays, it would only take room from the rest
      glue.connect(drive); drive.connect(clip); clip.connect(limit); limit.connect(out); out.connect(ac.destination);
      if (!weak()) try { const hall = ac.createConvolver(), wet = gain(MIX.wet), send = gain(MIX.send), thin = ac.createBiquadFilter(); thin.type = 'highpass'; thin.frequency.value = 170; hall.buffer = echoes(); room = gain(1); sum.connect(send); send.connect(room); room.connect(thin); thin.connect(hall); hall.connect(wet); wet.connect(glue); } catch (e) { room = null; console.error(e); }
      bake();
    }
    if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => { });
  }
  // the humming steps back for a big hit
  function duck(k, ms = 180) { if (!bed) return; const g = bed.gain, c = ac.currentTime; g.cancelScheduledValues(c); g.setTargetAtTime(1 - k, c, .008); g.setTargetAtTime(1, c + ms / 1000, .22); }
  /* hit: past the muffling of slow motion. echo: how much of it goes into the room on top of what every sound sends there */
  function play(name, { gain = 1, rate = 1, pan = 0, low = 0, high = 0, delay = 0, gap = 0, hit = false, echo = 0, bus = null } = {}) {
    if (!on || !ac || ac.state !== 'running' || gain < .01 || voices > (hit ? 40 : 30)) return false; const t = ac.currentTime; if (gap && t - (lastAt[name] ?? -9) < gap) return false;
    const buf = buffer(name, floor(rand() * 8)); if (!buf) return false; lastAt[name] = t;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = clamp(rate, .25, 4); g.gain.value = min(2.2, gain); let end = s;
    if (low) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = clamp(low, 120, 15500); f.Q.value = .5; end.connect(f); end = f; }
    if (high) { const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = high; end.connect(f); end = f; }
    end.connect(g); let last = g; if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -.8, .8); g.connect(p); last = p; }
    last.connect(bus || (hit ? clear : muffle)); if (echo && room) { const e = ac.createGain(); e.gain.value = echo; last.connect(e); e.connect(room); }
    voices++; s.onended = () => { voices--; last.disconnect(); }; s.start(t + delay); return true;
  }
  const panOf = x => clamp((x - W / 2) / (W / 2) * .7, -.7, .7), deep = m => pow(1.5 / (m || 1.5), .42);            // heavier → deeper
  const LOUD = { stone: 1.5, glass: .62, wood: 1.05 };
  const matOf = t => { const m = t && window.ArenaShapes?.of?.(t)?.matName; return RECIPES[m] ? m : 'metal'; };

  /* one clash: both blades speak, the weight behind the blow thumps underneath, and what is really hard gives way with a crunch and rings like an anvil */
  function clash(e) {
    const a = e.a, b = e.b, k = clamp((e.impact || 0) / 330, .06, 1.4), ma = a?.mass || 1.5, mb = b?.mass || 1.5, big = max(ma, mb), heft = clamp(2 * ma * mb / (ma + mb) / 1.5, .7, 1.6), pan = panOf(e.x), bright = 1500 + 15000 * pow(min(1, k), 1.15), echo = .10 + .30 * k;
    const [A, B] = [matOf(a), matOf(b)]; play(A, { gain: (.24 + .80 * k) * (LOUD[A] || 1), rate: deep(ma) * rr(.96, 1.05) * (1.05 - .10 * k), pan, low: bright, hit: true, echo }); if (A !== B || k > .42) play(B, { gain: (.18 + .62 * k) * (LOUD[B] || 1), rate: deep(mb) * rr(.92, 1.0) * (1.02 - .10 * k), pan, low: bright, delay: .004, hit: true });
    if (k > .18) play('thump', { gain: clamp(.30 + 1.0 * k * heft, 0, 1.7), rate: rr(.96, 1.04) / pow(heft, .7), pan: pan * .4, hit: true });
    if (k > .36) play('crunch', { gain: .14 + .58 * k, rate: deep(big) * rr(.90, 1.10), pan, low: 2600 + 10000 * k, hit: true });
    if (k > .55 || e.tier >= 3) { play('clang', { gain: .12 + .46 * k, rate: deep((ma + mb) / 2) * rr(.94, 1.06), pan, hit: true, echo: .55 }); duck(.35 + .3 * min(1, k)); }
    if (e.tier >= 3) { play('heavy', { gain: .55 * k, rate: .62 * rr(.97, 1.03), pan, low: 5200, delay: .008, hit: true }); play('boom', { gain: .42 * k, rate: 1.3 * rr(.97, 1.03), pan: pan * .3, hit: true, echo: .35 }); play('whip', { gain: .22 * k, rate: .7, pan, delay: .05 }); }
  }
  const SKILL = { rage: ['roar', .42], breaker: ['blade', .45], sky: ['whip', .8], phase: ['freeze', .35], charm: ['chime', .5], morph: ['morph', .6], taiji: ['gong', .6], sword: ['blade', .5], chrono: ['tock', .7], colossus: ['boom', .9], wooden: ['wood', .7], twin: ['chime', .45] };
  /* the moves: heard when one is wound up, let go, when a part of it happens, and when it strikes. [sound, loudness, pitch] */
  const CALL = { hunt: ['wave', .42, .95], stars: ['bell', .40, 1], lap: ['gale', .5, 1], rise: ['roar', .34, 1.25], storm: ['zap', .5, .8], frost: ['howl', .34, 1], fall: ['gale', .35, 1.3], rebirth: ['flame', .6, .8], maul: ['roar', .5, .78], lance: ['blade', .36, .8], fluke: ['wave', .5, .8], titan: ['boom', .35, .8], chain: ['chain', .45, .9], whip: ['gale', .25, 1.4], orbit: ['chime', .32, 1.2], pincer: ['chime', .38, .9], twister: ['gale', .5, .9], mirage: ['freeze', .3, 1.3], bubble: ['pop', .45, .6], axe: ['roar', .36, 1], prism: ['beam', .3, 1.5], push: ['gong', .45, 1.1], seven: ['blade', .45, .8], rewind: ['rewind', .6, 1], steles: ['gong', .5, .7] };
  const GO = { fin: ['splash', .34, 1.25], halo: ['bell', .34, 1.35], gust: ['gale', .34, 1.5], claws: ['blade', .42, 1], leash: ['zap', .5, 1], stalk: ['whip', .4, .8], embers: ['flame', .34, 1.1], plumes: ['flame', .42, 1.3], shield: ['metal', .2, 1.3], surge: ['wave', .5, 1.35], pillars: ['boom', .35, 1.3], thrust: ['whip', .5, 1], brace: ['metal', .2, 1.2], breathe: ['bell', .24, 1.7], veer: ['gale', .3, 1.6], rebirth: ['flame', .85, .7], rekindle: ['bell', .42, .8], titan: ['boom', .7, .85], prism: ['beam', .62, 1], storm: ['thunder', .5, 1.1], drive: ['dash', .5, .85], lance: ['dash', .5, .8] };
  const PART = { whip: ['crack', .62, 1], fall: ['boom', .95, .9], drop: ['boom', .95, .95], fluke: ['splash', 1, .75], stomp: ['boom', .5, 1.15], tramp: ['boom', .5, 1.2], seven: ['blade', .7, .7], steles: ['boom', .9, .8], rewind: ['bell', .42, 1.2], pulse: ['boom', .4, 1.4], fin: ['whip', .4, 1], hunt: ['splash', .42, 1.1], frost: ['whip', .45, .85], gust: ['whip', .36, 1.2], stalk: ['whip', .45, .9], lap: ['gale', .5, 1.3], mirage: ['whip', .5, .8], triple: ['whip', .5, 1] };
  const STRIKE = { bite: ['heavy', .45, .8], ring: ['bell', .28, 1.6], spear: ['bell', .34, 1.2], pierce: ['heavy', .5, .9], claw: ['blade', .5, 1.1], lift: ['whip', .5, .8], slam: ['boom', .7, 1], bolt: ['thunder', .5, 1.2], ember: ['flame', .4, 1.2], plume: ['flame', .4, 1.4], fire: ['flame', .45, 1], quake: ['thump', .6, .8], throw: ['whip', .4, .9], wave: ['splash', .6, 1], slap: ['splash', .8, .8], erupt: ['stone', .6, .8], pillar: ['stone', .5, .9], sword: ['blade', .4, .9], stele: ['stone', .8, .6], hook: ['chain', .5, 1.1], fang: ['blade', .5, .8], star: ['chime', .26, 1.7], fling: ['whip', .5, .7], prism: ['zap', .3, 1.4], catch: ['pop', .5, .7], pop: ['pop', .9, 1], axe: ['heavy', .5, .75], beam: ['zap', .26, 1.5], flow: ['gong', .4, 1.2], cross: ['chime', .4, .8], topple: ['stone', .8, .6], pulse: ['thump', .5, 1], time: ['tock', .4, 1.2] };
  const THROW = { plume: ['whip', .24, 1.3], fang: ['chain', .4, 1.2], bubble: ['pop', .32, .6], axe: ['whip', .5, .6], star: ['chime', .18, 1.6] }, BUILD = { pillar: ['stone', .5, .8], sword: ['blade', .34, 1.1], stele: ['stone', .75, .6] };
  const TRAIT = {}, ZONE = {}, LANDS = {};                                                              // what a trait does, what is laid on the floor, what comes down (filled by later files)
  const say = (s, pan, k = 1, gap = 0, hit = false) => { if (s) play(s[0], { gain: s[1] * k * 1.2, rate: s[2] * rr(.96, 1.05), pan, gap, hit, echo: hit ? .3 : .12 }); };
  function event(e) {
    if (!on || !ac) return; const a = e.a, pan = panOf(e.x ?? a?.x ?? W / 2), m = a?.mass || 1.5;
    switch (e.type) {
      case 'hit': clash(e); break;
      case 'tick': play(matOf(a), { gain: clamp((e.power || 0) / 420, .04, .32), rate: deep(m) * rr(.95, 1.2), pan, low: 5200, gap: .035 }); break;
      case 'land': if (e.first) { play('land', { gain: 1.1, rate: deep(m) * .84, pan, hit: true, echo: .35 }); play('thump', { gain: 1, rate: .86 * deep(m), pan: pan * .5, hit: true }); play(matOf(a), { gain: .28, rate: deep(m) * .8, pan, low: 4200, echo: .3 }); } else if (e.power > 60) { const k = clamp((e.power - 40) / 230, .05, 1); play('land', { gain: k * pow(m / 1.5, .5), rate: deep(m) * rr(.95, 1.06), pan, low: 900 + e.power * 26, gap: .04, hit: k > .5, echo: .3 * k }); if (k > .45) play('thump', { gain: .75 * k, rate: .95 * deep(m), pan: pan * .5, gap: .05, hit: true }); } break;
      case 'wall': { const k = clamp((e.power || 0) / 260, .1, 1.3), hit = k > .3; play('wall', { gain: .22 + .72 * k, rate: deep(m) * rr(.96, 1.04), pan, low: 1300 + 11000 * k, hit, echo: .15 + .45 * k }); play(matOf(a), { gain: .36 * k, rate: deep(m) * .9, pan, low: 7000, hit }); if (k > .4) play('thump', { gain: .85 * k, rate: .98, pan, hit }); if (k > .7) { play('crunch', { gain: .55 * k, rate: .8, pan, hit }); duck(.4); } break; }
      case 'rimSave': play('wall', { gain: .85, rate: .86, pan, hit: true, echo: .5 }); play('thump', { gain: .9, pan, hit: true }); play('whip', { gain: .3, rate: .8, pan }); break;
      case 'ridge': play('ridge', { gain: clamp((e.power || 0) / 260, .06, .5), rate: deep(m) * rr(.9, 1.1), pan, gap: .05 }); break;
      case 'mv': if (e.ph === 'wind') { if (e.big) { play('rise', { gain: .34, rate: 1.45 * rr(.97, 1.04), pan, echo: .3 }); duck(.4, 500); } say(typeof CALL[e.id] === 'function' ? CALL[e.id](e, pan) : CALL[e.id], pan); } else if (e.ph === 'go') { say(typeof GO[e.id] === 'function' ? GO[e.id](e, pan) : GO[e.id], pan); if (e.big) { play('whip', { gain: .42, rate: .62, pan, echo: .3 }); play('thump', { gain: .8, rate: .8, pan: pan * .4, hit: true }); } } else if (e.ph === 'part') { const p = PART[e.id]; say(typeof p === 'function' ? p(e, pan) : p, pan); } break;
      case 'mvHit': { const k = clamp((e.dv || 60) / 110, .55, 1.35); say(STRIKE[e.k], pan, k, .03, k > .8); if (k > .75) play('thump', { gain: .55 * k, rate: rr(.92, 1.05), pan: pan * .4, gap: .06, hit: true }); if (k > 1) play('crunch', { gain: .42 * k, rate: rr(.8, 1), pan, gap: .08, hit: true, echo: .2 }); break; }
      case 'mvShot': say(typeof THROW[e.k] === 'function' ? THROW[e.k](e, pan) : THROW[e.k], pan, 1, .04); break;
      case 'mvThrow': play('whip', { gain: .26, rate: 1.7 * rr(.95, 1.05), pan }); break;
      case 'mvWall': say(BUILD[e.k], panOf(e.w?.x ?? a?.x ?? W / 2), 1, .05); break;
      case 'trait': { const s = TRAIT[e.k]; if (s) say(typeof s === 'function' ? s(e, pan) : s, pan, 1, .03); break; }
      case 'mvZone': say(ZONE[e.k], pan, 1, .05); break;
      case 'mvLand': if (LANDS[e.k]) { const s = LANDS[e.k]; say(typeof s === 'function' ? s(e, pan) : s, pan, 1, .02, true); break; } play('bell', { gain: .26, rate: 1.4 * rr(.97, 1.05), pan }); play('land', { gain: .5, rate: 1.1, pan }); break;
      case 'mvArc': play('zap', { gain: .30, rate: rr(.95, 1.3), pan, gap: .05 }); break;
      case 'mvBump': play(e.k === 'sword' ? 'metal' : 'stone', { gain: .34, rate: rr(.9, 1.1), pan, gap: .05 }); break;
      case 'mvBlock': play('heavy', { gain: .75, rate: 1.1 * rr(.97, 1.03), pan, hit: true }); play('clang', { gain: .45, rate: 1.4, pan, hit: true, echo: .6 }); play('bell', { gain: .32, rate: 1.9, pan }); play('thump', { gain: .9, pan, hit: true }); duck(.5); break;
      case 'mvBreak': play('glass', { gain: .85, rate: .74 * rr(.97, 1.03), pan, hit: true, echo: .5 }); play('glass', { gain: .5, rate: 1.1, pan, delay: .05, hit: true }); play('crunch', { gain: .8, rate: .85, pan, hit: true }); play('thump', { gain: 1.2, rate: .85, pan, hit: true }); duck(.6, 260); break;
      case 'dash': play('dash', { gain: .5, rate: rr(.95, 1.06) * deep(m), pan }); break;
      case 'dashEnd': play('whip', { gain: .5, rate: rr(1, 1.15), pan }); break;
      case 'lunge': play('whip', { gain: .10 + .16 * (e.power || 0), rate: rr(1.1, 1.35) * deep(m), pan, gap: .12 }); break;
      case 'duel': play('dash', { gain: .50, rate: .78, pan: pan * .4, echo: .3 }); play('whip', { gain: .40, rate: .74, pan: pan * .4 }); break;
      case 'repel': play('metal', { gain: .28, rate: 1.35 * rr(.95, 1.05), pan, high: 900 }); break;
      case 'burst': duck(.85, 900); play('burst', { gain: 1.6, rate: pow(deep(m), .6), pan: pan * .5, hit: true, echo: .7 }); play('thump', { gain: 1.5, rate: .72, hit: true }); play('clang', { gain: .7, rate: .7 * deep(m), pan, hit: true, echo: .8 }); break;
      case 'out': duck(.8, 800); play('out', { gain: .8, pan, hit: true, echo: .5 }); play('wall', { gain: 1.1, rate: .78, pan, hit: true, echo: .7 }); play('thump', { gain: 1.4, rate: .80, pan, hit: true }); play('boom', { gain: .6, rate: 1.05, pan: pan * .5, delay: .03, hit: true, echo: .4 }); break;
    }
  }
  window.addEventListener('arena-skill-physics', ev => { const d = ev.detail; if (d) pending.push(d); if (pending.length > 12) pending.shift(); });
  const pending = [];

  /* ------------------------------------------------ spinning, scraping, slow motion ------------------------------------------------ */
  const loops = new Map();
  function loopFor(t) {
    let l = loops.get(t); if (l) return l; const hb = buffer('hum', 0), rb = buffer('rasp', 0); if (!hb || !rb) return null;
    const mk = (buf, type, f, qv) => { const s = ac.createBufferSource(), g = ac.createGain(), fl = ac.createBiquadFilter(); s.buffer = buf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = qv; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(bed); s.start(0, rand() * .5); return { s, g, fl }; };
    l = { hum: mk(hb, 'bandpass', 420, .5), rasp: mk(rb, 'bandpass', 2600, .7), scrape: 0 }; loops.set(t, l); return l;
  }
  function drop(t, l) { const c = ac.currentTime; for (const v of [l.hum, l.rasp]) { v.g.gain.setTargetAtTime(0, c, .05); v.s.stop(c + .4); } loops.delete(t); }
  /* any other sound that goes on: call it every frame with the loudness it should have now; it fades out once nobody asks for it */
  const drones = new Map(); let turn = 0;
  function drone(key, name, { gain = 0, rate = 1, low = 900, pan = 0 } = {}) {
    if (!on || !ac || ac.state !== 'running') return; let d = drones.get(key); const c = ac.currentTime;
    if (!d) { if (gain < .004) return; const buf = buffer(name, 0); if (!buf) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; s.buffer = buf; s.loop = true; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = low; g.gain.value = 0; s.connect(f); f.connect(g); if (p) { g.connect(p); p.connect(bed); } else g.connect(bed); s.start(); drones.set(key, d = { s, f, g, p }); }
    d.turn = turn; d.g.gain.setTargetAtTime(gain, c, .09); d.s.playbackRate.setTargetAtTime(clamp(rate, .1, 4), c, .1); d.f.frequency.setTargetAtTime(low, c, .1); d.p?.pan.setTargetAtTime(clamp(pan, -.8, .8), c, .1);
  }
  function still(all) { const c = ac.currentTime; for (const [k, d] of [...drones]) if (all || d.turn !== turn) { d.g.gain.setTargetAtTime(0, c, .09); d.s.stop(c + .7); drones.delete(k); } }
  // nothing may keep humming when the battle is reset, paused or no longer drawn
  let seenAt = 0; setInterval(() => { if (ac && (loops.size || drones.size) && (!running || paused || performance.now() - seenAt > 500)) { for (const [t, l] of [...loops]) drop(t, l); still(true); } }, 250);
  /* the heart: slow at first, quicker the less spin is left. Others may ask for it, too (S.heart(0…1)) */
  let beatAt = 0, asked = 0; const last = t => !window.__relayBattleState?.enabled || t.relayOrder > 0 || t.c?.relayDoubleSlot;
  function heart(c) { let k = asked; asked = 0; if (time > 10 && tops.length) for (const t of tops) if (last(t) && !t.out && !t.burst) k = max(k, .85 * clamp(1 - (t.energy || 0) / 24, 0, 1)); if (k < .08) { beatAt = max(beatAt, c + .25); return; } if (c < beatAt) return; beatAt = c + 1.05 - .52 * k; play('beat', { gain: .12 + .30 * k, rate: .96 + .10 * k, hit: true }); }
  let wasRunning = false;
  function frame(events, scale) {                                             // once per drawn frame, from the director
    if (!on || !ac || ac.state !== 'running') { pending.length = 0; return; } const c = ac.currentTime, live = running && !paused; seenAt = performance.now();
    if (running && !wasRunning) { play('launch', { gain: .95, echo: .4 }); beatAt = c + 2; } wasRunning = running; turn++;
    for (const e of events) { try { event(e); if ((e.type === 'scrape' || e.type === 'grind') && e.a) for (const t of [e.a, e.type === 'grind' ? e.b : null]) { const l = t && loops.get(t); if (l) l.scrape = min(1, max(l.scrape, e.type === 'grind' ? .55 : clamp((e.power || 0) / 9, .08, .8))); } } catch (err) { console.error(err); } }
    while (pending.length) { const d = pending.shift(), v = SKILL[d.kind], k = typeof v === 'function' ? v(d) : v; if (k) play(k[0], { gain: k[1] * 1.15, rate: k[2] || 1, pan: panOf(+d.x || W / 2) * .6, gap: .12, echo: .25 }); }
    const low = scale > .97 ? 20000 : 520 + 9000 * scale * scale; if (abs(low - wantLow) > 40) { wantLow = low; muffle.frequency.setTargetAtTime(low, c, low < 9000 ? .006 : .05); }
    for (const t of live ? tops : []) {
      if (!t || t.out || t.burst) continue; const l = loopFor(t); if (!l) continue; const w = abs(t.omega || 0), v = hypot(t.vx || 0, t.vy || 0), u = clamp(w / 55, 0, 1.4), air = (t.wtH || 0) > 1 ? .55 : 1;
      const frozen = t.timeFrozenBy ? 0 : 1; l.hum.s.playbackRate.setTargetAtTime(clamp((.30 + .85 * u) * deep(t.mass) * (.45 + .55 * scale), .12, 3), c, .05); l.hum.g.gain.setTargetAtTime(frozen * .058 * pow(u, 1.1) * air * (1 + v / 300), c, .06); l.hum.fl.frequency.setTargetAtTime(260 + 520 * u, c, .1);
      l.scrape *= .90; l.rasp.g.gain.setTargetAtTime(frozen * .22 * l.scrape * (.4 + .6 * scale), c, .02); l.rasp.s.playbackRate.setTargetAtTime(.6 + .7 * u, c, .05); l.rasp.fl.frequency.setTargetAtTime(1500 + 2600 * u * deep(t.mass), c, .05);
    }
    for (const [t, l] of [...loops]) if (!live || t.out || t.burst || !tops.includes(t)) drop(t, l);
    if (live) { for (const f of each) try { f(c, scale); } catch (err) { console.error(err); } heart(c); } still();
    const cut = window.ArenaOverlay?.cuts?.at?.(-1); if (cut && cut !== lastCut && performance.now() - cut.at < 400) play('cut', { gain: .62, pan: cut.team ? .25 : -.25, hit: true, echo: .35, gap: .5 }); lastCut = cut || lastCut;
  }
  let lastCut = null;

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
  /* outside the battle: buttons tick, a top that is picked speaks with its own material and weight, and the result has its own ending */
  const weigh = c => { const M = window.ArenaContact?.TUNE?.weight; return M ? clamp(1.5 * exp(((+c.w || 0) - M.mid) * M.spread), M.min, M.max) : 1.5; };
  document.addEventListener('click', e => { if (!running && e.target.closest?.('button, a, summary, select, label, [role=button]') && !e.target.closest('.sound-btn')) play('tap', { gain: .34, rate: rr(.97, 1.04), gap: .05 }); }, true);
  const own = id => { const r = window.ArenaOnline?.role?.() || 'off'; return r === 'host' ? id === 'p1' : r === 'guest' ? id === 'p2' : r === 'off' && !(window.ArenaCPU?.active && id === 'p2'); };          // nobody hears what the other side picks
  if (typeof renderPanel === 'function') { const had = Object.fromEntries(['p1', 'p2'].map(id => [id, cfg[id]?.preset || cfg[id]?.name])), prev = renderPanel; renderPanel = function (id) { const r = prev.apply(this, arguments); try { const c = cfg[id], k = c && (c.preset || c.name); if (k && had[id] && had[id] !== k && !running && own(id)) { const m = weigh(c), mat = matOf({ c }); play(mat, { gain: .62 * (LOUD[mat] || 1), rate: deep(m) * rr(.98, 1.03), pan: id === 'p2' ? .3 : -.3, gap: .12, echo: .35 }); play('land', { gain: .55 * pow(m / 1.5, .5), rate: deep(m), pan: id === 'p2' ? .3 : -.3, gap: .12, delay: .02 }); } had[id] = k; } catch (_) { } return r; }; }
  window.addEventListener('arena-phase', e => { if (e.detail?.phase !== 'result') return; const w = document.querySelector('.result-winner b')?.textContent || ''; if (/平手/.test(w)) play('gong', { gain: .6, echo: .5 }); else if (/輸/.test(w)) play('lose', { gain: .5, echo: .35 }); else play('win', { gain: .5, echo: .35 }); });
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => { }); else if (on) ac.resume().catch(() => { }); });

  window.ArenaSound = { frame, play, drone, duck, each, heart(k) { asked = max(asked, k); }, panOf, set, get on() { return on; }, get ready() { return !todo.length; }, get by() { return by; }, recipes: Object.keys(RECIPES), tables: { CALL, GO, PART, STRIKE, THROW, BUILD, TRAIT, ZONE, LANDS, SKILL }, tools: { mode, hiss, fall, gust, clack, fat, bits, brass, loopNoise, vary, STEEL, BELL, SR, q: () => q() }, lend(more) { Object.assign(lent, more); }, add(name, recipe, kind) { RECIPES[name] = recipe; if (kind === 'loop') LOOPS.add(name); else if (kind === 'core') CORE.add(name); if (!todo.includes(name)) todo.push(name); }, bake, _bank: bank, _make: make, SR };
})();
