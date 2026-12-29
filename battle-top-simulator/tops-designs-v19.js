/* Top designs V19 — the solid models of ten more tops, in the same language as the first ones (see top-forge-v7.js):
   a milled metal blade with its bolts and cut lines, the theme as armour that repeats round the ring and leans into
   the spin, and the crest on a turning chip in the middle. Nobody sits on top. What moves, moves with the trait: flutes
   that wobble, fish that swell and bristle, arms that writhe, an engine on its rails, rockets that leave their rack.
   u runs along a blade in the spin direction. Drawing only. */
(() => {
  const flat = window.ArenaModels?.profiles;                                                             // the plain pictures for phones without the 3D models
  if (flat) Object.assign(flat, {
    pudding: { style: 'lobe', n: 10, amp: .05 }, puffer: { style: 'gear', n: 12 }, octopus: { style: 'claw', n: 8, tip: 1.05, notch: .74, sweep: .40 }, rabbit: { style: 'lobe', n: 5, amp: .12 }, train: { style: 'gear', n: 10 },
    lion: { style: 'wave', n: 6, tip: 1.03, notch: .84, sweep: .20 }, rocket: { style: 'gear', n: 10 }, ninja: { style: 'claw', n: 4, tip: 1.10, notch: .62, sweep: .70 }, saucer: { style: 'lobe', n: 16, amp: .02 }, boxer: { style: 'plate', n: 4, depth: .82, heavy: true }
  });
  const K = window.ArenaForgeKit; if (!K) return;
  const { D, Mat, TAU, PI, clamp, lerp, smooth, pol, bell, shape, fan, core, blade, deck, hub, ridge, slab, round6, leaf, shift, cone, on, polyPath, star, disc, mixc } = K, { sin, cos, abs, min, max, sqrt, pow, hypot, atan2 } = Math;
  const only = (q, yes) => { if (!yes) q.hide = true; }, busy = (t, ...ids) => !!t.mvPh && ids.includes(t.mvId), both = (F, fn) => { fn(1); F.scale(1, -1, 1, () => fn(-1)); };
  const seeded = q => () => (q = (q * 16807) % 2147483647) / 2147483647;
  /* where the crest is drawn: a top that spins left is built as a mirror image, so its picture is turned over beforehand */
  const crest = (c, k) => { const m = c.spin === 'L' ? -1 : 1; return (fn, q = 1, x = 0, y = 0) => g => { g.save(); g.translate(x * k, y * k * m); g.scale(k * q, k * q * m); fn(g); g.restore(); }; };
  /* a cut stone in a metal setting */
  const gem = (F, x, y, z, r, m, st) => { F.lathe([[r * 1.34, z - .035, st], [r * 1.34, z + .006, st], [r * 1.18, z + .018, st], [r * 1.0, z + .008, st]], 18, [x, y, 0]); F.dome(x, y, z + .004, r, r * .74, m, 16, 4); };
  /* a turned part lying along +x: profile [[radius, x, material], …] */
  const turned = (F, prof, seg = 14) => F.pitch(PI / 2, () => F.lathe(prof, seg));
  /* pieces that also fly about in the performances (tops-fx-v19.js): what is thrown is what was bolted on */
  Object.assign(K, {
    turned,
    // one fluted custard standing on z = 0 with its caramel and its ruby, .24 wide
    custard(F, x, { cus, lo, car, lip, ruby, gold }) {
      const N = F.k < 1 ? 24 : 72, A = Array.from({ length: N }, (_, i) => i / N * TAU), fl = th => abs(cos(th * 6)), drip = th => pow(max(0, .5 + .5 * cos(th * 6)), 2.2) * (.55 + .45 * cos(th * 3 + 1.1) ** 2), at = (r, z, m) => ({ r: typeof r === 'function' ? r : () => r, z, m, x });
      F.loft(A, [at(th => .222 + .012 * fl(th), 0, lo), at(th => .222 + .014 * fl(th), .030, cus), at(th => .205 + .015 * fl(th), .085, cus), at(th => .180 + .014 * fl(th), .142, cus), at(.158, .160, cus)], { crease: 50 });
      F.loft(A, [at(th => .176 + .046 * drip(th), th => .132 - .085 * drip(th), lip), at(th => .184 + .049 * drip(th), th => .150 - .080 * drip(th), car), at(th => .174 + .034 * drip(th), th => .170 - .045 * drip(th), car), at(.150, .184, car), at(.090, .188, car), at(0, .188, car)], { crease: 64 });
      F.lathe([[.068, .175, gold], [.068, .198, gold], [.060, .206, gold], [.054, .198, gold]], 20, [x, 0, 0]); F.dome(x, 0, .196, .056, .046, ruby, 18, 5); if (F.k === 1) F.move(x, 0, 0, () => F.ring(4, () => F.plate([[.070, -.009], [.050, -.005], [.050, .005], [.070, .009]], .196, q => .212 + (.070 - q) * 1.1, gold, { bevel: .003 }), .5));
    },
    // a rocket, nose at +x: .44 long
    rocket(F, m, { gold, st, iron, hole }) {
      turned(F, [[.024, -.045, hole], [.042, -.038, iron], [.050, -.018, iron], [.056, -.012, gold], [.056, .010, gold], [.054, .012, m], [.054, .070, m], [.057, .072, gold], [.057, .086, gold], [.054, .088, m], [.054, .215, m], [.057, .217, gold], [.057, .234, gold], [.054, .236, st], [.047, .290, st], [.030, .350, st], [.010, .392, st], [.0005, .400, st]], 18);
      for (const a of [0, 1, 2]) F.roll(a * TAU / 3 + PI, () => F.plate([[-.050, .046], [-.075, .104], [-.030, .112], [.060, .048]], -.006, .006, gold, { bevel: .003, floor: true })); F.move(.150, 0, .052, () => F.plate(Array.from({ length: 8 }, (_, i) => pol(i % 2 ? .012 : .034, i * PI / 4)), -.006, .007, gold, { bevel: .003 }));
    },
    // an armoured fist, knuckles at +x, from its cuff on
    gauntlet(F, { g, g2, g3, gold, st }) {
      turned(F, [[.052, .100, st], [.074, .106, gold], [.074, .132, gold], [.066, .136, g2], [.080, .160, g2], [.080, .178, g2], [.0005, .180, g2]], 18);
      F.plate([[.165, -.098], [.295, -.112], [.318, -.060], [.318, .070], [.295, .112], [.165, .094]], -.085, (x, y) => .082 - pow(abs(y) / .11, 2) * .018 + (x - .165) * .08, g, { bevel: .024, floor: true }); F.plate([[.185, -.050], [.265, -.056], [.285, 0], [.265, .056], [.185, .050]], .06, .098, gold, { bevel: .010 }); F.plate([[.200, -.028], [.252, -.032], [.264, 0], [.252, .032], [.200, .028]], .09, .106, g2, { bevel: .006 });
      for (let i = 0; i < 4; i++) { const y = -.081 + i * .054, x = .318 + (i === 1 || i === 2 ? .012 : 0); F.plate([[x - .010, y - .0245], [x + .056, y - .0225], [x + .068, y], [x + .056, y + .0225], [x - .010, y + .0245]], -.072, (u, v) => .072 - (u - x) * .55 - pow((v - y) / .025, 2) * .010, g, { bevel: .013, floor: true, edge: g3 }); F.dome(x + .010, y, .066, .0130, .010, gold, 8, 3); }
      F.sweep(F.spine([[.185, .105, .000, .034, .046], [.250, .146, .004, .036, .048], [.315, .132, .004, .032, .042], [.352, .100, .000, .018, .026]], 10), round6(g2));
    },
    // a carriage, +y ahead; long = half its length
    carriage(F, long, { body, roof, brass, black, pane, wheels }) {
      const w = .100; F.plate([[-w, -long], [w, -long], [w, long], [-w, long]], .045, .195, body, { bevel: .012, edge: brass, floor: true }); wheels([long * .62, -long * .62], .040); for (const x of [-1, 1]) for (const y of F.k < 1 ? [-.06, .06] : [-.095, -.032, .032, .095]) F.plate([[x * .092, y - .020], [x * .1035, y - .020], [x * .1035, y + .020], [x * .092, y + .020]], .125, .175, pane, { bevel: .002, floor: true });
      F.plate([[-.112, -long - .008], [.112, -long - .008], [.112, long + .008], [-.112, long + .008]], .195, x => .238 - x * x * 1.9, roof, { bevel: .014, edge: brass }); F.plate([[-.036, -long + .028], [.036, -long + .028], [.036, long - .028], [-.036, long - .028]], .222, x => .258 - x * x * 6, body, { bevel: .010, edge: brass }); if (F.k === 1) for (const y of [-.07, 0, .07]) F.dome(0, y, .255, .012, .010, brass, 8, 3);
    }
  });

  /* 彈彈布丁 — five custards set in steel cups, fluted amber under a cap of caramel, a ruby on each; polished spoons strike between them */
  D.pudding = {
    half: 1.45, colours: () => ({ a: '#e3142c', b: '#f0a01c', dark: '#241007' }),
    build(F, c) {
      const s = shape('pudding'), st = Mat.steel('metal', { rough: .10 }), st2 = Mat.steel('metal', { rough: .24, tint: -.26 }), gold = Mat.paint('b', { rough: .16, tint: .14 }), cus = Mat.plastic('primary', { coat: 1, rough: .16, glow: .07, decal: 0 }), lo = Mat.plastic('b', { coat: 1, rough: .2, tint: -.06, decal: 0 }), car = Mat.plastic('secondary', { coat: 1, rough: .06, tint: -.38, decal: 0 }), lip = Mat.plastic('secondary', { coat: 1, rough: .05, tint: -.12, decal: 0 }), ruby = Mat.glass('a', { glow: .30 });
      core(F, c, { fin: Mat.plastic('secondary', { coat: 1, rough: .2 }) }); blade(F, s, { inner: .42, z1: .455, m: Mat.brushed('metal', { tint: -.40 }), edge: st, chamfer: .055, fit: [[.0, .10, 'b', .8]] });
      const R = .705;
      F.ring(5, () => {                                                                                    // the cups
        F.lathe([[.250, .43, st2], [.262, .445, st], [.262, .492, st], [.254, .504, st], [.240, .504, st], [.232, .490, st2], [.10, .470, st2]], 44, [R, 0, 0]); if (F.k === 1) F.move(R, 0, 0, () => F.ring(18, () => F.plate([[.256, -.016], [.270, -.012], [.270, .012], [.256, .016]], .452, .488, st2, { bevel: .004 })));
      }, s.at(0, .5));
      F.ring(5, () => {                                                                                    // the spoons
        F.sweep(F.spine([[.445, 0, .520, .026, .022], [.53, 0, .518, .017, .020], [.66, 0, .505, .013, .018], [.755, 0, .492, .020, .018]], 10), ridge(st, Mat.steel('metal', { rough: .06, tint: .2 }), st2)); F.move(.862, 0, 0, () => F.scale(1.52, 1, 1, () => F.lathe([[.060, .455, st2], [.074, .485, st], [.074, .498, st], [.067, .504, st], [.058, .494, st], [.034, .478, st], [0, .472, st]], 28))); F.lathe([[.030, .505, gold], [.030, .532, gold], [.020, .540, gold], [0, .540, gold]], 12, [.470, 0, 0]);
      }, s.at(1, .5));
      for (let k = 0; k < 5; k++) {
        F.begin('cup' + k, 'cup', { at: s.at(k * 2, .5), px: R, pz: .485, k }); F.move(0, 0, .480, () => K.custard(F, R, { cus, lo, car, lip, ruby, gold }));
      }
      F.begin('body'); F.lathe([[.475, .455, car], [.475, .540, car], [.452, .566, lip], [.42, .572, car], [.36, .574, car]], 60); F.torus(.462, .009, .553, gold, 60, 6);
      hub(F, { z: .595, r: .285, collar: Mat.steel('metal', { rough: .13 }), chip: Mat.plastic('dark', { coat: 1, rough: .12 }), rim: Mat.steel('b', { rough: .16, tint: .1 }), notch: 10 });
    },
    pose(p, q, t, f, st) { if (p.anim !== 'cup') return; const w = clamp(t.trA || 0, 0, 1), full = busy(t, 'gulp') && t.mvA ? 1 : 0, j = .030 * sin(st * 7 + p.k * 1.3) + w * .30 * sin(st * 34 + p.k * .8); q.sz = clamp(1 - .34 * w + j + .20 * full, .45, 1.6); q.s = clamp(1 + .10 * w - j * .35 + full * (.12 + .05 * sin(st * 15 + p.k)), .7, 1.4); },
    paint(P, c) {
      const E = crest(c, .232), cup = g => { g.moveTo(-.44, -.18); g.lineTo(.44, -.18); g.quadraticCurveTo(.54, .30, .74, .66); g.quadraticCurveTo(0, .98, -.74, .66); g.quadraticCurveTo(-.54, .30, -.44, -.18); g.closePath(); }, top = g => { g.moveTo(-.46, -.16); g.quadraticCurveTo(-.40, -.40, 0, -.42); g.quadraticCurveTo(.40, -.40, .46, -.16); g.quadraticCurveTo(.56, .16, .42, .20); g.quadraticCurveTo(.32, .20, .29, -.02); g.quadraticCurveTo(.16, .02, .13, .24); g.quadraticCurveTo(.04, .46, -.06, .24); g.quadraticCurveTo(-.10, .0, -.27, 0); g.quadraticCurveTo(-.30, .30, -.43, .28); g.quadraticCurveTo(-.56, .16, -.46, -.16); g.closePath(); };
      P.emblem(E(cup), '#ffd873', .45); for (const x of [-.36, 0, .36]) P.groove(E(g => { g.moveTo(x * .9, .10); g.lineTo(x * 1.45, .78); }), .010, .45); P.emblem(E(top), '#c9660c', .7); P.emblem(E(disc(.19, 0, -.62)), '#ff2b42', .8); P.glow(E(disc(.15, 0, -.62)), 0, .6); P.line(E(g => { g.moveTo(.02, -.78); g.quadraticCurveTo(.08, -.96, .30, -.98); }), .013, '#ffe9b4');
    }
  };

  /* 鼓氣河豚 — four blowfish chase each other round the ring: spotted lacquer, steel beaks, fan fins; angry, they swell and bristle */
  D.puffer = {
    half: 1.45, colours: c => ({ a: '#7fe9ff', b: mixc(c.primary, '#0a2350', .80), dark: '#0b1626' }),
    build(F, c) {
      const s = shape('puffer'), back = Mat.paint('primary', { rough: .22 }), side = Mat.paint('primary', { tint: -.24, decal: 0 }), belly = Mat.plastic('white', { coat: 1, rough: .2, decal: 0 }), fin = Mat.paint('accent', { decal: 0, rough: .24 }), fin2 = Mat.paint('accent', { decal: 0, rough: .24, tint: -.35 }), fin3 = Mat.plastic('accent', { decal: 0, coat: 1, rough: .3, glow: .16, tint: .10 }), st = Mat.steel('metal', { rough: .10, decal: 0 }), spine = Mat.plastic('white', { coat: 1, rough: .16, decal: 0 }), sea = Mat.glass('secondary', { glow: .18 }), hole = Mat.matte('dark', { decal: 0 });
      core(F, c, { fin: Mat.paint('accent') }); blade(F, s, { inner: .42, z1: .470, m: Mat.brushed('metal', { tint: -.42, decal: 0 }), edge: Mat.steel('metal', { rough: .13, decal: 0 }), chamfer: .055 });
      const Q = TAU / 4, A0 = s.at(0, 1.62), P = (r, u) => pol(r, u * Q);
      // the bow wave each of them rides on
      F.ring(4, () => F.sweep(F.spine([[...P(.46, -.30), .49, .035, .03], [...P(.62, -.24), .495, .062, .055], [...P(.78, -.10), .495, .062, .062], [...P(.90, .06), .490, .040, .048], [...P(.955, .20), .480, .004, .008]], 14), ridge(sea, Mat.glass('a', { glow: .34 }), sea)), A0 - .52 * Q);
      const N = [[.560, -.215, .500, .012, .014], [.605, -.165, .505, .052, .046], [.660, -.095, .505, .138, .112], [.700, -.010, .500, .186, .150], [.728, .075, .497, .180, .148], [.758, .155, .492, .130, .112], [.780, .210, .487, .070, .068]], SP = [[.560, -.030, .555, 2.75, .13], [.548, .050, .555, 2.60, .13], [.590, .135, .550, 2.35, .12], [.835, -.080, .550, -.70, .12], [.880, .000, .550, -.35, .13], [.888, .080, .550, -.05, .13], [.625, -.055, .612, 3.0, .11], [.622, .045, .620, 2.75, .11], [.790, -.045, .612, -.55, .11], [.812, .040, .616, -.20, .11], [.700, -.095, .618, -2.2, .10], [.735, .125, .625, 1.35, .10], [.655, .115, .600, 2.3, .10], [.815, .125, .595, .30, .10]];
      for (let k = 0; k < 4; k++) {
        const o = { at: A0 + k * Q, px: .70, pz: .50, k }; F.begin('fish' + k, 'fish', o);
        F.sweep(F.spine(N.map(([r, u, z, w, h]) => [...P(r, u), z, w, h]), 24), [[-1, 0, belly], [-.95, .30, belly], [-.86, .52, side], [-.62, .78, back], [-.30, .95, back], [0, 1, back], [.30, .95, back], [.62, .78, back], [.86, .52, side], [.95, .30, belly], [1, 0, belly], [.5, -.35, belly], [-.5, -.35, belly]], { crease: 70 });
        F.sweep(F.spine([[...P(.770, .186), .492, .066, .056], [...P(.800, .245), .489, .055, .046], [...P(.826, .300), .484, .010, .012]], 7), ridge(st)); if (F.k === 1) F.sweep(F.spine([[...P(.762, .170), .500, .082, .064], [...P(.772, .190), .500, .078, .060]], 3), round6(side));                    // the beak and its lip
        for (const e of [1, -1]) {                                                                          // lit eyes under a frowning ridge
          const [x, y] = P(.742 + e * .094, .128); F.lathe([[.034, .545, st], [.034, .583, st], [.026, .592, st], [.023, .584, hole], [0, .584, hole]], 14, [x, y, 0]); F.dome(x, y, .583, .0195, .013, Mat.glow('a', 1), 10, 3);
          F.sweep(F.spine([[...P(.742 + e * .142, .095), .572, .010, .014], [...P(.742 + e * .100, .112), .606, .020, .022], [...P(.742 + e * .055, .162), .598, .006, .010]], 7), round6(side));
        }
        const fanAt = (x, y, z, a, L, w, n) => F.move(x, y, z, () => F.rot(a, () => { F.plate([[0, -w * .22], [L * .62, -w * .86], [L * .94, -w], [L * .84, -w * .52], [L, -w * .10], [L * .88, w * .28], [L * .98, w * .72], [L * .80, w * .92], [L * .46, w * .74], [0, w * .22]], -.012, .022, fin, { bevel: .010, edge: fin2, floor: true }); for (let i = F.k < 1 ? n : 0; i < n; i++) { const q = i / (n - 1) * 1.5 - .75; F.sweep(F.spine([[L * .12, q * w * .16, .024, .006, .012], [L * .86, q * w, .022, .004, .007]], 4), ridge(fin2)); } }));
        fanAt(...P(.585, -.195), .515, -.195 * Q - 2.25, .180, .130, 4); fanAt(...P(.565, .030), .520, .030 * Q + PI - .55, .150, .095, 3); fanAt(...P(.860, -.030), .520, -.030 * Q - .62, .150, .095, 3);
        F.sweep(F.spine([[...P(.632, -.140), .580, .012, .010], [...P(.668, -.085), .622, .020, .058], [...P(.692, -.030), .642, .020, .064], [...P(.712, .020), .648, .010, .020]], 8), [[-1, 0, fin3], [-.45, 1, fin3], [.45, 1, fin3], [1, 0, fin3]]);                                                  // the fin on its back
        for (const [i, [r, u, z, a, l]] of SP.entries()) if (F.k === 1 || i % 2) cone(F, ...P(r, u), z, u * Q + a, l * .48, .0175, spine, .55, F.k < 1 ? 3 : 5);
        F.begin('spines' + k, 'spines', o); for (const [r, u, z, a, l] of SP) cone(F, ...P(r, u), z, u * Q + a, l * 1.18, .023, spine, .55, F.k < 1 ? 4 : 6);
      }
      F.begin('body'); F.lathe([[.475, .47, Mat.paint('secondary')], [.475, .545, Mat.paint('secondary')], [.448, .570, Mat.paint('secondary')], [.36, .578, Mat.paint('secondary')]], 52);
      hub(F, { z: .595, chip: Mat.paint('secondary', { tint: -.45 }), rim: Mat.steel('primary', { rough: .18 }), notch: 12 });
    },
    pose(p, q, t, f, st) {
      if (p.anim !== 'fish' && p.anim !== 'spines') return; const n = clamp(t.trB ?? (t.trN || 0), 0, 4), puff = 1 + .058 * n + .010 * sin(st * 5 + p.k * 1.6) * (1 + n);
      q.s = p.anim === 'spines' ? puff * lerp(.78, 1, clamp(n / 2.4, 0, 1)) : puff; if (p.anim === 'spines') only(q, n > .25); q.out = .008 * n; q.rot = p.at + (busy(t, 'raspberry') && t.mvPh === 2 ? .10 * sin(st * 26 + p.k * 1.7) : .022 * sin(st * 4 + p.k * 1.7));
    },
    paint(P, c) {                                                                                          // the four fish are one model turned four times, so their paint is laid on once
      const Q = TAU / 4, ink = mixc(c.primary, '#0a2350', .86), rnd = seeded(11), p = (r, u) => pol(r, u * Q);
      for (const [r, u, k] of [[.655, -.045, .040], [.745, -.040, .034], [.700, .062, .040], [.775, .045, .028], [.632, .045, .030], [.625, -.115, .024], [.700, -.110, .026], [.820, .000, .020], [.590, -.010, .020], [.650, .110, .020], [.765, .110, .016], [.690, .125, .020], [.585, .070, .016], [.735, -.095, .016]]) { const d = on(k, star(7, .80, 1, rnd() * 3), ...p(r, u)); P.fill(d, ink, .96); P.groove(d, 0, .15); }
      const E = crest(c, .235); P.emblem(E(star(14, .70, 1.0)), mixc(c.primary, '#ffffff', .10), .55); P.emblem(E(disc(.60)), c.primary, .35); P.fill(E(g => { g.moveTo(-.56, .18); g.quadraticCurveTo(0, .34, .56, .18); g.quadraticCurveTo(.42, .60, 0, .60); g.quadraticCurveTo(-.42, .60, -.56, .18); g.closePath(); }), '#ffffff', .95);
      for (const x of [-1, 1]) { P.fill(E(polyPath([[x * .10, -.02], [x * .52, -.28], [x * .48, .06], [x * .24, .12]])), '#0b1626'); P.glow(E(disc(.080, x * .33, -.04)), 0, 1); P.fill(E(disc(.080, x * .33, -.04)), '#7fe9ff'); } P.fill(E(polyPath([[-.13, .30], [.13, .30], [.07, .46], [-.07, .46]])), '#0b1626'); for (const [x, y, r] of [[0, -.36, .085], [-.24, -.40, .05], [.25, -.42, .05], [0, -.14, .045]]) P.fill(E(disc(r, x, y)), ink);
    }
  };

  /* 墨染章魚 — eight armoured arms with ivory suckers and lit rings, vials of ink between them; they never keep still */
  D.octopus = {
    half: 1.45, colours: c => ({ a: mixc(c.primary, '#ffffff', .30), b: mixc(c.primary, '#1d0626', .58), dark: '#0c0a18' }),
    build(F, c) {
      const s = shape('octopus'), skin = Mat.paint('primary', { rough: .22 }), hi = Mat.paint('primary', { rough: .18, tint: .08 }), deep = Mat.paint('b', { rough: .26 }), pale = Mat.paint('a', { rough: .30, decal: 0 }), ivory = Mat.plastic('accent', { coat: 1, rough: .2, decal: 0 }), gold = Mat.steel('accent', { rough: .18, decal: 0 }), st = Mat.steel('metal', { rough: .10, decal: 0 }), ink = Mat.glass('dark', { glow: .06, tint: -.4 });
      core(F, c, { fin: Mat.paint('primary') }); blade(F, s, { inner: .42, z0: .335, z1: .440, m: Mat.brushed('secondary', { tint: -.24, decal: 0 }), edge: Mat.steel('metal', { rough: .12, decal: 0 }), chamfer: .055, drop: .04, fit: [[.80, .20, 'b', .8]] });
      for (let k = 0; k < 8; k++) {
        const P = (r, u) => pol(r, s.at(0, u) - s.at(0, .42)); F.begin('arm' + k, 'arm', { at: s.at(k, .42), px: .36, pz: .50, k });
        F.sweep(F.spine([[...P(.34, .10), .50, .105, .100], [...P(.50, .24), .50, .100, .108], [...P(.65, .40), .49, .086, .098], [...P(.79, .56), .475, .068, .080], [...P(.90, .70), .462, .049, .060], [...P(.955, .84), .458, .034, .044], [...P(.935, .96), .462, .024, .032], [...P(.880, .985), .466, .016, .022]], 26), [[-1, 0, deep], [-.84, .56, skin], [-.34, .92, hi], [.02, 1, hi], [.36, .76, deep], [.44, .56, pale], [.98, .22, pale], [1, 0, deep], [0, -.35, deep]], { crease: 30 });
        for (const [r, u, z, q] of [[.505, .360, .552, .033], [.620, .490, .541, .031], [.727, .618, .520, .028], [.822, .735, .499, .023], [.888, .842, .488, .018]]) { const [x, y] = P(r, u); F.lathe([[q, z - .02, ivory], [q, z + .010, ivory], [q * .82, z + .019, ivory], [q * .60, z + .008, deep], [0, z + .003, deep]], 12, [x, y, 0]); }
        F.sweep(F.spine([[...P(.895, .985), .468, .020, .026], [...P(.850, .955), .480, .014, .018], [...P(.825, .895), .492, .002, .003]], 6), round6(st));                                   // the hook at its end
      }
      F.begin('body'); F.ring(8, () => { const [x, y] = pol(.600, s.at(0, .02)); F.lathe([[.056, .42, st], [.056, .472, st], [.045, .486, st]], 14, [x, y, 0]); F.ball(x, y, .502, .044, ink, 14, 9); F.lathe([[.018, .535, gold], [.018, .552, gold], [0, .556, gold]], 9, [x, y, 0]); });
      F.lathe([[.480, .49, deep], [.492, .560, skin], [.470, .606, hi], [.430, .624, skin], [.36, .628, deep]], 56); F.ring(16, (q, i) => F.lathe([[i % 2 ? .012 : .021, .600, ivory], [i % 2 ? .012 : .021, .622, ivory], [i % 2 ? .008 : .014, .628, ivory], [0, .622, i % 2 ? ivory : deep]], 10, [.440, 0, 0]), s.at(0, .1));
      hub(F, { z: .640, r: .275, collar: Mat.steel('metal', { rough: .18, tint: -.2 }), chip: Mat.plastic('dark', { coat: 1, rough: .12 }), rim: gold });
    },
    pose(p, q, t, f, st) { if (p.anim !== 'arm') return; const w = busy(t, 'slams') ? 2.4 : 1, a = sin(st * 4.0 * w + p.k * 1.9); q.rot = p.at + .055 * a; q.pitch = -.030 - .040 * sin(st * 4.0 * w + p.k * 1.9 + 1.2); if (busy(t, 'slams') && t.mvA) q.s = .90; },
    paint(P, c) {                                                                                          // one arm's paint serves all eight
      const s = shape('octopus'); for (const [r, u, k] of [[.545, .205, .033], [.665, .345, .030], [.775, .485, .026], [.865, .620, .019], [.925, .760, .013]]) { const m = pol(r, s.at(0, u) - s.at(0, .42)), d = disc(k, ...m); P.fill(d, mixc(c.primary, '#12031c', .82), .95); P.line(d, .012, '#59f0ff'); P.glow(d, .012, .85); P.fill(disc(k * .36, ...m), '#59f0ff'); P.glow(disc(k * .36, ...m), 0, .8); }
      const E = crest(c, .235), css = '#ff8fcb', arm = (d, w) => { P.line(E(d), w * .235, css); P.emboss(E(d), w * .22, .5); };
      for (const x of [-1, 1]) { arm(g => { g.moveTo(x * .30, .02); g.bezierCurveTo(x * .62, .10, x * .98, -.06, x * .92, -.34); g.quadraticCurveTo(x * .84, -.52, x * .70, -.38); }, .15); arm(g => { g.moveTo(x * .28, .14); g.bezierCurveTo(x * .60, .34, x * .98, .22, x * .96, .46); g.quadraticCurveTo(x * .90, .66, x * .72, .56); }, .15); arm(g => { g.moveTo(x * .16, .18); g.bezierCurveTo(x * .30, .62, x * .58, .62, x * .54, .84); g.quadraticCurveTo(x * .44, .98, x * .34, .84); }, .14); }
      P.emblem(E(g => { g.moveTo(-.34, .16); g.bezierCurveTo(-.30, -.06, -.52, -.20, -.50, -.50); g.bezierCurveTo(-.46, -1.02, .46, -1.02, .50, -.50); g.bezierCurveTo(.52, -.20, .30, -.06, .34, .16); g.quadraticCurveTo(0, .34, -.34, .16); g.closePath(); }), css, .6);
      for (const x of [-1, 1]) { const e = E(polyPath([[x * .08, -.12], [x * .38, -.32], [x * .34, -.06], [x * .14, -.01]])); P.fill(e, '#12031c'); const o = E(disc(.065, x * .25, -.13)); P.fill(o, '#59f0ff'); P.glow(o, 0, 1); }
    }
  };

  /* 搗月玉兔 — five white hares leap after each other over the moon, ears laid back, on scrolls of cloud; a gilded pestle between every two */
  D.rabbit = {
    half: 1.45, colours: c => ({ a: '#ff4d72', b: mixc(c.secondary, '#1b2a86', .74), dark: '#141a3a' }),
    build(F, c) {
      const s = shape('rabbit'), jade = Mat.paint('white', { metal: .22, rough: .20 }), far = Mat.paint('white', { metal: .22, rough: .26, tint: -.24 }), gold = Mat.steel('accent', { rough: .16 }), leafg = Mat.paint('accent', { rough: .18 }), blue = Mat.paint('b', { rough: .24 }), blue2 = Mat.paint('secondary', { rough: .22 }), rose = Mat.paint('a', { rough: .3, tint: .18 });
      core(F, c, { fin: Mat.steel('accent', { rough: .3 }) }); blade(F, s, { inner: .42, z1: .465, m: Mat.brushed('metal', { tint: -.34 }), chamfer: .060, fit: [[.90, .14, 'b'], [.02, .14, 'b', .8]] });
      const M = .43, H = (x, y) => pol(.555 + y, s.at(0, M) + x / .69), go = (l, n) => F.spine(l.map(([x, y, z, w, h]) => [...H(x, y), z, w, h]), n);      // hares are drawn from the side: x ahead, y away from the moon they run on
      F.ring(5, () => {
        for (const [x, y, r, i] of [[-.235, .185, .092, 0], [-.105, .250, .112, 1], [.045, .235, .100, 2], [.170, .270, .082, 3], [.275, .175, .078, 4], [.330, .080, .060, 5]]) { const [u, v] = H(x, y), z = .496 + (i % 3) * .005; F.lathe([[r, .45, blue], [r, z - .008, leafg], [r - .012, z, leafg], [r - .017, z - .004, blue], [0, z - .004, blue]], 26, [u, v, 0]); }                       // the cloud: gilded discs
        F.sweep(go([[-.130, .020, .512, .036, .044], [-.215, -.022, .505, .026, .032], [-.300, -.058, .496, .016, .020], [-.335, -.062, .490, .003, .005]], 10), ridge(far)); F.sweep(go([[.105, .055, .512, .028, .036], [.190, .010, .504, .019, .026], [.262, -.040, .496, .013, .016], [.290, -.052, .490, .003, .005]], 9), ridge(far));                        // the legs on the far side
        F.sweep(go([[-.225, .070, .520, .030, .040], [-.170, .105, .526, .074, .090], [-.060, .140, .530, .072, .092], [.050, .130, .530, .060, .080], [.130, .120, .528, .060, .080], [.180, .150, .526, .046, .070], [.205, .172, .524, .030, .055]], 22), [[-1, 0, far], [-.80, .56, jade], [-.30, .94, jade], [.1, 1, jade], [.62, .72, jade], [1, 0, far], [.5, -.3, far], [-.5, -.3, far]], { crease: 60 });
        { const [u, v] = H(-.158, .082); F.move(u, v, .548, () => F.rot(s.at(0, M) + PI / 2 - .158 / .69 + .35, () => F.scale(1.16, .92, .80, () => F.ball(0, 0, 0, .088, jade, 20, 11)))); }                                                                                // haunch
        F.sweep(go([[-.150, .052, .560, .052, .044], [-.235, .038, .540, .034, .038], [-.300, -.002, .520, .024, .028], [-.372, -.022, .505, .018, .020], [-.402, -.018, .496, .003, .005]], 14), ridge(jade, jade, far)); F.sweep(go([[.122, .090, .548, .036, .044], [.215, .066, .530, .024, .030], [.300, .028, .512, .016, .020], [.335, .016, .502, .003, .005]], 11), ridge(jade, jade, far));       // near legs, stretched
        { const [u, v] = H(.232, .202), a = s.at(0, M) + PI / 2 + .232 / .69; F.move(u, v, .555, () => F.rot(a - .22, () => { F.scale(1.22, .86, .72, () => F.ball(0, 0, 0, .064, jade, 20, 11)); F.scale(1.25, .82, .70, () => F.ball(.052, -.004, -.006, .040, jade, 14, 9)); F.ball(.106, .004, .006, .011, rose, 8, 6); F.lathe([[.0215, .030, leafg], [.0215, .050, leafg], [.0155, .055, leafg]], 12, [.018, .010, 0]); F.dome(.018, .010, .049, .0155, .011, Mat.glow('a', 1), 10, 3); })); }                            // head, muzzle, nose, eye
        for (const [x1, y1, m, w, z] of [[.000, .300, .030, .031, .560], [-.030, .240, .012, .033, .585]]) { const e = [[.200, .235], [lerp(.200, x1, .34), lerp(.235, y1, .34) + m], [lerp(.200, x1, .70), lerp(.235, y1, .70) + m], [x1, y1]]; F.sweep(go(e.map(([x, y], i) => [x, y, z + [0, .012, .016, .008][i], [.017, w, w * .86, .003][i], [.024, .028, .026, .006][i]]), 12), [[-1, 0, jade], [-.70, .85, jade], [-.34, .62, rose], [.34, .62, rose], [.70, .85, jade], [1, 0, far], [0, -.4, far]], { crease: 30 }); }           // ears with a rosy lining
        { const [u, v] = H(-.258, .118); F.ball(u, v, .548, .034, jade, 14, 9); }
      });
      for (let k = 0; k < 5; k++) { F.begin('pestle' + k, 'pestle', { at: s.at(k, 1.0), px: .50, pz: .50, k }); F.move(0, 0, .530, () => turned(F, [[.0005, .488, gold], [.026, .492, gold], [.026, .508, gold], [.020, .514, blue2], [.020, .640, blue2], [.030, .648, leafg], [.030, .668, leafg], [.046, .682, blue], [.052, .720, blue], [.052, .790, blue], [.055, .794, leafg], [.055, .816, leafg], [.044, .824, leafg], [.0005, .832, leafg]], 16)); }
      F.begin('body'); F.lathe([[.480, .46, blue], [.480, .540, blue], [.464, .558, leafg], [.448, .558, leafg], [.438, .548, blue], [.36, .558, blue]], 60); F.ring(F.k < 1 ? 5 : 15, (q, i) => F.dome(.407, 0, .553, F.k === 1 && i % 3 ? .009 : .018, F.k === 1 && i % 3 ? .007 : .013, F.k === 1 && i % 3 ? leafg : Mat.paint('primary', { rough: .2 }), 10, 3));
      hub(F, { z: .590, r: .295, w: .070, collar: gold, chip: Mat.plastic('primary', { coat: 1, rough: .26, glow: .10 }), rim: gold, dome: .045 });
    },
    pose(p, q, t, f, st) { if (p.anim !== 'pestle') return; const w = max(0, sin(st * (busy(t, 'mochi') ? 17 : 5.2) + p.k * TAU / 5 * 2)); q.pitch = -.12 * w; q.out = .018 * w; },
    paint(P, c) {
      const s = shape('rabbit'), H = (x, y) => pol(.555 + y, s.at(0, .43) + x / .69); P.ring(5, () => { for (const [x, y, r, w] of [[-.235, .185, .058, 1], [.170, .270, .052, -1], [.275, .175, .048, 1], [.330, .080, .036, -1], [.045, .235, .060, -1], [-.105, .250, .068, 1]]) { const [u, v] = H(x, y), d = g => { for (let i = 0; i <= 30; i++) { const q = i / 30, a = w * q * 8.6 + 1, e = r * (1 - q * .86); g[i ? 'lineTo' : 'moveTo'](u + cos(a) * e, v + sin(a) * e); } }; P.line(d, .008, mixc(c.accent, '#ffffff', .25)); P.emboss(d, .007, .5); } });
      const E = crest(c, .245), navy = mixc(c.secondary, '#101a5c', .90); for (const [x, y, r] of [[-.66, -.30, .14], [-.72, .24, .09], [.68, -.44, .10], [.74, .30, .13], [-.30, .86, .07], [.10, -.92, .06]]) { P.fill(E(disc(r, x, y)), mixc(c.primary, '#a8751f', .50), .8); P.groove(E(disc(r, x, y)), .010, .35); }
      for (const x of [-1, 1]) P.emblem(E(g => { g.moveTo(x * .06, -.12); g.quadraticCurveTo(x * .02, -.72, x * .30, -.94); g.quadraticCurveTo(x * .52, -.62, x * .34, -.06); g.closePath(); }), navy, .55); P.emblem(E(g => { g.moveTo(0, -.22); g.bezierCurveTo(.44, -.22, .58, .16, .40, .44); g.quadraticCurveTo(.20, .72, 0, .72); g.quadraticCurveTo(-.20, .72, -.40, .44); g.bezierCurveTo(-.58, .16, -.44, -.22, 0, -.22); g.closePath(); }), navy, .6);
      for (const x of [-1, 1]) { P.fill(E(g => { g.moveTo(x * .15, -.24); g.quadraticCurveTo(x * .14, -.60, x * .29, -.76); g.quadraticCurveTo(x * .40, -.54, x * .27, -.20); g.closePath(); }), '#ff9db0', .95); const e = E(polyPath([[x * .09, .20], [x * .38, .04], [x * .33, .26], [x * .16, .30]])); P.fill(e, '#ff5b7a'); P.glow(e, 0, 1); } P.fill(E(polyPath([[-.07, .48], [.07, .48], [0, .56]])), '#ffe9c4');
    }
  };

  /* 蒸汽特快 — a pressure engine: brass cylinders fire round the boiler while a green locomotive runs its rails on the rim */
  D.train = {
    colours: () => ({ a: '#ffc861', b: '#8a4a24', dark: '#12161b' }),
    build(F, c) {
      const s = shape('train'), green = Mat.paint('primary', { decal: 0, rough: .24 }), green2 = Mat.paint('primary', { decal: 0, rough: .28, tint: -.28 }), black = Mat.gunmetal('dark', { rough: .28, decal: 0, tint: .10 }), brass = Mat.steel('accent', { rough: .16, decal: 0 }), copper = Mat.steel('b', { rough: .20, decal: 0, tint: .16 }), st = Mat.steel('metal', { rough: .10, decal: 0 }), lamp = Mat.glow('a', 1, { decal: 0 }), pane = Mat.glow('a', .60, { coat: 1, decal: 0 }), hole = Mat.matte('dark', { tint: -.6, decal: 0 }), brassp = Mat.paint('accent', { rough: .18, decal: 0 }), plateM = Mat.gunmetal('dark', { tint: .16, rough: .32 }), dial = Mat.plastic('white', { coat: 1, rough: .2 });
      core(F, c, { fin: Mat.paint('primary') }); blade(F, s, { inner: .56, z0: .335, z1: .455, m: Mat.brushed('dark', { tint: .30 }), edge: Mat.steel('metal', { rough: .15 }), chamfer: .045, per: 12, fit: [[.51, .10, 'b', .85]] });
      // the way: iron sleepers, two bright rails
      F.lathe([[.905, .44, black], [.898, .462, black], [.60, .462, black], [.585, .45, black]], 80); F.ring(30, () => { F.plate([[.615, -.026], [.885, -.030], [.885, .030], [.615, .026]], .455, .482, Mat.gunmetal('dark', { tint: .32, rough: .4, decal: 0 }), { bevel: .008 }); if (F.k === 1) for (const r of [.655, .845]) F.dome(r + .032, 0, .480, .009, .007, brass, 6, 2); }); for (const r of [.655, .845]) F.lathe([[r - .016, .47, st], [r - .011, .508, st], [r + .011, .508, st], [r + .016, .47, st]], 90);
      // one vehicle: +x outwards, +y ahead
      const car = (a, fn) => F.rot(a, () => F.move(.75, 0, .505, fn)), along = (y, z, prof, seg = 16) => F.move(0, y, z, () => F.roll(-PI / 2, () => F.lathe(prof, seg)));
      const wheels = (ys, r) => { for (const y of ys) for (const x of [-1, 1]) F.move(x * .096, y, r + .002, () => F.pitch(x * PI / 2, () => { F.lathe(F.k < 1 ? [[r, -.012, black], [r, .012, st], [0, .016, brass]] : [[r, -.012, black], [r, .012, st], [r * .80, .015, brass], [r * .72, .006, black], [r * .30, .008, black], [r * .26, .020, brass], [0, .020, brass]], 14); })); };
      F.begin('loco', 'loco');
      car(0, () => {
        F.plate([[-.098, -.205], [.098, -.205], [.098, .185], [-.098, .185]], .040, .080, black, { bevel: .010 }); wheels([.105, .010, -.085], .050);
        along(0, .150, [[0, -.05, green], [.092, -.05, green], [.092, .000, green], [.097, .002, brass], [.097, .018, brass], [.092, .020, green], [.092, .095, green], [.097, .097, brass], [.097, .113, brass], [.092, .115, green], [.092, .165, black], [.084, .182, black], [.052, .190, black], [.048, .200, brass], [.030, .206, lamp], [0, .208, lamp]], 22);
        F.lathe([[.040, .215, black], [.034, .270, black], [.046, .292, brass], [.040, .302, brass], [.028, .298, hole], [0, .280, hole]], 16, [0, .125, 0]); F.lathe([[.034, .228, brass], [.036, .256, brass], [.022, .274, brass], [0, .278, brass]], 14, [0, .045, 0]);
        F.plate([[-.105, -.198], [.105, -.198], [.105, -.050], [-.105, -.050]], .075, .235, green2, { bevel: .014 }); F.plate([[-.122, -.222], [.122, -.222], [.122, -.032], [-.122, -.032]], .235, x => .276 - x * x * 1.5, green, { bevel: .014, edge: brassp }); for (const x of [-1, 1]) F.plate([[x * .098, -.165], [x * .109, -.165], [x * .109, -.080], [x * .098, -.080]], .150, .215, pane, { bevel: .002 });
        F.plate([[-.102, .180], [.102, .180], [.056, .262], [0, .288], [-.056, .262]], .006, (x, y) => .080 - (y - .18) * .45, st, { bevel: .010, edge: brassp }); if (F.k === 1) for (const x of [-.045, 0, .045]) F.sweep(F.spine([[x * 1.5, .185, .082, .006, .008], [x * .5, .268, .046, .005, .006]], 3), ridge(black));
        for (const x of [-1, 1]) F.sweep(F.spine([[x * .118, .105, .062, .008, .012], [x * .118, -.085, .062, .008, .012]], 2), slab(st));
      });
      for (const [a, long] of [[-.435, .105], [-.830, .150], [-1.285, .150]]) car(a, () => {
        if (long > .12) return K.carriage(F, long, { body: green2, roof: green, brass: brassp, black, pane, wheels });
        const w = .100; F.plate([[-w, -long], [w, -long], [w, long], [-w, long]], .045, .165, black, { bevel: .012, edge: brassp }); wheels([long * .62, -long * .62], .040); F.plate([[-w * .78, -long * .80], [w * .78, -long * .80], [w * .78, long * .80], [-w * .78, long * .80]], .15, (x, y) => .190 + .018 * sin(x * 44 + y * 37), hole, { bevel: .018 });      // the tender, full of coal
      });
      for (const a of [-.285, -.612, -1.058]) car(a, () => F.plate([[-.014, -.045], [.014, -.045], [.014, .045], [-.014, .045]], .060, .082, st, { bevel: .005 }));
      F.begin('body');
      // the boiler deck: five gauges, five lamps that light one after the other as the pressure climbs, a copper pipe round them all
      F.lathe([[.585, .44, green2], [.578, .500, green2], [.560, .512, brassp], [.545, .512, brassp], [.535, .500, plateM], [.36, .515, plateM]], 60); F.torus(.553, .014, .528, copper, 72, 8);
      F.ring(5, () => { F.lathe([[.074, .49, brassp], [.074, .545, brassp], [.066, .558, brassp], [.058, .558, brassp], [.054, .546, dial], [0, .546, dial]], 26, [.462, 0, 0]); F.bolt(.462, 0, .546, .010, black, black); F.sweep(F.spine([[.535, 0, .515, .018, .018], [.560, 0, .522, .018, .018]], 2), round6(copper)); }, s.at(0, .5));
      const seatAt = s.at(1, .5); F.ring(5, () => { F.lathe([[.046, .49, black], [.046, .530, black], [.036, .542, brassp], [.030, .536, hole], [0, .536, hole]], 16, [.462, 0, 0]); if (F.k === 1) for (const k of [-1, 1]) { const [x, y] = pol(.462, k * .165); F.lathe([[.018, .50, brassp], [.018, .535, brassp], [.026, .540, brassp], [.026, .552, brassp], [0, .556, brassp]], 8, [x, y, 0]); } }, seatAt);
      for (let k = 0; k < 5; k++) { F.begin('press' + k, 'press', { k }); F.rot(seatAt + k * TAU / 5, () => F.dome(.462, 0, .534, .031, .026, lamp, 12, 4)); } F.begin('body');
      hub(F, { z: .600, r: .275, w: .085, collar: Mat.steel('accent', { rough: .18 }), chip: Mat.paint('primary', { tint: -.45 }), rim: Mat.steel('accent', { rough: .16 }), notch: 10 });
    },
    pose(p, q, t, f, st) { if (p.anim === 'press') only(q, t.index === undefined ? (st * .9) % 6 > p.k : (t.trA || 0) * 5.01 > p.k + .5 || busy(t, 'express', 'toot')); if (p.anim === 'loco') { q.own = (t.trC ? t.trC : st * 1.6) + 1; if (t.index === undefined) q.own = st * 1.2 - .02; } },
    paint(P, c) {
      const G = mixc(c.accent, '#ffffff', .12), k = .228; P.ring(6, () => { P.line([[.050, 0], [.125, 0]], .016, G); P.emboss([[.050, 0], [.125, 0]], .014, .5); }); P.emblem(disc(.044), G, .6); P.line(disc(.130), .022, G); P.emboss(disc(.130), .020, .6); P.line(disc(.158), .008, G);
      const s = shape('train'); P.ring(5, i => { const x = .462; for (let k = 0; k <= 8; k++) { const a = -2.3 + k * .575, q = r => [x + cos(a) * r, sin(a) * r]; P.line([q(.040), q(.049)], .004, k > 6 ? '#d02a1e' : '#1a1d22'); } const a = -1.1 + i * .55; P.line([[x - cos(a) * .012, -sin(a) * .012], [x + cos(a) * .042, sin(a) * .042]], .006, '#d02a1e'); }, s.at(0, .5));
      for (const x of [-1, 1]) for (let i = 0; i < 3; i++) { const d = on(k, g => { const y = -.34 + i * .30, x0 = .68, x1 = 1.04 - i * .09; g.moveTo(x * x0, y - .06); g.quadraticCurveTo(x * (x0 + x1) / 2, y - .22, x * x1, y - .20); g.quadraticCurveTo(x * (x0 + x1) / 2, y + .02, x * x0, y + .12); g.closePath(); }); P.emblem(d, G, .55); }
    }
  };

  /* 醒獅獻瑞 — three lacquered lion masks bite outwards, gilded brows over burning eyes, their manes streaming back in scales */
  D.lion = {
    half: 1.45, colours: () => ({ a: '#17a56a', b: '#6d0a12', dark: '#1a0a0b' }),
    build(F, c) {
      const s = shape('lion'), red = Mat.paint('primary', { rough: .20 }), red2 = Mat.paint('primary', { rough: .24, tint: -.30 }), gold = Mat.steel('secondary', { rough: .16 }), goldp = Mat.paint('secondary', { rough: .18, tint: -.06 }), jade = Mat.paint('a', { rough: .20 }), ivory = Mat.plastic('accent', { coat: 1, rough: .20, decal: 0 }), silk = Mat.paint('accent', { metal: .15, rough: .24 }), lamp = Mat.glow('secondary', 1), hole = Mat.matte('dark', { tint: -.5, decal: 0 });
      core(F, c, { fin: Mat.steel('secondary', { rough: .3 }) }); blade(F, s, { inner: .42, z1: .465, m: Mat.brushed('metal', { tint: -.46 }), edge: Mat.steel('metal', { rough: .13 }), chamfer: .055 });
      const A = s.at(0, .5), X = TAU / 3, P = (r, u) => pol(r, u * X);                                    // u: 0 = middle of a mask, .5 = between two
      F.ring(3, () => {
        // the cape behind each mask: three rows of scales, jade under red under gold
        for (const [m, e, L] of [[jade, goldp, [[.92, .335, .52, .230], [.95, .435, .55, .330], [.955, .535, .56, .435]]], [red, goldp, [[.80, .300, .48, .200], [.845, .400, .50, .305], [.855, .500, .51, .410]]], [goldp, silk, [[.685, .275, .42, .180], [.720, .370, .43, .280], [.735, .470, .44, .385]]]]) L.forEach(([r, u, r0, u0], i) => { const z = (m === jade ? .475 : m === red ? .505 : .535) + i * .008; F.plate(leaf(P(r0, u0 - .02), P(r, u), .078, -.10, F.k < 1 ? 5 : 9, .48), z, (x, y) => z + .040 - (hypot(x, y) - .45) * .05, m, { bevel: .013, edge: e }); });
        // the mane: tongues of white silk with golden edges, swept back on both sides
        for (const [r0, u0, r1, u1, w, b, z] of [[.60, -.125, .885, -.290, .048, .16, .505], [.56, -.115, .770, -.300, .046, .16, .530], [.52, -.100, .650, -.275, .040, .15, .550], [.70, .130, .955, .262, .046, -.14, .505], [.60, .125, .835, .275, .046, -.15, .530], [.53, .110, .680, .262, .040, -.15, .550]]) F.plate(leaf(P(r0, u0), P(r1, u1), w, b, F.k < 1 ? 5 : 10, .34), z, (x, y) => z + .040, silk, { bevel: .014, edge: goldp });
      }, A);
      F.ring(3, () => {
        // the mask
        F.plate([[.480, -.110], [.560, -.190], [.690, -.235], [.800, -.215], [.905, -.165], [.950, -.080], [.960, 0], [.950, .080], [.905, .165], [.800, .215], [.690, .235], [.560, .190], [.480, .110]], .47, (x, y) => .648 - pow(abs(y) / .235, 2) * .055 - pow(max(0, x - .72) / .24, 2) * .055 - pow(max(0, .62 - x) / .14, 2) * .020, red, { bevel: .030, edge: goldp });
        F.plate([[.545, -.030], [.640, -.050], [.730, 0], [.640, .050], [.545, .030], [.500, 0]], .60, .668, jade, { bevel: .012, edge: goldp }); F.lathe([[.030, .660, gold], [.030, .678, gold], [.023, .682, gold], [.020, .672, Mat.steel('white', { rough: .03, decal: 0 })], [0, .672, Mat.steel('white', { rough: .03, decal: 0 })]], 16, [.628, 0, 0]);
        both(F, () => {
          F.sweep(F.spine([[.778, .030, .640, .014, .022], [.728, .082, .656, .026, .038], [.690, .146, .646, .030, .040], [.622, .214, .610, .016, .024], [.575, .252, .590, .003, .006]], 12), ridge(goldp, Mat.paint('secondary', { rough: .14, tint: .22 }), Mat.paint('secondary', { tint: -.25 })));                                                                  // brow
          F.scale(1, 1, 1, () => { F.lathe([[.050, .585, goldp], [.050, .628, goldp], [.042, .638, goldp], [.038, .628, hole], [0, .628, hole]], 20, [.752, .116, 0]); F.dome(.756, .115, .626, .033, .018, lamp, 14, 4); F.plate([[.733, .110], [.790, .112], [.790, .119], [.733, .124]], .634, .6475, hole, { bevel: .002 }); F.plate([[.722, .058], [.760, .076], [.764, .120], [.752, .172], [.716, .176], [.700, .116]], .600, (x, y) => .668 - (x - .70) * .22, red, { bevel: .010, edge: red2 }); });
          F.sweep(F.spine([[.790, .185, .585, .012, .016], [.850, .160, .600, .022, .028], [.905, .095, .600, .024, .032], [.930, .030, .598, .016, .024]], 10), ridge(goldp));                // lip
          F.sweep(F.spine([[.600, .195, .555, .040, .030], [.560, .275, .550, .034, .028], [.500, .315, .540, .004, .008]], 8), ridge(red, goldp, red2));                                  // ear
          cone(F, .905, .130, .520, .25, .100, .026, ivory, -.05, 7); cone(F, .930, .078, .520, .12, .075, .021, ivory, -.05, 7);
        });
        F.scale(1, 1.5, .8, () => F.ball(.862, 0, .765, .040, jade, 14, 9)); cone(F, .940, .028, .520, .02, .060, .019, ivory, -.05, 7); cone(F, .940, -.028, .520, -.02, .060, .019, ivory, -.05, 7);
        F.sweep(F.spine([[.540, 0, .640, .034, .040], [.500, 0, .690, .026, .034], [.455, 0, .715, .003, .006]], 7), ridge(goldp, Mat.paint('secondary', { rough: .14, tint: .25 }), goldp));                                             // horn, bent back
      }, A);
      for (let k = 0; k < 3; k++) { F.begin('jaw' + k, 'jaw', { at: A + k * X, px: .70, pz: .45, k }); F.plate([[.72, -.170], [.87, -.150], [.965, -.085], [.990, 0], [.965, .085], [.87, .150], [.72, .170]], .400, .478, red2, { bevel: .022, edge: goldp, floor: true }); for (const y of [-.120, -.045, .045, .120]) F.move(.945 - abs(y) * .45, y, .470, () => F.pitch(-.9, () => cone(F, 0, 0, 0, 0, .055, .017, ivory, 0, 6))); }
      F.begin('body'); F.lathe([[.468, .47, red2], [.468, .560, red], [.448, .584, gold], [.432, .584, gold], [.420, .574, red2], [.36, .580, red2]], 56);
      hub(F, { z: .600, r: .280, collar: gold, chip: Mat.paint('b'), rim: gold, notch: 6 });
    },
    pose(p, q, t, f, st) { if (p.anim !== 'jaw') return; const b = busy(t, 'pounce', 'poles'); q.out = .012 + (b ? .055 : .028) * max(0, sin(st * (b ? 21 : 5.5) + p.k * .7)); q.z = -.012; },
    paint(P, c) {
      const X = TAU / 3, s = shape('lion'); P.ring(3, () => { for (const y of [-1, 1]) { const d = g => { g.moveTo(.820, y * .150); g.quadraticCurveTo(.850, y * .195, .800, y * .200); g.moveTo(.700, y * .185); g.quadraticCurveTo(.720, y * .222, .670, y * .222); }; P.line(d, .010, c.accent); P.emboss(d, .008, .5); for (const x of [.800, .835]) P.line(disc(.010, x, y * .055), .006, c.accent, .9); } }, s.at(0, .5));
      P.ring(3, () => { for (const [r, u] of [[.90, .325], [.925, .425], [.93, .525], [.78, .290], [.822, .390], [.83, .490]]) for (const q of [-1, 0, 1]) P.line([pol(r - .16, u * X - .045 + q * .010), pol(r - .035, u * X + q * .034)], .006, c.accent, .55); }, s.at(0, .5));
      const E = crest(c, .240), G = c.secondary; P.emblem(E(star(12, .76, 1.0)), c.accent, .45); P.emblem(E(g => { g.moveTo(-.58, -.40); g.quadraticCurveTo(0, -.78, .58, -.40); g.quadraticCurveTo(.76, .10, .50, .46); g.quadraticCurveTo(0, .84, -.50, .46); g.quadraticCurveTo(-.76, .10, -.58, -.40); g.closePath(); }), c.primary, .5);
      for (const x of [-1, 1]) { P.emblem(E(g => { g.moveTo(x * .08, -.20); g.quadraticCurveTo(x * .34, -.58, x * .64, -.36); g.quadraticCurveTo(x * .40, -.36, x * .12, -.06); g.closePath(); }), G, .7); const e = E(disc(.125, x * .30, -.06)); P.fill(e, G); P.glow(e, 0, .9); P.fill(E(disc(.055, x * .29, -.05)), '#1a0a0b'); }
      P.emblem(E(g => { g.ellipse(0, .14, .17, .11, 0, 0, TAU); }), '#17a56a', .7); const m = g => { g.moveTo(-.46, .32); g.quadraticCurveTo(0, .52, .46, .32); g.quadraticCurveTo(.30, .68, 0, .68); g.quadraticCurveTo(-.30, .68, -.46, .32); g.closePath(); }; P.fill(E(m), '#1a0a0b'); for (let i = -2; i <= 2; i++) P.fill(E(polyPath([[i * .15 - .06, .39 - abs(i) * .02], [i * .15 + .06, .39 - abs(i) * .02], [i * .15, .53 - abs(i) * .02]])), '#ffffff'); P.emblem(E(polyPath([[0, -.86], [.12, -.52], [0, -.44], [-.12, -.52]])), G, .6);
    }
  };

  /* 蜂炮祭典 — a launching ring: ten finned rockets in steel cradles, raked into the spin; a crown of mortar tubes smoulders inside */
  D.rocket = {
    half: 1.45, colours: () => ({ a: '#ff9a3a', b: '#25135c', dark: '#120e26' }),
    build(F, c) {
      const s = shape('rocket'), pink = Mat.paint('primary', { rough: .18, decal: 0 }), vio = Mat.paint('secondary', { rough: .26, tint: .06, coat: .7, decal: 0 }), gold = Mat.steel('accent', { rough: .15, decal: 0 }), st = Mat.steel('metal', { rough: .10, decal: 0 }), iron = Mat.gunmetal('dark', { tint: .22, rough: .28, decal: 0 }), hole = Mat.matte('dark', { tint: -.6, decal: 0 }), fire = Mat.glow('a', 1, { decal: 0 });
      core(F, c, { fin: Mat.paint('primary') }); blade(F, s, { inner: .42, z1: .455, m: Mat.brushed('secondary', { tint: -.34 }), edge: Mat.steel('metal', { rough: .13 }), chamfer: .055, per: 16, fit: [[.02, .14, 'b', .85]] });
      const base = .560, tilt = .40, at = (k, fn) => F.rot(s.at(k, .5), () => F.move(base, -.085, 0, () => F.rot(tilt, fn)));
      F.ring(10, (q, i) => { });
      for (let k = 0; k < 10; k++) at(k, () => { F.plate([[-.010, -.072], [.250, -.062], [.250, .062], [-.010, .072]], .435, .488, iron, { bevel: .012, edge: st }); for (const x of [.030, .205]) F.plate([[x - .016, -.088], [x + .016, -.088], [x + .016, .088], [x - .016, .088]], .44, .522, st, { bevel: .010 }); F.dome(-.022, 0, .47, .030, .034, hole, 10, 3); });
      for (let k = 0; k < 10; k++) {
        const m = k % 2 ? vio : pink; F.begin('rk' + k, 'rk', { k }); at(k, () => {
          F.move(0, 0, .560, () => K.rocket(F, m, { gold, st, iron, hole }));
        });
      }
      F.begin('body');
      // the crown of tubes
      F.lathe([[.540, .44, vio], [.540, .492, vio], [.525, .506, gold], [.512, .506, gold], [.500, .490, iron], [.36, .520, iron]], 60);
      F.ring(10, (q, i) => F.lathe([[.052, .47, iron], [.052, .575, iron], [.056, .578, gold], [.056, .598, gold], [.048, .604, gold], [.040, .600, hole], [.038, .560, hole], [0, .558, hole]], 16, [.442, 0, 0]), s.at(0, .02)); F.torus(.505, .009, .520, gold, 64, 6);
      F.begin('embers', 'embers'); F.ring(10, () => F.dome(.442, 0, .560, .031, .018, fire, 9, 3), s.at(0, .02)); F.begin('body');
      hub(F, { z: .600, r: .270, w: .070, collar: Mat.steel('accent', { rough: .18 }), chip: Mat.plastic('dark', { coat: 1, rough: .10 }), rim: Mat.steel('primary', { rough: .18 }) });
    },
    pose(p, q, t, f, st) { if (p.anim === 'rk') only(q, !((t.trB || 0) >> p.k & 1)); else if (p.anim === 'embers') { q.z = .004 * sin(st * 20); only(q, busy(t, 'candle', 'swarm') || (st * 2.2) % 1 < .62); } },
    paint(P, c) {
      const C = [c.primary, c.accent, '#5fe6ff', '#b58cff'], k = .235; P.ring(12, i => { const l = i % 2 ? .78 : 1, d = [[.30 * k, 0], [.80 * l * k, 0]], e = disc(.058 * k * (i % 2 ? 1 : 1.35), .92 * l * k, 0), css = C[i % 4]; P.line(d, .020, css); P.emboss(d, .018, .5); P.glow(d, .014, .75); P.fill(e, '#ffffff'); P.glow(e, 0, 1); }); P.emblem(on(k, star(6, .5, .24)), '#fff6d8', .6); P.glow(on(k, star(6, .5, .24)), 0, .9);
      const n = 24; P.ring(n, () => { const d = disc(.0055, .640 * .36, 0); P.fill(d, c.accent, .9); P.glow(d, 0, .7); });
    }
  };

  /* 影縫忍者 — a great throwing star whose four points are drawn swords; crimson sashes whirl round the mask in the middle */
  D.ninja = {
    half: 1.5, colours: c => ({ a: '#f4f7fb', b: mixc(c.primary, '#04050a', .50), dark: '#090a11' }),
    build(F, c) {
      const s = shape('ninja'), night = Mat.paint('primary', { rough: .24 }), night2 = Mat.paint('b', { rough: .28 }), iron = Mat.gunmetal('dark', { tint: .20, rough: .26 }), st = Mat.steel('metal', { rough: .06 }), stl = Mat.steel('metal', { rough: .16, tint: -.30 }), gold = Mat.steel('secondary', { rough: .18 }), sash = Mat.plastic('accent', { rough: .46, coat: .22, decal: 0 }), sash2 = Mat.plastic('accent', { rough: .5, coat: .15, tint: -.38, decal: 0 }), wrap = Mat.matte('dark', { tint: .10 }), P = (r, u) => pol(r, s.at(0, u));
      core(F, c, { fin: Mat.paint('accent') }); blade(F, s, { inner: .40, z0: .345, z1: .455, m: Mat.gunmetal('dark', { tint: .18, rough: .28 }), edge: st, chamfer: .075, fit: [[.30, .16, 'b'], [.92, .20, 'b', .8]] });
      F.ring(4, () => {
        F.plate([P(.42, -.12), P(.56, .04), P(.68, .22), P(.80, .40), P(.905, .555), P(.74, .56), P(.58, .56), P(.42, .52)], .445, .505, night, { bevel: .020, edge: sash });                         // lacquer plate with a red hem
        const [gx, gy] = P(.545, .220), dir = atan2(P(.94, .575)[1] - gy, P(.94, .575)[0] - gx);
        F.move(gx, gy, .535, () => F.rot(dir, () => {                                                       // the sword: wrapped grip, gilded guard, a bright edge with its temper line
          F.plate([[-.175, -.022], [-.010, -.024], [-.010, .024], [-.175, .022]], -.012, .034, wrap, { bevel: .010 }); for (const x of [-.150, -.108, -.066, -.028]) F.plate([[x - .015, -.024], [x + .003, -.024], [x + .018, .024], [x, .024]], .028, .040, sash, { bevel: .003 }); F.plate([[-.196, -.027], [-.172, -.027], [-.172, .027], [-.196, .027]], -.014, .042, gold, { bevel: .006 });
          F.plate([[-.012, -.074], [.022, -.074], [.030, -.040], [.022, 0], [.030, .040], [.022, .074], [-.012, .074], [-.020, .040], [-.012, 0], [-.020, -.040]], -.020, .062, Mat.paint('secondary', { rough: .16 }), { bevel: .009 }); 
          const n = 14, up = [], dn = []; for (let i = 0; i <= n; i++) { const q = i / n, x = lerp(.030, .520, q), b = .050 * q * q; up.push([x, .037 * (1 - pow(q, 7)) + b]); dn.unshift([x, -.043 * (1 - pow(q, 5)) + b]); } F.plate([...dn.reverse(), ...up.reverse()], -.008, (x, y) => .060 - x * .060 + (y - .050 * pow(max(0, (x - .03) / .49), 2)) * .42, st, { bevel: .012, edge: Mat.steel('white', { rough: .06 }) });
        }));
        // a throwing knife in every notch
        F.move(...P(.505, .885), .468, () => F.rot(s.at(0, .885), () => { F.plate([[.165, 0], [.040, .046], [-.010, .016], [-.010, -.016], [.040, -.046]], 0, (x, y) => .052 - abs(y) * .55, st, { bevel: .008 }); F.torus(.020, .007, .030, gold, 14, 6); }));
      });
      for (let k = 0; k < 4; k++) { const Q = (r, u) => pol(r, u * TAU / 4); F.begin('sash' + k, 'sash', { at: s.at(k, .90), k, px: .40, pz: .52 }); for (const [o, w, dz] of [[.10, 1, 0], [-.055, .82, -.016]]) F.sweep(F.spine([[...Q(.375, o + .16), .548 + dz, .030 * w, .020], [...Q(.450, o + .05), .556 + dz, .046 * w, .020], [...Q(.540, o - .08), .546 + dz, .050 * w, .018], [...Q(.640, o - .17), .530 + dz, .044 * w, .016], [...Q(.740, o - .235), .512 + dz, .030 * w, .013], [...Q(.830, o - .275), .498 + dz, .004, .005]], 18), [[-1, 0, sash2], [-.72, .8, sash], [-.10, .45, sash2], [.45, 1, sash], [1, 0, sash2], [0, -.4, sash2]], { crease: 26 }); }
      F.begin('body'); F.lathe([[.448, .45, iron], [.448, .540, iron], [.425, .562, gold], [.410, .562, gold], [.398, .550, night2], [.36, .555, night2]], 48);
      hub(F, { z: .595, r: .285, w: .075, collar: Mat.gunmetal('dark', { tint: .34, rough: .22 }), chip: Mat.plastic('dark', { coat: 1, rough: .14 }), rim: Mat.steel('accent', { rough: .18 }), notch: 4 });
    },
    pose(p, q, t, f, st) { if (p.anim !== 'sash') return; const v = min(1, hypot(t.vx || 0, t.vy || 0) / 240); q.rot = p.at - .06 * v + .055 * sin(st * (6 + 8 * v) + p.k * 1.5); q.pitch = .030 * sin(st * 9 + p.k * 2); },
    paint(P, c) {
      const s = shape('ninja'), E = crest(c, .240); P.ring(4, () => { for (const [r, u] of [[.735, .50], [.775, .53]]) { const m = pol(r, s.at(0, u - .13)); P.line([pol(r - .10, s.at(0, u - .20)), m], .007, c.accent, .8); } }); P.emblem(E(g => { g.moveTo(-.74, -.30); g.quadraticCurveTo(-.60, -.94, 0, -.94); g.quadraticCurveTo(.60, -.94, .74, -.30); g.quadraticCurveTo(.84, .36, .46, .74); g.quadraticCurveTo(0, 1.04, -.46, .74); g.quadraticCurveTo(-.84, .36, -.74, -.30); g.closePath(); }), mixc(c.primary, '#ffffff', .14), .5);
      P.fill(E(g => { g.moveTo(-.76, -.20); g.quadraticCurveTo(0, -.02, .76, -.20); g.lineTo(.74, .20); g.quadraticCurveTo(0, .34, -.74, .20); g.closePath(); }), '#07080d'); P.groove(E(g => { g.moveTo(-.76, -.20); g.quadraticCurveTo(0, -.02, .76, -.20); g.lineTo(.74, .20); g.quadraticCurveTo(0, .34, -.74, .20); g.closePath(); }), 0, .5);
      for (const x of [-1, 1]) { const e = E(polyPath([[x * .12, .16], [x * .60, -.08], [x * .52, .16], [x * .28, .24]])); P.fill(e, c.accent); P.glow(e, 0, 1); P.fill(E(disc(.045, x * .36, .11)), '#ffffff'); }
      P.emblem(E(g => { g.moveTo(-.44, -.66); g.quadraticCurveTo(0, -.80, .44, -.66); g.lineTo(.40, -.34); g.quadraticCurveTo(0, -.24, -.40, -.34); g.closePath(); }), '#e8eef5', .7); P.fill(E(star(4, .30), .15, 0, -.52), '#0b0c14'); P.line(E(g => { g.moveTo(-.50, .52); g.quadraticCurveTo(0, .68, .50, .52); }), .008, '#0b0c14', .7);
    }
  };

  /* 牽星飛碟 — a hull of sixteen milled plates, four violet drive fins, a turning field of light and a glass bridge */
  D.saucer = {
    colours: c => ({ a: '#eafff8', b: mixc(c.secondary, '#120a3a', .60), dark: '#0c1024' }),
    build(F, c) {
      const s = shape('saucer'), hull = Mat.steel('metal', { rough: .14 }), low = Mat.gunmetal('metal', { tint: -.62, rough: .4 }), vio = Mat.paint('secondary', { rough: .18 }), vio2 = Mat.paint('b', { rough: .22 }), mint = Mat.glow('primary', 1, { decal: 0 }), glass = Mat.glass('primary', { glow: .34 }), hole = Mat.matte('dark', { tint: -.5, decal: 0 });
      core(F, c, { fin: Mat.glass('primary', { glow: .5 }) }); blade(F, s, { inner: .40, z0: .335, z1: .455, m: Mat.brushed('metal', { tint: -.44 }), edge: hull, chamfer: .050, per: 6, fit: [[.5, .10, 'b', .62]] });
      // the hull: overlapping plates on a flat cone, light in the joints
      F.lathe([[.905, .44, low], [.900, .470, low], [.52, .562, low], [.50, .562, low]], 64); F.lathe([[.728, .518, mint], [.716, .532, mint], [.704, .524, mint]], 72);
      F.ring(16, (q, i) => { const w = TAU / 32 * .90; F.plate(fan(.735, .895, -w, w, 4), .462, (x, y) => .512 - (hypot(x, y) - .735) * .16, i % 4 === 2 ? vio : Mat.steel('metal', { rough: .20, tint: i % 2 ? -.10 : .02 }), { bevel: .013, edge: hull }); }, s.at(0, .5));
      F.ring(8, (q, i) => { const w = TAU / 16 * .93; F.plate(fan(.530, .705, -w, w, 6), .50, (x, y) => .582 - (hypot(x, y) - .530) * .22, Mat.brushed('metal', { tint: i % 2 ? -.16 : -.04 }), { bevel: .013, edge: hull }); F.bolt(...pol(.665, w * .76), .546, .013, hull, hole); F.bolt(...pol(.665, -w * .76), .546, .013, hull, hole); }, s.at(0, 1));
      // drive fins, swept with the spin
      F.ring(4, () => { const P = (r, a) => pol(r, a); F.sweep(F.spine([[...P(.500, -.42), .560, .034, .030], [...P(.620, -.24), .560, .062, .085], [...P(.760, -.02), .535, .066, .095], [...P(.890, .20), .495, .044, .062], [...P(.985, .37), .462, .004, .008]], 18), ridge(vio, Mat.paint('secondary', { rough: .14, tint: .24 }), vio2)); F.sweep(F.spine([[...P(.610, -.31), .600, .006, .010], [...P(.760, -.075), .610, .010, .018], [...P(.900, .165), .540, .005, .010]], 10), ridge(mint)); }, s.at(2, .5));
      // tractor emitters under crystal
      F.ring(4, () => gem(F, .815, 0, .505, .046, glass, hull), s.at(0, .5) + .06);
      for (let k = 0; k < 4; k++) { F.begin('lamp' + k, 'lamp', { k }); for (let i = k; i < 16; i += 4) F.rot(s.at(i, 0), () => F.plate([[.918, -.030], [.940, -.028], [.940, .028], [.918, .030]], .440, .470, k % 2 ? Mat.glow('accent', 1, { decal: 0 }) : mint, { bevel: .004 })); }
      F.begin('field', 'field'); F.ring(12, () => { F.plate(fan(.462, .500, -.17, .17, 5), .570, .590, mint, { bevel: .005 }); }); F.begin('body'); F.torus(.512, .011, .578, hull, 72, 7); F.lathe([[.455, .50, vio2], [.455, .588, vio2], [.440, .602, vio], [.36, .606, vio]], 56);
      hub(F, { z: .610, r: .285, collar: Mat.steel('metal', { rough: .12 }), chip: Mat.plastic('dark', { coat: 1, rough: .05 }), rim: Mat.steel('secondary', { rough: .16, tint: .2 }), dome: .065 });
    },
    pose(p, q, t, f, st) { const b = busy(t, 'abduct', 'triangle'); if (p.anim === 'field') q.own = -st * (b ? 7 : 1.6); else if (p.anim === 'lamp') { const k = Math.floor(st * (b ? 16 : 6)) % 4; only(q, b ? k !== p.k : k === p.k || k === (p.k + 2) % 4); } },
    paint(P, c) {
      const k = .238, M = '#5cf2c8'; const beam = on(k, polyPath([[-.20, .06], [.20, .06], [.62, .92], [-.62, .92]])); P.fill(beam, M, .30); P.glow(beam, 0, .30); for (const y of [.36, .60, .82]) { const d = on(k, g => g.ellipse(0, y, .16 + y * .44, .06 + y * .05, 0, 0, TAU)); P.line(d, .010, M); P.glow(d, .010, .9); }
      P.emblem(on(k, g => { g.moveTo(-.36, -.24); g.quadraticCurveTo(-.32, -.74, 0, -.74); g.quadraticCurveTo(.32, -.74, .36, -.24); g.closePath(); }), '#9ffce2', .6); P.glow(on(k, g => { g.moveTo(-.30, -.26); g.quadraticCurveTo(-.26, -.66, 0, -.66); g.quadraticCurveTo(.26, -.66, .30, -.26); g.closePath(); }), 0, .45);
      P.emblem(on(k, g => g.ellipse(0, -.08, .92, .24, 0, 0, TAU)), '#e4ebf4', .7); P.emblem(on(k, g => g.ellipse(0, -.15, .56, .13, 0, 0, TAU)), c.secondary, .5); for (const x of [-.70, -.36, 0, .36, .70]) { const d = on(k, disc(.055, x, -.02 + (1 - abs(x)) * .09)); P.fill(d, '#ffd95c'); P.glow(d, 0, 1); }
      const rnd = seeded(23); for (let i = 0; i < 20; i++) { const a = rnd() * TAU, r = .10 + rnd() * .12; const d = disc(.0025 + rnd() * .003, ...pol(r, a)); P.fill(d, '#ffffff', .9); P.glow(d, 0, 1); }
    }
  };

  /* 彈簧拳王 — four armoured fists on coil springs, red corner and blue corner, cocked in steel barrels; a champion's belt in the middle */
  D.boxer = {
    half: 1.5, colours: c => ({ a: '#ffc22e', b: mixc(c.primary, '#061038', .55), dark: '#0e1324' }),
    build(F, c) {
      const s = shape('boxer'), blue = Mat.paint('primary', { rough: .22 }), navy = Mat.paint('b', { rough: .24 }), gold = Mat.steel('a', { rough: .16 }), st = Mat.steel('metal', { rough: .10 }), iron = Mat.gunmetal('dark', { tint: .24, rough: .26 }), hole = Mat.matte('dark', { tint: -.5 }), P = (r, u) => pol(r, s.at(0, u));
      core(F, c, { fin: Mat.paint('secondary') }); blade(F, s, { inner: .42, z1: .465, m: Mat.brushed('metal', { tint: -.38 }), edge: Mat.steel('metal', { rough: .13 }), chamfer: .060, fit: [[.90, .16, 'b'], [.10, .16, 'b'], [.02, .45, 'b', .8]] });
      const frame = fn => F.move(...pol(.700, -.16), 0, () => F.rot(PI / 2 - .40, fn));                  // +x runs along the punch, just inside the edge
      F.ring(4, (q, i) => {
        F.plate([pol(.42, -.62), pol(.60, -.44), pol(.735, -.30), pol(.86, -.12), pol(.925, .00), pol(.86, .12), pol(.70, .34), pol(.42, .60)], .455, .505, blue, { bevel: .020, edge: gold });   // the corner plate
        frame(() => {                                                                                    // the barrel the spring sits in
          F.move(-.05, 0, .570, () => turned(F, [[.0005, -.150, iron], [.060, -.148, iron], [.078, -.130, iron], [.078, -.105, iron], [.084, -.100, gold], [.084, -.078, gold], [.078, -.074, iron], [.078, .000, iron], [.086, .004, st], [.086, .034, st], [.066, .040, st], [.056, .030, hole], [0, .010, hole]], 20)); F.plate([[-.185, -.105], [.000, -.105], [.000, .105], [-.185, .105]], .49, .545, iron, { bevel: .014, edge: st }); for (const y of [-.088, .088]) for (const x of [-.155, -.030]) F.bolt(x, y, .543, .016, gold, hole);
          for (const a of [-.7, 0, .7]) F.move(-.095, 0, .570, () => F.roll(a, () => F.plate([[-.030, -.010], [.050, -.010], [.050, .010], [-.030, .010]], .070, .090, st, { bevel: .004 })));
        });
      }, s.at(0, .5));
      for (let k = 0; k < 4; k++) {
        const red = k % 2 === 0, g = Mat.paint(red ? 'secondary' : 'primary', { rough: .16, tint: red ? 0 : .12 }), g2 = Mat.paint(red ? 'secondary' : 'primary', { rough: .22, tint: -.30 }); F.begin('fist' + k, 'fist', { at: s.at(k, .5), k: red ? 1 : -1, i: k, px: .70, pz: .57 });
        frame(() => F.move(0, 0, .568, () => F.scale(1.16, 1.16, 1.0, () => {
          const coil = []; for (let i = 0; i <= 44; i++) { const u = i / 44, a = u * TAU * 4.5; coil.push([lerp(-.02, .120, u), cos(a) * .046, sin(a) * .046, .0095, .0095]); } F.sweep(F.spine(coil, 80), round6(st));
          K.gauntlet(F, { g, g2, gold, st, g3: Mat.paint(red ? 'secondary' : 'primary', { rough: .12, tint: .30 }) });
        })));
      }
      F.begin('body'); F.lathe([[.478, .47, navy], [.478, .550, navy], [.455, .572, gold], [.440, .572, gold], [.430, .562, navy], [.36, .570, navy]], 56); F.ring(8, () => F.plate(Array.from({ length: 10 }, (_, i) => { const [x, y] = pol(i % 2 ? .012 : .028, i * PI / 5); return [.405 + x, y]; }), .555, .580, gold, { bevel: .004 }));
      hub(F, { z: .600, r: .280, collar: gold, chip: Mat.paint('primary', { tint: -.40 }), rim: gold, notch: 8 });
    },
    pose(p, q, t, f, st) {
      if (p.anim !== 'fist') return; const n = t.trN || 0, up = busy(t, 'uppercut'), jab = busy(t, 'jabs') && t.mvPh === 2, d = PI / 2 - .56, a = .018 * sin(st * 9 + p.i * PI / 2) - .026 * n; q.x = cos(p.at + d) * a; q.y = sin(p.at + d) * a;                    // wound up by every blow they take
      if (jab || t.trB > 0) only(q, t.mvK !== p.k && !(t.trB > 0 && p.k > 0)); if (up && t.mvPh === 2) only(q, p.k < 0);
    },
    paint(P, c) {
      const s = shape('boxer'); P.ring(4, () => { for (const r of [.880, .905]) { const d = g => { g.moveTo(...pol(r - .11, -.20)); g.lineTo(...pol(r, .00)); g.lineTo(...pol(r - .11, .20)); }; P.line(d, .008, '#ffffff', .8); } P.emblem(on(.040, star(5, .42), .520, 0, PI / 2), '#ffc22e', .5); }, s.at(0, .5));
      const k = .238, W = '#ffffff', R = c.secondary; P.emblem(on(k, star(5, .56, 1.04)), '#ffc22e', .5); P.groove(on(k, star(5, .56, .90)), .010, .4);
      const hand = g => { g.moveTo(-.44, -.20); g.quadraticCurveTo(-.46, -.46, -.24, -.46); g.lineTo(.26, -.46); g.quadraticCurveTo(.48, -.46, .46, -.18); g.lineTo(.44, .20); g.quadraticCurveTo(.40, .40, .26, .46); g.lineTo(.26, .66); g.lineTo(-.26, .66); g.lineTo(-.26, .44); g.quadraticCurveTo(-.48, .28, -.44, -.20); g.closePath(); }; P.emblem(on(k, hand), R, .8); P.line(on(k, hand), .012, W); for (const x of [-.21, .01, .23]) { P.line(on(k, [[x, -.44], [x, -.10]].reduce((a, b) => g => { g.moveTo(x, -.44); g.lineTo(x, -.08); }, 0)), .012, W); P.groove(on(k, g => { g.moveTo(x, -.44); g.lineTo(x, -.08); }), .012, .5); } P.line(on(k, g => { g.moveTo(-.42, -.06); g.lineTo(.20, -.02); g.quadraticCurveTo(.36, .06, .16, .16); g.lineTo(-.06, .16); }), .012, W); P.fill(on(k, g => g.rect(-.28, .50, .56, .16)), W);
    }
  };
  document.documentElement.dataset.topDesigns = 'v19';
})();
