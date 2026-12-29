/* Parts forge V13 — the changeable parts as solid models (rules in parts-v13.js).
   They are built in the same units and at the same heights as the tops themselves (blade radius = 1, the floor at z = 0,
   the blades' underside at .305 … .345), so a part looks the same on its card, in the exploded view and on the top.
   Each part has a colour of its own; they take the four extra places of the palette in arena3d-gl.js (ring, lock, tip, lit).
   core() in top-forge-v7.js asks here for everything that hangs under the blades. */
(() => {
  const K = window.ArenaForgeKit, A3 = window.Arena3D, AP = window.ArenaParts; if (!K || !A3 || !AP) return;
  const { Mat, TAU, PI, clamp, lerp, pol, fan, round6 } = K, { sin, cos, abs, min, max, hypot, atan2 } = Math;
  const TONE = {
    ring: { light: '#7fdcff', heavy: '#5d6a80', fly: '#eab548', saw: '#ff4b30', bumper: '#ff4668', roller: '#3f94ff', wing: '#3fe0b8', swing: '#ff9d3a', fluid: '#aab8ff', armor: '#7f8d44', magnet: '#c44dff', hook: '#86dc52' },
    lock: { low: '#ff8a30', tall: '#8a72ff', nine: '#38b6ff', offset: '#ff4040', damper: '#ffd02e', clutch: '#3ddc86', jack: '#ff7fd0', wind: '#e0b050', valve: '#9fdcff', piston: '#c9f04a', eddy: '#14d6c2' },
    tip: { flat: '#ff5a4a', rubber: '#ff3f66', gear: '#ffb52e', hexa: '#9fb2cc', ball: '#5ccfff', needle: '#c9a6ff', bearing: '#2f9bff', dish: '#ff86c2', spring: '#ff7a2e', cup: '#52d67a', cam: '#eadb3c', flint: '#e8622c', shift: '#45dfd0' }
  };
  const RISE = { low: -.055, tall: .125, jack: .100 };                                   // how much lower or higher the blades sit
  const steel = Mat.steel('metal', { rough: .17 }), bright = Mat.steel('white', { rough: .10 }), dim = Mat.gunmetal('dark', { tint: .16, rough: .38 }), black = Mat.matte('dark', { tint: -.35, decal: 0 }), white = Mat.plastic('white', { rough: .30, tint: -.08 });
  const tone = (slot, o) => Mat.steel(slot, { rough: .26, decal: 0, ...o }), paint = (slot, o) => Mat.paint(slot, { rough: .28, decal: 0, ...o }), glow = (slot, g = .9) => Mat.glow(slot, g, { coat: 1 });
  const round = (F, r, z, tube, m, seg = 40, rows = 10, sq = 1) => F.torus(r, tube, z, m, seg, rows, sq);
  const post = (F, x, y, r, z0, z1, m, cap = m, seg = 14) => F.lathe([[r * .9, z0, m], [r, z0 + r * .16, m], [r, z1 - r * .30, m], [r * .72, z1, cap], [0, z1, cap]], seg, [x, y, 0]);
  /* a real coil: a wire swept round and up */
  function coil(F, R, z0, z1, turns, wire, m, x = 0, y = 0) { const n = max(18, Math.round(turns * (F.k < 1 ? 12 : 22))), st = []; for (let i = 0; i <= n; i++) { const a = i / n * turns * TAU; st.push({ x: x + cos(a) * R, y: y + sin(a) * R, z: lerp(z0, z1, i / n), ax: cos(a), ay: sin(a), w: wire, h: wire }); } F.sweep(st, Array.from({ length: 8 }, (_, i) => { const t = PI - i / 8 * TAU; return [cos(t), sin(t), m]; })); }
  const teeth = (n, r0, r1, sharp = .5, hook = 0) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, s = TAU / n; p.push(pol(r0, a), pol(r1, a + s * (.5 - sharp * .5 + hook)), pol(r1, a + s * (.5 + sharp * .5 + hook * .6)), pol(r0, a + s * .98)); } return p; };
  // a ring-shaped plate that stands on its own: outside, top, inside, bottom
  const band = (F, r0, r1, z0, z1, m, seg = 56, b = .010) => F.lathe([[r0, z0 + b, m], [r0 + b, z0, m], [r1 - b, z0, m], [r1, z0 + b, m], [r1, z1 - b, m], [r1 - b, z1, m], [r0 + b, z1, m], [r0, z1 - b, m], [r0, z0 + b, m]], seg);

  /* a piece that moves on its own (see `pose`), built in the middle of something else */
  function apart(F, name, anim, o, fn) { const { name: n, anim: a, from, to, ...rest } = F.cur; F.begin(name, anim, o || {}); fn(); F.begin(n, a, rest); }

  /* ======================================== 軸尖 ======================================== */
  // what the ratchet sits on: only seen while the top is in pieces
  const cap = F => { F.lathe([[.206, .160, dim], [.206, .178, dim], [.110, .178, dim], [.100, .170, black], [0, .170, black]], 24); F.ring(3, () => F.plate(fan(.118, .190, -.34, .34, 5), .176, .186, steel, { bevel: .004 })); };
  const shaft = (F, z, m, r0 = .115) => { F.lathe([[r0, z, m], [.172, z + .020, m], [.196, .128, m], [.196, .150, m], [.172, .158, dim]], 24); F.ring(6, () => F.plate([[.12, -.022], [.217, -.017], [.217, .017], [.12, .022]], .108, .156, m, { bevel: .008, floor: true })); F.lathe([[.205, .152, steel], [.262, .152, steel], [.272, .162, steel], [.272, .180, steel], [.262, .190, steel], [.205, .190, steel]], 28); cap(F); };
  const tip = {
    flat(F) { const m = paint('tip'); F.lathe([[0, .004, white], [.045, .004, white], [.052, 0, white], [.150, 0, white], [.176, .012, white], [.180, .040, white], [.146, .058, white], [.132, .078, m]], 32); F.ring(6, () => F.plate([[.135, -.010], [.186, -.007], [.186, .007], [.135, .010]], .004, .046, steel, { bevel: .003, floor: true })); shaft(F, .078, m, .132); },
    rubber(F) { const m = paint('tip'), tyre = Mat.matte('dark', { tint: -.18, rough: .92, decal: 0 }); F.lathe([[0, .006, black], [.060, .006, black], [.075, 0, tyre], [.168, 0, tyre], [.200, .018, tyre], [.204, .062, tyre], [.180, .082, tyre], [.150, .088, tyre]], 34); F.ring(18, () => F.plate([[.186, -.013], [.216, -.009], [.216, .009], [.186, .013]], .010, .070, tyre, { bevel: .005, floor: true })); round(F, .176, .087, .011, m, 36, 8); shaft(F, .088, m, .146); },
    gear(F) { const m = tone('tip', { rough: .20 }), d = tone('tip', { tint: -.35 }); F.plate(teeth(12, .150, .212, .42), .000, .052, m, { bevel: .010, floor: true }); F.lathe([[.118, .050, d], [.118, .064, d], [.140, .070, m], [.140, .084, m], [.118, .090, d]], 26); F.lathe([[0, -.004, white], [.070, -.004, white], [.084, .006, white], [.084, .02, white]], 18); shaft(F, .090, paint('tip', { tint: -.1 }), .116); },
    hexa(F) { const m = tone('tip', { rough: .16 }), hex = (r, a = 0) => Array.from({ length: 6 }, (_, i) => pol(r, a + i * TAU / 6)); F.loft(Array.from({ length: 6 }, (_, i) => i * TAU / 6), [{ r: .0004, z: 0, m }, { r: .060, z: 0, m }, { r: .088, z: .014, m }, { r: .150, z: .046, m }, { r: .150, z: .078, m }, { r: .118, z: .094, m }], { crease: 12 }); F.plate(hex(.176), .062, .078, steel, { bevel: .006, floor: true }); shaft(F, .090, paint('tip', { tint: -.25 }), .118); },
    ball(F) { const m = paint('tip'); F.ball(0, 0, .082, .082, bright, 24, 12); F.lathe([[.066, .070, steel], [.104, .058, steel], [.118, .066, steel], [.118, .084, steel], [.100, .094, m]], 28); F.ring(4, () => F.plate([[.070, -.018], [.114, -.026], [.114, .026], [.070, .018]], .040, .070, m, { bevel: .006, floor: true })); shaft(F, .092, m, .100); },
    needle(F) { const m = paint('tip'); F.lathe([[0, 0, bright], [.008, .002, bright], [.016, .018, bright], [.040, .078, bright], [.046, .084, steel], [.058, .084, steel], [.062, .092, m], [.100, .100, m]], 24); F.ring(3, () => F.plate([[.030, -.006], [.128, -.010], [.128, .010], [.030, .006]], .078, .104, m, { bevel: .004, floor: true })); shaft(F, .100, m, .100); },
    bearing(F) {
      const m = tone('tip', { rough: .18 }), b = .064; F.lathe([[0, 0, white], [.040, 0, white], [.056, .010, white], [.056, .038, steel], [.088, .042, steel], [.092, .050, steel], [.092, .086, steel], [.080, .092, steel]], 24);
      F.begin('free', 'free'); band(F, .152, .206, .034, .098, m, 36, .008); F.ring(12, () => F.plate([[.202, -.010], [.215, -.007], [.215, .007], [.202, .010]], .046, .086, bright, { bevel: .003, floor: true })); F.begin('body'); F.ring(10, () => F.ball(.123, 0, b, .029, bright, 10, 7)); shaft(F, .098, paint('tip', { tint: -.15 }), .090);
    },
    dish(F) { const m = paint('tip'), w = Mat.plastic('white', { rough: .22, coat: .9, tint: -.04 }); F.lathe([[0, .006, w], [.050, .004, w], [.090, 0, w], [.210, .010, w], [.292, .034, w], [.318, .054, m], [.318, .068, m], [.290, .078, m], [.170, .088, m]], 44); round(F, .300, .061, .010, steel, 44, 7); F.ring(5, () => F.plate(fan(.176, .270, -.24, .24, 5), .074, .087, w, { bevel: .006 })); shaft(F, .086, m, .150); },
    spring(F) { const m = tone('tip', { rough: .18 }); F.lathe([[0, 0, white], [.070, 0, white], [.110, .008, white], [.118, .022, white], [.108, .032, dim], [.052, .034, dim]], 26); F.lathe([[.050, .03, steel], [.050, .112, steel]], 14); coil(F, .112, .040, .112, 3.2, .0165, m); F.lathe([[.050, .112, dim], [.136, .112, dim], [.142, .118, dim], [.142, .126, dim]], 26); shaft(F, .122, paint('tip'), .140); },
    cup(F) {
      const m = Mat.plastic('tip', { rough: .34, coat: .8, decal: 0 }), d = Mat.plastic('tip', { rough: .5, tint: -.35, decal: 0 }); F.lathe([[0, .046, d], [.080, .042, d], [.150, .022, d], [.214, .004, d], [.236, 0, m], [.252, .006, m], [.246, .020, m], [.200, .038, m], [.150, .058, m], [.120, .080, m], [.116, .094, m]], 44);
      round(F, .176, .049, .009, m, 40, 7); round(F, .138, .071, .008, m, 36, 7); F.plate([[.238, -.030], [.296, -.022], [.304, 0], [.296, .022], [.238, .030]], .004, .017, m, { bevel: .004, floor: true }); shaft(F, .094, d, .112); round(F, .124, .098, .012, steel, 30, 7);
    },
    cam(F) {
      const m = paint('tip'), x = .072; F.ball(x, 0, .058, .058, bright, 20, 11); F.lathe([[.050, .052, steel], [.074, .046, steel], [.084, .054, steel], [.084, .066, steel], [.074, .078, m]], 24, [x, 0, 0]);
      F.plate([...fan(0, .094, -1.45, 1.45, 10).slice(0, 11).map(([a, b]) => [a + x, b]), ...fan(0, .150, 1.95, TAU - 1.95, 10).slice(0, 11)], .066, .092, m, { bevel: .008, floor: true }); F.plate(fan(.070, .178, PI - .72, PI + .72, 9), .040, .090, dim, { bevel: .010, floor: true }); F.rot(PI, () => F.bolt(.128, 0, .088, .022, bright, black)); shaft(F, .094, m, .104);
    },
    flint(F) {
      const rock = Mat.matte('dark', { tint: .10, rough: .92, decal: 0 }), hot = glow('tip', 1.5), m = tone('tip', { rough: .28 }), n = 9, q = i => .82 + .30 * abs(sin(i * 2.4 + .7)), A = Array.from({ length: n }, (_, i) => i * TAU / n), R = r => th => r * q(Math.round(th / TAU * n) % n);
      F.loft(A, [{ r: .0004, z: 0, m: rock }, { r: R(.052), z: .002, m: rock }, { r: R(.112), z: .024, m: rock }, { r: R(.136), z: .058, m: rock }, { r: R(.104), z: .088, m: rock }], { crease: 8 });
      F.ring(4, () => F.plate([[.044, -.006], [.076, .009], [.112, -.004], [.080, .020], [.044, .007]], .012, .060, hot, { bevel: .002, floor: true }), .4); band(F, .128, .170, .070, .094, m, 30, .007); F.ring(9, () => F.plate([[.150, -.012], [.190, -.004], [.190, .010], [.150, .012]], .072, .092, bright, { bevel: .003, floor: true })); shaft(F, .094, paint('tip', { tint: -.2 }), .118);
    },
    shift(F) {
      const m = tone('tip', { rough: .18 });      // three shoes round a needle: they draw up when it comes out
      apart(F, 'ptneedle', 'ptneedle', null, () => F.lathe([[0, 0, bright], [.008, .002, bright], [.015, .020, bright], [.036, .084, bright], [.036, .120, steel]], 20));
      apart(F, 'ptshoes', 'ptshoes', null, () => F.ring(3, () => { F.plate(fan(.056, .172, -.92, .92, 9), 0, .030, white, { bevel: .007, floor: true }); F.plate(fan(.078, .180, -.88, .88, 9), .026, .058, m, { bevel: .009, floor: true }); F.plate([[.094, -.018], [.150, -.018], [.150, .018], [.094, .018]], .054, .078, dim, { bevel: .004 }); }));
      F.lathe([[.052, .078, dim], [.144, .078, dim], [.152, .086, m], [.152, .098, m]], 30); shaft(F, .098, paint('tip', { tint: -.12 }), .128);
    }
  };

  /* ======================================== 棘輪 ======================================== */
  const drum = (F, r, z1, m, belt = steel) => { const z = .186; F.lathe([[.20, z, m], [r - .035, z, m], [r - .008, z + .014, m], [r - .008, z + .036, m], [r - .016, z + .042, belt], [r - .016, z + .052, belt], [r - .008, z + .058, m], [r, z1 - .038, m], [r - .03, z1, m], [.1, z1, m]], 32); };
  const lock = {
    low(F, r) { const m = paint('lock'), z1 = .283; drum(F, r, z1, dim); F.ring(3, () => { F.plate(fan(r - .04, r + .235, -.30, .30, 7), .140, (x, y) => lerp(.268, .160, clamp((hypot(x, y) - r + .02) / .25, 0, 1)), m, { bevel: .014, floor: true }); F.plate(fan(r + .205, r + .262, -.26, .26, 6), .136, .160, bright, { bevel: .008, floor: true }); F.plate([[r + .04, -.030], [r + .17, -.018], [r + .17, .018], [r + .04, .030]], .20, (x) => lerp(.262, .206, clamp((x - r) / .2, 0, 1)), black, { bevel: .004 }); }, .3); },
    tall(F, r) { const m = paint('lock'), z1 = .463; drum(F, r - .03, z1, dim, glow('lock', .8)); for (const z of [.206, .318, .432]) band(F, r - .06, r + .070, z, z + .022, m, 40, .006); F.ring(5, () => { F.plate(fan(r + .010, r + .098, -.17, .17, 5), .196, .454, m, { bevel: .016, floor: true }); F.plate(fan(r + .092, r + .112, -.075, .075, 3), .226, .420, bright, { bevel: .006, floor: true }); }, .3); },
    nine(F, r) { const m = tone('lock', { rough: .16 }); drum(F, r, .338, tone('lock', { tint: -.45 })); F.ring(9, () => { post(F, r + .066, 0, .058, .190, .336, m, bright, 18); F.lathe([[.030, .336, dim], [.030, .342, dim], [0, .342, dim]], 6, [r + .066, 0, 0]); }); round(F, r + .066, .262, .021, steel, 60, 8, 1.5); },
    offset(F, r) {
      const m = paint('lock'), z0 = .182, z1 = .334; drum(F, r - .02, .338, dim); F.plate(fan(r - .06, r + .270, -.80, .80, 14), z0, z1, m, { bevel: .020, floor: true });
      for (const a of [-.54, -.18, .18, .54]) F.rot(a, () => F.plate([[r + .06, -.030], [r + .225, .012], [r + .225, .052], [r + .06, .010]], z1 - .004, z1 + .006, black, { bevel: .002 })); for (const a of [-.66, .66]) F.rot(a, () => F.bolt(r + .02, 0, z1 - .002, .034, bright, black));
      F.plate(fan(r + .058, r + .092, .98, TAU - .98, 26), .236, .284, steel, { bevel: .008, floor: true }); for (const a of [1.25, 2.3, PI, -2.3, -1.25]) F.rot(a, () => F.plate([[r - .04, -.014], [r + .07, -.010], [r + .07, .010], [r - .04, .014]], .238, .280, steel, { bevel: .005, floor: true }));
    },
    damper(F, r) { const m = tone('lock', { rough: .20 }); drum(F, r - .075, .338, dim, glow('lock', .55)); for (const [a, b] of [[.186, .208], [.316, .338]]) band(F, .24, r + .120, a, b, dim, 44, .006); round(F, r + .120, .327, .010, m, 48, 7); round(F, r + .120, .197, .010, m, 48, 7); F.ring(6, () => { coil(F, .043, .212, .314, 3, .0095, m, r + .052, 0); F.lathe([[.020, .205, bright], [.020, .318, bright]], 9, [r + .052, 0, 0]); }); },
    clutch(F, r) { const m = tone('lock', { rough: .20 }), d = tone('lock', { tint: -.5 }); drum(F, r - .02, .338, dim, glow('lock', 1)); F.plate(teeth(10, r + .010, r + .125, .10, .42), .268, .326, m, { bevel: .009, floor: true }); F.plate(teeth(10, r + .010, r + .105, .10, .42).map(([x, y]) => [x * cos(.3) - y * sin(.3), x * sin(.3) + y * cos(.3)]), .194, .250, d, { bevel: .009, floor: true }); band(F, r - .03, r + .040, .248, .270, bright, 36, .005); F.ring(5, () => F.plate([[r + .030, -.026], [r + .064, -.026], [r + .092, 0], [r + .064, .026], [r + .030, .026], [r + .050, 0]], .322, .331, glow('lock', 1), { bevel: .003 }), .2); },
    jack(F, r) {
      const m = paint('lock'), z1 = .438; drum(F, r - .055, z1, dim, glow('lock', .7)); band(F, r - .075, r + .022, .300, z1 - .008, steel, 40, .010); for (const z of [.322, .350, .378, .406]) round(F, r + .022, z, .006, dim, 40, 6); band(F, r - .07, r + .060, z1 - .026, z1, m, 40, .007);
      apart(F, 'ptfeet', 'ptfeet', null, () => { band(F, r - .04, r + .050, .196, .262, m, 40, .010); F.ring(4, () => { F.plate(fan(r + .030, r + .180, -.36, .36, 7), .178, (x, y) => lerp(.268, .208, clamp((hypot(x, y) - r - .03) / .15, 0, 1)), m, { bevel: .014, floor: true }); F.plate(fan(r + .160, r + .192, -.30, .30, 6), .180, .204, bright, { bevel: .007, floor: true }); F.plate([[r + .052, -.040], [r + .112, 0], [r + .052, .040], [r + .070, 0]], .236, (x) => lerp(.268, .240, clamp((x - r - .05) / .06, 0, 1)), white, { bevel: .003 }); }, .3); });
    },
    wind(F, r) {
      const m = tone('lock', { rough: .16, tint: .14 }), d = tone('lock', { tint: -.32 }); drum(F, r - .11, .338, dim, m); band(F, r - .12, r + .030, .186, .204, d, 40, .005); band(F, r - .12, r - .092, .318, .338, d, 36, .005); band(F, r + .104, r + .124, .300, .330, d, 48, .005); F.ring(3, () => F.plate([[r - .10, -.022], [r + .110, -.014], [r + .110, .014], [r - .10, .022]], .318, .334, d, { bevel: .005 }));
      { const st = [], n = max(40, Math.round(110 * F.k)); for (let i = 0; i <= n; i++) { const u = i / n, a = u * TAU * 3.1, q = lerp(r - .085, r + .100, u); st.push({ x: cos(a) * q, y: sin(a) * q, z: .262, ax: cos(a), ay: sin(a), w: .0065, h: .046 }); } F.sweep(st, [[-1, 1, m], [1, 1, m], [1, -1, m], [-1, -1, m]]); }      // the spring itself
      F.plate(teeth(7, r + .050, r + .142, .06, .46), .192, .222, m, { bevel: .007, floor: true }); post(F, r + .100, .012, .024, .20, .334, bright);
    },
    valve(F, r) {
      const m = paint('lock'), red = Mat.paint('accent', { rough: .3, decal: 0 }); drum(F, r - .03, .338, dim, glow('lock', 1)); band(F, r - .05, r + .034, .286, .322, steel, 40, .008); F.ring(12, () => F.bolt(r + .004, 0, .320, .013, bright, black));
      F.ring(4, () => { F.move(r - .02, 0, .246, () => F.pitch(PI / 2, () => F.lathe([[.034, 0, steel], [.034, .070, steel], [.050, .074, m], [.050, .098, m], [.036, .104, m], [.036, .128, m], [.056, .176, m], [.048, .176, black], [.024, .120, black], [0, .120, black]], 18))); F.rot(TAU / 8, () => { F.lathe([[.030, .19, dim], [.030, .214, dim], [.050, .222, red], [.050, .300, red], [.036, .312, red], [.014, .314, bright], [.014, .332, bright], [0, .332, bright]], 16, [r + .058, 0, 0]); }); }, .3);
    },
    piston(F, r) {
      const m = paint('lock'); drum(F, r - .035, .338, dim); band(F, r - .05, r + .020, .306, .334, m, 40, .007);
      F.ring(5, () => F.move(r - .05, 0, .250, () => F.pitch(PI / 2, () => F.lathe([[.056, 0, dim], [.056, .078, dim], [.064, .082, m], [.064, .100, m], [.054, .106, m], [.030, .106, black]], 18))), .3);
      apart(F, 'pthead', 'pthead', null, () => F.ring(5, () => { F.move(r + .02, 0, .250, () => F.pitch(PI / 2, () => F.lathe([[.024, 0, bright], [.024, .110, bright]], 12))); F.plate(fan(r + .124, r + .176, -.17, .17, 5), .196, .304, m, { bevel: .013, floor: true }); F.plate(fan(r + .170, r + .186, -.12, .12, 4), .216, .284, bright, { bevel: .005, floor: true }); }, .3));
    },
    eddy(F, r) {
      const m = tone('lock', { rough: .2 }), cu = tone('lock', { rough: .24, tint: -.18 }), wire = z0 => { const p = [[.020, z0, dim]]; for (let i = 0; i < 5; i++) { const z = z0 + .006 + i * .021; p.push([.052, z + .002, cu], [.060, z + .010, cu], [.052, z + .018, cu]); } p.push([.030, z0 + .112, dim], [.030, z0 + .124, bright], [.018, z0 + .130, bright], [0, z0 + .130, bright]); return p; };
      drum(F, r - .03, .330, dim, glow('lock', 1)); band(F, r - .05, r + .125, .184, .202, dim, 48, .006); round(F, r + .125, .193, .009, m, 48, 7); round(F, r - .055, .332, .011, m, 40, 7);
      F.ring(8, () => { F.lathe(wire(.202), 16, [r + .066, 0, 0]); F.plate([[r - .040, -.012], [r + .020, -.012], [r + .020, .012], [r - .040, .012]], .300, .318, steel, { bevel: .004, floor: true }); });
    }
  };

  // one turn of wire round a pole
  const band2 = (F, q, m) => { for (const s of [-1, 1]) F.plate(fan(q - .009, q + .009, s > 0 ? .115 : -.375, s > 0 ? .375 : -.115, 5), .168, .304, m, { bevel: .004, floor: true }); };
  // one of the three plates of 裝甲環: it can come off
  function plateOf(F) { const m = paint('ring'), d = tone('ring', { tint: -.5, rough: .5 }), warn = Mat.paint('accent', { rough: .34, decal: 0 });
        F.plate(fan(.765, 1.030, -.97, .97, 22), .150, .306, m, { bevel: .034, floor: true }); for (const a of [-.80, 0, .80]) F.rot(a, () => F.bolt(.885, 0, .302, .036, steel, black)); F.plate(fan(.815, .955, .16, .62, 8), .302, .314, d, { bevel: .007 }); F.plate(fan(.815, .955, -.62, -.16, 8), .302, .314, d, { bevel: .007 }); for (const a of [-.30, -.18, -.06, .06, .18, .30]) F.plate([[1.020, a - .030], [1.040, a - .022], [1.040, a + .004], [1.020, a - .004]].map(([q, w]) => pol(q, w)), .196, .262, warn, { bevel: .003, floor: true });
  }
  /* ======================================== 配重環 ======================================== */
  const ring = {
    light(F) { const m = tone('ring', { rough: .20 }), d = tone('ring', { tint: -.35 }); band(F, .870, .930, .222, .286, m, 72, .010); band(F, .505, .545, .240, .290, d, 48, .008); F.ring(8, () => { F.plate([[.54, -.015], [.875, -.062], [.875, -.030], [.56, .006]], .240, .276, m, { bevel: .007, floor: true }); F.plate([[.56, -.006], [.875, .030], [.875, .062], [.54, .015]], .240, .276, m, { bevel: .007, floor: true }); F.lathe([[.018, .226, bright], [.018, .290, bright], [0, .290, bright]], 8, [.900, 0, 0]); }); },
    heavy(F) {
      const m = tone('ring', { rough: .34 }), d = tone('ring', { tint: -.55, rough: .5 }), gold = Mat.steel('accent', { rough: .2 }); F.lathe([[.505, .300, m], [.505, .200, m], [.560, .152, m], [.905, .146, m], [.950, .172, m], [.955, .212, m], [.938, .220, d], [.938, .236, d], [.955, .244, m], [.950, .284, m], [.930, .300, m], [.850, .300, m], [.842, .290, d], [.826, .290, d], [.818, .300, m], [.620, .300, m], [.612, .290, d], [.596, .290, d], [.588, .300, m], [.505, .300, m]], 72);
      F.ring(6, () => { F.bolt(.72, 0, .298, .040, steel, black); F.plate(fan(.655, .785, .30, .75, 6), .296, .308, d, { bevel: .006 }); F.plate([[.690, .47], [.735, .47], [.735, .60], [.690, .60]].map(([q, a]) => pol(q, a)), .304, .312, gold, { bevel: .003 }); });
    },
    fly(F) { const m = tone('ring', { rough: .16 }), d = tone('ring', { tint: -.4 }); F.lathe([[.840, .292, m], [.840, .176, m], [.852, .160, m], [.948, .160, m], [.962, .176, m], [.962, .286, m], [.946, .302, m], [.910, .302, m], [.902, .294, d], [.890, .294, d], [.882, .302, m], [.852, .302, m], [.840, .292, m]], 76); band(F, .505, .565, .232, .292, d, 44, .010); F.ring(5, () => F.sweep(F.spine([[.55, 0, .262, .050, .016], [.66, .055, .262, .034, .014], [.76, .075, .262, .034, .014], [.852, .060, .262, .050, .016]], 10), round6(m))); F.ring(20, () => F.plate([[.930, -.020], [.972, -.014], [.972, .014], [.930, .020]], .196, .264, d, { bevel: .005, floor: true })); },
    saw(F) { const m = paint('ring'); band(F, .560, .850, .226, .284, dim, 60, .010); F.ring(20, () => F.plate([pol(.832, -.012), pol(.985, .118), pol(.976, .152), pol(.900, .206), pol(.832, .306)], .230, .286, bright, { bevel: .011, floor: true })); band(F, .790, .868, .280, .300, m, 64, .006); band(F, .505, .570, .240, .296, m, 44, .008); F.ring(10, () => F.plate(fan(.610, .745, -.13, .13, 5), .280, .292, m, { bevel: .007 })); },
    bumper(F) { const tyre = Mat.matte('dark', { tint: -.20, rough: .94, decal: 0 }), m = paint('ring'); round(F, .885, .232, .076, tyre, 72, 14, .92); F.ring(28, () => F.plate([[.925, -.020], [.974, -.015], [.974, .015], [.925, .020]], .182, .282, tyre, { bevel: .010, floor: true })); round(F, .866, .298, .013, m, 72, 7); band(F, .505, .575, .232, .290, dim, 44, .008); F.ring(6, () => F.plate([[.56, -.046], [.84, -.030], [.84, .030], [.56, .046]], .236, .284, m, { bevel: .010, floor: true })); },
    roller(F) {
      const m = tone('ring', { rough: .15 }), d = tone('ring', { tint: -.4 }); F.lathe([[.560, .294, steel], [.560, .214, steel], [.700, .214, steel], [.716, .226, steel], [.704, .254, steel], [.716, .282, steel], [.700, .294, steel], [.560, .294, steel]], 60); band(F, .505, .570, .236, .290, dim, 40, .008); F.ring(18, () => F.ball(.764, 0, .254, .040, bright, 10, 7));
      F.begin('free', 'free'); F.lathe([[.812, .282, m], [.824, .254, m], [.812, .226, m], [.826, .206, m], [.930, .206, m], [.950, .222, m], [.950, .286, m], [.930, .302, m], [.826, .302, m], [.812, .282, m]], 76); F.ring(12, () => { F.plate(fan(.850, .915, -.13, .13, 5), .298, .308, bright, { bevel: .004 }); F.plate([[.940, -.026], [.962, -.018], [.962, .018], [.940, .026]], .232, .276, d, { bevel: .004, floor: true }); }); F.begin('body');
    },
    wing(F) { const m = paint('ring'), d = tone('ring', { tint: -.35 }); band(F, .505, .580, .226, .296, dim, 44, .010); F.ring(9, () => { const st = []; for (let i = 0; i <= 8; i++) { const t = i / 8, r = lerp(.565, .935, t), a = t * t * .62, w = lerp(.070, .115, t); st.push({ x: cos(a) * r, y: sin(a) * r, z: lerp(.262, .236, t), ax: -sin(a + .5), ay: cos(a + .5), w, h: .014 }); } F.sweep(st, [[-1, 2.6, m], [0, 1.0, m], [1, -2.2, m], [1.02, -3.1, d], [0, -.4, d], [-1, 1.6, d]]); }); band(F, .905, .940, .214, .238, d, 72, .006); F.ring(9, () => F.dome(.545, 0, .294, .016, .012, bright, 8, 3), .35); },
    swing(F) {
      const m = tone('ring', { rough: .22 }), d = tone('ring', { tint: -.5 }); band(F, .505, .620, .206, .290, dim, 52, .010); round(F, .612, .284, .010, m, 52, 7); F.ring(4, () => { F.bolt(.565, 0, .288, .034, steel, black); F.plate([[.60, -.050], [.70, -.036], [.70, .036], [.60, .050]], .226, .270, steel, { bevel: .008, floor: true }); });
      apart(F, 'ptmass', 'ptmass', null, () => F.ring(4, () => { F.plate([[.62, -.026], [.84, -.020], [.84, .020], [.62, .026]], .234, .262, bright, { bevel: .006, floor: true }); F.plate(fan(.800, 1.050, -.36, .36, 10), .162, .300, m, { bevel: .030, floor: true }); F.plate(fan(.850, 1.000, -.27, .27, 8), .296, .308, d, { bevel: .006 }); F.lathe([[.052, .300, bright], [.052, .312, bright], [.036, .318, m], [0, .318, m]], 18, [.925, 0, 0]); F.plate(fan(1.044, 1.058, -.22, .22, 6), .200, .262, bright, { bevel: .005, floor: true }); }));
    },
    fluid(F) {
      const d = tone('ring', { tint: -.62, rough: .34 }), chrome = Mat.steel('ring', { rough: .05, tint: .28, decal: 0 }), glass = Mat.plastic('ring', { rough: .08, coat: 1, tint: -.2, decal: 0 }); F.lathe([[.640, .296, steel], [.620, .284, steel], [.620, .206, d], [.660, .166, d], [.900, .160, d], [.950, .200, d], [.955, .284, steel], [.938, .300, steel], [.920, .292, steel], [.915, .230, d], [.880, .200, d], [.690, .200, d], [.660, .230, d], [.655, .288, steel], [.640, .296, steel]], 76); band(F, .505, .625, .226, .280, dim, 44, .008);
      apart(F, 'ptflow', 'ptflow', null, () => { const n = Math.round(96 * (F.k < 1 ? .6 : 1)), st = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, h = .5 + .5 * sin(a * 2 + .6) * .75 + .12 * sin(a * 7), q = .787 + .010 * sin(a * 5); st.push({ x: cos(a) * q, y: sin(a) * q, z: .236 + .030 * h, ax: cos(a), ay: sin(a), w: .098 + .012 * h, h: .026 + .022 * h }); } F.sweep(st, Array.from({ length: 10 }, (_, i) => { const t = PI - i / 10 * TAU; return [cos(t), sin(t), chrome]; }), { caps: false }); });
      F.ring(6, () => F.plate(fan(.640, .936, -.040, .040, 3), .286, .306, glass, { bevel: .006 })); F.ring(6, () => F.bolt(.930, 0, .296, .020, bright, black), .52);
    },
    armor(F) {
      band(F, .505, .570, .232, .292, dim, 44, .008); band(F, .700, .760, .220, .280, steel, 60, .008); F.ring(6, () => F.plate([[.56, -.034], [.72, -.026], [.72, .026], [.56, .034]], .236, .272, steel, { bevel: .007, floor: true })); F.ring(6, () => F.bolt(.730, 0, .278, .020, black, bright), .52);
      for (let k = 0; k < 3; k++) apart(F, 'ptplate' + k, 'ptplate', { k }, () => F.rot(k * TAU / 3, () => plateOf(F)));
    },
    magnet(F) {
      const m = paint('ring'), n = Mat.paint('white', { rough: .26, tint: -.04, decal: 0 }), cu = tone('ring', { tint: -.45, rough: .3 }); band(F, .505, .580, .226, .292, dim, 44, .009); band(F, .680, .740, .206, .270, steel, 60, .009); F.ring(6, () => F.plate([[.56, -.040], [.70, -.030], [.70, .030], [.56, .040]], .232, .270, dim, { bevel: .007, floor: true }));
      F.ring(6, () => {      // horseshoes: two poles that look outwards
        for (const s of [-1, 1]) { F.plate(fan(.735, .905, s > 0 ? .13 : -.36, s > 0 ? .36 : -.13, 5), .176, .296, m, { bevel: .018, floor: true }); F.plate(fan(.905, .985, s > 0 ? .15 : -.35, s > 0 ? .35 : -.15, 5), .180, .292, n, { bevel: .014, floor: true }); }
        F.plate(fan(.725, .800, -.36, .36, 8), .176, .296, m, { bevel: .016, floor: true }); for (const q of [.825, .850, .875]) band2(F, q, cu);
      });
    },
    hook(F) {
      const m = tone('ring', { rough: .20 }), d = tone('ring', { tint: -.5 }); band(F, .505, .570, .232, .292, dim, 44, .008); F.lathe([[.690, .290, m], [.690, .214, m], [.706, .200, m], [.834, .200, m], [.850, .216, m], [.850, .286, m], [.834, .300, m], [.706, .300, m], [.690, .290, m]], 72); F.ring(6, () => F.plate([[.56, -.036], [.70, -.026], [.70, .026], [.56, .036]], .236, .276, steel, { bevel: .008, floor: true }));
      F.ring(4, () => { F.plate([pol(.800, -.34), pol(.960, -.26), pol(1.045, -.06), pol(1.080, .18), pol(1.050, .40), pol(.985, .53), pol(1.000, .38), pol(.992, .22), pol(.950, .10), pol(.890, .06), pol(.800, .12)], .206, .296, m, { bevel: .018, floor: true }); F.plate([pol(1.030, .30), pol(1.050, .40), pol(.978, .55), pol(1.000, .40)], .214, .290, bright, { bevel: .006, floor: true }); F.rot(-.10, () => F.bolt(.880, 0, .292, .040, steel, black)); F.plate(fan(.735, .805, .30, 1.02, 8), .296, .306, d, { bevel: .005 }); });
    }
  };

  /* ======================================== what shows from above ========================================
     The ratchet and the tip sit under the blades. Their claws come up through the middle and hold the collar round the emblem,
     and the axle's head is the rim of the emblem: so the camera above the arena sees all three changes. */
  const crown = {
    low(F, a, b, z) { const m = paint('lock'); F.ring(3, () => { F.plate(fan(a - .004, b + .014, -.30, .30, 7), z - .02, z + .020, m, { bevel: .007 }); F.plate(fan(a + .010, b - .008, -.20, .20, 5), z + .016, z + .025, black, { bevel: .003 }); }); },
    tall(F, a, b, z) { const m = paint('lock'); F.ring(5, () => { F.plate(fan(a, b + .006, -.150, .150, 5), z - .02, z + .046, m, { bevel: .010 }); F.plate(fan(a + .014, b - .010, -.085, .085, 3), z + .042, z + .052, bright, { bevel: .003 }); }); },
    nine(F, a, b, z) { const m = tone('lock', { rough: .16 }), r = (a + b) / 2, q = min(.032, (b - a) * .56); F.ring(9, () => { post(F, r, 0, q, z - .02, z + .036, m, bright, 14); F.lathe([[q * .5, z + .034, black], [q * .5, z + .038, black], [0, z + .038, black]], 6, [r, 0, 0]); }); },
    offset(F, a, b, z) { const m = paint('lock'); band(F, a + .006, b - .006, z - .02, z + .012, steel, 44, .006); F.plate(fan(a - .006, b + .024, -.78, .78, 14), z - .02, z + .038, m, { bevel: .012 }); for (const q of [-.5, 0, .5]) F.rot(q, () => F.plate([[a + .012, -.012], [b + .004, -.010], [b + .004, .010], [a + .012, .012]], z + .034, z + .042, black, { bevel: .002 })); },
    damper(F, a, b, z) { const m = tone('lock', { rough: .20 }), r = (a + b) / 2, w = (b - a) / 2; for (const q of [a + w * .22, b - w * .22]) round(F, q, z + .006, .0095, m, 44, 7); F.ring(6, () => { for (const s of [-.045, 0, .045]) F.plate([[r - w * .8, s - .0075], [r + w * .8, s - .0035], [r + w * .8, s + .0055], [r - w * .8, s + .0015]], z, z + .020, m, { bevel: .004 }); }); },
    clutch(F, a, b, z) { const m = tone('lock', { rough: .20 }); F.ring(10, () => F.plate([pol(a + (b - a) * .3, -.02), pol(b + .022, .30), pol(b + .006, .42), pol(a + (b - a) * .3, .50)], z - .02, z + .026, m, { bevel: .006 })); band(F, a - .002, a + (b - a) * .45, z - .02, z + .030, m, 40, .005); },
    jack(F, a, b, z) { const m = paint('lock'); band(F, a + .004, b - .010, z - .02, z + .010, steel, 40, .005); apart(F, 'ptclaws', 'ptclaws', null, () => F.ring(4, () => { F.plate(fan(a + .002, b + .016, -.26, .26, 7), z - .012, z + .026, m, { bevel: .008 }); F.plate([[b - .034, -.026], [b - .004, 0], [b - .034, .026], [b - .024, 0]], z + .022, z + .031, white, { bevel: .002 }); }, .3)); },
    wind(F, a, b, z) { const m = tone('lock', { rough: .16 }), n = max(30, Math.round(76 * F.k)), st = []; for (let i = 0; i <= n; i++) { const u = i / n, q = u * TAU * 2.6, r = lerp(a + .006, b - .008, u); st.push({ x: cos(q) * r, y: sin(q) * r, z: z + .008, ax: cos(q), ay: sin(q), w: .0050, h: .016 }); } F.sweep(st, [[-1, 1, m], [1, 1, m], [1, -1, m], [-1, -1, m]]); F.ring(7, () => F.plate([pol(b - .012, -.02), pol(b + .024, .26), pol(b + .006, .36), pol(b - .012, .40)], z - .02, z + .014, m, { bevel: .004 })); },
    valve(F, a, b, z) { const m = paint('lock'); band(F, a, b - .008, z - .02, z + .014, steel, 44, .006); F.ring(4, () => { F.lathe([[.030, z - .01, m], [.030, z + .026, m], [.020, z + .032, m], [.017, z + .022, black], [0, z + .022, black]], 16, [(a + b) / 2, 0, 0]); F.rot(TAU / 8, () => F.plate(fan(a + .008, b + .006, -.20, .20, 5), z + .004, z + .024, m, { bevel: .006 })); }, .3); },
    piston(F, a, b, z) { const m = paint('lock'); band(F, a, a + (b - a) * .55, z - .02, z + .018, dim, 40, .006); F.ring(5, () => { F.plate([[a + .004, -.020], [b - .004, -.020], [b - .004, .020], [a + .004, .020]], z - .01, z + .026, bright, { bevel: .007 }); F.plate(fan(b - .016, b + .020, -.20, .20, 5), z - .02, z + .034, m, { bevel: .007 }); }, .3); },
    eddy(F, a, b, z) { const m = tone('lock', { rough: .20 }), r = (a + b) / 2, q = min(.030, (b - a) * .5); F.ring(8, () => { F.move(r, 0, 0, () => { for (const [w, h] of [[q, .012], [q * .72, .022], [q * .44, .030]]) F.torus(w, .0055, z + h, m, 14, 6); }); post(F, r, 0, q * .26, z - .01, z + .036, bright); }); }
  };
  // tops without the common middle: where their own one offers a seat [from, to, height]
  const SEAT = { worldpressColossus: [.590, .700, .632], omniObserver: [.455, .508, .585], taijiMysticWheel: [.676, .736, .532], chronoClock: [.732, .790, .588], spider: [.396, .456, .486], drill: [.326, .386, .728], lotus: [.246, .302, .676], drum: [.378, .430, .730], gate: [.446, .500, .622], roulette: [.326, .386, .602],
    pudding: [.738, .788, .436], puffer: [.735, .790, .500], octopus: [.600, .655, .598], rabbit: [.540, .598, .558], lion: [.530, .585, .642], rocket: [.452, .508, .662], ninja: [.384, .432, .558], saucer: [.555, .615, .650], boxer: [.420, .478, .512] };
  function seat(F, key) { const S = SEAT[key], k = F.kit || {}; if (!S || !k.lock && !k.tip) return; F.begin('body'); if (k.lock) crown[k.lock](F, ...S); if (k.tip) round(F, S[0] - .012, S[2] + .004, .0125, tone('tip', { rough: .16 }), 56, 8); }

  /* ======================================== what moves ========================================
     The rules say how far (parts-v13.js: ptA, ptB, ptC of a top); on a card everything is as it starts, in the exploded view
     (o.demo: seconds) it is shown going back and forth. `poke` is a stroke of the piston, set by the effects. */
  const pokes = new WeakMap(), poke = t => pokes.set(t, performance.now()), sway = (d, w = 3.4) => { const u = (d % w) / w, e = v => v * v * (3 - 2 * v); return u < .38 ? 1 : u < .50 ? 1 - e((u - .38) / .12) : u < .88 ? 0 : e((u - .88) / .12); };
  function pose(p, q, t, ang, demo) {
    const on = t?.ptKit, u = f => on ? t[f] : demo !== undefined ? sway(demo) : 1;
    switch (p.anim) {
      case 'ptmass': { const v = u('ptA'); q.s = .855 + .160 * v; break; }
      case 'ptflow': q.own = on ? ang * .8 : demo !== undefined ? demo * 1.5 : null; break;
      case 'ptplate': if (on && p.k >= t.ptA) q.hide = true; break;
      case 'ptfeet': { const v = u('ptB'); q.s = 1.10 - .16 * v; q.z = .075 * v - .030; break; }
      case 'ptclaws': { const v = u('ptB'); q.s = 1.10 - .10 * v; q.z = .016 * v; break; }
      case 'ptneedle': q.z = .052 * u('ptC') - .030 * (1 - u('ptC')); break;
      case 'ptshoes': q.z = .034 * (1 - u('ptC')); break;
      case 'pthead': { const d = on ? (performance.now() - (pokes.get(t) ?? -1e9)) / 260 : demo !== undefined ? (demo % 1.7) / .26 : 9; q.s = on && t.ptBt > 0 ? .90 : d < 1 ? 1 + .22 * (1 - d) * (1 - d) : 1; break; }
    }
    q.sz = 1 / q.s;
  }

  /* ======================================== putting them on ======================================== */
  const cache = new Map(); function kitOf(c) { const code = c?.pt; if (!code) return null; if (cache.has(code)) return cache.get(code); const k = AP.read(code); if (cache.size > 600) cache.clear(); cache.set(code, k); return k; }
  const tones = c => { const k = kitOf(c) || {}; return [TONE.ring[k.ring] || '#8a94a8', TONE.lock[k.lock] || '#8a94a8', TONE.tip[k.tip] || '#8a94a8', c?.accent || '#ffffff']; };

  /* a top that is round all over would hide its ring: there the ring is a little wider than the blades */
  const TITAN = 'worldpressColossus', widths = new Map([[TITAN, 1.145]]); function wide(c) { const key = window.ArenaForge.designOf({ c }); let w = widths.get(key); if (w) return w; /* the giant's stands out from under its walls */ const s = K.shape(key); let gap = 0; for (let i = 0; i < 180; i++) if (s.rho(i / 180 * TAU) < .93) gap++; const q = clamp((.58 - gap / 180) / .44, 0, 1); widths.set(key, w = 1 + .09 * q * q * (3 - 2 * q)); return w; }

  /* one part alone: for the cards and for the exploded view. `own` = the top whose own part is wanted when id is '' */
  const nail = F => { const iron = Mat.steel('dark', { rough: .4, tint: .3 }); F.lathe([[0, 0, iron], [.022, .004, iron], [.045, .04, iron], [.050, .085, iron], [.085, .095, iron], [.090, .13, iron], [.05, .14, iron], [.034, .15, iron], [.034, .19, iron], [0, .19, iron]], 24); };
  const models = new Map(), VIEW = { ring: { half: 1.10, z: .24 }, lock: { half: .74, z: .26 }, tip: { half: .37, z: .095 } };
  function model(slot, id, c = {}) {
    const key = id ? `${slot}:${id}` : `${slot}:own:${c.combo}:${c.shape === 'wooden' ? 'w' : ''}`; let m = models.get(key); if (m && m.gl === A3.state.gl && !A3.state.lost) return m; if (!A3.boot()) return null;
    const F = new K.Forge(1); if (id) ({ ring, lock, tip })[slot][id](F, .335); else if (slot === 'ring') return null; else if (c.shape === 'wooden') { if (slot !== 'tip') return null; nail(F); } else { K.core(F, { ...c, pt: '', ptOnly: slot }); if (slot === 'tip') cap(F); } F.end(); if (!F.parts.length) return null;
    m = { ...A3.upload({ mesh: F.finish(slot === 'tip' ? 96 : 144, slot === 'tip'), painter: null, shade: slot !== 'tip' }), gl: A3.state.gl }; models.set(key, m); return m;
  }
  document.addEventListener('webglcontextlost', () => models.clear(), true);
  const palette = (slot, id, c = {}) => { const mix = K.mixc; return [c.metal || '#d6e6f5', c.primary || '#36c9ff', c.secondary || '#143f8f', c.accent || '#f3fbff', mix(mix(c.primary || '#36c9ff', c.secondary || '#143f8f', .5), '#0b101b', .84), mix(c.primary || '#36c9ff', '#ffffff', .45), mix(c.secondary || '#143f8f', '#000000', .35), '#f6f8fb', ...['ring', 'lock', 'tip'].map(s => s === slot && id ? TONE[s][id] : '#8a94a8'), c.accent || '#ffffff']; };
  /* a job for Arena3D.draw. o: size, inc, angle, half, lit (0 … 1: a rim of light), free (how far a loose ring has turned) */
  function job(slot, id, c, o = {}) {
    const m = model(slot, id, c); if (!m) return null; const V = VIEW[slot], inc = o.inc ?? .82, half = o.half || V.half; return { model: m, fill: o.fill ?? (slot === 'tip' ? 1.1 : .35), size: o.size || 160, pal: palette(slot, id, c), K: 1, time: 0, lean: o.lean || 0, prec: o.prec || 0, angle: () => o.angle ?? .5, view: { inc, half, ox: 0, oy: V.z * sin(inc), persp: o.persp ?? .10 }, pose: (p, q) => { if (p.anim === 'free') q.own = (o.free ?? (o.angle ?? .5) * .25); else pose(p, q, null, o.angle ?? .5, o.demo); }, fx: { rim: TONE[slot][id] || '#ffffff', rimA: o.lit || 0, glow: 1 } };
  }

  window.ArenaPartForge = {
    of: kitOf, tones, TONE, RISE, ring(F, id, c) { const w = c ? wide(c) : 1; w > 1.004 ? F.scale(w, w, w > 1.1 ? 1.32 : 1, () => ring[id]?.(F)) : ring[id]?.(F); }, lock: (F, id, r) => lock[id]?.(F, r), tip: (F, id) => tip[id]?.(F), rise: id => RISE[id] || 0, wide, crown: (F, id, a, b, z) => crown[id]?.(F, a, b, z), seat, model, job, palette, VIEW, pose, poke, plate: plateOf
  };
  /* phones that draw flat models (top-models-v3.js): the ring looks out from under the blades, claws and rim lie on the middle */
  const V = window.ArenaModels; if (V?.render) {
    const CLAWS = { low: 3, tall: 5, nine: 9, offset: 1, damper: 6, clutch: 10, jack: 4, wind: 7, valve: 4, piston: 5, eddy: 8 };
    const under = (g, k, r, a, t) => {
      const c = TONE.ring[k.ring]; g.rotate(a); if (k.ring === 'saw') { g.fillStyle = '#e6edf6'; g.beginPath(); for (let i = 0; i < 40; i++) { const q = i / 40 * TAU, R = r * (i % 2 ? 1.12 : .98); g[i ? 'lineTo' : 'moveTo'](cos(q) * R, sin(q) * R); } g.fill(); }
      const seg = (n, w, R, l, css, from = 0) => { g.strokeStyle = css; g.lineWidth = r * w; for (let i = 0; i < n; i++) { const q = i / n * TAU + from; g.beginPath(); g.arc(0, 0, r * R, q - l / 2, q + l / 2); g.stroke(); } };
      if (k.ring === 'swing') { const o = t.ptKit ? t.ptA : 1; seg(1, .06, .94, TAU, '#3a4254'); seg(4, .20, .94 + .16 * o, .62, c); seg(4, .05, 1.0 + .16 * o, .40, '#fff2dc'); return; }
      if (k.ring === 'armor') { const n = t.ptKit ? t.ptA : 3; seg(1, .07, .96, TAU, '#9aa6b8'); for (let i = 0; i < n; i++) { seg(1, .20, 1.03, 1.9, c, i * TAU / 3); seg(1, .05, 1.05, .8, '#e9efc8', i * TAU / 3); } return; }
      if (k.ring === 'hook') { seg(1, .10, .97, TAU, c); g.fillStyle = c; for (let i = 0; i < 4; i++) { const q = i / 4 * TAU; g.beginPath(); g.arc(0, 0, r * 1.18, q, q + .62); g.arc(0, 0, r * 1.02, q + .50, q - .25, true); g.closePath(); g.fill(); } return; }
      if (k.ring === 'magnet') { seg(12, .17, .99, .36, c); seg(12, .08, 1.09, .30, '#f2f5fb'); return; }
      g.strokeStyle = k.ring === 'bumper' ? '#15171e' : c; g.lineWidth = r * ({ light: .07, heavy: .20, bumper: .18 }[k.ring] || .13); g.beginPath(); g.arc(0, 0, r * .98, 0, TAU); g.stroke();
      g.strokeStyle = k.ring === 'bumper' ? c : '#ffffffb0'; g.lineWidth = r * .035; const n = { fly: 5, roller: 12, wing: 9, heavy: 6 }[k.ring] || 8; for (let i = 0; i < n; i++) { const q = i / n * TAU; g.beginPath(); g.arc(0, 0, r * 1.02, q, q + 2.2 / n); g.stroke(); }
    };
    const over = (g, k, r, a) => { g.rotate(a); if (k.lock) { const n = CLAWS[k.lock], w = n === 1 ? 1.6 : 2.6 / n; g.strokeStyle = TONE.lock[k.lock]; g.lineWidth = r * .09; for (let i = 0; i < n; i++) { const q = i / n * TAU; g.beginPath(); g.arc(0, 0, r * .40, q - w / 2, q + w / 2); g.stroke(); } } if (k.tip) { g.strokeStyle = TONE.tip[k.tip]; g.lineWidth = r * .05; g.beginPath(); g.arc(0, 0, r * .315, 0, TAU); g.stroke(); } };
    window.ArenaModels = Object.freeze({ ...V, render(g, t, opts = {}) {
      const k = t?.c && !t.out && !t.burst && kitOf(t.c); if (!k || t.phaseInvisible || !opts.preview && (typeof time === 'number' && time < .55)) return V.render(g, t, opts);
      const r = max(4, +t.r || 16), a = +t.angle || 0, draw = f => { g.save(); try { g.translate(+t.x || 0, +t.y || 0); f(g, k, r, a, t); } finally { g.restore(); } }; if (k.ring) draw(under); V.render(g, t, opts); if (k.lock || k.tip) draw(over);
    } });
  }
  document.documentElement.dataset.partsForge = 'v13';
})();
