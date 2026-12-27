/* Titan sound V11 — 鎮界巨神 is heard before it is seen, and felt in every step.
   Something huge falls out of the sky; the floor shakes with each footfall and loose stones rattle after it; it
   bellows when it leaps and when it grows furious; a hand of stone comes down with a slam. Under all of it lies a
   low drone that swells as it comes near, and then the rival's heart can be heard.
   All sounds are worked out by the tools of arena-sound-v1.js; low notes carry overtones for small speakers. */
(() => {
  const S = window.ArenaSound, GT = window.ArenaTitan; if (!S?.tables || !GT) return;
  const { mode, hiss, fall, gust, clack, fat, bits, brass, loopNoise, vary, SR, q } = S.tools, { sin, cos, exp, PI, min, max, pow, tanh, floor } = Math, B = S.tables, clamp = (v, a, b) => max(a, min(b, v)), rr = (a, b) => a + (b - a) * q();

  /* a throat as wide as a gate: pulses (every other one weaker, so it growls), breath, and what the mouth makes of them.
     bend(u): pitch; forms: [frequency(u), width, loudness] */
  function throat(b, dur, f0, bend, growl, forms, env) {
    const n = min(b.length, floor(dur * SR)), F = forms.map(([f, w, g]) => ({ f, g, r: exp(-PI * w / SR), a: 0, c: 0, y1: 0, y2: 0 })); let p = 0, p2 = 0, air = 0, z = f0, e = 0;
    for (let i = 0; i < n; i++) {
      if (!(i & 31)) { const u = i / n; z = f0 * bend(u) * (1 + .014 * sin(2 * PI * 5.3 * i / SR)); e = env(u) * (1 - growl * .5 * (1 + sin(2 * PI * 24 * i / SR + 3 * sin(2 * PI * 4.7 * i / SR)))); for (const m of F) { const a = 2 * PI * m.f(u) / SR; m.a = (1 - m.r) * 2 * sin(a); m.c = 2 * m.r * cos(a); } }
      p += z / SR; p -= floor(p); p2 += z * .5 / SR; p2 -= floor(p2); air += (q() * 2 - 1 - air) * .4;
      const x = 1.5 * exp(-p * 7) + .9 * exp(-p2 * 10) - .3 + air * .75; let y = 0;
      for (const m of F) { const o = x * m.a + m.c * m.y1 - m.r * m.r * m.y2; m.y2 = m.y1; m.y1 = o; y += o * m.g; }
      b[i] += tanh(y * 3.2) * e;
    }
  }
  const arch = u => sin(min(1, u * 1.04) * PI);
  S.lend({ throat, arch });
  S.add('stomp', [3, 1.5, b => { fall(b, 132, 36, .05, 1.5, .24, 0, 4.4); fall(b, 68, 42, .12, .9, .32, .02, 3); hiss(b, 2.6, .024, 90, 1500); hiss(b, 2.7, .008, 500, 6500); mode(b, vary(98, .04), .7, .12); mode(b, vary(188, .04), 1.1, .080); mode(b, vary(282, .04), 1.2, .062); mode(b, vary(431, .04), 1.1, .042); mode(b, vary(655, .05), .8, .026); clack(b, 540, [.055, .042, .030, .020], [.8, .65, .5, .3], [1, 1.62, 2.5, 3.9]); bits(b, 26, .05, 1.1, 380, 2300, .26); fat(b, 2); }], 'core');
  S.add('quake', [2, 3, b => { hiss(b, 2.8, .010, 300, 12000); fall(b, 190, 36, .08, 1.6, .36, 0, 4.2); fall(b, 88, 46, .22, .8, .46, .05, 3); gust(b, 3.4, 2, u => 4800 * pow(1 - u, 3) + 140, u => min(1, u * 90) * exp(-u * 7), 0, .85); clack(b, 148, [.42, .36, .30, .24, .18, .13], [.5, .6, .55, .45, .34, .24], [1, 1.55, 2.38, 3.55, 5.1, 7.4], .03); mode(b, 212, .9, .12); mode(b, 318, .8, .09); mode(b, 476, .8, .06); bits(b, 48, .08, 2.3, 320, 2200, .36, .006); fat(b, 1.8); }], 'core');
  S.add('slab', [3, 1.6, b => { hiss(b, 3, .007, 250, 10000); hiss(b, 2.2, .030, 120, 1600); clack(b, 226, [.095, .075, .058, .042, .03], [.95, .85, .62, .42, .3], [1, 1.62, 2.4, 3.6, 5.3], .05); fall(b, 172, 40, .05, 1.5, .22, 0, 4); bits(b, 32, .04, 1.2, 340, 2400, .30); fat(b, 2.2); }], 'core');
  S.add('bellow', [2, 2.3, b => { throat(b, 2.25, 61, u => .74 + .62 * pow(arch(u), .7) - .22 * u, .5, [[u => 128, 80, .9], [u => 300 + 360 * arch(u), 95, 1.2], [u => 760 + 480 * arch(u), 150, .75], [() => 2250, 320, .28]], u => min(1, u * 11) * pow(1 - u, .55) * (.75 + .25 * arch(u))); fall(b, 74, 44, .5, .5, .7, 0, 3, .1); fat(b, 1.7); }], 'core');
  S.add('horn', [1, 2.7, b => { brass(b, [[49, 1], [49.45, .9], [73.4, .7], [98, .75], [98.7, .6], [146.8, .5], [196, .32]], 2.6, 0, u => 120 + 2500 * exp(-pow((u - .13) / .16, 2)) + 420 * (1 - u), u => min(1, u * 16) * pow(1 - u, 1.15), 2.8, u => 1 - .02 * u); fall(b, 98, 49, .1, .7, .5, 0, 3, .02); fat(b, 1.7); }], 'core');
  S.add('plunge', [1, 1.15, b => { gust(b, 2.2, 1.13, u => 150 + 2500 * u * u, u => u * u * u * min(1, (1 - u) * 34), 0, .75); let p = 0, p2 = 0; const n = floor(1.12 * SR); for (let i = 0; i < n; i++) { const u = i / n, e = u * u * min(1, (1 - u) * 34); p += 2 * PI * (690 - 470 * u) / SR; p2 += 2 * PI * (58 + 46 * u) / SR; b[i] += (sin(p) * .16 + sin(p * 1.503) * .08 + tanh(sin(p2) * 4) * .42) * e; } fat(b, 1.5); }], 'core');
  S.add('dread', [1, 2, (b, n) => { for (const [f, a] of [[41, 1], [41.5, .9], [61.5, .7], [82, .9], [82.5, .7], [123, .75], [164.5, .72], [205, .66], [246.5, .60], [329, .50], [411, .36], [493, .26]]) { const ph = q() * 6.28, w = 2 * PI * f / SR, c = 2 * cos(w); let y1 = sin(ph - w), y2 = sin(ph - 2 * w); for (let i = 0; i < n; i++) { const y = c * y1 - y2; b[i] += y * a; y2 = y1; y1 = y; } } loopNoise(b, n, 3, 120, 900); for (let i = 0; i < n; i++) b[i] = tanh(b[i] * .5) * (.74 + .26 * sin(3 * PI * i / SR)); }], 'loop');

  // stone grinding on stone as the shoulder turns back, and the blow itself: a crack, a wall of low air, something that breaks
  S.add('shoulder', [2, .80, b => { gust(b, 1.7, .72, u => 180 + 760 * u * u, u => pow(u, .8) * min(1, (1 - u) * 9), 0, .72); for (let i = 0; i < 15; i++) { const at = .02 + .60 * pow(i / 15, .82); hiss(b, .9 * (.5 + .5 * i / 15), .010, 220, 1500 + 90 * i, at); mode(b, vary(168 + i * 7, .06), .5, .026, at); } let p = 0; const n = floor(.74 * SR); for (let i = 0; i < n; i++) { const u = i / n; p += (46 + 62 * u * u) / SR; b[i] += tanh(sin(2 * PI * p) * 3) * .48 * pow(u, 1.3) * min(1, (1 - u) * 14); } fat(b, 1.7); }], 'core');
  S.add('haymaker', [3, 1.7, b => { hiss(b, 3.4, .005, 500, 14000); hiss(b, 3.0, .040, 110, 2100); fall(b, 236, 40, .05, 1.9, .30, 0, 4.6); fall(b, 92, 38, .16, 1.1, .46, .01, 3.2); mode(b, vary(131, .04), 1.3, .13); mode(b, vary(247, .04), 1.4, .09); mode(b, vary(392, .04), 1.2, .06); clack(b, vary(1240, .04), [.20, .16, .11, .07], [.62, .5, .36, .24], [1, 1.51, 2.27, 3.3], .05); gust(b, 1.9, .9, u => 2600 * pow(1 - u, 2.2) + 150, u => min(1, u * 60) * exp(-u * 5), .01, .8); bits(b, 40, .05, 1.3, 420, 2900, .34, .004); fat(b, 2.3); }], 'core');
  const hit = (name, gain, rate, pan, echo = .5, delay = 0) => { S.play(name, { gain, rate: rate * rr(.97, 1.03), pan, echo, delay, hit: true }); };
  Object.assign(B.TRAIT, {
    titanLand: (e, p) => { S.duck(.9, 1500); hit('quake', 1.15, .92, p * .4, .8); hit('stomp', .8, .8, p * .4, .5); hit('clang', .5, .5, p, .9); hit('horn', .62, 1, 0, .7, .22); },
    titanStep: (e, p) => { const n = clamp(e.near || 0, 0, 1), k = e.rage ? 1.12 : 1; S.duck(.2 + .35 * n, 160); hit('stomp', (.32 + .56 * n) * k, (e.n & 1 ? .94 : 1.02) * (e.rage ? 1.05 : 1), p + (e.n & 1 ? .16 : -.16), .4 + .25 * n); if (n > .35) hit('slab', .32 * n * k, .8, p, .3); },
    titanLeap: (e, p) => { S.duck(.5, 500); hit('stomp', .75, 1.12, p, .5); hit('bellow', .5, 1.34, p, .5); S.play('whip', { gain: .6, rate: .42, pan: p, echo: .4 }); S.play('plunge', { gain: .5, rate: 1.05, pan: p, delay: .12, hit: true }); },
    titanCrash: (e, p) => { S.duck(.9, 1200); hit('quake', 1.05, 1.02, p * .4, .8); hit('slab', .7, .8, p, .5); if (e.n) { hit('crunch', .7, .7, p, .4); hit('clang', .5, .7, p, .8); } },
    titanRage: (e, p) => { S.duck(.92, 1900); hit('bellow', 1.25, .94, p * .4, .9); hit('quake', .5, 1.18, p * .3, .6); hit('horn', .3, .75, 0, .6, .05); },
    titanWind: (e, p) => { S.play('shoulder', { gain: .62, rate: .74 / (e.dur || .5), pan: p, hit: true, echo: .3 }); S.play('horn', { gain: .13, rate: 1.55, pan: p, gap: 1.5, echo: .5 }); },
    titanSwing: (e, p) => { S.play('whip', { gain: .78, rate: .46, pan: p, hit: true, echo: .3 }); },
    titanFist: (e, p) => { S.duck(.92, 900); hit('haymaker', 1.2, e.a?.gtRage ? 1.05 : .97, p, .7); hit('crunch', .45, .62, p, .3); hit('quake', .32, 1.45, p * .4, .5); S.play('whip', { gain: .45, rate: .8, pan: p, delay: .06, echo: .4 }); },
    titanWhiff: (e, p) => { hit('stomp', .42, 1.18, p, .3); }, titanWaver: (e, p) => { S.duck(.5, 400); hit('clang', .5, .9, p, .6); hit('bellow', .34, 1.5, p, .4); hit('stomp', .5, 1.05, p, .4); },
    titanPress: (e, p) => { S.play('horn', { gain: .20, rate: 1.26, pan: p, gap: 4, echo: .6 }); }
  });
  B.CALL.palm = (e, p) => { S.play('horn', { gain: .19, rate: 1.42, pan: p, echo: .6 }); S.play('stone', { gain: .35, rate: .55, pan: p }); };
  B.THROW.palm = () => { S.play('plunge', { gain: .72, rate: 1.15 / GT.TUNE.palm.fall, hit: true, echo: .4 }); };                                        // ends as the hand arrives
  B.LANDS.palm = (e, p) => { S.duck(.85, 900); hit('slab', 1.2, .82, p, .7); hit('quake', .5, 1.3, p * .4, .6); if (e.n) { hit('crunch', .7, .8, p, .3); hit('heavy', .45, .55, p, .5); } };
  B.STRIKE.free = ['stone', .7, .7]; B.STRIKE.crush = ['heavy', .9, .55]; B.STRIKE.palm = null; B.STRIKE.fist = null; B.STRIKE.gust = B.STRIKE.gust || ['whip', .5, .7];
  B.GO.steles = (e, p) => { S.play('plunge', { gain: .75, rate: 1, delay: 1.12, hit: true, echo: .4 }); };                                                                 // both fists fall as the stones do
  B.PART.steles = (e, p) => { S.duck(.9, 1200); hit('slab', 1.2, .74, p, .7); hit('quake', .85, 1.06, p * .4, .8); hit('clang', .5, .6, p, .8); };
  B.SKILL.colossus = d => { const s = String(d.state || ''); return /vortex/i.test(s) ? ['gale', .7, .45] : /crouch/i.test(s) ? ['horn', .20, .9] : ['boom', .42, .9]; };

  /* its presence: a drone under everything, louder the nearer it is; then the heart of whoever stands there */
  const told = new WeakSet();
  S.each.push(() => {
    for (const t of tops) {
      if (!GT.isTitan(t) || t.out || t.burst) continue; if (t.gtDrop && !told.has(t)) { told.add(t); S.play('plunge', { gain: .85, rate: 1.04, hit: true, echo: .5 }); }
      let near = 0; for (const f of tops) if (f !== t) near = max(near, f.gtPress || 0); const up = t.gtDrop ? clamp((t.bbAge || 0) / .9, 0, 1) : 1;
      S.drone(t, 'dread', { gain: (.026 + .062 * near + .012 * (t.gtRage || 0)) * up, rate: (t.gtRage ? 1.12 : 1) * (1 + .10 * near), low: 320 + 1500 * near + 400 * (t.gtRage || 0), pan: S.panOf(t.x) * .5 }); if (near > .30) S.heart(.18 + .62 * near);
    }
  });
  document.documentElement.dataset.titanSound = 'v11';
})();
