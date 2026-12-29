/* Top designs V19 — the solid models of ten more tops (see top-forge-v7.js for the shared parts and units).
   Each of them carries somebody: a pudding with a face, a blowfish, an octopus, a rabbit on the moon, a little train,
   a dancing lion, a rack of rockets, a ninja, a visitor from space, a boxer. The ring under them spins like any top;
   whoever sits on it does not, but keeps an eye on the rival. The camera looks down, so the faces look up.
   Drawing only. */
(() => {
  const flat = window.ArenaModels?.profiles;                                                             // the plain pictures for phones without the 3D models
  if (flat) Object.assign(flat, {
    pudding: { style: 'lobe', n: 10, amp: .05 }, puffer: { style: 'gear', n: 12 }, octopus: { style: 'claw', n: 8, tip: 1.05, notch: .74, sweep: .40 }, rabbit: { style: 'lobe', n: 5, amp: .12 }, train: { style: 'gear', n: 10 },
    lion: { style: 'wave', n: 6, tip: 1.03, notch: .84, sweep: .20 }, rocket: { style: 'gear', n: 10 }, ninja: { style: 'claw', n: 4, tip: 1.10, notch: .62, sweep: .70 }, saucer: { style: 'lobe', n: 16, amp: .02 }, boxer: { style: 'plate', n: 4, depth: .82, heavy: true }
  });
  const K = window.ArenaForgeKit; if (!K) return;
  const { D, Mat, TAU, PI, clamp, lerp, smooth, pol, bell, shape, fan, core, blade, deck, hub, ridge, slab, round6, leaf, shift, cone, on, polyPath, star, disc, mixc } = K, { sin, cos, abs, min, max, sqrt, pow, hypot, atan2 } = Math;
  const only = (q, yes) => { if (!yes) q.hide = true; }, busy = (t, ...ids) => !!t.mvPh && ids.includes(t.mvId), both = (F, fn) => { fn(1); F.scale(1, -1, 1, () => fn(-1)); };
  /* where the rider looks: at the rival, but never quite away from you */
  const eyes = new WeakMap(), wrap = a => atan2(sin(a), cos(a));
  function gaze(t, st) {
    const f = t.index !== undefined && t.mvSet ? (t.mvFoe && !t.mvFoe.out ? t.mvFoe : window.ArenaMoves?.rival(t)) : null; if (!f) return PI / 2 + .26 * sin(st * 1.1);
    const want = clamp(wrap(atan2(f.y - t.y, f.x - t.x) - PI / 2), -1.9, 1.9) * .78; let g = eyes.get(t); if (!g) eyes.set(t, g = { a: want, st }); const dt = clamp(st - g.st, 0, .1); g.st = st; g.a += (want - g.a) * (1 - Math.exp(-7 * dt)); return PI / 2 + g.a;
  }
  const dark = (o = {}) => Mat.plastic('dark', { coat: 1, rough: .06, decal: 0, ...o }), shine = Mat.glow('white', 1, { decal: 0 });
  /* a big glossy eye that looks up and a little ahead */
  function eye(F, x, y, z, r, { white = Mat.plastic('white', { coat: 1, rough: .1, decal: 0 }), iris = null, pupil = .62, ahead = .30 } = {}) {
    F.ball(x, y, z, r, white, 16, 9); const px = x + r * ahead; if (iris) F.dome(px, y, z + r * .66, r * .74, r * .30, iris, 14, 3); F.dome(px, y, z + r * (iris ? .80 : .62), r * pupil, r * .36, dark(), 14, 4); F.ball(px - r * .26, y + r * .24, z + r * 1.02, r * .19, shine, 7, 5);
  }
  const tuft = (F, pts, n, len, r, m, up = .5, wild = .35) => { if (F.k < 1) { n = Math.ceil(n * .55); r *= 1.35; } for (let i = 0; i < n; i++) { const q = i / max(1, n - 1) * (pts.length - 1), k = min(pts.length - 2, Math.floor(q)), f = q - k, a = pts[k], b = pts[k + 1]; cone(F, lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f), lerp(a[3], b[3], f) + sin(i * 7.3) * wild, len * (.85 + .3 * abs(sin(i * 3.1))), r, m, up + .25 * sin(i * 5.1), 5); } };

  /* 彈彈布丁 — a custard pudding turned out on a silver plate: caramel on top, a cherry, and it wobbles */
  D.pudding = {
    half: 1.42, colours: () => ({ a: '#e8213f', b: '#c97a1c', dark: '#2a1206' }),
    build(F, c) {
      const s = shape('pudding'), st = Mat.steel('metal', { rough: .10 }), cus = Mat.plastic('primary', { coat: 1, rough: .18, glow: .10, decal: 0 }), cus2 = Mat.plastic('b', { coat: 1, rough: .22, tint: .22, decal: 0 }), car = Mat.plastic('secondary', { coat: 1, rough: .07, decal: 0 }), cream = Mat.plastic('accent', { coat: .6, rough: .30, decal: 0 }), red = Mat.plastic('a', { coat: 1, rough: .08, decal: 0 }), green = Mat.plastic('b', { tint: -.4, decal: 0 }); core(F, c, { fin: Mat.plastic('a', { coat: 1 }) });
      blade(F, s, { inner: .60, z0: .335, z1: .425, m: Mat.brushed('metal', { tint: .06 }), edge: st, chamfer: .05, per: 12, fit: [] });
      F.ring(10, (q, i) => { F.move(.855, 0, .415, () => { for (const [r, z, h] of [[.098, 0, .034], [.078, .040, .030], [.054, .074, .026], [.028, .102, .020]]) F.torus(r * .52, r * .50, z + h * .5, cream, 14, 6, .62); F.ball(0, 0, .118, .017, cream, 8, 5); if (i % 2) F.ball(.012, .0, .142, .034, red, 10, 7); }); }, s.at(0, .5));
      F.begin('wob', 'wob'); const A = Array.from({ length: 80 }, (_, i) => i / 80 * TAU), fl = th => 1 + .030 * cos(th * 10), drip = th => pow(max(0, .5 + .5 * sin(th * 7 + 1.3 * sin(th * 2))), 1.8);
      F.loft(A, [{ r: th => .700 * fl(th), z: .42, m: cus2 }, { r: th => .735 * fl(th), z: .455, m: cus }, { r: th => .725 * fl(th), z: .52, m: cus }, { r: th => .655 * fl(th), z: .74, m: cus }, { r: th => .625 * fl(th), z: .82, m: cus }, { r: .56, z: .85, m: cus }], { crease: 50 });
      F.loft(A, [{ r: th => lerp(.640, .700, drip(th)) * fl(th) + .004, z: th => .800 - .165 * drip(th), m: car }, { r: th => lerp(.655, .712, drip(th)) * fl(th) + .010, z: th => .822 - .150 * drip(th), m: car }, { r: th => lerp(.648, .676, drip(th)) * fl(th) + .008, z: th => .850 - .060 * drip(th), m: car }, { r: .615, z: .888, m: car }, { r: .565, z: .908, m: car }, { r: .40, z: .912, m: car }, { r: .0004, z: .912, m: car }], { crease: 60 });
      // the face, on top
      both(F, k => { eye(F, .06, .215, .900, .118); F.dome(.235, .345, .902, .062, .018, Mat.plastic('a', { tint: .45, decal: 0 }), 14, 3); });
      F.sweep(F.spine([[.215, -.105, .915, .010, .012], [.275, -.060, .918, .017, .017], [.297, 0, .919, .019, .018], [.275, .060, .918, .017, .017], [.215, .105, .915, .010, .012]], 14), round6(cus));
      // a swirl of cream and the cherry
      F.move(-.325, 0, .905, () => { for (const [r, z] of [[.150, .02], [.120, .062], [.084, .098]]) F.torus(r * .55, r * .48, z, cream, 20, 7, .60); F.ball(0, 0, .200, .108, red, 18, 11); F.ball(.030, .034, .280, .016, shine, 6, 4); F.sweep(F.spine([[0, 0, .300, .010, .010], [-.05, .02, .390, .009, .009], [-.14, .06, .440, .009, .009]], 7), round6(green)); F.plate(leaf([-.10, .05], [-.24, .15], .040, .2, 8, .45), .420, .436, green, { bevel: .006, floor: true }); }); F.begin('body');
    },
    pose(p, q, t, f, st) { if (p.anim !== 'wob') return; const w = clamp(t.trA || 0, 0, 1), full = busy(t, 'gulp') && t.mvA ? 1 : 0, j = .035 * sin(st * 7) + w * .20 * sin(st * 34); q.own = gaze(t, st); q.sz = clamp(1 - .30 * w + j + .16 * full, .5, 1.5); q.s = clamp(1 + .10 * w - j * .35 + full * (.22 + .04 * sin(st * 15)), .6, 1.6); },
    paint() { }
  };

  /* 鼓氣河豚 — a blowfish on a ring of spray: the angrier, the rounder, and then the spines stand up */
  D.puffer = {
    half: 1.5, colours: c => ({ a: '#ff9db0', b: mixc(c.primary, '#0a2350', .72), dark: '#0c1a30' }),
    build(F, c) {
      const s = shape('puffer'), back = Mat.plastic('primary', { coat: 1, rough: .20 }), belly = Mat.plastic('white', { coat: 1, rough: .28, decal: 0 }), fin = Mat.plastic('accent', { coat: 1, rough: .26, decal: 0 }), spine = Mat.plastic('white', { coat: 1, rough: .14, tint: -.04, decal: 0 }), lip = Mat.plastic('a', { coat: 1, rough: .2, decal: 0 }); core(F, c, { fin: Mat.plastic('accent') });
      blade(F, s, { inner: .56, z0: .335, z1: .435, m: Mat.brushed('secondary', { tint: .10 }), edge: Mat.steel('metal', { rough: .12 }), chamfer: .05, per: 12, fit: [] });
      F.ring(12, (q, i) => { F.plate([[.74, -.10], [.86, -.07], [.985, 0], [.86, .07], [.74, .10], [.70, 0]], .425, (x, y) => .505 - abs(y) * .45 - (x - .74) * .18, Mat.plastic('secondary', { coat: 1, tint: i % 2 ? .28 : .08, decal: 0 }), { bevel: .018, edge: Mat.plastic('white', { coat: 1, decal: 0 }) }); F.ball(.80, .130, .455, i % 2 ? .030 : .020, Mat.glass('primary', { glow: .3, tint: .4, decal: 0 }), 9, 6); }, s.at(0, .5));
      F.begin('fish', 'fish'); F.scale(1.06, 1, 1, () => F.lathe([[.40, .40, belly], [.60, .46, belly], [.690, .56, belly], [.705, .625, belly], [.700, .650, back], [.665, .755, back], [.575, .865, back], [.440, .950, back], [.260, 1.005, back], [.10, 1.022, back], [0, 1.024, back]], 56, [0, 0, 0], 60));
      both(F, () => { eye(F, .305, .330, .870, .150, { iris: Mat.plastic('accent', { coat: 1, decal: 0 }), pupil: .50 }); F.dome(.475, .435, .760, .050, .020, lip, 12, 3); });
      F.move(.690, 0, .690, () => F.pitch(1.05, () => { F.scale(1, 1.25, 1, () => F.torus(.062, .034, .02, lip, 20, 8)); F.dome(0, 0, .0, .045, .01, dark(), 12, 2); F.plate([[-.035, -.030], [.005, -.030], [.005, .030], [-.035, .030]], 0, .034, spine, { bevel: .006 }); }));
      // tail and the fin on its back
      F.plate([[-.64, -.050], [-.80, -.095], [-1.02, -.215], [-.985, -.085], [-1.045, 0], [-.985, .085], [-1.02, .215], [-.80, .095], [-.64, .050]], .600, (x) => .672 + (x + .64) * .02, fin, { bevel: .020, floor: true }); for (const y of [-.10, -.035, .035, .10]) F.sweep(F.spine([[-.70, y * .35, .676, .008, .012], [-1.0, y * 1.5, .668, .005, .008]], 4), ridge(Mat.plastic('accent', { tint: -.25, decal: 0 })));
      F.move(-.36, 0, .955, () => F.roll(PI / 2, () => F.plate([[.12, -.03], [.02, .10], [-.12, .155], [-.20, .12], [-.17, .02], [-.21, -.06]], -.018, .018, fin, { bevel: .012, floor: true })));
      // short spines that are always there
      const row = (n, r, z, up, len, w, a0 = 0) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; if (abs(wrap(a)) < .60 && r > .3) continue; cone(F, cos(a) * r * 1.06, sin(a) * r, z, a, len, w, spine, up, 6); } };
      row(14, .665, .720, .25, .075, .020); row(11, .545, .865, .70, .070, .018, .2); row(6, .310, .985, 1.15, .060, .016, .5);
      F.begin('spines', 'spines'); row(14, .655, .715, .25, .250, .034); row(11, .535, .860, .70, .230, .030, .2); row(6, .300, .980, 1.15, .190, .026, .5);
      for (const k of [1, -1]) { F.begin(k > 0 ? 'finR' : 'finL', 'flap', { k, px: 0, pz: .66 }); F.scale(1, k, 1, () => { F.plate([[.16, .66], [.10, .82], [-.02, .985], [-.13, .945], [-.16, .985], [-.24, .90], [-.28, .915], [-.26, .76], [-.12, .66]], .640, (x, y) => .700 - (y - .66) * .06, fin, { bevel: .018, floor: true }); for (const [x, y] of [[-.02, .93], [-.14, .90], [-.23, .85]]) F.sweep(F.spine([[-.01, .70, .702, .009, .012], [x, y, .688, .005, .008]], 4), ridge(Mat.plastic('accent', { tint: -.25, decal: 0 }))); }); }
      F.begin('body');
    },
    pose(p, q, t, f, st) {
      const n = clamp(t.trB ?? (t.trN || 0), 0, 4); if (p.anim === 'fish' || p.anim === 'spines' || p.anim === 'flap') q.own = gaze(t, st) + (busy(t, 'raspberry') && t.mvPh === 2 ? st * 9 : 0); else return;
      const puff = 1 + .050 * n + .012 * sin(st * 5) * (1 + n); q.s = p.anim === 'spines' ? puff * lerp(.70, 1, clamp(n / 2.4, 0, 1)) : puff * (n < .2 ? .985 : 1); if (p.anim === 'spines') only(q, n > .25); if (p.anim === 'flap') q.rot = p.k * .10 * sin(st * 13);
    },
    paint(P, c) { let q = 5; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const a = rnd() * TAU, r = .10 + .56 * sqrt(rnd()), x = cos(a) * r, y = sin(a) * r; if (x > .12 && abs(y) > .10 && abs(y) < .52 || x > .56) continue; P.fill(disc(.022 + rnd() * .040, x, y), mixc(c.primary, '#0a2350', .70), .92); } }
  };

  /* 墨染章魚 — eight arms with suckers that never keep still, a clever head and a bag of ink */
  D.octopus = {
    half: 1.45, colours: c => ({ a: mixc(c.primary, '#ffffff', .30), b: mixc(c.primary, '#3a0830', .45), dark: '#0d0f1c' }),
    build(F, c) {
      const s = shape('octopus'), skin = Mat.plastic('primary', { coat: 1, rough: .18 }), deep = Mat.plastic('b', { coat: 1, rough: .22, decal: 0 }), pale = Mat.plastic('a', { coat: 1, rough: .22, decal: 0 }), cup = Mat.plastic('accent', { coat: 1, rough: .25, decal: 0 }); core(F, c, { fin: Mat.plastic('primary') });
      blade(F, s, { inner: .42, z0: .335, z1: .405, m: Mat.brushed('secondary', { tint: .06 }), edge: Mat.steel('metal', { rough: .12 }), chamfer: .045, drop: .03, fit: [] });
      deck(F, s, { inner: .30, out: (u, r) => .46 + .20 * bell(u, .52, .45), z0: .40, z1: .485, bevel: .04, m: deep, edge: deep, per: 18 });
      for (let k = 0; k < 8; k++) {
        const P = (r, u) => pol(r, s.at(0, u) - s.at(0, .5)); F.begin('arm' + k, 'arm', { at: s.at(k, .5), px: .34, pz: .47, k });
        const path = [[.26, .30, .545, .125, .115], [.45, .36, .545, .116, .108], [.62, .45, .515, .102, .096], [.78, .56, .485, .084, .082], [.905, .655, .470, .064, .064], [.965, .78, .478, .048, .050], [.925, .885, .492, .036, .040], [.850, .895, .500, .026, .030], [.830, .825, .500, .012, .016]];
        F.sweep(F.spine(path.map(([r, u, z, w, h]) => [...P(r, u), z, w, h]), 26), [[-1, 0, deep], [-.72, .66, skin], [-.2, 1, skin], [.35, .94, skin], [.80, .55, pale], [1, 0, pale], [.5, -.5, deep], [-.5, -.5, deep]], { crease: 70 });
        for (const [r, u, z, q] of [[.505, .505, .600, .036], [.625, .560, .575, .034], [.735, .632, .545, .030], [.825, .702, .520, .026], [.880, .775, .515, .021], [.885, .845, .522, .016]]) { const [x, y] = P(r, u); F.lathe([[q, z - .01, cup], [q, z + .012, cup], [q * .72, z + .020, cup], [q * .50, z + .008, deep], [0, z + .006, deep]], 10, [x, y, 0]); }
      }
      F.begin('chip', 'head');
      F.scale(1.22, 1, 1, () => F.lathe([[.36, .50, skin], [.415, .60, skin], [.430, .72, skin], [.395, .85, skin], [.300, .955, skin], [.160, 1.012, skin], [0, 1.026, skin]], 44, [-.115, 0, 0], 60));
      both(F, () => { F.ball(.225, .245, .790, .150, skin, 16, 10); eye(F, .265, .255, .850, .128, { iris: Mat.plastic('accent', { coat: 1, tint: .1, decal: 0 }), pupil: .56 }); F.sweep(F.spine([[.12, .130, .925, .012, .016], [.17, .235, .978, .026, .030], [.20, .345, .930, .012, .016]], 9), round6(deep)); F.dome(.420, .150, .665, .046, .016, Mat.plastic('a', { tint: .2, decal: 0 }), 10, 3); });
      F.move(.452, 0, .640, () => F.pitch(.75, () => { F.lathe([[.078, -.03, deep], [.084, .05, pale], [.066, .066, pale], [.046, .05, dark()], [0, .04, dark()]], 18); }));
      for (const [x, y, z, r] of [[-.30, .16, .965, .046], [-.42, -.06, .935, .036], [-.20, -.18, 1.0, .034], [-.38, -.24, .860, .028], [-.10, .02, 1.022, .026]]) F.dome(x, y, z - .012, r, .016, pale, 10, 3);
      F.begin('body');
    },
    pose(p, q, t, f, st) { if (p.anim === 'head') { q.own = gaze(t, st); const k = busy(t, 'squirt') && t.mvPh === 1 ? 1.10 : 1 + .018 * sin(st * 3); q.s = k; q.sz = 2 - k; } else if (p.anim === 'arm') { const w = busy(t, 'slams') ? 2.6 : 1; q.rot = p.at + .085 * sin(st * 4.4 * w + p.k * 1.9); q.pitch = -.05 - .055 * sin(st * 4.4 * w + p.k * 1.9 + 1.2); if (busy(t, 'slams') && t.mvA) q.s = .90; } },
    paint(P, c) { }
  };

  /* 搗月玉兔 — the rabbit in the moon: it pounds rice cake in a mortar, on a bank of clouds */
  D.rabbit = {
    half: 1.48, colours: () => ({ a: '#ffb3c6', b: '#9a5f2e', dark: '#1b1f3c' }),
    build(F, c) {
      const s = shape('rabbit'), cloud = Mat.pearl('white', { metal: .04, rough: .30, decal: 0 }), blue = Mat.plastic('secondary', { coat: 1, rough: .24, decal: 0 }), gold = Mat.steel('accent', { rough: .16, decal: 0 }), moon = Mat.plastic('primary', { rough: .36, coat: .7, glow: .22 }), fur = Mat.plastic('white', { rough: .50, coat: .25, decal: 0 }), pink = Mat.plastic('a', { rough: .4, coat: .6, decal: 0 }), wood = Mat.wood('b', { decal: 0 }), wood2 = Mat.wood('b', { tint: -.25, decal: 0 }); core(F, c, { fin: Mat.plastic('primary') });
      blade(F, s, { inner: .56, z0: .335, z1: .430, m: Mat.brushed('metal', { tint: -.06 }), edge: Mat.steel('metal', { rough: .12 }), chamfer: .05, per: 26, fit: [] });
      // a bank of clouds with curls
      F.ring(5, () => { const at = (r, u) => pol(r, s.at(0, u) - 0); for (const [r, u, k, z, m] of [[.845, .40, .150, .455, cloud], [.80, .20, .110, .440, cloud], [.815, .64, .128, .448, cloud], [.760, .80, .085, .435, blue], [.725, .05, .080, .435, blue]]) { const [x, y] = at(r, u); F.lathe([[k, z - .04, m], [k, z + .020, m], [k * .86, z + .052, m], [k * .55, z + .062, m], [0, z + .060, m]], 24, [x, y, 0]); } for (const [r, u, k, z] of [[.845, .40, .108, .518], [.815, .64, .088, .511], [.80, .20, .074, .503]]) { const [x, y] = at(r, u), p = []; for (let i = 0; i <= 12; i++) { const q = i / 12, a = q * 5.2 + s.at(0, u) + 1.2, e = k * (1 - q * .86); p.push([x + cos(a) * e, y + sin(a) * e, z, lerp(.013, .007, q), .012]); } F.sweep(F.spine(p, 22), round6(blue)); } });
      // the full moon
      F.lathe([[.660, .42, gold], [.660, .520, gold], [.638, .548, gold], [.615, .548, gold], [.605, .535, moon], [.46, .562, moon], [.24, .575, moon], [0, .578, moon]], 64);
      F.begin('chip', 'who'); const big = fn => F.move(-.05, 0, -.112, () => F.scale(1.2, 1.2, 1.2, fn)); big(() => {
      F.scale(1.10, 1, .92, () => F.ball(-.215, 0, .735, .275, fur, 26, 14)); F.ball(-.505, 0, .720, .092, fur, 14, 9);                                                   // body and tail
      F.scale(1, 1.06, .94, () => F.ball(.085, 0, .960, .245, fur, 28, 15));
      both(F, () => {
        F.sweep(F.spine([[-.01, .095, 1.090, .058, .030], [-.17, .175, 1.165, .084, .034], [-.38, .265, 1.165, .080, .032], [-.56, .330, 1.110, .014, .012]], 16), round6(fur)); F.sweep(F.spine([[-.06, .118, 1.128, .026, .020], [-.19, .184, 1.186, .046, .022], [-.37, .262, 1.184, .042, .020], [-.50, .310, 1.140, .006, .008]], 14), round6(pink));
        F.scale(1.15, 1, 1, () => F.ball(.128, .115, 1.130, .041, dark(), 12, 8)); F.ball(.140, .127, 1.168, .011, shine, 6, 4); F.dome(.215, .172, 1.055, .046, .014, pink, 12, 3);
        F.sweep(F.spine([[-.03, .225, .760, .072, .066], [.13, .250, .800, .064, .058], [.255, .215, .880, .056, .054], [.300, .165, .930, .054, .050]], 12), round6(fur)); F.scale(1.5, 1, .7, () => F.ball(-.10, .215, .92, .098, fur, 14, 9));
      });
      F.scale(1, 1.3, 1, () => F.ball(.268, 0, 1.080, .024, pink, 10, 6)); F.sweep(F.spine([[.285, -.045, 1.030, .005, .006], [.305, -.020, 1.018, .008, .008], [.298, 0, 1.030, .007, .007], [.305, .020, 1.018, .008, .008], [.285, .045, 1.030, .005, .006]], 10), round6(dark()));
      // mortar and rice cake
      F.move(.455, 0, 0, () => { F.lathe([[.130, .56, wood2], [.150, .60, wood2], [.128, .64, wood], [.150, .70, wood], [.185, .765, wood], [.178, .785, gold], [.150, .785, gold], [.140, .745, wood2], [0, .735, wood2]], 28); F.lathe([[.135, .745, fur], [.110, .785, fur], [.050, .806, fur], [0, .810, fur]], 22); }); });
      F.begin('pestle', 'pestle', { px: .06, pz: .89 }); big(() => {
        F.sweep(F.spine([[.448, 0, .855, .068, .068], [.440, .012, .930, .070, .070], [.425, .035, .985, .046, .046], [.350, .135, 1.130, .034, .034], [.270, .235, 1.270, .036, .036], [.245, .268, 1.320, .050, .050], [.220, .300, 1.365, .044, .044]], 18), round6(wood)); F.sweep(F.spine([[.434, .020, .955, .072, .072], [.428, .030, .978, .066, .066]], 3), round6(gold));
      });
      F.begin('body');
    },
    pose(p, q, t, f, st) { if (p.anim !== 'who' && p.anim !== 'pestle') return; q.own = gaze(t, st); const w = busy(t, 'mochi') && t.mvPh === 2 ? 0 : max(0, sin(st * 5.2)); if (p.anim === 'pestle') { q.pitch = -.16 * w; q.z = .10 * w; only(q, !(busy(t, 'mochi') && t.mvPh === 2)); } else q.z = .012 * abs(sin(st * 2.6)); },
    paint(P, c) { for (const [x, y, r] of [[.30, -.34, .085], [-.38, .30, .070], [.10, .44, .050], [-.10, -.46, .060], [.48, .18, .045], [-.50, -.12, .050], [.36, .36, .034]]) { P.fill(disc(r, x, y), mixc(c.primary, '#c08a2a', .38), .75); P.groove(disc(r, x, y), .010, .4); } }
  };

  /* 蒸汽特快 — a toy railway: a green engine with gold bands and its carriages run round and round the rim */
  D.train = {
    half: 1.42, colours: () => ({ a: '#ffcf4a', b: '#a5281e', dark: '#15191f' }),
    build(F, c) {
      const s = shape('train'), green = Mat.paint('primary', { decal: 0 }), black = Mat.gunmetal('dark', { rough: .30, decal: 0, tint: .06 }), gold = Mat.steel('accent', { rough: .16, decal: 0 }), redm = Mat.paint('b', { decal: 0 }), st = Mat.steel('metal', { rough: .12, decal: 0 }), wood = Mat.wood('b', { tint: -.25, decal: 0 }), cream = Mat.plastic('white', { coat: 1, tint: -.06, decal: 0 }), lamp = Mat.glow('a', 1, { decal: 0 }), glass = Mat.glow('a', .55, { coat: 1, decal: 0 }); core(F, c, { fin: Mat.paint('primary') });
      blade(F, s, { inner: .56, z0: .335, z1: .455, m: Mat.brushed('dark', { tint: .24 }), edge: Mat.steel('metal', { rough: .16 }), chamfer: .045, per: 12, fit: [] });
      F.lathe([[.945, .44, Mat.stone('metal', { tint: -.55 })], [.930, .478, Mat.stone('metal', { tint: -.55 })], [.56, .478, Mat.stone('metal', { tint: -.55 })], [.545, .46, Mat.stone('metal', { tint: -.55 })]], 72);
      F.ring(30, () => F.plate([[.590, -.030], [.925, -.034], [.925, .034], [.590, .030]], .470, .496, wood, { bevel: .008 })); for (const r of [.665, .845]) F.lathe([[r - .016, .49, st], [r - .012, .522, st], [r + .012, .522, st], [r + .016, .49, st]], 84);
      // one vehicle: fn draws it with +x outwards and +y ahead
      const car = (a, fn) => F.rot(a, () => F.move(.755, 0, .520, fn)), along = (F, y, z, prof, seg = 16) => F.move(0, y, z, () => F.roll(-PI / 2, () => F.lathe(prof, seg)));
      const wheels = (ys, r = .052, m = redm) => { for (const y of ys) for (const x of [-.090, .090]) F.move(x, y, r + .006, () => F.pitch(PI / 2, () => { F.lathe([[r, -.014, m], [r, .014, m], [r * .78, .016, st], [0, .016, st]], 14); F.scale(1, 1, -1, () => F.lathe([[r, -.014, m], [r, .014, m], [0, .016, st]], 14)); })); };
      F.begin('loco', 'loco');
      car(0, () => {
        F.plate([[-.115, -.215], [.115, -.215], [.115, .195], [-.115, .195]], .060, .100, black, { bevel: .012 }); wheels([.12, .02, -.13], .058);
        along(F, 0, .200, [[0, -.02, green], [.104, -.02, green], [.104, .020, green], [.109, .022, gold], [.109, .040, gold], [.104, .042, green], [.104, .125, green], [.109, .127, gold], [.109, .145, gold], [.104, .147, green], [.104, .205, black], [.094, .218, black], [.050, .224, black], [.046, .236, gold], [0, .238, gold]], 22);
        F.lathe([[.036, .285, black], [.036, .350, black], [.052, .385, black], [.066, .420, gold], [.060, .434, gold], [.040, .428, dark()], [0, .420, dark()]], 18, [0, .150, 0]); F.lathe([[.040, .290, gold], [.044, .325, gold], [.030, .350, gold], [0, .356, gold]], 16, [0, .045, 0]);
        F.move(0, .248, .225, () => F.ball(0, 0, 0, .030, lamp, 12, 8));
        F.plate([[-.125, -.205], [.125, -.205], [.125, -.040], [-.125, -.040]], .095, .345, green, { bevel: .016 }); F.plate([[-.150, -.235], [.150, -.235], [.150, -.020], [-.150, -.020]], .345, (x) => .400 - x * x * 1.6, redm, { bevel: .018, edge: gold }); for (const x of [-1, 1]) F.plate([[x * .110, -.170], [x * .128, -.170], [x * .128, -.075], [x * .110, -.075]], .215, .310, glass, { bevel: .003 });
        F.plate([[-.120, .190], [.120, .190], [.060, .290], [0, .312], [-.060, .290]], .012, (x, y) => .105 - (y - .19) * .55, redm, { bevel: .012, edge: gold });
        F.sweep(F.spine([[.112, .14, .085, .010, .016], [.112, -.14, .085, .010, .016]], 2), slab(st));
      });
      car(-.50, () => { F.plate([[-.108, -.115], [.108, -.115], [.108, .115], [-.108, .115]], .058, .215, green, { bevel: .016, edge: gold }); F.plate([[-.086, -.093], [.086, -.093], [.086, .093], [-.086, .093]], .20, (x, y) => .250 + .02 * sin(x * 40 + y * 31), dark({ rough: .5 }), { bevel: .02 }); wheels([.07, -.07], .046); });
      for (const [a, m] of [[-.955, cream], [-1.455, cream]]) car(a, () => { F.plate([[-.112, -.165], [.112, -.165], [.112, .165], [-.112, .165]], .058, .165, redm, { bevel: .014, edge: gold }); F.plate([[-.105, -.158], [.105, -.158], [.105, .158], [-.105, .158]], .16, .275, m, { bevel: .010 }); for (const x of [-1, 1]) for (const y of [-.105, -.035, .035, .105]) F.plate([[x * .098, y - .022], [x * .110, y - .022], [x * .110, y + .022], [x * .098, y + .022]], .190, .252, glass, { bevel: .002 }); F.plate([[-.132, -.180], [.132, -.180], [.132, .180], [-.132, .180]], .275, x => .330 - x * x * 2.0, green, { bevel: .016, edge: gold }); for (const y of [-.08, .08]) F.dome(0, y, .326, .026, .016, st, 10, 3); wheels([.095, -.095], .046); });
      for (const a of [-.30, -.715, -1.205]) car(a, () => F.plate([[-.018, -.05], [.018, -.05], [.018, .05], [-.018, .05]], .075, .100, black, { bevel: .006 }));
      F.begin('body'); F.lathe([[.555, .46, Mat.plastic('primary', { tint: -.25, decal: 0 })], [.54, .520, Mat.plastic('primary', { tint: .10, rough: .6, coat: 0, decal: 0 })], [.36, .540, Mat.plastic('primary', { tint: .10, rough: .6, coat: 0, decal: 0 })]], 48); F.ring(8, (q, i) => { F.lathe([[.012, .53, wood], [.012, .575, wood]], 6, [.470, 0, 0]); F.lathe([[.058, .565, green], [.034, .625, green], [.044, .628, green], [.020, .690, green], [0, .705, green]], 9, [.470, 0, 0]); }, .2);
      hub(F, { z: .590, r: .270, w: .085, collar: Mat.steel('accent', { rough: .18 }), chip: Mat.plastic('dark', { coat: 1, rough: .16 }), rim: Mat.steel('accent', { rough: .18 }), notch: 12 });
    },
    pose(p, q, t, f, st) { if (p.anim === 'loco') { const k = t.trA || 0; q.own = (t.trC ? t.trC : st * 1.6) + 1; if (t.index === undefined) q.own = st * 1.2 - .02; } },
    paint(P, c) {
      const G = c.accent, k = .225; P.ring(8, () => { P.line([[.055, 0], [.150, 0]], .016, G); }); P.line(disc(.052), .020, G); P.line(disc(.152), .022, G); P.emboss(disc(.152), .020, .6);
      for (const sg of [-1, 1]) for (let i = 0; i < 3; i++) P.fill(on(k, g => { const y = -.30 + i * .30, x0 = .70, x1 = 1.02 - i * .07; g.moveTo(sg * x0, y - .08); g.quadraticCurveTo(sg * (x0 + x1) / 2, y - .20, sg * x1, y - .16); g.quadraticCurveTo(sg * (x0 + x1) / 2, y + .02, sg * x0, y + .10); g.closePath(); }), G, .95);
    }
  };

  /* 醒獅獻瑞 — a southern lion head: mirror and horn on its brow, rolling eyes, a snapping jaw, white fur and pompoms */
  D.lion = {
    half: 1.5, colours: () => ({ a: '#1fae74', b: '#8f1016', dark: '#1c0b0c' }),
    build(F, c) {
      const s = shape('lion'), red = Mat.paint('primary', { rough: .28, decal: 0 }), gold = Mat.steel('secondary', { rough: .18, decal: 0 }), goldp = Mat.plastic('secondary', { coat: 1, rough: .22, decal: 0 }), fur = Mat.plastic('accent', { rough: .60, coat: .15, decal: 0 }), fur2 = Mat.plastic('accent', { rough: .60, coat: .15, tint: -.12, decal: 0 }), jade = Mat.plastic('a', { coat: 1, rough: .2, decal: 0 }), deep = Mat.plastic('b', { coat: 1, rough: .3, decal: 0 }); core(F, c, { fin: Mat.steel('secondary', { rough: .3 }) });
      blade(F, s, { inner: .56, z0: .335, z1: .430, m: Mat.brushed('secondary', { tint: -.1 }), edge: Mat.steel('metal', { rough: .14 }), chamfer: .05, per: 22, fit: [] });
      // the cape: scales in three colours, a hem of fur, six pompoms
      F.lathe([[.93, .42, deep], [.90, .452, deep], [.44, .585, deep], [.40, .58, deep]], 60);
      for (const [n, r0, r1, z0, z1, off, m, e] of [[24, .72, .935, .520, .470, 0, goldp, fur], [18, .555, .775, .575, .520, .5, red, goldp], [12, .40, .605, .625, .575, 0, jade, goldp]]) F.ring(n, () => F.plate(leaf([r0, 0], [r1, 0], PI * (r0 + r1) / 2 / n * 1.08, 0, F.k < 1 ? 5 : 9, .62, .55), z1 - .05, (x, y) => lerp(z0, z1, (x - r0) / (r1 - r0)) + .012 - y * y * 1.2, m, { bevel: .014, edge: e }), off * TAU / n);
      F.ring(6, () => { F.ball(.940, 0, .500, .066, red, 14, 9); for (let i = 0, n = F.k < 1 ? 5 : 9; i < n; i++) cone(F, .940, 0, .500, i / n * TAU, .092, .020, red, .35 + .3 * (i % 2), 5); }, s.at(0, .5));
      F.ring(F.k < 1 ? 20 : 36, (q, i) => cone(F, .885, 0, .455, .10 * sin(i * 4), .125, F.k < 1 ? .034 : .024, i % 2 ? fur : fur2, -.05, 5));
      // the head
      F.begin('chip', 'head');
      F.scale(1, 1.13, 1, () => F.lathe([[.40, .56, deep], [.475, .62, red], [.485, .72, red], [.440, .835, red], [.340, .915, red], [.18, .950, red], [0, .955, red]], 48, [-.03, 0, 0], 60));
      tuft(F, Array.from({ length: 15 }, (_, i) => { const a = lerp(1.05, TAU - 1.05, i / 14); return [cos(a) * .455 - .03, sin(a) * .515, .700, a]; }), 46, .165, .034, fur, .12, .22); tuft(F, Array.from({ length: 11 }, (_, i) => { const a = lerp(1.25, TAU - 1.25, i / 10); return [cos(a) * .40 - .03, sin(a) * .455, .800, a]; }), 34, .130, .030, fur2, .45, .22);
      F.move(-.230, 0, .930, () => F.pitch(-.12, () => { F.lathe([[.128, -.02, gold], [.128, .030, gold], [.112, .044, gold], [.100, .030, gold], [.096, .026, Mat.steel('white', { rough: .03, decal: 0 })], [0, .030, Mat.steel('white', { rough: .03, decal: 0 })]], 30); F.ring(8, () => F.dome(.122, 0, .036, .016, .014, red, 8, 3)); }));                    // the mirror on its brow
      F.sweep(F.spine([[-.40, 0, .860, .098, .085], [-.47, 0, .990, .082, .075], [-.56, 0, 1.080, .056, .052], [-.70, 0, 1.105, .008, .010]], 14), round6(jade)); for (const [x, z] of [[-.455, .960], [-.520, 1.045]]) F.sweep(F.spine([[x, -.095, z - .02, .012, .016], [x - .02, 0, z + .062, .014, .018], [x, .095, z - .02, .012, .016]], 8), round6(gold));
      both(F, () => {
        F.lathe([[.158, .850, gold], [.166, .905, gold], [.140, .925, gold]], 24, [.045, .235, 0]); eye(F, .050, .235, .905, .128, { iris: Mat.plastic('a', { coat: 1, decal: 0 }), pupil: .52 });
        F.sweep(F.spine([[-.05, .055, .985, .030, .034], [-.115, .190, 1.045, .050, .046], [-.105, .330, 1.010, .044, .040], [-.045, .425, .930, .012, .014]], 12), round6(fur)); tuft(F, [[-.10, .09, 1.01, 2.6], [-.15, .20, 1.05, 2.4], [-.13, .33, 1.02, 2.0], [-.07, .42, .95, 1.6]], 9, .085, .020, fur, .35, .2);                     // brows
        F.move(-.150, .500, .800, () => F.rot(1.75, () => F.pitch(-.25, () => { F.plate(leaf([-.04, 0], [.270, .02], .100, .16, 10, .42), -.02, (x, y) => .035 + y * y * 2.4, red, { bevel: .016, edge: goldp, floor: true }); F.plate(leaf([.02, 0], [.205, .015], .052, .16, 8, .42), .02, .052, jade, { bevel: .010 }); })));                               // ears
        F.ball(-.335, .245, .985, .055, goldp, 12, 8); for (let i = 0; i < 7; i++) cone(F, -.335, .245, .985, i / 7 * TAU, .075, .015, goldp, .5, 5);
        F.ball(.250, .245, .800, .082, goldp, 14, 9);                                                                                                                                                 // cheeks
      });
      F.scale(1, 1.25, .9, () => F.ball(.245, 0, .945, .098, jade, 18, 11)); both(F, () => F.ball(.312, .060, .850, .032, dark(), 9, 6));
      F.sweep(F.spine([[.215, -.415, .770, .050, .050], [.345, -.265, .825, .066, .062], [.405, 0, .850, .072, .066], [.345, .265, .825, .066, .062], [.215, .415, .770, .050, .050]], 24), round6(red)); tuft(F, [[.25, -.42, .78, -.9], [.39, -.24, .84, -.35], [.450, 0, .87, 0], [.39, .24, .84, .35], [.25, .42, .78, .9]], 22, .080, .022, fur, .25, .15); for (let i = -4; i <= 4; i++) F.plate(shift([[-.02, -.026], [.045, -.022], [.045, .022], [-.02, .026]], .405 - abs(i) * abs(i) * .010, i * .068, i * .10), .715, .800, fur, { bevel: .010 });
      F.begin('jaw', 'jaw', { px: .16, pz: .68 }); F.plate([[.16, -.42], [.36, -.40], [.56, -.27], [.640, 0], [.56, .27], [.36, .40], [.16, .42]], .600, (x) => .685 - (x - .4) * .05, red, { bevel: .034, edge: goldp, floor: true }); F.plate([[.18, -.33], [.36, -.31], [.505, -.20], [.560, 0], [.505, .20], [.36, .31], [.18, .33]], .67, .700, deep, { bevel: .01 }); F.plate(leaf([.20, 0], [.585, 0], .135, 0, 9, .55, .6), .68, (x, y) => .742 - y * y * 2, Mat.plastic('primary', { tint: .42, coat: 1, decal: 0 }), { bevel: .018 });
      for (let i = -3; i <= 3; i++) F.plate(shift([[-.020, -.026], [.026, -.022], [.026, .022], [-.020, .026]], .560 - abs(i) * abs(i) * .017, i * .082, i * .20), .68, .745, fur, { bevel: .010 }); tuft(F, [[.46, -.36, .64, -.9], [.61, -.18, .64, -.35], [.655, 0, .64, 0], [.61, .18, .64, .35], [.46, .36, .64, .9]], 26, .165, .030, fur, -.22, .22); F.begin('body');
    },
    pose(p, q, t, f, st) { if (p.anim !== 'head' && p.anim !== 'jaw') return; const b = busy(t, 'pounce', 'poles'); q.own = gaze(t, st) + .10 * sin(st * (b ? 17 : 4.2)); q.z = .02 * abs(sin(st * (b ? 14 : 4))); if (p.anim === 'jaw') q.pitch = .16 + (b ? .34 : .20) * max(0, sin(st * (b ? 21 : 6.5))); },
    paint() { }
  };

  /* 蜂炮祭典 — a festival rack: ten rockets round the rim, a cake of nineteen tubes in the middle, all on one fuse */
  D.rocket = {
    half: 1.48, colours: () => ({ a: '#ff8a2a', b: '#1fb8c8', dark: '#171330' }),
    build(F, c) {
      const s = shape('rocket'), pink = Mat.plastic('primary', { coat: 1, rough: .20, decal: 0 }), blue = Mat.plastic('secondary', { coat: 1, rough: .22, decal: 0 }), gold = Mat.steel('accent', { rough: .14, decal: 0 }), yel = Mat.plastic('accent', { coat: 1, rough: .2, decal: 0 }), teal = Mat.plastic('b', { coat: 1, rough: .2, decal: 0 }), paper = Mat.plastic('white', { rough: .45, tint: -.04, decal: 0 }), wood = Mat.wood('a', { tint: -.2, decal: 0 }), fire = Mat.glow('a', 1, { decal: 0 }), ink = dark({ rough: .5 }); core(F, c, { fin: Mat.plastic('primary') });
      blade(F, s, { inner: .52, z0: .335, z1: .430, m: Mat.brushed('secondary', { tint: .05 }), edge: Mat.steel('metal', { rough: .14 }), chamfer: .045, per: 16, fit: [] });
      F.lathe([[.70, .42, blue], [.70, .455, blue], [.68, .47, gold], [.64, .47, gold], [.62, .455, blue], [.46, .455, blue]], 60); F.ring(10, () => F.plate([[.50, -.040], [.66, -.040], [.66, .040], [.50, .040]], .45, .490, wood, { bevel: .010 }), s.at(0, .5));
      const lie = fn => F.pitch(PI / 2, fn), cols = [[pink, yel], [teal, paper]];
      for (let k = 0; k < 10; k++) {
        const [m, e] = cols[k % 2]; F.begin('rk' + k, 'rk', { k }); F.rot(s.at(k, .5), () => {
          F.move(0, 0, .565, () => lie(() => { F.lathe([[.030, .425, ink], [.052, .435, ink], [.060, .455, gold], [.082, .470, gold], [.082, .495, gold], [.078, .497, m], [.078, .565, m], [.081, .567, e], [.081, .610, e], [.078, .612, m], [.078, .735, m], [.081, .737, gold], [.081, .760, gold], [.098, .765, e], [.092, .800, e], [.060, .890, e], [.022, .985, e], [0, 1.0, e]], 18); }));
          for (const a of [0, 1, 2]) F.move(0, 0, .565, () => F.roll(a * TAU / 3 + PI, () => F.plate([[.445, .070], [.455, .150], [.520, .150], [.590, .072]], -.008, .008, e, { bevel: .004, floor: true })));
          F.move(.655, 0, .642, () => F.plate(star(5, .45, .040, 0) && Array.from({ length: 10 }, (_, i) => pol(i % 2 ? .017 : .040, i * PI / 5)), -.004, .008, gold, { bevel: .003 }));
        });
      }
      F.begin('body'); F.ring(10, () => { F.lathe([[.030, .43, gold], [.030, .490, gold], [.018, .505, gold], [0, .507, gold]], 10, [.845, 0, 0]); }, s.at(0, 0));
      // the cake: nineteen tubes in a red drum
      F.lathe([[.440, .45, pink], [.440, .640, pink], [.448, .642, gold], [.448, .672, gold], [.430, .680, gold], [.415, .665, ink], [0, .660, ink]], 48); F.ring(20, (q, i) => F.plate([[.436, -.052], [.447, -.052], [.447, .052], [.436, .052]], .50, .60, i % 2 ? yel : pink, { bevel: .003 }));
      const H = []; for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (abs(q + r) <= 2) H.push([(q + r / 2) * .172, r * .149, abs(q) + abs(r) + abs(q + r)]);
      H.forEach(([x, y, d], i) => { const m = [pink, yel, teal, blue][(i * 5 + d) % 4]; F.lathe([[.078, .655, m], [.078, .735, m], [.070, .742, paper], [.058, .742, paper], [.054, .705, ink], [0, .700, ink]], 14, [x, y, 0]); });
      F.begin('embers', 'embers'); H.forEach(([x, y], i) => F.dome(x, y, .704, .040, .022, fire, 9, 3)); F.begin('body');
      F.sweep(F.spine([[.41, .10, .69, .010, .010], [.50, .20, .60, .010, .010], [.60, .16, .515, .010, .010], [.69, .02, .49, .010, .010], [.66, -.18, .49, .010, .010]], 14), round6(paper));
    },
    pose(p, q, t, f, st) { if (p.anim === 'rk') only(q, !((t.trB || 0) >> p.k & 1)); else if (p.anim === 'embers') { q.s = 1; q.z = .004 * sin(st * 20); only(q, busy(t, 'candle', 'swarm') || (st * 2.2) % 1 < .55); } },
    paint() { }
  };

  /* 影縫忍者 — a great throwing star; the one who throws it sits in the middle, scarf flying, two swords on his back */
  D.ninja = {
    half: 1.5, colours: c => ({ a: '#ffe2c4', b: mixc(c.primary, '#05060c', .45), dark: '#0b0c14' }),
    build(F, c) {
      const s = shape('ninja'), hood = Mat.plastic('primary', { rough: .46, coat: .3, decal: 0 }), hood2 = Mat.plastic('b', { rough: .5, coat: .3, decal: 0 }), iron = Mat.gunmetal('dark', { tint: .20, rough: .26 }), st = Mat.steel('metal', { rough: .08 }), sthi = Mat.steel('white', { rough: .10, decal: 0 }), skin = Mat.plastic('a', { rough: .4, decal: 0 }), scarf = Mat.plastic('accent', { rough: .42, coat: .4, decal: 0 }), wrapm = Mat.plastic('white', { rough: .6, tint: -.1, decal: 0 }), gold = Mat.steel('secondary', { rough: .2, decal: 0 }); core(F, c, { fin: Mat.plastic('accent') });
      blade(F, s, { inner: .40, z0: .345, z1: .455, m: Mat.gunmetal('dark', { tint: .12, rough: .3 }), edge: st, chamfer: .085, fit: [] });
      F.ring(4, () => {
        const P = (r, u) => pol(r, s.at(0, u)); F.plate([P(.44, .02), P(.60, .18), P(.735, .36), P(.90, .60), P(.665, .66), P(.48, .74)], .445, (x, y) => .520 - (hypot(x, y) - .45) * .07, Mat.plastic('primary', { coat: 1, rough: .2 }), { bevel: .020, edge: scarf });
        const [hx, hy] = P(.585, .50); F.lathe([[.088, .500, st], [.088, .528, st], [.070, .536, st], [.058, .528, iron], [.055, .470, iron], [0, .468, iron]], 24, [hx, hy, 0]);
        F.plate([P(.66, .47), P(.76, .53), P(.80, .585), P(.71, .56)], .500, .522, gold, { bevel: .004 });
      });
      F.lathe([[.43, .44, iron], [.43, .530, iron], [.405, .550, iron], [.34, .555, iron]], 40);
      // the swords on his back and the knot of the scarf
      F.begin('chip', 'who'); both(F, k => { F.move(-.10, 0, k > 0 ? .640 : .600, () => F.rot(PI - .72, () => { F.plate([[-.62, -.026], [.36, -.026], [.36, .026], [-.62, .026]], 0, .044, hood2, { bevel: .010, floor: true }); F.plate([[-.64, -.030], [-.60, -.030], [-.60, .030], [-.64, .030]], -.004, .050, gold, { bevel: .006, floor: true }); F.plate([[.355, -.056], [.385, -.056], [.385, .056], [.355, .056]], -.018, .062, gold, { bevel: .008, floor: true }); F.plate([[.385, -.024], [.62, -.024], [.62, .024], [.385, .024]], .002, .044, wrapm, { bevel: .010, floor: true }); for (const x of [.425, .475, .525, .575]) F.plate([[x - .008, -.026], [x + .008, -.026], [x + .016, .026], [x, .026]], .040, .050, scarf, { bevel: .002 }); F.plate([[.62, -.030], [.645, -.030], [.645, .030], [.62, .030]], -.004, .050, gold, { bevel: .006, floor: true }); })); });
      F.lathe([[.330, .56, scarf], [.375, .615, scarf], [.370, .675, scarf], [.320, .715, scarf], [.25, .72, scarf]], 34);
      F.scale(1.05, 1, .96, () => F.lathe([[.285, .70, hood], [.325, .775, hood], [.322, .870, hood], [.275, .970, hood], [.175, 1.040, hood], [.07, 1.062, hood], [0, 1.064, hood]], 40, [0, 0, 0], 60));
      // the slit with his eyes, the plate on his forehead
      F.move(.105, 0, .905, () => F.pitch(.62, () => { F.plate([[-.055, -.235], [.075, -.205], [.092, 0], [.075, .205], [-.055, .235], [-.070, 0]], .02, (x, y) => .148 - y * y * 1.35, skin, { bevel: .016, edge: hood2 }); both(F, () => { F.plate([[-.030, .040], [-.052, .150], [-.010, .168], [.038, .120], [.036, .050]], .08, (x, y) => .172 - y * .26, Mat.plastic('white', { coat: 1, decal: 0 }), { bevel: .008 }); F.dome(.004, .092, .146, .031, .014, Mat.plastic('accent', { coat: 1, decal: 0 }), 12, 3); F.dome(.006, .092, .156, .017, .010, dark(), 10, 2); F.plate([[-.066, .026], [-.092, .165], [-.066, .178], [-.030, .034]], .09, (x, y) => .182 - y * .24, dark({ rough: .4 }), { bevel: .008 }); }); }));
      F.sweep(F.spine([[-.02, -.310, .905, .050, .024], [.00, -.190, 1.012, .052, .026], [.012, 0, 1.055, .054, .028], [.00, .190, 1.012, .052, .026], [-.02, .310, .905, .050, .024]], 16), slab(scarf)); F.plate([[-.045, -.125], [.070, -.115], [.078, 0], [.070, .115], [-.045, .125]], 1.030, (x, y) => 1.098 - y * y * 2.2, sthi, { bevel: .010 }); F.plate(Array.from({ length: 8 }, (_, i) => { const [x, y] = pol(i % 2 ? .015 : .046, i * PI / 4); return [x + .014, y]; }), 1.088, 1.106, Mat.steel('dark', { decal: 0 }), { bevel: .003 });
      F.ball(-.340, 0, .860, .050, scarf, 12, 8);
      for (const k of [1, -1]) { F.begin('tail' + k, 'scarf', { k, px: -.35, pz: .85 }); F.sweep(F.spine([[-.345, 0, .855, .034, .016], [-.50, .055 * k, .845, .056, .014], [-.68, .020 * k, .800, .066, .013], [-.86, .105 * k, .760, .070, .012], [-1.00, .060 * k, .720, .052, .010]], 18), slab(scarf, Mat.plastic('accent', { tint: -.25, rough: .4, decal: 0 }))); }
      F.begin('body');
    },
    pose(p, q, t, f, st) { if (p.anim === 'who') q.own = gaze(t, st); else if (p.anim === 'scarf') { const v = min(1, hypot(t.vx || 0, t.vy || 0) / 240); q.own = gaze(t, st) + p.k * (.20 - .10 * v) + .12 * sin(st * (6 + 8 * v) + p.k); q.pitch = .06 * sin(st * 9 + p.k * 2); } },
    paint() { }
  };

  /* 牽星飛碟 — it came a long way: a silver saucer with running lights, and the pilot has the hatch open */
  D.saucer = {
    half: 1.42, colours: () => ({ a: '#ffe97a', b: '#79e04a', dark: '#10142a' }),
    build(F, c) {
      const s = shape('saucer'), hull = Mat.steel('metal', { rough: .15 }), hull2 = Mat.steel('metal', { rough: .30, tint: -.14 }), vio = Mat.paint('secondary', { rough: .18 }), mint = Mat.glow('primary', 1, { decal: 0 }), green = Mat.plastic('b', { coat: 1, rough: .20, decal: 0 }), green2 = Mat.plastic('b', { coat: 1, rough: .24, tint: -.22, decal: 0 }), suit = Mat.plastic('secondary', { coat: 1, rough: .3, decal: 0 }); core(F, c, { fin: Mat.glass('primary', { glow: .5 }) });
      F.lathe([[.36, .30, hull2], [.60, .325, hull2], [.86, .375, hull], [.985, .425, hull], [1.0, .447, hull], [.990, .468, hull], [.965, .482, hull], [.955, .474, vio], [.930, .476, vio], [.920, .492, hull], [.80, .528, hull], [.70, .565, hull], [.695, .575, vio], [.655, .590, vio], [.648, .604, hull], [.54, .645, hull], [.46, .690, hull], [.455, .712, vio], [.430, .728, vio], [.40, .722, vio], [.385, .66, dark({ rough: .4 })], [0, .64, dark({ rough: .4 })]], 96, [0, 0, 0], 22);
      F.ring(24, () => F.plate([[.775, -.006], [.905, -.006], [.905, .006], [.775, .006]], .490, x => .5335 - (x - .775) * .295, dark({ rough: .5 }), { bevel: .001 })); F.ring(8, () => F.plate(fan(.545, .640, -.17, .17, 5), .60, (x, y) => .652 - (hypot(x, y) - .545) * .42, vio, { bevel: .010, edge: hull }));
      F.ring(12, () => { F.lathe([[.060, .515, hull2], [.060, .552, hull], [.050, .560, hull]], 16, [.845, 0, 0]); F.dome(.845, 0, .548, .046, .034, Mat.glass('primary', { glow: .22, decal: 0 }), 14, 4); });
      for (let k = 0; k < 4; k++) { F.begin('lamp' + k, 'lamp', { k }); for (let i = k; i < 12; i += 4) F.rot(i / 12 * TAU, () => F.dome(.845, 0, .550, .049, .038, k % 2 ? Mat.glow('a', 1, { decal: 0 }) : mint, 14, 4)); }
      F.begin('chip', 'who'); F.lathe([[.175, .64, suit], [.200, .72, suit], [.160, .765, suit], [.115, .775, suit]], 24, [-.06, 0, 0]); F.lathe([[.150, .765, Mat.steel('accent', { rough: .15, decal: 0 })], [.150, .790, Mat.steel('accent', { rough: .15, decal: 0 })], [.110, .800, Mat.steel('accent', { rough: .15, decal: 0 })]], 24, [-.05, 0, 0]);
      F.scale(1, 1.16, 1, () => F.lathe([[.115, .775, green2], [.215, .830, green], [.285, .915, green], [.300, .995, green], [.262, 1.085, green], [.170, 1.145, green], [.070, 1.166, green], [0, 1.168, green]], 40, [-.06, 0, 0], 60));
      both(F, () => { F.move(.060, .150, 1.080, () => F.rot(.42, () => F.pitch(.30, () => { F.scale(1.45, .92, .62, () => F.ball(0, 0, 0, .108, dark(), 22, 13)); F.ball(-.050, .030, .062, .020, shine, 8, 5); F.ball(.048, -.018, .060, .010, shine, 6, 4); }))); F.sweep(F.spine([[-.16, .145, 1.130, .016, .016], [-.27, .215, 1.225, .013, .013], [-.40, .275, 1.250, .012, .012]], 9), round6(green2)); F.ball(-.420, .285, 1.250, .048, mint, 12, 8);
        F.sweep(F.spine([[-.02, .175, .735, .045, .042], [.13, .265, .745, .040, .038], [.27, .235, .745, .034, .032]], 9), round6(green)); for (const a of [-.5, 0, .5]) F.ball(.300 + cos(a) * .03, .225 + sin(a) * .045, .748, .021, green, 8, 5); });
      F.sweep(F.spine([[.205, -.060, .985, .006, .008], [.232, 0, .978, .011, .011], [.205, .060, .985, .006, .008]], 9), round6(green2)); F.begin('body');
    },
    pose(p, q, t, f, st) { if (p.anim === 'who') { q.own = gaze(t, st); q.z = .016 * sin(st * 3); } else if (p.anim === 'lamp') { const k = Math.floor(st * (busy(t, 'abduct', 'triangle') ? 16 : 6)) % 4; only(q, busy(t, 'abduct', 'triangle') ? k !== p.k : k === p.k || k === (p.k + 2) % 4); } },
    paint() { }
  };

  /* 彈簧拳王 — a boxing ring with posts and ropes, and in it a champion whose gloves sit on springs */
  D.boxer = {
    half: 1.5, colours: () => ({ a: '#ffc82e', b: '#e9b48a', dark: '#141826' }),
    build(F, c) {
      const s = shape('boxer'), blue = Mat.plastic('primary', { coat: 1, rough: .22 }), red = Mat.plastic('secondary', { coat: 1, rough: .14, decal: 0 }), red2 = Mat.plastic('secondary', { coat: 1, rough: .2, tint: -.26, decal: 0 }), mat = Mat.plastic('white', { rough: .6, coat: .1, tint: -.05 }), gold = Mat.steel('a', { rough: .14, decal: 0 }), st = Mat.steel('metal', { rough: .10, decal: 0 }), skin = Mat.plastic('b', { rough: .4, coat: .4, decal: 0 }), white = Mat.plastic('white', { coat: 1, rough: .25, decal: 0 }), rope = [Mat.plastic('secondary', { coat: 1, decal: 0 }), white, Mat.plastic('primary', { coat: 1, tint: .15, decal: 0 })]; core(F, c, { fin: Mat.plastic('secondary') });
      blade(F, s, { inner: .52, z0: .335, z1: .435, m: Mat.brushed('metal', { tint: -.12 }), edge: Mat.steel('metal', { rough: .14 }), chamfer: .05, per: 26, fit: [] });
      const sq = (k, n = 9, r = .16) => { const p = []; for (let i = 0; i < 4; i++) { const a = s.at(i, .5); for (let j = -n; j <= n; j++) { const q = j / n * PI / 4, R = min(k / (sqrt(2) * max(abs(cos(q - PI / 4)), abs(cos(q + PI / 4)))) , k * (1 - r * .30)); p.push(pol(R, a + q)); } } return p; };
      F.plate(sq(1.0), .41, .480, blue, { bevel: .022, edge: gold }); F.plate(sq(.88), .47, .500, mat, { bevel: .008 });
      F.ring(4, (q, i) => {
        const m = i % 2 ? red : i ? white : blue; F.lathe([[.052, .48, Mat.gunmetal('dark')], [.052, .52, Mat.gunmetal('dark')], [.036, .53, st], [.036, .800, st], [.048, .805, m], [.056, .840, m], [.040, .872, m], [0, .880, m]], 16, [.880, 0, 0]);
        F.plate([[.770, -.052], [.845, -.052], [.845, .052], [.770, .052]], .530, .800, i % 2 ? red : i ? white : Mat.plastic('primary', { coat: 1, decal: 0 }), { bevel: .020 });
      }, s.at(0, .5));
      for (let i = 0; i < 4; i++) { const a = pol(.880, s.at(i, .5)), b = pol(.880, s.at(i + 1, .5)); for (const [k, z] of [[0, .600], [1, .680], [2, .760]]) F.sweep(F.spine([[a[0], a[1], z, .015, .015], [lerp(a[0], b[0], .5) * .965, lerp(a[1], b[1], .5) * .965, z - .010, .015, .015], [b[0], b[1], z, .015, .015]], 8), round6(rope[k]), { caps: false }); }
      // the champion
      const big = fn => F.move(-.03, 0, -.080, () => F.scale(1.16, 1.16, 1.16, fn)); F.begin('chip', 'who'); big(() => { F.scale(.80, 1.12, 1, () => F.lathe([[.20, .50, blue], [.285, .56, skin], [.300, .66, skin], [.235, .745, skin], [.12, .77, skin]], 32, [-.10, 0, 0])); F.scale(.82, 1.13, 1, () => { F.lathe([[.292, .525, Mat.plastic('dark', { decal: 0 })], [.314, .545, Mat.plastic('dark', { decal: 0 })], [.314, .600, Mat.plastic('dark', { decal: 0 })], [.300, .615, Mat.plastic('dark', { decal: 0 })]], 32, [-.10, 0, 0]); }); F.plate([[.155, -.105], [.205, -.080], [.215, 0], [.205, .080], [.155, .105]], .520, .640, gold, { bevel: .012 });
      F.scale(1, 1.05, 1, () => F.lathe([[.150, .74, skin], [.225, .80, red], [.262, .885, red], [.255, .980, red], [.200, 1.062, red], [.105, 1.100, red], [0, 1.106, red]], 36, [-.05, 0, 0], 60));
      F.move(.075, 0, .945, () => F.pitch(.70, () => { F.plate([[-.105, -.150], [.110, -.120], [.140, 0], [.110, .120], [-.105, .150], [-.120, 0]], -.02, (x, y) => .118 - y * y * 2.2, skin, { bevel: .022, edge: red2 }); both(F, () => { F.scale(.9, 1, .7, () => F.ball(-.018, .070, .150, .040, white, 12, 8)); F.dome(-.004, .066, .126, .023, .018, dark(), 10, 3); F.sweep(F.spine([[-.055, .022, .150, .013, .016], [-.075, .070, .152, .018, .018], [-.050, .125, .130, .010, .012]], 7), round6(dark({ rough: .4 }))); }); F.scale(1, 1.1, 1, () => F.ball(.042, 0, .132, .030, skin, 10, 7)); F.sweep(F.spine([[.092, -.042, .108, .007, .010], [.084, 0, .118, .009, .012], [.092, .042, .108, .007, .010]], 6), round6(dark({ rough: .4 }))); }));
      F.plate([[-.150, -.030], [.030, -.022], [.030, .022], [-.150, .030]], 1.080, x => 1.118 - abs(x + .05) * .12, white, { bevel: .008 }); both(F, () => F.ball(-.045, .262, .900, .062, red2, 12, 8)); });
      for (const k of [1, -1]) {
        F.begin(k > 0 ? 'gloveR' : 'gloveL', 'glove', { k, px: 0, pz: .755 }); big(() => F.scale(1, k, 1, () => {
          const y = .335, coil = []; for (let i = 0; i <= 40; i++) { const q = i / 40, a = q * TAU * 5; coil.push([lerp(.06, .455, q), y + cos(a) * .056, .720 + sin(a) * .056, .013, .013]); } F.sweep(F.spine(coil, 90), round6(st)); F.ball(.045, y - .020, .720, .085, skin, 14, 9);
          F.move(.455, y, .720, () => { F.pitch(PI / 2, () => F.lathe([[.075, -.01, white], [.092, .005, white], [.092, .055, white], [.086, .062, gold], [.086, .078, gold]], 20)); F.scale(1.18, 1, .95, () => F.ball(.165, 0, .012, .152, red, 24, 14)); F.scale(1.3, .8, .75, () => F.ball(.095, -.135, .055, .070, red, 14, 9)); F.sweep(F.spine([[.10, -.02, .148, .006, .008], [.20, .03, .162, .010, .010], [.30, .02, .118, .005, .007]], 6), round6(red2)); F.ball(.170, .060, .140, .016, shine, 6, 4); });
        }));
      }
      F.begin('body');
    },
    pose(p, q, t, f, st) {
      if (p.anim === 'who') { q.own = gaze(t, st); q.x = .03 * sin(st * 7); q.y = .03 * cos(st * 5); } else if (p.anim === 'glove') {
        const n = t.trN || 0, up = busy(t, 'uppercut'), jab = busy(t, 'jabs') && t.mvPh === 2; q.own = gaze(t, st); q.out = .035 * sin(st * 9 + (p.k > 0 ? 0 : PI)) - .045 * n; if (jab || t.trB > 0) only(q, t.mvK !== p.k && !(t.trB > 0 && p.k > 0)); if (up && t.mvPh === 2) only(q, p.k < 0);
      }
    },
    paint(P, c) { P.fill(disc(.36), mixc(c.primary, '#ffffff', .10), .95); P.line(disc(.36), .020, '#ffffff'); P.line(disc(.42), .010, c.secondary); P.ring(4, () => { P.fill(on(.060, star(5, .42), .600, 0, PI / 2), c.secondary); }, PI / 4 + 0); }
  };
  document.documentElement.dataset.topDesigns = 'v19';
})();
