/* Parts forge V13 — the changeable parts as solid models (rules in parts-v13.js).
   They are built in the same units and at the same heights as the tops themselves (blade radius = 1, the floor at z = 0,
   the blades' underside at .305 … .345), so a part looks the same on its card, in the exploded view and on the top.
   Each part has a colour of its own; they take the four extra places of the palette in arena3d-gl.js (ring, lock, tip, lit).
   core() in top-forge-v7.js asks here for everything that hangs under the blades. */
(() => {
  const K = window.ArenaForgeKit, A3 = window.Arena3D, AP = window.ArenaParts; if (!K || !A3 || !AP) return;
  const { Mat, TAU, PI, clamp, lerp, pol, fan, round6 } = K, { sin, cos, abs, min, max, hypot, atan2 } = Math;
  const TONE = {
    ring: { light: '#7fdcff', heavy: '#5d6a80', fly: '#eab548', saw: '#ff4b30', bumper: '#ff4668', roller: '#3f94ff', wing: '#3fe0b8' },
    lock: { low: '#ff8a30', tall: '#8a72ff', nine: '#38b6ff', offset: '#ff4040', damper: '#ffd02e', clutch: '#3ddc86' },
    tip: { flat: '#ff5a4a', rubber: '#ff3f66', gear: '#ffb52e', hexa: '#9fb2cc', ball: '#5ccfff', needle: '#c9a6ff', bearing: '#2f9bff', dish: '#ff86c2', spring: '#ff7a2e' }
  };
  const RISE = { low: -.055, tall: .125 };                                   // how much lower or higher the blades sit
  const steel = Mat.steel('metal', { rough: .17 }), bright = Mat.steel('white', { rough: .10 }), dim = Mat.gunmetal('dark', { tint: .16, rough: .38 }), black = Mat.matte('dark', { tint: -.35, decal: 0 }), white = Mat.plastic('white', { rough: .30, tint: -.08 });
  const tone = (slot, o) => Mat.steel(slot, { rough: .26, decal: 0, ...o }), paint = (slot, o) => Mat.paint(slot, { rough: .28, decal: 0, ...o }), glow = (slot, g = .9) => Mat.glow(slot, g, { coat: 1 });
  const round = (F, r, z, tube, m, seg = 40, rows = 10, sq = 1) => F.torus(r, tube, z, m, seg, rows, sq);
  const post = (F, x, y, r, z0, z1, m, cap = m, seg = 14) => F.lathe([[r * .9, z0, m], [r, z0 + r * .16, m], [r, z1 - r * .30, m], [r * .72, z1, cap], [0, z1, cap]], seg, [x, y, 0]);
  /* a real coil: a wire swept round and up */
  function coil(F, R, z0, z1, turns, wire, m, x = 0, y = 0) { const n = max(18, Math.round(turns * (F.k < 1 ? 12 : 22))), st = []; for (let i = 0; i <= n; i++) { const a = i / n * turns * TAU; st.push({ x: x + cos(a) * R, y: y + sin(a) * R, z: lerp(z0, z1, i / n), ax: cos(a), ay: sin(a), w: wire, h: wire }); } F.sweep(st, Array.from({ length: 8 }, (_, i) => { const t = PI - i / 8 * TAU; return [cos(t), sin(t), m]; })); }
  const teeth = (n, r0, r1, sharp = .5, hook = 0) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, s = TAU / n; p.push(pol(r0, a), pol(r1, a + s * (.5 - sharp * .5 + hook)), pol(r1, a + s * (.5 + sharp * .5 + hook * .6)), pol(r0, a + s * .98)); } return p; };
  // a ring-shaped plate that stands on its own: outside, top, inside, bottom
  const band = (F, r0, r1, z0, z1, m, seg = 56, b = .010) => F.lathe([[r0, z0 + b, m], [r0 + b, z0, m], [r1 - b, z0, m], [r1, z0 + b, m], [r1, z1 - b, m], [r1 - b, z1, m], [r0 + b, z1, m], [r0, z1 - b, m], [r0, z0 + b, m]], seg);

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
    spring(F) { const m = tone('tip', { rough: .18 }); F.lathe([[0, 0, white], [.070, 0, white], [.110, .008, white], [.118, .022, white], [.108, .032, dim], [.052, .034, dim]], 26); F.lathe([[.050, .03, steel], [.050, .112, steel]], 14); coil(F, .112, .040, .112, 3.2, .0165, m); F.lathe([[.050, .112, dim], [.136, .112, dim], [.142, .118, dim], [.142, .126, dim]], 26); shaft(F, .122, paint('tip'), .140); }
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
    clutch(F, r) { const m = tone('lock', { rough: .20 }), d = tone('lock', { tint: -.5 }); drum(F, r - .02, .338, dim, glow('lock', 1)); F.plate(teeth(10, r + .010, r + .125, .10, .42), .268, .326, m, { bevel: .009, floor: true }); F.plate(teeth(10, r + .010, r + .105, .10, .42).map(([x, y]) => [x * cos(.3) - y * sin(.3), x * sin(.3) + y * cos(.3)]), .194, .250, d, { bevel: .009, floor: true }); band(F, r - .03, r + .040, .248, .270, bright, 36, .005); F.ring(5, () => F.plate([[r + .030, -.026], [r + .064, -.026], [r + .092, 0], [r + .064, .026], [r + .030, .026], [r + .050, 0]], .322, .331, glow('lock', 1), { bevel: .003 }), .2); }
  };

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
    wing(F) { const m = paint('ring'), d = tone('ring', { tint: -.35 }); band(F, .505, .580, .226, .296, dim, 44, .010); F.ring(9, () => { const st = []; for (let i = 0; i <= 8; i++) { const t = i / 8, r = lerp(.565, .935, t), a = t * t * .62, w = lerp(.070, .115, t); st.push({ x: cos(a) * r, y: sin(a) * r, z: lerp(.262, .236, t), ax: -sin(a + .5), ay: cos(a + .5), w, h: .014 }); } F.sweep(st, [[-1, 2.6, m], [0, 1.0, m], [1, -2.2, m], [1.02, -3.1, d], [0, -.4, d], [-1, 1.6, d]]); }); band(F, .905, .940, .214, .238, d, 72, .006); F.ring(9, () => F.dome(.545, 0, .294, .016, .012, bright, 8, 3), .35); }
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
    clutch(F, a, b, z) { const m = tone('lock', { rough: .20 }); F.ring(10, () => F.plate([pol(a + (b - a) * .3, -.02), pol(b + .022, .30), pol(b + .006, .42), pol(a + (b - a) * .3, .50)], z - .02, z + .026, m, { bevel: .006 })); band(F, a - .002, a + (b - a) * .45, z - .02, z + .030, m, 40, .005); }
  };
  // tops without the common middle: where their own one offers a seat [from, to, height]
  const SEAT = { omniObserver: [.455, .508, .585], taijiMysticWheel: [.676, .736, .532], chronoClock: [.732, .790, .588], spider: [.396, .456, .486], drill: [.326, .386, .728], lotus: [.246, .302, .676], drum: [.378, .430, .730], gate: [.446, .500, .622], roulette: [.326, .386, .602] };
  function seat(F, key) { const S = SEAT[key], k = F.kit || {}; if (!S || !k.lock && !k.tip) return; F.begin('body'); if (k.lock) crown[k.lock](F, ...S); if (k.tip) round(F, S[0] - .012, S[2] + .004, .0125, tone('tip', { rough: .16 }), 56, 8); }

  /* ======================================== putting them on ======================================== */
  const cache = new Map(); function kitOf(c) { const code = c?.pt; if (!code) return null; if (cache.has(code)) return cache.get(code); const k = AP.read(code); if (cache.size > 600) cache.clear(); cache.set(code, k); return k; }
  const tones = c => { const k = kitOf(c) || {}; return [TONE.ring[k.ring] || '#8a94a8', TONE.lock[k.lock] || '#8a94a8', TONE.tip[k.tip] || '#8a94a8', c?.accent || '#ffffff']; };

  /* a top that is round all over would hide its ring: there the ring is a little wider than the blades */
  const widths = new Map(); function wide(c) { const key = window.ArenaForge.designOf({ c }); let w = widths.get(key); if (w) return w; const s = K.shape(key); let gap = 0; for (let i = 0; i < 180; i++) if (s.rho(i / 180 * TAU) < .93) gap++; const q = clamp((.58 - gap / 180) / .44, 0, 1); widths.set(key, w = 1 + .09 * q * q * (3 - 2 * q)); return w; }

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
    const m = model(slot, id, c); if (!m) return null; const V = VIEW[slot], inc = o.inc ?? .82, half = o.half || V.half; return { model: m, fill: o.fill ?? (slot === 'tip' ? 1.1 : .35), size: o.size || 160, pal: palette(slot, id, c), K: 1, time: 0, lean: o.lean || 0, prec: o.prec || 0, angle: () => o.angle ?? .5, view: { inc, half, ox: 0, oy: V.z * sin(inc), persp: o.persp ?? .10 }, pose: (p, q) => { if (p.anim === 'free') q.own = (o.free ?? (o.angle ?? .5) * .25); }, fx: { rim: TONE[slot][id] || '#ffffff', rimA: o.lit || 0, glow: 1 } };
  }

  window.ArenaPartForge = {
    of: kitOf, tones, TONE, RISE, ring(F, id, c) { const w = c ? wide(c) : 1; w > 1.004 ? F.scale(w, w, 1, () => ring[id]?.(F)) : ring[id]?.(F); }, lock: (F, id, r) => lock[id]?.(F, r), tip: (F, id) => tip[id]?.(F), rise: id => RISE[id] || 0, wide, crown: (F, id, a, b, z) => crown[id]?.(F, a, b, z), seat, model, job, palette, VIEW
  };
  /* phones that draw flat models (top-models-v3.js): the ring looks out from under the blades, claws and rim lie on the middle */
  const V = window.ArenaModels; if (V?.render) {
    const CLAWS = { low: 3, tall: 5, nine: 9, offset: 1, damper: 6, clutch: 10 };
    const under = (g, k, r, a) => {
      const c = TONE.ring[k.ring]; g.rotate(a); if (k.ring === 'saw') { g.fillStyle = '#e6edf6'; g.beginPath(); for (let i = 0; i < 40; i++) { const q = i / 40 * TAU, R = r * (i % 2 ? 1.12 : .98); g[i ? 'lineTo' : 'moveTo'](cos(q) * R, sin(q) * R); } g.fill(); }
      g.strokeStyle = k.ring === 'bumper' ? '#15171e' : c; g.lineWidth = r * ({ light: .07, heavy: .20, bumper: .18 }[k.ring] || .13); g.beginPath(); g.arc(0, 0, r * .98, 0, TAU); g.stroke();
      g.strokeStyle = k.ring === 'bumper' ? c : '#ffffffb0'; g.lineWidth = r * .035; const n = { fly: 5, roller: 12, wing: 9, heavy: 6 }[k.ring] || 8; for (let i = 0; i < n; i++) { const q = i / n * TAU; g.beginPath(); g.arc(0, 0, r * 1.02, q, q + 2.2 / n); g.stroke(); }
    };
    const over = (g, k, r, a) => { g.rotate(a); if (k.lock) { const n = CLAWS[k.lock], w = n === 1 ? 1.6 : 2.6 / n; g.strokeStyle = TONE.lock[k.lock]; g.lineWidth = r * .09; for (let i = 0; i < n; i++) { const q = i / n * TAU; g.beginPath(); g.arc(0, 0, r * .40, q - w / 2, q + w / 2); g.stroke(); } } if (k.tip) { g.strokeStyle = TONE.tip[k.tip]; g.lineWidth = r * .05; g.beginPath(); g.arc(0, 0, r * .315, 0, TAU); g.stroke(); } };
    window.ArenaModels = Object.freeze({ ...V, render(g, t, opts = {}) {
      const k = t?.c && !t.out && !t.burst && kitOf(t.c); if (!k || t.phaseInvisible || !opts.preview && (typeof time === 'number' && time < .55)) return V.render(g, t, opts);
      const r = max(4, +t.r || 16), a = +t.angle || 0, draw = f => { g.save(); try { g.translate(+t.x || 0, +t.y || 0); f(g, k, r, a); } finally { g.restore(); } }; if (k.ring) draw(under); V.render(g, t, opts); if (k.lock || k.tip) draw(over);
    } });
  }
  document.documentElement.dataset.partsForge = 'v13';
})();
