/* Top details V8 — the second pass over every model: quills on the feathers, bones in the wings, scales, chains,
   beads, gems, battlements, vents, straps, and the fine scratches a metal edge collects. The base shapes stay in
   top-designs-v7.js; each entry here only adds parts on top of them, in the same units and coordinates. */
(() => {
  const K = window.ArenaForgeKit; if (!K) return;
  const { D, Mat, TAU, PI, clamp, lerp, pol, shape, fan, ridge, round6, leaf, shift, cone, on, star, disc } = K, { sin, cos, abs, min, max, hypot, pow } = Math;
  const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* small scratches along the striking edge, denser toward the tip of each blade */
  function wear(P, s, n = 13, a = .30) { const r = dice(s.n * 97 + 13); for (let i = 0; i < s.n; i++) for (let k = 0; k < n; k++) { const u = .15 + pow(r(), .7) * .75, th = s.at(i, u), R = s.rho(th), d = r() * .07, l = .010 + r() * .035, q = th + (r() - .5) * .9; const p = pol(R - d, th), e = [p[0] + cos(q + 1.2) * l, p[1] + sin(q + 1.2) * l]; P.line([p, e], .0032 + r() * .003, r() < .7 ? '#ffffff' : '#0a0f18', a * (.4 + r() * .6)); } }
  function more(key, build, paint, worn = true) {
    const d = D[key]; if (!d) return; const b = d.build, p = d.paint;
    D[key] = { ...d, build(F, c) { b.call(d, F, c); F.begin('trim'); build(F, shape(key), c); F.begin('body'); }, paint(P, c) { p?.call(d, P, c); const s = shape(key); if (worn) wear(P, s); paint?.(P, s, c); } };
  }
  /* the quill of a leaf-shaped feather: it follows the same bow as leaf() and lies on the feather's sloping top */
  function quill(F, a, b, bend, top, m, w = .0075, h = .013, t0 = .10, t1 = .93, n = 6) {
    const dx = b[0] - a[0], dy = b[1] - a[1], st = []; for (let i = 0; i <= n; i++) { const t = lerp(t0, t1, i / n), q = bend * 4 * t * (1 - t), x = a[0] + dx * t - dy * q, y = a[1] + dy * t + dx * q; st.push([x, y, top(x, y) - .003, w * (1.1 - t * .8), h * (1.1 - t * .7)]); }
    F.sweep(F.spine(st, n), ridge(m));
  }
  /* the barbs of a feather: hair-fine strokes swept back from its quill, kept inside the outline that leaf() gives it */
  function barbs(P, a, b, w, bend, belly = .34, n = 15, depth = .17) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = hypot(dx, dy), half = t => w * (t < belly ? .42 + .58 * sin(t / belly * PI / 2) : pow(max(0, 1 - pow((t - belly) / (1 - belly), 1.6)), .8));
    const at = (t, k) => { const q = bend * 4 * t * (1 - t), tx = dx - dy * bend * 4 * (1 - 2 * t), ty = dy + dx * bend * 4 * (1 - 2 * t), l = hypot(tx, ty); return [a[0] + dx * t - dy * q - ty / l * k, a[1] + dy * t + dx * q + tx / l * k]; };
    P.groove(g => { for (let i = 0; i < n; i++) { const t = lerp(.16, .84, i / (n - 1)), e = min(.95, t + .13); for (const m of [-1, 1]) { const p = at(t, 0), c = at(lerp(t, e, .35), m * half(e) * .45), q = at(e, m * half(e) * .74); g.moveTo(p[0], p[1]); g.quadraticCurveTo(c[0], c[1], q[0], q[1]); } } }, .0036, depth);
  }
  const gem = (F, x, y, z, r, m, set) => { F.lathe([[r * 1.45, z - .010, set], [r * 1.45, z + r * .30, set], [r * 1.10, z + r * .62, set], [r * .98, z + r * .40, set]], 14, [x, y, 0]); F.dome(x, y, z + r * .30, r, r * .75, m, 12, 4); };
  const rivets = (F, list, z, r, m) => { for (const [x, y] of list) F.dome(x, y, z, r, r * .8, m, 8, 3); };

  more('balanced', (F, s) => {
    const st = Mat.steel('metal', { rough: .14 }), lamp = Mat.glass('accent', { glow: .5 });
    F.ring(6, () => { F.sweep(F.spine([[.54, 0, .606, .010, .012], [.64, 0, .608, .012, .016], [.735, 0, .600, .003, .006]], 7), ridge(st)); gem(F, .868, 0, .556, .013, lamp, st); }, s.at(0, .52));
  });

  more('shark', (F, s) => {
    const fin = Mat.plastic('secondary', { coat: 1, rough: .28 }), finD = Mat.plastic('secondary', { tint: -.2 }), belly = Mat.paint('white', { tint: -.10 }), eye = Mat.plastic('dark', { coat: 1, rough: .1 });
    F.lathe([[.515, .474, Mat.steel('metal', { rough: .12 })], [.515, .498, Mat.steel('metal', { rough: .12 })], [.503, .505, Mat.steel('metal', { rough: .12 })]], 60);
    F.ring(5, () => {
      const P = (r, u) => pol(r, s.at(0, u));
      F.plate(leaf(P(.665, .345), P(.60, .62), .040, .20, 7), .512, .545, fin, { bevel: .008 });                                  // pectoral fin
      F.plate(leaf(P(.45, .04), P(.52, -.16), .034, -.22, 6), .540, .566, finD, { bevel: .007 }); F.plate(leaf(P(.45, .05), P(.405, -.12), .028, .20, 6), .540, .562, finD, { bevel: .007 });      // tail
      F.sweep(F.spine([[...P(.70, .455), .505, .014, .022], [...P(.83, .60), .505, .014, .030], [...P(.94, .69), .490, .003, .010]], 8), ridge(belly));
      for (let i = 0; i < 4; i++) F.dome(...P(.60 + i * .055, .155 + i * .075), .600 + .012 * sin(i), .010, .010, finD, 7, 3);
      F.lathe([[.026, .562, eye], [.026, .574, eye], [.020, .578, eye]], 10, [...P(.885, .60), 0]);
    });
  });

  more('rod', (F, s) => {
    const gold = Mat.steel('primary', { rough: .16 }), st = Mat.steel('metal', { rough: .12 });
    F.ring(40, () => F.dome(.668, 0, .500, .0125, .012, gold, 7, 3));
    F.ring(8, () => { F.plate([[.44, -.030], [.60, 0], [.44, .030], [.47, 0]], .552, .574, st, { bevel: .007 }); gem(F, .772, .135, .533, .013, Mat.glass('a', { glow: .5 }), gold); gem(F, .772, -.135, .533, .013, Mat.glass('a', { glow: .5 }), gold); }, 0);
  }, (P, s, c) => {
    const glyph = [[[-1, -1], [1, 0], [-1, 1]], [[-1, 0], [1, 0]], [[0, -1], [0, 1], [1, 0]], [[-1, 1], [0, -1], [1, 1]]];
    P.ring(16, i => { const d = on(.023, g => glyph[i % 4].forEach((q, k) => k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])), .853, 0, PI / 2); P.groove(d, .0095, .55); P.line(d, .0085, '#4a2f06', .95); }, TAU / 32);
  });

  const QUILL = [[.10, .74, -.06], [.24, .82, .04], [.38, .895, .14], [.51, .95, .25], [.645, .985, .37]];
  more('pegasus', (F, s) => {
    const gold = Mat.steel('secondary', { rough: .16 }), white = Mat.paint('white', { tint: -.03 });
    F.ring(4, () => {
      const P = (r, u) => pol(r, s.at(0, u));
      [[.16, .600, .00], [.27, .625, .09], [.38, .650, .18], [.49, .675, .27]].forEach(([u, r, ur], i) => { const z = .556 + i * .012; F.plate(leaf(P(.42, ur), P(r, u), .046, -.10, 7, .36), z, (x, y) => z + .030 - (hypot(x, y) - .4) * .07, white, { bevel: .009, edge: gold }); });
    });
    F.ring(12, () => F.dome(.440, 0, .594, .013, .010, gold, 8, 3));
  }, (P, s) => { P.ring(4, () => QUILL.slice(0, 4).forEach(([u, r, ur]) => barbs(P, pol(.40, s.at(0, ur)), pol(r, s.at(0, u)), .086, -.10))); });

  more('dran', (F, s) => {
    const claw = Mat.steel('metal', { rough: .12 }), bone = Mat.paint('secondary', { tint: -.30, decal: 0, rough: .24 }), eye = Mat.glow('accent', 1);
    F.ring(3, () => {
      const P = (r, u) => pol(r, s.at(0, u));
      for (const [a, b, c2] of [[[.45, .02], [.63, .07], [.755, .215]], [[.45, .08], [.70, .16], [.855, .395]], [[.45, .16], [.70, .27], [.90, .515]]]) F.sweep(F.spine([[...P(...a), .520, .014, .026], [...P(...b), .522, .012, .026], [...P(...c2), .518, .004, .012]], 8), ridge(bone));
      F.ball(...P(.885, .612), .586, .013, eye, 8, 6);
    });
    F.ring(30, () => F.dome(.452, 0, .476, .0095, .009, claw, 7, 3));
  });

  more('dragoon', (F, s) => {
    const steel = Mat.steel('accent', { rough: .16 }), sc = [Mat.paint('primary', { tint: .02, decal: 0 }), Mat.paint('primary', { tint: .14, decal: 0 })];
    F.ring(2, () => {
      const P = (r, u) => pol(r, s.at(0, u));
      const row = (list, z, k0) => { const q = list.map(([r, u]) => P(r, u)); q.forEach((p, i) => { const e = q[min(i + 1, q.length - 1)], b = q[max(0, i - 1)], a = Math.atan2(e[1] - b[1], e[0] - b[0]), k = k0 * (1 - i * .075); F.move(p[0], p[1], z, () => F.rot(a, () => F.pitch(-.17, () => F.plate([[-k * .75, -k * .72], [k * .15, -k], [k * 1.15, 0], [k * .15, k], [-k * .75, k * .72]], 0, .018, sc[i % 2], { bevel: .007, edge: steel })))); }); };
      row([[.480, .150], [.555, .158], [.630, .170], [.703, .185], [.770, .201], [.828, .217]], .550, .066); row([[.500, .622], [.572, .655], [.640, .686], [.702, .713], [.757, .737]], .540, .052);
      F.sweep(F.spine([[...P(.45, -.10), .548, .010, .014], [...P(.62, -.055), .550, .011, .018], [...P(.80, .055), .550, .009, .016], [...P(.915, .175), .546, .002, .006]], 10), ridge(steel));
      F.ball(...P(.905, .215), .588, .014, Mat.glow('secondary', 1), 8, 6);
    });
  });

  more('wolf', (F, s) => {
    const st = Mat.steel('metal', { rough: .10 }), ice = Mat.glass('a', { glow: .45 });
    F.ring(72, () => F.plate([[.592, -.010], [.618, -.008], [.618, .008], [.592, .010]], .505, .528, st, { bevel: .003 }));
    F.ring(3, () => gem(F, .405, 0, .515, .016, ice, st), .5);
  });

  more('meteor', (F, s) => {
    const lamp = Mat.glow('b', 1), st = Mat.steel('metal', { rough: .12 });
    F.begin('orbitLine', 'spin', { flat: true }); F.torus(.625, .0065, .540, lamp, 96, 6);
    F.ring(12, (q, i) => F.plate(Array.from({ length: 8 }, (_, k) => { const p = pol(k % 2 ? .008 : i % 3 ? .017 : .026, k * TAU / 8); return [p[0] + .625, p[1]]; }), .545, .566, i % 3 ? st : Mat.glow('white', 1), { bevel: .002 }), .16); F.begin('trim');
    F.ring(4, () => { const P = (r, u) => pol(r, s.at(0, u)); F.move(...P(.80, .52), .50, () => F.rot(s.at(0, .52) + .7, () => { for (const [x, y, r] of [[.030, .055, .030], [-.055, -.030, .024], [.060, -.045, .018]]) F.lathe([[r, .070, Mat.stone('a')], [r * 1.05, .098, Mat.stone('a', { tint: .18 })], [r * .72, .100, Mat.stone('a', { tint: .18 })], [r * .5, .080, lamp], [0, .078, lamp]], 9, [x, y, 0]); })); });
  });

  more('phoenix', (F, s) => {
    const gold = Mat.steel('secondary', { rough: .14 }), hot = Mat.steel('secondary', { rough: .16, glow: .35, tint: .25 });
    F.ring(3, () => {
      const P = (r, u) => pol(r, s.at(0, u));
      [[.18, .62, .02], [.30, .67, .11], [.42, .72, .20], [.54, .77, .29]].forEach(([u, r, ur], i) => { const z = .555 + i * .014; quill(F, P(.38, ur), P(r, u), -.12, (x, y) => z + .040 - (hypot(x, y) - .4) * .05, hot, .006, .010, .16, .92, 5); });
      gem(F, ...P(.455, .425), .628, .022, Mat.glass('a', { glow: .8 }), gold); gem(F, ...P(.545, .455), .634, .015, Mat.glass('a', { glow: .8 }), gold);
    });
  }, (P, s) => { P.ring(3, () => [[.06, .72, -.16], [.165, .80, -.05], [.27, .85, .05], [.38, .91, .15], [.49, .95, .25], [.60, .99, .345]].forEach(([u, r, ur], i) => barbs(P, pol(.40, s.at(0, ur)), pol(r, s.at(0, u)), i === 5 ? .070 : .082, -.13, .28))); });

  more('tyranno', (F, s) => {
    const bone = Mat.plastic('a', { coat: 1, rough: .25 }), arm = Mat.paint('secondary', { tint: .12 }), dark = Mat.plastic('dark', { rough: .4 });
    F.ring(3, () => {
      const P = (r, u) => pol(r, s.at(0, u));
      const q = P(.842, .515); F.move(q[0], q[1], .588, () => F.rot(s.at(0, .515) + 1.5, () => F.pitch(-.1, () => F.plate([[-.055, -.018], [.020, -.034], [.070, -.006], [.030, .014], [-.050, .012]], 0, .024, arm, { bevel: .008 }))));       // brow
      for (const u of [.605, .63]) F.dome(...P(.885, u), .552, .010, .006, dark, 7, 2);
      for (let i = 0; i < 6; i++) { const t = i / 5, u = lerp(-.04, .44, t), r = lerp(.545, .755, pow(t, .75)); cone(F, ...P(r, u), .590 + .022 * sin(t * PI), s.at(0, u) + 2.2, .050, .013, bone, .9, 6); }
      F.sweep(F.spine([[...P(.690, .300), .500, .040, .045], [...P(.640, .385), .502, .050, .056], [...P(.622, .485), .496, .051, .052]], 8), round6(Mat.plastic('primary', { tint: -.2 }))); F.dome(...P(.622, .483), .505, .050, .046, Mat.plastic('primary', { tint: -.2 }), 12, 4);
    });
    F.ring(18, () => F.dome(.452, 0, .570, .011, .010, bone, 7, 3));
  }, (P, s) => { P.ring(3, () => { for (let k = 0; k < 9; k++) { const a = pol(.60 + k * .031, s.at(0, .06 + k * .052)), b = pol(.68 + k * .026, s.at(0, .03 + k * .055)); P.groove([a, b], .007, .40); } }); });

  more('mail', (F, s) => {
    const st = Mat.steel('metal', { rough: .16 }), blue = Mat.glass('secondary', { glow: .45 });
    F.lathe([[.520, .500, st], [.520, .528, st], [.508, .536, st], [.500, .528, st]], 60); F.ring(36, () => F.dome(.545, 0, .502, .0105, .009, st, 6, 2));
    F.ring(6, () => { gem(F, .768, 0, .612, .026, blue, st); rivets(F, [pol(.912, .11), pol(.912, -.11), pol(.905, .22), pol(.905, -.22)], .562, .011, st); }, s.at(0, .5));
  }, (P, s) => { P.ring(6, () => { for (const k of [-1, 1]) { P.groove(g => { g.moveTo(...pol(.885, k * .16)); g.quadraticCurveTo(...pol(.86, k * .24), ...pol(.80, k * .22)); }, .008, .55); P.groove(g => { g.moveTo(...pol(.705, k * .12)); g.quadraticCurveTo(...pol(.68, k * .20), ...pol(.63, k * .12)); }, .008, .55); } }, TAU / 12); });

  more('whale', (F, s) => {
    const skin = Mat.paint('primary', { rough: .22 }), pearl = Mat.plastic('white', { coat: 1, rough: .18 }), foam = Mat.glass('white', { glow: .25 });
    F.ring(3, () => {
      const P = (r, u) => pol(r, s.at(0, u));
      F.sweep(F.spine([[...P(.565, .425), .600, .007, .016], [...P(.62, .475), .612, .013, .062], [...P(.665, .505), .612, .010, .070], [...P(.69, .520), .604, .003, .050]], 8), ridge(skin, Mat.paint('primary', { tint: .3 })));       // dorsal fin
      F.plate(leaf(P(.44, .235), P(.485, .02), .034, -.26, 6), .556, .582, skin, { bevel: .007 }); F.plate(leaf(P(.44, .235), P(.395, .06), .030, .22, 6), .556, .580, skin, { bevel: .007 });      // flukes
      for (const [r, u, k] of [[.90, .635, .012], [.915, .655, .009], [.885, .675, .010], [.925, .678, .008]]) F.dome(...P(r, u), .560, k, k * .8, pearl, 7, 3);                                    // barnacles
      for (const [q, w, t0, t1] of [[.50, .0065, .10, .95], [.24, .0085, 0, .80]]) { const sp = F.spine([[...P(.60, -.05), .50, .10, .06], [...P(.72, .13), .505, .115, .085], [...P(.83, .32), .51, .085, .085], [...P(.90, .47), .505, .05, .055]], 16); F.sweep(sp.filter((_, i) => i / (sp.length - 1) >= t0 && i / (sp.length - 1) <= t1).map((e, i, l) => { const k = i / (l.length - 1), sd = Math.sign(e.ax * e.x + e.ay * e.y) || 1; return { ...e, x: e.x - sd * e.ax * e.w * q, y: e.y - sd * e.ay * e.w * q, z: e.z + e.h * (1 - q) - .002, w: w * (1 - .85 * k * k) * min(1, .25 + k * 6), h: .009 * (1 - .7 * k) }; }), ridge(foam)); }
    });
    F.ring(15, () => F.dome(.448, 0, .566, .012, .011, pearl, 7, 3));
  });

  more('golem', (F, s) => {
    const amber = Mat.glass('b', { glow: .22 }), iron = Mat.steel('dark', { rough: .4, tint: .28 }), r = dice(41);
    F.ring(6, () => { for (let k = 0; k < 4; k++) { const a = (k % 2 ? 1 : -1) * (.11 + r() * .10 + (k >> 1) * .07), d = .63 + (k >> 1) * .15 + r() * .09, q = pol(d, a), m = .014 + r() * .013, z = .600 - (d - .7) * .10 + .012; F.move(q[0], q[1], z, () => F.rot(r() * TAU, () => F.lathe([[m * .9, -.02, amber], [m * 1.1, .004, amber], [m * .55, .014 + m * .3, amber], [0, .016 + m * .3, amber]], 5, [0, 0, 0], 10))); } }, s.at(0, .48));
    F.ring(12, () => { F.bolt(.470, 0, .545, .019, iron); }, .1); F.lathe([[.505, .52, iron], [.505, .548, iron], [.490, .556, iron], [.440, .556, iron], [.430, .54, iron]], 48);
  }, (P, s) => { const r = dice(77); P.ring(6, () => { for (let k = 0; k < 16; k++) { const q = pol(.58 + r() * .36, (r() - .5) * .7); P.groove(disc(.008 + r() * .014, q[0], q[1]), 0, .35 + r() * .3); } }, .48 * TAU / 6); }, false);

  more('breaker', (F, s) => {
    const st = Mat.steel('metal', { rough: .14 }), hole = Mat.matte('dark', { tint: -.6, decal: 0 }), hot = Mat.glow('primary', 1), blue = Mat.glow('accent', 1);
    F.ring(3, () => {
      const P = (r, u) => pol(r, s.at(0, u)), a = s.at(0, .12);
      for (let i = 0; i < 4; i++) { const q = pol(.515 + i * .046, s.at(0, .175 + i * .012)); F.move(q[0], q[1], .533, () => F.rot(a + 1.1, () => { F.plate([[-.036, -.013], [.036, -.013], [.044, 0], [.036, .013], [-.036, .013], [-.044, 0]], 0, .007, st, { bevel: .003 }); F.plate([[-.029, -.007], [.029, -.007], [.034, 0], [.029, .007], [-.029, .007], [-.034, 0]], .003, .0082, i % 2 ? hole : hot, { bevel: .001 }); })); }
      for (const [r, u] of [[.725, .20], [.775, .29], [.475, .44]]) F.bolt(...P(r, u), .530, .017, st);
      for (let i = 0; i < 5; i++) { const t = i / 4, u = lerp(.46, .68, t), r = lerp(.60, .90, t); cone(F, ...P(r, u), .575 - t * .02, s.at(0, u) - 1.2, .040, .011, Mat.paint('a'), .75, 5); }
      gem(F, ...P(.485, .335), .572, .020, blue, st);
    });
  });

  more('wooden', (F, s) => {
    const rope = Mat.wood('secondary', { tint: .12 }), cord = Mat.plastic('white', { tint: -.18, rough: .8, coat: 0 });
    F.ring(26, () => F.move(.302, 0, .700, () => F.rot(.65, () => F.scale(.75, 1.7, 1, () => F.ball(0, 0, 0, .021, cord, 7, 5)))));
    F.ring(3, (q, i) => F.lathe([[.108 + i * .003, .795 + i * .022, rope], [.119 + i * .002, .806 + i * .022, rope], [.108 + i * .003, .816 + i * .022, rope]], 20), 0);
  }, (P, s) => {
    P.ring(12, i => { const pet = k => on(.030, g => { g.moveTo(0, 0); g.quadraticCurveTo(.5, -.7, 1, 0); g.quadraticCurveTo(.5, .7, 0, 0); }, .725, .19 * .725 / .725, k * TAU / 5); for (let k = 0; k < 5; k++) P.fill(pet(k), '#e2553d', .95); P.fill(disc(.010, .725, .19), '#f6d06c'); });
    P.ring(64, () => P.groove([[.905, 0], [.955, 0]], .006, .25)); for (const r of [.545, .50, .33]) P.groove(disc(r), .006, .35);
  }, false);

  more('twinNova', (F, s) => {
    const st = Mat.steel('metal', { rough: .10 }), a = Mat.glass('a', { glow: .55 }), b = Mat.glass('b', { glow: .55 });
    F.ring(6, (q, i) => { const m = i % 2 ? a : b; F.plate([[.60, 0], [.675, -.040], [.775, 0], [.675, .040]], .425, (x, y) => .505 - abs(y) * .6 - abs(x - .675) * .35, m, { bevel: .008 }); rivets(F, [[.555, .055], [.555, -.055]], .430, .012, st); }, s.at(0, .04));
    F.ring(36, (q, i) => F.plate([[.548, -.0035], [.582, -.0035], [.582, .0035], [.548, .0035]], .588, .600, i % 6 ? st : Mat.glow('white', .9), { bevel: .001 }));
    F.ring(6, (q, i) => { const m = i % 2 ? b : a; for (const k of [-1, 1]) F.sweep(F.spine([[...pol(.44, k * .36), .505, .006, .012], [...pol(.62, k * .20), .500, .007, .014], [...pol(.80, k * .085), .480, .002, .005]], 6), ridge(m)); }, s.at(0, .54));
  });
  more('twinNovaChild', (F, s) => { const st = Mat.steel('metal', { rough: .10 }), a = Mat.glass('a', { glow: .55 }); F.begin('orbitLine', 'spin', { flat: true }); F.torus(.52, .010, .555, st, 72, 7); F.begin('trim'); F.ring(3, () => { F.plate([[.52, 0], [.61, -.05], [.74, 0], [.61, .05]], .435, (x, y) => .505 - abs(y) * .5, a, { bevel: .008 }); }, s.at(0, .08)); });

  const SKY = [[.13, .72, -.10], [.24, .79, .01], [.35, .86, .11], [.46, .925, .21], [.565, .975, .31]];
  more('skyPouncer', (F, s) => {
    const P = (r, u) => pol(r, s.at(0, u) - s.at(0, .45)), q2 = Mat.steel('metal', { rough: .1 }), org = Mat.steel('secondary', { rough: .16 });
    for (let k = 0; k < 3; k++) {
      F.begin('quill' + k, 'wing', { at: s.at(k, .45), px: .42, pz: .50 });
      [[.24, .60, .04], [.36, .65, .13], [.48, .70, .22]].forEach(([u, r, ur], i) => { const z = .555 + i * .013; quill(F, P(.38, ur), P(r, u), -.10, (x, y) => z + .038 - (hypot(x, y) - .4) * .05, q2, .006, .010, .16, .92, 5); });
      for (let i = 0; i < 4; i++) F.dome(...P(.47 + i * .10, .405 + i * .045), .632 - i * .010, .011, .008, org, 7, 3);
    }
    F.begin('trim2'); F.ring(24, () => F.dome(.455, 0, .462, .009, .008, org, 6, 3));
  }, (P, s) => { const o = -s.at(0, .45); for (const [u, r, ur] of SKY) barbs(P, pol(.40, s.at(0, ur) + o), pol(r, s.at(0, u) + o), .080, -.12, .32); });

  more('mirageChameleon', (F, s) => {
    const skin = Mat.pearl('secondary', { tint: .2 }), nail = Mat.pearl('a');
    F.ring(6, () => { const P = (r, u) => pol(r, s.at(0, u)); for (const [r, u, a] of [[.60, .93, -.5], [.63, .975, 0], [.60, 1.02, .5]]) { F.sweep(F.spine([[...P(.505, .975), .545, .016, .016], [...P(r - .02, u), .556, .014, .018], [...P(r + .03, u), .545, .008, .010]], 6), round6(skin)); F.dome(...P(r + .035, u), .540, .013, .012, nail, 7, 3); } });
  }, (P, s) => { P.emboss(g => { for (let r = .575; r < .90; r += .042) { const n = Math.round(TAU * r / .050), o = Math.round(r / .042) % 2 / 2; for (let i = 0; i < n; i++) { const a = (i + o) * TAU / n; if (r < s.rho(a) - .125) { const [x, y] = pol(r, a); g.moveTo(x + .0165, y); g.arc(x, y, .0165, 0, TAU); } } } }, 0, .16); }, false);

  more('enchantressSiren', (F, s) => {
    const pearl = Mat.pearl('white', { metal: 0 }), gold = Mat.steel('accent', { rough: .14 }), coral = Mat.plastic('primary', { coat: 1, rough: .3, tint: .10 });
    F.ring(5, () => {
      for (let i = -3; i <= 3; i++) F.ball(...pol(.545 + abs(i) * .012, i * .062), .492 + .004 * abs(i), .0125, pearl, 7, 5);
      for (const k of [-1, 1]) { F.sweep(F.spine([[...pol(.715, k * .070), .480, .010, .012], [...pol(.790, k * .125), .498, .009, .018], [...pol(.870, k * .110), .488, .003, .006]], 6), round6(coral)); F.sweep(F.spine([[...pol(.765, k * .108), .492, .007, .012], [...pol(.800, k * .175), .490, .003, .006]], 4), round6(coral)); }
    }, s.at(0, 0));
    F.ring(5, () => gem(F, .425, 0, .598, .015, Mat.glass('primary', { glow: .5 }), gold), s.at(0, .5));
  }, null, false);

  more('bloodrageBerserker', (F, s) => {
    const strap = Mat.matte('b', { tint: .06 }), stud = Mat.steel('a', { rough: .14 }), hot = Mat.glow('primary', .9);
    F.ring(4, () => {
      for (let i = 0; i < 3; i++) F.plate(fan(.535 + i * .034, .560 + i * .034, -.185 + i * .012, .185 - i * .012, 4), .53, .588 - i * .005, strap, { bevel: .008 });
      for (const [x, y] of [[.70, .105], [.70, -.105], [.870, .300], [.870, -.300], [.895, .115], [.895, -.115]]) F.dome(x, y, .573 - pow(max(0, hypot(x, y) - .70), 1.3) * .42, .013, .011, stud, 8, 3);
      for (const k of [-1, 1]) F.plate(shift([[-.050, -.007], [.050, -.004], [.050, .004], [-.050, .007]], .835, k * .235, k * .30), .545, .566, hot, { bevel: .003 });
    }, s.at(0, .50));
  }, (P, s) => { const r = dice(19); P.ring(4, () => { for (let k = 0; k < 9; k++) { const a = -.42 + k * .105 + (r() - .5) * .05, l = .03 + r() * .05; P.groove([pol(.998, a), pol(.998 - l, a + (r() - .5) * .05)], .007, .5); P.line([pol(.998, a), pol(.998 - l, a + (r() - .5) * .05)], .004, '#ffffff', .35); } }, .5 * TAU / 4); });

  more('omniObserver', (F, s) => {
    const st = Mat.steel('metal', { rough: .14 }), lamp = Mat.glow('a', 1), dark = Mat.gunmetal('dark', { tint: .2 });
    F.ring(6, () => { rivets(F, [pol(.93, .345), pol(.93, -.345), pol(.63, .245), pol(.63, -.245)], .532, .011, st); for (const k of [-1, 1]) F.plate([pol(.90, k * .275), pol(.905, k * .305), pol(.80, k * .345), pol(.795, k * .312)], .532, .546, dark, { bevel: .004 }); }, s.at(0, .5));
    F.ring(6, () => { F.plate(fan(.66, .80, -.055, .055, 2), .462, .505, dark, { bevel: .010 }); F.plate([[.685, -.007], [.785, -.007], [.785, .007], [.685, .007]], .503, .511, lamp, { bevel: .002 }); cone(F, .84, 0, .485, 0, .105, .013, st, .10, 6); }, 0);
  });

  more('taijiMysticWheel', (F, s) => {
    const gold = Mat.steel('b', { rough: .16 }), jade = Mat.glass('accent', { glow: .45 });
    F.ring(8, () => { gem(F, .800, 0, .508, .020, jade, gold); for (const k of [-1, 1]) F.plate([[.800, k * .050], [.822, k * .085], [.800, k * .135], [.778, k * .085]], .506, .522, gold, { bevel: .006 }); }, 0);
  });

  more('sevenfoldSword', (F, s) => {
    const gold = Mat.steel('accent', { rough: .14 }), blue = Mat.glass('a', { glow: .7 }), st = Mat.steel('metal', { rough: .10 });
    F.ring(7, () => { gem(F, .545, 0, .462, .026, blue, gold); F.plate([[.425, -.050], [.505, -.018], [.505, .018], [.425, .050], [.445, 0]], .455, .505, gold, { bevel: .008 }); }, s.at(0, 0));
    F.ring(42, () => F.dome(.395, 0, .588, .0085, .008, st, 6, 3));
  });

  more('chronoClock', (F, s) => {
    const gold = Mat.steel('accent', { rough: .16 }), st = Mat.steel('metal', { rough: .12 }), ruby = Mat.glass('primary', { glow: .6 });
    F.ring(12, (q, i) => { F.bolt(.930, 0, .543, .017, st); if (i % 3 === 0) gem(F, .758, 0, .580, .016, ruby, gold); else F.dome(.758, 0, .582, .010, .008, st, 8, 3); }, s.at(0, .48));
    F.ring(120, (q, i) => { if (i % 2) F.plate([[.742, -.0022], [.772, -.0022], [.772, .0022], [.742, .0022]], .582, .590, gold, { bevel: .001 }); });
    for (const [x, y, r] of [[.30, .22, .030], [-.33, .20, .026], [-.10, -.36, .028]]) F.lathe([[r, .575, gold], [r, .592, gold], [r * .5, .598, ruby], [0, .600, ruby]], 12, [x, y, 0]);
  });

  more('worldpressColossus', (F, s) => {
    const gold = Mat.steel('accent', { rough: .16 }), slab = Mat.steel('b', { rough: .28, tint: .10 }), lamp = Mat.glow('primary', .9);
    F.ring(6, () => {
      for (const a of [-.29, -.17, -.05, .07, .19, .31]) F.plate(fan(.925, .980, a - .040, a + .024, 2), .575, .655 - abs(a) * .06, slab, { bevel: .008, edge: gold });       // battlements
      for (const k of [-1, 1]) { F.plate([pol(.80, k * .22), pol(.85, k * .235), pol(.85, k * .285), pol(.80, k * .285)], .600, .650, slab, { bevel: .010, edge: gold }); F.plate([pol(.812, k * .240), pol(.838, k * .246), pol(.838, k * .270), pol(.812, k * .268)], .648, .656, lamp, { bevel: .002 }); }
      rivets(F, [pol(.655, .28), pol(.655, -.28), pol(.60, .15), pol(.60, -.15)], .640, .012, gold);
    }, s.at(0, .5));
    F.ring(30, () => F.dome(.508, 0, .622, .010, .009, gold, 6, 3));
  });

  document.documentElement.dataset.arenaDetails = 'v8';
})();
