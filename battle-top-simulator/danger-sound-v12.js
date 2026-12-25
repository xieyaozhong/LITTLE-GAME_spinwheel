/* Danger sound V12 — what a top sounds like when it is about to lose (danger-v12.js has the rules, danger-fx-v12.js the picture).
   轉速將盡  its hum sags, it wobbles round in quickening "wom-wom-wom", and its edge knocks on the floor at every turn;
             when it stops it settles like a coin
   即將解體  the ratchet slips click by click; once it has let go everything on it rattles and the metal groans
   快出界了  steel grinds on the edge of the wall, creaks as it tips, and a warning beeps faster and faster
   時間快到  the last ten seconds tick
   Worked out by the tools of arena-sound-v1.js like everything else; one's own top is a little louder than the rival's. */
(() => {
  const S = window.ArenaSound, DG = window.ArenaDanger; if (!S?.tools || !DG?.view) return;
  const { mode, hiss, fall, gust, clack, fat, bits, brass, loopNoise, vary, STEEL, BELL, SR, q } = S.tools, { sin, cos, exp, PI, min, max, abs, pow, tanh, floor, ceil } = Math, clamp = (v, a, b) => max(a, min(b, v)), rr = (a, b) => a + (b - a) * q();

  /* a grain of sound anywhere in a loop: what runs over the end goes on at the beginning, so the seam is never heard */
  function grain(b, at, f, a, tau) { const n = b.length, i0 = floor(at * n), m = min(n, floor(tau * SR * 6)), w = 2 * PI * f / SR; for (let i = 0; i < m; i++) b[(i0 + i) % n] += a * sin(w * i) * exp(-i / (tau * SR)); }
  /* metal that is bent: it sticks and slips, a pulse at a time, and every pulse makes the whole plate ring */
  function groan(b, dur, f, env, at = 0) { const i0 = floor(at * SR), n = min(b.length - i0, floor(dur * SR)); let p = 0; for (let i = 0; i < n; i++) { const u = i / n; p += f(u) * (1 + .12 * sin(2 * PI * 7.3 * i / SR)) / SR; p -= floor(p); b[i0 + i] += (sin(p * 2 * PI * 3.4) * .8 + sin(p * 2 * PI * 5.7) * .6 + sin(p * 2 * PI * 9.1) * .35) * exp(-p * 4.2) * env(u); } }
  S.lend({ grain, groan });
  S.add('dgclick', [4, .16, b => { for (const [at, k] of [[0, .7], [.013, 1]]) { hiss(b, 1.7 * k, .0016, 1800, 12000, at); mode(b, vary(2650, .04), .8 * k, .009, at); mode(b, vary(1480, .04), .8 * k, .012, at); mode(b, vary(560, .05), .9 * k, .016, at); mode(b, vary(330, .05), .8 * k, .018, at); } fat(b, 1.6); }], 'core');
  S.add('dgjam', [2, 1.25, b => { hiss(b, 2.4, .005, 500, 12000); clack(b, 318, [.17, .14, .11, .08, .06], [.9, .8, .6, .45, .3], [1, 1.52, 2.24, 3.3, 4.9], .04); clack(b, 1480, [.09, .07, .05, .03], [.5, .45, .35, .25], STEEL); fall(b, 210, 62, .03, 1.2, .10, 0, 3); for (const at of [.10, .17, .25, .36]) { hiss(b, 1.3, .0018, 1500, 11000, at); mode(b, vary(2300, .08), .55, .010, at); mode(b, vary(900, .08), .6, .013, at); } groan(b, .95, u => 58 + 46 * sin(u * 5.2) + 20 * u, u => .8 * pow(sin(u * PI), .8), .16); fat(b, 1.8); }], 'core');
  S.add('dgdown', [1, 1.05, b => { let p = 0, p2 = 0; const n = floor(1.0 * SR); for (let i = 0; i < n; i++) { const u = i / n, f = 470 * pow(.22, u), wob = 1 + .05 * sin(2 * PI * (4 + 5 * u) * i / SR), e = min(1, u * 26) * pow(1 - u, .8); p += f * wob / SR; p2 += f * .502 * wob / SR; b[i] += tanh((((p % 1) * 2 - 1) * .7 + ((p2 % 1) * 2 - 1) * .8 + sin(2 * PI * p) * .8) * 1.3) * .6 * e * (.72 + .28 * sin(2 * PI * (6 + 5 * u) * i / SR)); } gust(b, .8, .95, u => 1500 - 1200 * u, u => .7 * (1 - u), 0, .6); fat(b, 1.5); }], 'core');
  S.add('dgknock', [4, .34, b => { clack(b, 940, [.050, .040, .030, .020], [.7, .6, .45, .3], STEEL); mode(b, vary(415, .05), 1.0, .026); fall(b, 250, 92, .02, 1.3, .06, 0, 2.8); hiss(b, 1.7, .006, 300, 5500); bits(b, 4, .02, .16, 900, 3200, .22); fat(b, 1.7); }], 'core');
  S.add('dgsettle', [2, 1.25, b => { let at = 0, d = .088, k = 1; while (d > .013 && at < 1.05) { mode(b, vary(1320, .05), .55 * k, .012, at); mode(b, vary(2240, .06), .35 * k, .009, at); mode(b, vary(610, .05), .75 * k, .018, at); mode(b, vary(305, .04), .6 * k, .022, at); hiss(b, .9 * k, .0035, 700, 7000, at); at += d; d *= .915; k *= .963; } hiss(b, 1.2, .010, 200, 2600, at + .02); mode(b, 262, .8, .035, at + .02); fat(b, 1.5); }], 'core');
  S.add('dgbeep', [1, .22, b => { const n = floor(.15 * SR); for (let i = 0; i < n; i++) { const u = i / n, t = i / SR, e = min(1, u * 30) * min(1, (1 - u) * 9); b[i] += (tanh(sin(2 * PI * 1046.5 * t) * 2.2) * .5 + sin(2 * PI * 2093 * t) * .22 + sin(2 * PI * 523.2 * t) * .35) * e; } }], 'core');
  S.add('dgsave', [1, 1.2, b => { gust(b, 1.2, .42, u => 500 + 4600 * u, u => u * min(1, (1 - u) * 8), 0, .5); [[.06, 784], [.14, 1046.5], [.22, 1568]].forEach(([at, f]) => clack(b, f, [.30, .20, .13, .08, .05], [.42, .20, .13, .07, .04], BELL, .002, at)); fall(b, 150, 60, .03, .8, .09, .04, 2.6); fat(b, 1.3); }], 'core');
  S.add('dgtick', [2, .12, b => { mode(b, vary(1960, .01), .8, .010); mode(b, vary(820, .01), .8, .015); mode(b, vary(410, .02), .6, .018); hiss(b, .7, .002, 2000, 12000); }], 'core');
  S.add('dgwobble', [1, 1, (b, n) => { for (const [k, a] of [[1, .9], [2, 1], [3, .8], [4, .6], [5, .45], [6, .35], [8, .2]]) { const w = 2 * PI * 74 * k / SR, ph = q() * 6.28; for (let i = 0; i < n; i++) b[i] += sin(w * i + ph) * a; } loopNoise(b, n, 2.2, 240, 1100); for (let i = 0; i < n; i++) b[i] = tanh(b[i] * .55); }], 'loop');
  S.add('dgrattle', [1, 1, (b, n) => { for (let i = 0; i < 38; i++) { const at = (i + q() * .8) / 38, k = .35 + .65 * pow(q(), 1.4), f = 1250 + q() * 3000; grain(b, at, f, k, .008); grain(b, at, f * .43, k * .8, .012); grain(b, at + .0012, f * 1.72, k * .5, .005); if (i % 5 === 0) grain(b, at, 390 + q() * 160, 1.1, .024); } }], 'loop');
  S.add('dgcreak', [1, 1, (b, n) => { let at = 0; while (at < 1) { const k = .5 + .5 * abs(sin(at * 9.4)); for (const [f, a, tau] of [[352, .9, .024], [566, .8, .018], [905, .55, .012], [1490, .35, .008]]) grain(b, at, f * (1 + .10 * sin(at * 6.283)), a * k, tau); at += .014 + .012 * q() + .010 * (1 + sin(at * 12.57)); } }], 'loop');

  const pan = t => S.panOf(t.x), mine = t => { const m = DG.mine(); return m < 0 || m === (t.teamIndex ?? (t.index ? 1 : 0)) ? 1 : .72; }, hit = (name, t, gain, rate = 1, echo = .3, delay = 0) => S.play(name, { gain: gain * mine(t), rate: rate * rr(.97, 1.03), pan: pan(t), echo, delay, hit: true });
  const deep = t => pow(1.5 / (t.mass || 1.5), .30);

  /* what happens */
  function event(e) {
    const t = e.a, k = e.k; if (!t) return;
    if (k === 'knock') hit('dgknock', t, .20 + .52 * e.power, deep(t) * (1.12 - .22 * e.power), .2);
    else if (k === 'last') { S.duck(.35, 500); hit('dgdown', t, .62, deep(t), .4); }
    else if (k === 'crit') { S.duck(.4, 380); hit('dgjam', t, .80, deep(t) * 1.06, .45); }
    else if (k === 'jam') { S.duck(.7, 620); hit('dgjam', t, 1.0, deep(t) * .92, .6); hit('clang', t, .45, 1.15, .6); }
    else if (k === 'hang') { S.duck(.75, 900); hit('clang', t, .75, .86, .8); hit('dgjam', t, .75, .80, .5, .06); }
    else if (k === 'save') { hit('dgsave', t, .75, 1, .4); hit('land', t, .5, 1, .3); }
  }
  // one more click of the ratchet gone (read off the damage by the read-outs)
  function click(team, i) { S.play('dgclick', { gain: .62 - .05 * i, rate: .92 + .05 * i, pan: team ? .35 : -.35, gap: .05, hit: true, echo: .25 }); S.play('dgclick', { gain: .30, rate: .74, pan: team ? .35 : -.35, delay: .055, hit: true }); }

  /* what goes on */
  const own = new WeakMap(); let tick = 0;
  S.each.push(c => {
    let pulse = 0; for (const t of tops) {
      const s = DG.view(t); if (!s) continue; let o = own.get(t); if (!o) own.set(t, o = { key: {}, beep: 0, slip: 0, dry: 0 }); const w = abs(t.omega || 0), u = clamp(w / 45, 0, 1), P = pan(t), M = mine(t), near = t.dgRim > 0 ? clamp(t.dgTip - DG.TUNE.rim.start, 0, 1.25) / 1.25 : 0, key = n => o.key[n] = o.key[n] || { n };
      if (s.tire > .06 && !(s.dry > 0) && !(t.dgRim > 0)) S.drone(key('w'), 'dgwobble', { gain: .25 * M * pow(s.tire, .8) * (.30 + .70 * pow(.5 + .5 * cos(t.precession * 2), 1.5)), rate: deep(t) * (.80 + .45 * s.tire), low: 420 + 900 * s.tire, pan: P });
      if (s.loose > .55) S.drone(key('r'), 'dgrattle', { gain: .28 * M * clamp((s.loose - .5) * 2, 0, 1) * (.55 + .45 * u), rate: .72 + .55 * u, low: 5600, pan: P });
      if (t.dgCrit > 0 && c > o.slip) { if (o.slip) S.play('dgclick', { gain: .40 * M, rate: rr(.86, 1.15), pan: P, hit: true }); o.slip = c + rr(.28, .75); } else if (!(t.dgCrit > 0)) o.slip = 0;
      if (t.dgRim > 0) {
        S.drone(key('g'), 'rasp', { gain: .20 * M * (.5 + .5 * u), rate: .55 + .5 * u, low: 5200, pan: P }); S.drone(key('c'), 'dgcreak', { gain: .24 * M * (.45 + .55 * near), rate: .72 + .5 * near, low: 2600 + 1800 * near, pan: P });
        if (c > o.beep) { o.beep = c + .30 - .17 * near; S.play('dgbeep', { gain: .30 * M, rate: 1 + .26 * near, pan: P * .5, hit: true }); }
      } else if (s.loose > .8) S.drone(key('c'), 'dgcreak', { gain: .08 * M, rate: .62, low: 1500, pan: P });
      if (s.dry > 0 && !o.dry) { o.dry = 1; hit('dgsettle', t, .62, deep(t), .3); }
      if (M === 1) pulse = max(pulse, t.dgRim > 0 ? .95 : t.dgLast > 0 && !(s.dry > 0) ? .35 + .60 * s.tire : t.dgCrit > 0 ? .42 : 0);
    }
    if (pulse) S.heart(pulse); const left = DG.leftOf(), n = left <= 10 && left > 0 ? ceil(left) : 0; if (n && n !== tick) { S.play('dgtick', { gain: n <= 5 ? .62 : .42, rate: n % 2 ? 1 : .84, hit: true, echo: .3 }); if (n <= 3) S.play('beat', { gain: .45, hit: true }); } tick = n;
  });
  window.ArenaDangerSound = { event, click };
  document.documentElement.dataset.dangerSound = 'v12';
})();
