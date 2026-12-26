/* Top designs V7 — one original model per top. See top-forge-v7.js for the shared parts and units.
   u runs along a blade in the spin direction: the blade rises slowly and drops steeply at its leading edge. */
(() => {
  const K = window.ArenaForgeKit; if (!K) return;
  const { D, Mat, TAU, PI, clamp, lerp, smooth, pol, bell, shape, arcs, fan, core, blade, deck, hub, ridge, slab, round6, feather, leaf, shift, cone, on, polyPath, star, disc, mixc } = K, { sin, cos, abs, min, max, sqrt } = Math;

  /* neutral six-blade top for the player's own numbers */
  D.balanced = {
    build(F, c) {
      const s = shape('balanced'); core(F, c); blade(F, s, { inner: .44, fit: [] });
      deck(F, s, { inner: .36, out: (u, r) => lerp(.60, r - .10, bell(u, .52, .40)), z1: u => .56 + .03 * bell(u, .55, .4), m: Mat.paint('primary') });
      F.ring(6, () => F.plate(shift([[0, -.026], [.17, -.017], [.215, 0], [.17, .017], [0, .026], [.02, 0]], .525, 0), .56, .612, Mat.steel('metal'), { bevel: .012 }), s.at(0, .52));
      F.ring(6, () => F.bolt(.47, 0, .572, .026, Mat.steel('metal'), Mat.matte('dark')), s.at(0, .02));
      hub(F, {});
    },
    paint(P, c) {
      P.ring(6, () => { for (const k of [-1, 1]) { const d = [[.46, k * .070], [.62, k * .072], [.755, k * .040]]; P.groove(d, .012, .6); P.line(d, .007, '#ffffff', .8); } P.groove([[.795, -.030], [.822, 0], [.795, .030]], .012, .6); P.line([[.795, -.030], [.822, 0], [.795, .030]], .008, '#ffffff', .9); }, .52 * TAU / 6);
      P.emblem(on(.20, star(4, .30, 1)), c.accent || '#ffffff'); P.line(disc(.215), .012, c.primary, .9);
    }
  };

  /* 鯊魚鱗 — five sharks chasing each other round a saw-tooth ring: purple backs, teal dorsal fins, glowing gills */
  D.shark = {
    build(F, c) {
      const s = shape('shark'), hull = Mat.paint('primary'), belly = Mat.paint('primary', { tint: -.45 }); core(F, c);
      blade(F, s, { inner: .42, z1: .485, m: Mat.brushed('metal', { tint: -.5 }), chamfer: .06 });
      F.lathe([[.50, .47, belly], [.50, .53, hull], [.47, .555, hull], [.36, .565, hull]], 60);
      F.ring(5, () => {
        const P = (r, u) => pol(r, s.at(0, u));
        const back = [[.40, -.02, .53, .05, .04], [.56, .14, .53, .085, .085], [.73, .36, .525, .115, .115], [.87, .55, .51, .085, .095], [.975, .69, .485, .012, .02]].map(([r, u, z, w, h]) => [...P(r, u), z, w, h]);
        F.sweep(F.spine(back, 18), round6(hull));
        F.sweep(F.spine([[...P(.55, .10), .585, .010, .02], [...P(.63, .19), .60, .020, .085], [...P(.72, .28), .605, .022, .135], [...P(.775, .315), .61, .012, .13], [...P(.80, .325), .61, .003, .10]], 12), ridge(Mat.plastic('secondary', { coat: 1, rough: .28 }), Mat.plastic('secondary', { tint: .35 }), Mat.plastic('secondary', { tint: -.25 })));
        for (const [r, u, a, l] of [[.70, .60, .95, .085], [.78, .655, .85, .085], [.86, .70, .75, .075]]) cone(F, ...P(r, u), .50, s.at(0, u) + a, l, .024, Mat.plastic('white', { coat: 1, rough: .2 }), 0, 6);
        F.ball(...P(.885, .60), .578, .017, Mat.glow('secondary', .9), 8, 6);
      });
      hub(F, { chip: Mat.plastic('dark', { coat: 1 }), collar: Mat.steel('metal', { tint: -.15 }) });
    },
    paint(P, c) {
      P.ring(5, () => { for (let i = 0; i < 3; i++) { const a = (.42 + i * .045) * TAU / 5, q = pol(.765 + i * .032, a), ax = a + .95, nx = -sin(ax), ny = cos(ax), l = .062 - i * .008, b = .022; const d = g => { g.moveTo(q[0] - nx * l, q[1] - ny * l); g.quadraticCurveTo(q[0] + cos(ax) * b, q[1] + sin(ax) * b, q[0] + nx * l, q[1] + ny * l); }; P.groove(d, .022, .5); P.line(d, .014, c.secondary); P.glow(d, .014, .95); } });
      const wave = on(.235, g => { g.moveTo(-.9, .66); g.quadraticCurveTo(-.45, .46, 0, .66); g.quadraticCurveTo(.45, .86, .9, .62); });
      P.emblem(on(.235, g => { g.moveTo(-.95, .42); g.quadraticCurveTo(-.35, .20, -.12, -.86); g.quadraticCurveTo(.42, -.55, .62, .02); g.quadraticCurveTo(.40, .02, .34, .20); g.quadraticCurveTo(.66, .30, .95, .42); g.quadraticCurveTo(0, .30, -.95, .42); g.closePath(); }), '#ffffff', .6);
      P.line(wave, .022, c.secondary); P.glow(wave, .022, .8);
    }
  };

  /* 神杖 — a heavy gold rim of eight lobes set with gems, an eight-pointed star over blue enamel */
  D.rod = {
    colours: () => ({ a: '#8fe3ff', b: '#1b2f86' }),
    build(F, c) {
      const s = shape('rod'); core(F, c, { fin: Mat.steel('primary', { rough: .3 }) });
      blade(F, s, { inner: .60, z0: .33, z1: .535, chamfer: .05, drop: .055, m: Mat.steel('primary', { rough: .26 }), edge: Mat.steel('metal', { rough: .14 }), hollow: -.012, per: 14, fit: [] });
      F.lathe([[.70, .47, Mat.plastic('secondary')], [.66, .485, Mat.paint('secondary', { coat: 1 })], [.40, .505, Mat.paint('secondary', { coat: 1 })], [.36, .505, Mat.paint('secondary')]], 64);
      F.torus(.715, .024, .535, Mat.steel('primary', { rough: .16 }), 96, 8);
      const gold = Mat.steel('primary', { rough: .18 });
      F.ring(8, () => F.plate([[.40, -.075], [.70, 0], [.40, .075], [.46, 0]], .50, u => .555, gold, { bevel: .016 }));
      F.ring(8, () => F.plate(shift([[0, -.014], [.30, -.006], [.30, .006], [0, .014]], .40, 0), .50, .53, Mat.steel('metal'), { bevel: .006 }), PI / 8);
      F.ring(8, (q, i) => { F.lathe([[.068, .53, gold], [.068, .562, gold], [.052, .572, gold], [.046, .56, gold]], 16, [.835, 0, 0]); F.dome(.835, 0, .558, .047, .034, i % 2 ? Mat.glass('white') : Mat.glass('a', { glow: .25 }), 14, 4); }, s.at(0, .5));
      F.ring(8, () => F.ball(.79, 0, .552, .02, gold, 8, 6), 0);
      hub(F, { r: .275, z: .585, collar: gold, chip: Mat.plastic('secondary', { coat: 1, rough: .25, tint: -.2 }), rim: Mat.steel('primary', { rough: .16 }) });
    },
    paint(P, c) {
      P.ring(8, () => { P.line(g => g.arc(0, 0, .55, -.30, .30), .010, '#ffffff', .5); });
      P.line(disc(.665), .014, c.primary); P.line(disc(.425), .012, c.primary);
      const staff = g => { g.rect(-.075, -.62, .15, 1.55); };
      P.emblem(on(.225, star(8, .60, 1.02)), mixc(c.primary, '#ffffff', .1), .3); P.emblem(on(.225, staff), '#ffffff', .6); P.emblem(on(.225, disc(.27, 0, -.62)), '#9fe8ff', .7); P.glow(on(.225, disc(.20, 0, -.62)), 0, .8);
    }
  };

  /* 藍空力 — four wings of layered crimson feathers with gold quills, streaming from a gold collar */
  D.pegasus = {
    build(F, c) {
      const s = shape('pegasus'), gold = Mat.steel('secondary', { rough: .2 }); core(F, c);
      blade(F, s, { inner: .42, z1: .475, m: Mat.brushed('metal', { tint: -.35, decal: 0 }), edge: Mat.steel('metal', { rough: .13, decal: 0 }), chamfer: .06 });
      F.ring(4, () => {
        const P = (r, u) => pol(r, s.at(0, u));
        [[.10, .74, -.06], [.24, .82, .04], [.38, .895, .14], [.51, .95, .25], [.645, .985, .37]].forEach(([u, r, ur], i) => {
          const z = .478 + i * .021, lead = i === 4; F.plate(leaf(P(.40, ur), P(r, u), lead ? .062 : .086, -.10), z, (x, y) => z + .052 - (Math.hypot(x, y) - .4) * .045, lead ? gold : Mat.paint('primary', { tint: (i - 2) * .09 }), { bevel: .016, edge: lead ? gold : Mat.steel('secondary', { rough: .26 }) });
        });
        F.bolt(...P(.47, .46), .592, .026, gold, Mat.matte('dark'));
      });
      F.lathe([[.465, .50, Mat.paint('primary')], [.465, .578, Mat.paint('primary')], [.44, .60, Mat.paint('primary')], [.36, .605, Mat.paint('primary')]], 56);
      hub(F, { z: .60, collar: gold, chip: Mat.paint('primary', { tint: -.3 }), rim: gold });
    },
    paint(P, c) {
      const s = shape('pegasus');
      P.ring(4, () => [[.10, .74, -.06], [.24, .82, .04], [.38, .895, .14], [.51, .95, .25]].forEach(([u, r, ur]) => { const a = pol(.50, s.at(0, lerp(ur, u, .2))), b = pol(r - .05, s.at(0, u)); P.groove([a, b], .010, .55); P.line([a, b], .008, '#ffe7a8', .5); }));
      const wing = k => on(.235, g => { g.moveTo(0, .55); g.quadraticCurveTo(k * .30, -.05, k * .98, -.62); g.quadraticCurveTo(k * .98, -.25, k * .74, -.08); g.quadraticCurveTo(k * .86, -.02, k * .60, .16); g.quadraticCurveTo(k * .66, .26, k * .42, .36); g.quadraticCurveTo(k * .30, .60, 0, .80); g.closePath(); });
      P.emblem(wing(1), '#ffffff'); P.emblem(wing(-1), '#ffffff'); P.emblem(on(.235, polyPath([[0, -.86], [.16, -.40], [0, .02], [-.16, -.40]])), c.secondary, .7);
    }
  };

  /* 龍擊 — three dragon arms in overlapping blue scales, each ending in a bare steel claw; crimson wing membranes */
  D.dran = {
    build(F, c) {
      const s = shape('dran'); core(F, c, { fin: Mat.plastic('secondary') });
      blade(F, s, { inner: .42, z1: .48, m: Mat.brushed('metal', { tint: -.4 }), chamfer: .07 });
      const claw = Mat.steel('metal', { rough: .12 }), scale = Mat.paint('primary'), red = Mat.paint('secondary');
      F.ring(3, () => {
        const P = (r, u) => pol(r, s.at(0, u));
        F.plate([P(.42, -.10), P(.62, .02), P(.76, .22), P(.86, .40), P(.93, .54), P(.78, .50), P(.60, .42), P(.42, .30)], .47, .525, red, { bevel: .016, edge: Mat.paint('secondary', { tint: .3 }) });
        F.sweep(F.spine([[...P(.40, .20), .53, .075, .07], [...P(.56, .34), .535, .085, .10], [...P(.72, .47), .525, .08, .105], [...P(.86, .59), .505, .06, .08], [...P(.93, .645), .49, .045, .06]], 16), round6(scale));
        for (let i = 0; i < 6; i++) { const t = i / 5, r = lerp(.47, .85, t), u = lerp(.26, .58, t), a = s.at(0, u) + .62, q = P(r, u), k = .088 - t * .026; F.move(q[0], q[1], .60 + .028 * sin(t * PI) - t * .03, () => F.rot(a, () => F.pitch(-.20, () => F.plate([[-k * .7, -k * .85], [k * .25, -k], [k * 1.15, 0], [k * .25, k], [-k * .7, k * .85]], 0, .022, Mat.paint('primary', { tint: .06 + (i % 2) * .12, decal: 0 }), { bevel: .010, edge: Mat.steel('accent', { rough: .2, decal: 0 }) })))); }
        F.sweep(F.spine([[...P(.86, .585), .50, .062, .085], [...P(.93, .645), .495, .052, .075], [...P(.985, .70), .48, .030, .045], [...P(.985, .755), .465, .003, .008]], 12), round6(claw));
        cone(F, ...P(.735, .535), .515, s.at(0, .60) + .75, .135, .036, claw, .05); cone(F, ...P(.60, .435), .525, s.at(0, .52) + .85, .105, .030, claw, .05);
      });
      hub(F, { chip: Mat.paint('secondary', { tint: -.2 }), rim: Mat.steel('accent'), notch: 3 });
    },
    paint(P, c) {
      const s = shape('dran');
            const slash = i => on(.235, g => { const x = (i - 1) * .52; g.moveTo(x - .10, -.86 + abs(i - 1) * .22); g.quadraticCurveTo(x + .20, -.05, x - .14, .88 - abs(i - 1) * .20); g.quadraticCurveTo(x - .02, 0, x - .24, -.70 + abs(i - 1) * .22); g.closePath(); });
      for (let i = 0; i < 3; i++) P.emblem(slash(i), '#ffffff', .6);
    }
  };

  /* 蒼鈷龍騎 — two great horned wings: navy armour, violet crystal horns, a dragon's eye in the middle */
  D.dragoon = {
    build(F, c) {
      const s = shape('dragoon'); core(F, c);
      blade(F, s, { inner: .42, z1: .48, m: Mat.brushed('metal', { tint: -.35 }), chamfer: .065, per: 40 });
      const navy = Mat.paint('primary'), crystal = Mat.glass('secondary', { glow: .22 }), bright = Mat.steel('accent', { rough: .16 });
      F.ring(2, () => {
        const P = (r, u) => pol(r, s.at(0, u));
        F.plate([P(.42, -.16), P(.60, -.10), P(.74, 0), P(.84, .10), P(.92, .19), P(.95, .255), P(.80, .25), P(.62, .24), P(.42, .22)], .47, .545, navy, { bevel: .022, edge: bright });
        F.plate([P(.42, .40), P(.62, .52), P(.76, .62), P(.86, .72), P(.88, .77), P(.72, .76), P(.55, .72), P(.42, .66)], .47, .535, Mat.paint('primary', { tint: -.15 }), { bevel: .020, edge: bright });
        F.sweep(F.spine([[...P(.44, .02), .55, .05, .05], [...P(.62, .06), .56, .062, .105], [...P(.80, .14), .555, .052, .11], [...P(.94, .24), .53, .030, .07], [...P(.995, .315), .50, .003, .01]], 18), ridge(crystal, Mat.glass('secondary', { glow: .3, tint: .3 }), crystal));
        F.sweep(F.spine([[...P(.46, .54), .54, .035, .04], [...P(.64, .60), .55, .042, .075], [...P(.80, .70), .54, .028, .055], [...P(.90, .80), .50, .003, .01]], 14), ridge(crystal, Mat.glass('secondary', { glow: .3, tint: .3 }), crystal));
        for (let i = 0; i < 5; i++) { const u = -.08 + i * .062, r = .58 + i * .058; cone(F, ...P(r, u), .545, s.at(0, u) - 1.25, .075 - i * .006, .022, bright, .35, 6); }
      });
      hub(F, { chip: Mat.plastic('dark', { coat: 1 }), collar: Mat.steel('primary', { rough: .2, tint: .25 }), rim: bright });
    },
    paint(P, c) {
      const s = shape('dragoon');
      const eye = on(.235, g => { g.moveTo(-1, .05); g.quadraticCurveTo(0, -.95, 1, -.12); g.quadraticCurveTo(.1, .85, -1, .05); g.closePath(); });
      P.emblem(eye, '#e9dcff', .5); P.fill(on(.235, disc(.40, 0, -.06)), c.secondary); P.glow(on(.235, disc(.40, 0, -.06)), 0, .75); P.fill(on(.235, g => g.ellipse(0, -.06, .10, .38, 0, 0, TAU)), '#0a0616'); P.fill(on(.235, disc(.07, -.14, -.22)), '#ffffff');
      P.line(eye, .014, c.secondary);
    }
  };

  /* 銀狼 — a thick polished ring of nine lobes with raking claw marks, fur of swept silver blades, an ice-eyed wolf */
  D.wolf = {
    colours: () => ({ a: '#8ff2ff' }),
    build(F, c) {
      const s = shape('wolf'), sil = Mat.steel('metal', { rough: .16 }); core(F, c, { fin: Mat.plastic('secondary') });
      blade(F, s, { inner: .56, z0: .33, z1: .53, chamfer: .07, drop: .065, m: Mat.steel('metal', { rough: .22, tint: -.18 }), edge: sil, hollow: -.01, per: 22, q0: .60, fit: [[.02, .30, 'b', .8]] });
      F.lathe([[.60, .47, Mat.gunmetal('dark')], [.58, .50, Mat.gunmetal('dark')], [.36, .52, Mat.gunmetal('dark')]], 60);
      F.ring(9, (q, i) => { const P = (r, u) => pol(r, s.at(0, u)); F.sweep(F.spine([[...P(.39, -.55), .515, .035, .03], [...P(.52, -.12), .53, .060, .075], [...P(.66, .34), .545, .044, .065], [...P(.775, .86), .535, .003, .01]], 12), ridge(Mat.paint('metal', { rough: .22 }), Mat.paint('white', { rough: .18 }), Mat.paint('metal', { tint: -.3 }))); });
      F.ring(3, () => { F.lathe([[.066, .52, sil], [.066, .552, sil], [.050, .56, sil], [.044, .55, sil]], 6, [.86, 0, 0]); F.dome(.86, 0, .55, .045, .028, Mat.glass('a', { glow: .45 }), 6, 3); }, s.at(0, .5));
      hub(F, { chip: Mat.gunmetal('dark'), rim: sil });
    },
    paint(P, c) {
      P.ring(9, i => { if (i % 3 === 0) return; for (let k = 0; k < 3; k++) { const d = g => { g.moveTo(...pol(.738 + k * .008, -.105 + k * .062)); g.quadraticCurveTo(...pol(.80, -.085 + k * .062), ...pol(.868 - abs(k - 1) * .012, -.015 + k * .062)); }; P.groove(d, .018, .7); P.line(d, .010, c.secondary, .95); P.glow(d, .008, .55); } }, .5 * TAU / 9);
      const face = on(.24, polyPath([[-.78, -.92], [-.36, -.52], [0, -.60], [.36, -.52], [.78, -.92], [.86, -.10], [.56, .28], [.22, .50], [0, .95], [-.22, .50], [-.56, .28], [-.86, -.10]]));
      P.emblem(face, '#f4f8fb', .55); P.fill(on(.24, polyPath([[0, .92], [-.17, .52], [0, .10], [.17, .52]])), '#9fb0c0');
      for (const k of [-1, 1]) { const e = on(.24, polyPath([[k * .14, .06], [k * .56, -.20], [k * .44, .08]])); P.fill(e, '#28d7f0'); P.glow(e, 0, 1); P.fill(on(.24, polyPath([[k * .72, -.74], [k * .46, -.48], [k * .70, -.26]])), '#8b9bad'); }
    }
  };

  /* 流星龍騎 — four burning rocks: cratered stone split by magenta fire, each dragging a tail of violet glass */
  D.meteor = {
    colours: () => ({ a: '#26305e', b: '#ff6bff' }),
    build(F, c) {
      const s = shape('meteor'), rock = Mat.stone('a', { rough: .85 }); core(F, c);
      blade(F, s, { inner: .42, z1: .475, m: Mat.brushed('metal', { tint: -.45 }), chamfer: .06, fit: [[.10, .15, 'b'], [.86, .15, 'b'], [.30, .60, 'o', 1]] });
      F.ring(4, (q, i) => {
        const P = (r, u) => pol(r, s.at(0, u));
        F.sweep(F.spine([[...P(.46, -.22), .50, .03, .02], [...P(.62, -.02), .51, .085, .06], [...P(.77, .22), .515, .095, .085], [...P(.88, .42), .51, .06, .06]], 14), ridge(Mat.glass('secondary', { glow: .30 }), Mat.glass('secondary', { glow: .6, tint: .25 }), Mat.glass('primary', { glow: .2 })));
        F.move(...P(.80, .52), .50, () => F.rot(s.at(0, .52) + .7, () => { F.scale(1.25, 1, .72, () => F.lathe([[.115, -.06, rock], [.150, 0, rock], [.146, .05, rock], [.108, .105, rock], [.060, .128, rock], [0, .135, rock]], 9)); cone(F, .13, .01, .0, .15, .115, .075, rock, .0, 6); }));
        F.ball(...P(.55, .42), .545, .034, rock, 7, 5); F.ball(...P(.64, .60), .535, .024, rock, 6, 5);
      });
      F.lathe([[.45, .48, Mat.paint('primary')], [.45, .56, Mat.paint('primary')], [.42, .58, Mat.paint('primary')], [.36, .585, Mat.paint('primary')]], 56);
      hub(F, { chip: Mat.plastic('dark', { coat: 1 }), collar: Mat.steel('metal', { tint: -.1 }), rim: Mat.steel('secondary', { rough: .2, tint: .2 }) });
    },
    paint(P, c) {
      const s = shape('meteor'), rnd = (() => { let q = 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; })();
      P.ring(4, () => { const m = pol(.80, s.at(0, .52)); for (let k = 0; k < 7; k++) { let a = rnd() * TAU, x = m[0], y = m[1]; const d = [[x, y]]; const on = (u, v) => { const q = s.at(0, .52) + .7, e = u - m[0], f = v - m[1]; return Math.hypot((e * cos(q) + f * sin(q)) / 1.25, f * cos(q) - e * sin(q)) < .118; }; for (let j = 0; j < 4; j++) { a += (rnd() - .5) * 1.5; x += cos(a) * .042; y += sin(a) * .042; if (!on(x, y)) break; d.push([x, y]); } P.groove(d, .016, .7); P.line(d, .010, '#ff8bff'); P.glow(d, .010, 1); } for (let k = 0; k < 4; k++) { const a = rnd() * TAU, r = .03 + rnd() * .05; P.groove(disc(.012 + rnd() * .012, m[0] + cos(a) * r, m[1] + sin(a) * r), 0, .6); } });
      const tail = on(.235, g => { g.moveTo(.42, -.60); g.quadraticCurveTo(-.30, -.20, -.95, .80); g.quadraticCurveTo(-.10, .45, .72, -.02); g.closePath(); });
      P.emblem(tail, '#e9a6ff', .35); P.glow(tail, 0, .35); P.emblem(on(.235, disc(.42, .50, -.42)), '#ffffff', .7); P.glow(on(.235, disc(.34, .50, -.42)), 0, .6); P.emblem(on(.10, star(4, .28), -.10, -.10), '#ffffff', .5);
    }
  };

  /* 鳳凰翼 — three wings of flame-shaped feathers running from white-hot gold at the root to deep crimson at the tips */
  D.phoenix = {
    colours: () => ({ a: '#ff7a1f', b: '#7d0f22' }),
    build(F, c) {
      const s = shape('phoenix'), gold = Mat.steel('secondary', { rough: .18 }); core(F, c);
      blade(F, s, { inner: .42, z1: .47, m: Mat.brushed('metal', { tint: -.4, decal: 0 }), edge: Mat.steel('metal', { rough: .13, decal: 0 }), chamfer: .055 });
      F.ring(3, () => {
        const P = (r, u) => pol(r, s.at(0, u));
        [[.06, .72, -.16], [.165, .80, -.05], [.27, .85, .05], [.38, .91, .15], [.49, .95, .25], [.60, .99, .345]].forEach(([u, r, ur], i) => { const z = .468 + i * .017; F.plate(leaf(P(.40, ur), P(r, u), .082 - (i === 5 ? .012 : 0), -.13, 10, .28), z, (x, y) => z + .055 - (Math.hypot(x, y) - .4) * .05, Mat.paint('primary', { tint: (i - 3) * .06 }), { bevel: .016, edge: gold }); });
        [[.18, .62, .02], [.30, .67, .11], [.42, .72, .20], [.54, .77, .29]].forEach(([u, r, ur], i) => { const z = .555 + i * .014; F.plate(leaf(P(.38, ur), P(r, u), .062, -.12, 8, .28), z, (x, y) => z + .040 - (Math.hypot(x, y) - .4) * .05, Mat.paint('a', { tint: .05 * i }), { bevel: .013, edge: Mat.steel('secondary', { rough: .2, glow: .12 }) }); });
        F.sweep(F.spine([[...P(.40, .40), .60, .035, .03], [...P(.60, .47), .60, .038, .055], [...P(.80, .56), .565, .028, .045], [...P(.975, .625), .52, .003, .01]], 12), ridge(gold, Mat.steel('secondary', { rough: .12, tint: .3 }), gold));
      });
      hub(F, { z: .60, collar: gold, chip: Mat.paint('primary', { tint: -.4 }), rim: gold });
    },
    paint(P, c) {
      const s = shape('phoenix');
      P.ring(3, () => [[.06, .72, -.16], [.165, .80, -.05], [.27, .85, .05], [.38, .91, .15], [.49, .95, .25]].forEach(([u, r, ur]) => { const a = pol(.62, s.at(0, lerp(ur, u, .55) - .02)), b = pol(r - .02, s.at(0, u)); P.line([a, b], .016, '#ffb545', .85); P.glow([a, b], .010, .55); P.groove([a, b], .010, .4); }));
      const f = on(.25, g => { g.moveTo(0, .95); g.bezierCurveTo(-.95, .75, -.95, -.05, -.42, -.42); g.quadraticCurveTo(-.46, -.02, -.22, .06); g.quadraticCurveTo(-.36, -.55, .10, -.98); g.quadraticCurveTo(.02, -.45, .32, -.20); g.quadraticCurveTo(.46, -.34, .42, -.60); g.bezierCurveTo(.98, -.05, .90, .80, 0, .95); g.closePath(); });
      P.emblem(f, c.secondary, .5); P.glow(f, 0, .25); P.emblem(on(.25, g => { g.moveTo(0, .80); g.bezierCurveTo(-.52, .62, -.40, .16, -.02, -.22); g.quadraticCurveTo(.05, .14, .26, .20); g.bezierCurveTo(.52, .50, .26, .76, 0, .80); g.closePath(); }), '#fff6da', .5); P.glow(on(.25, disc(.18, 0, .45)), 0, .7);
    }
  };


  /* 暴龍擊 — three jaws in scuted orange hide and violet armour plates, rows of ivory teeth on the biting edge */
  D.tyranno = {
    colours: () => ({ a: '#fff1d6', b: '#46205f' }),
    build(F, c) {
      const s = shape('tyranno'), hide = Mat.plastic('primary', { rough: .5, coat: .35 }), plateM = Mat.paint('secondary', { decal: 0 }), tooth = Mat.plastic('a', { coat: 1, rough: .22 }); core(F, c, { fin: Mat.plastic('secondary') });
      blade(F, s, { inner: .42, z1: .475, m: Mat.brushed('metal', { tint: -.45 }), chamfer: .055 });
      F.ring(3, () => {
        const P = (r, u) => pol(r, s.at(0, u));
        F.sweep(F.spine([[...P(.47, -.02), .50, .07, .05], [...P(.66, .13), .505, .12, .10], [...P(.77, .32), .50, .135, .125], [...P(.82, .50), .495, .115, .11], [...P(.865, .63), .485, .075, .07]], 18), round6(hide));
        F.sweep(F.spine([[...P(.62, .48), .495, .05, .05], [...P(.70, .60), .49, .055, .055], [...P(.745, .72), .485, .035, .035]], 8), round6(Mat.plastic('primary', { tint: -.2 })));
        [[.895, .28], [.90, .37], [.905, .46], [.91, .55], [.905, .63]].forEach(([r, u], i) => cone(F, ...P(r - .02, u), .50, s.at(0, u) + .35, .085 + .012 * sin(i * 1.3), .026, tooth, .0, 6));
        [[.735, .73], [.79, .69], [.70, .75]].forEach(([r, u]) => cone(F, ...P(r, u), .50, s.at(0, u) + 1.15, .075, .022, tooth, .0, 6));
        for (let i = 0; i < 5; i++) { const t = i / 4, u = lerp(.02, .50, t), r = lerp(.60, .80, Math.pow(t, .7)), a = s.at(0, u) + lerp(.95, 1.25, t), k = .062 + .02 * sin(t * PI), q = P(r, u); F.move(q[0], q[1], .595 + .025 * sin(t * PI), () => F.rot(a, () => F.pitch(-.12, () => F.plate([[-k, -k * .55], [-k * .2, -k * .95], [k * 1.05, 0], [-k * .2, k * .95], [-k, k * .55]], 0, .034, plateM, { bevel: .014, edge: Mat.paint('secondary', { tint: .3, decal: 0 }) })))); }
        F.ball(...P(.865, .50), .575, .022, Mat.glow('a', .9), 8, 6);
      });
      F.lathe([[.47, .47, Mat.paint('b')], [.47, .55, Mat.paint('b')], [.44, .575, Mat.paint('b')], [.36, .58, Mat.paint('b')]], 48);
      hub(F, { chip: Mat.plastic('b', { coat: 1 }), collar: Mat.steel('metal', { tint: -.1 }), notch: 6 });
    },
    paint(P, c) {
      const s = shape('tyranno'); let q = 5; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
      P.ring(3, () => { for (let k = 0; k < 54; k++) { const spine = [[.52, .02, .055], [.66, .13, .085], [.77, .32, .095], [.82, .50, .080], [.86, .62, .050]], t = rnd() * 3.99, i = Math.floor(t), f = t - i, [r0, u0, w0] = spine[i].map((v, j) => lerp(v, spine[i + 1][j], f)), p = pol(r0 + (rnd() * 2 - 1) * w0, s.at(0, u0)); P.emboss(disc(.010 + rnd() * .010, p[0], p[1]), 0, .22); } });
      for (const a of [-.80, 0, .80]) P.emblem(on(.235, g => { g.translate(0, .40); g.rotate(a); g.moveTo(-.17, -.52); g.quadraticCurveTo(-.27, -.95, 0, -1.32); g.quadraticCurveTo(.27, -.95, .17, -.52); g.quadraticCurveTo(0, -.40, -.17, -.52); g.closePath(); }), '#ffc09c', .6);
      P.emblem(on(.235, g => { g.moveTo(0, .06); g.quadraticCurveTo(.52, .14, .46, .56); g.quadraticCurveTo(.30, .92, 0, .70); g.quadraticCurveTo(-.30, .92, -.46, .56); g.quadraticCurveTo(-.52, .14, 0, .06); g.closePath(); }), '#ffc09c', .6);
    }
  };

  /* 騎士鎧甲 — six riveted shield plates locked edge to edge, crossed by blue enamel bands */
  D.mail = {
    build(F, c) {
      const s = shape('mail'), arm = Mat.steel('primary', { rough: .28, tint: .12 }), bright = Mat.steel('metal', { rough: .14 }); core(F, c, { fin: Mat.steel('metal', { rough: .3 }) });
      blade(F, s, { inner: .50, z0: .33, z1: .505, m: Mat.brushed('metal', { tint: -.35 }), edge: bright, chamfer: .05 });
      F.ring(6, () => {
        F.plate([pol(.93, -.40), pol(.955, -.20), pol(.965, 0), pol(.955, .20), pol(.93, .40), pol(.74, .36), pol(.56, .16), pol(.49, 0), pol(.56, -.16), pol(.74, -.36)], .485, (x, y) => .60 - Math.pow(Math.hypot(x, y) - .72, 2) * .8 - y * y * .25, arm, { bevel: .030, edge: bright });
        F.plate([pol(.895, -.055), pol(.895, .055), pol(.60, .085), pol(.60, -.085)], .57, .618, Mat.paint('secondary'), { bevel: .012, edge: bright });
        F.plate([pol(.80, -.27), pol(.80, .27), pol(.735, .28), pol(.735, -.28)], .565, .612, Mat.paint('secondary'), { bevel: .012, edge: bright });
        for (const [r, a] of [[.885, .32], [.885, -.32], [.66, .235], [.66, -.235]]) F.dome(...pol(r, a), .575, .020, .018, bright, 10, 3);
      }, s.at(0, .5));
      F.ring(6, () => { F.plate(fan(.74, .93, -.035, .035, 2), .49, .555, Mat.gunmetal('dark'), { bevel: .010 }); F.bolt(...pol(.86, 0), .552, .026, bright, Mat.matte('dark')); }, 0);
      hub(F, { z: .59, collar: bright, chip: Mat.steel('primary', { rough: .3, tint: -.2 }), rim: Mat.steel('secondary', { rough: .2 }) });
    },
    paint(P, c) {
      P.ring(6, () => P.groove(g => { g.moveTo(...pol(.90, -.35)); g.lineTo(...pol(.755, -.32)); g.lineTo(...pol(.585, -.13)); g.lineTo(...pol(.525, 0)); g.lineTo(...pol(.585, .13)); g.lineTo(...pol(.755, .32)); g.lineTo(...pol(.90, .35)); }, .010, .5), TAU / 12);
      const sh = on(.235, g => { g.moveTo(-.78, -.80); g.quadraticCurveTo(0, -.98, .78, -.80); g.quadraticCurveTo(.90, .35, 0, .98); g.quadraticCurveTo(-.90, .35, -.78, -.80); g.closePath(); });
      P.emblem(sh, '#eef4f8', .55); P.fill(on(.235, g => g.rect(-.13, -.80, .26, 1.62)), c.secondary); P.fill(on(.235, g => g.rect(-.76, -.36, 1.52, .26)), c.secondary); P.groove(on(.235, g => { g.rect(-.13, -.80, .26, 1.62); g.rect(-.76, -.36, 1.52, .26); }), 0, .25); P.line(sh, .014, mixc(c.primary, '#000000', .45));
    }
  };

  /* 鯨浪 — three breaching whales riding curls of blue glass, throats grooved, foam pearls along the crests */
  D.whale = {
    colours: () => ({ a: '#7fe6ff' }),
    build(F, c) {
      const s = shape('whale'), skin = Mat.paint('primary', { rough: .26 }), wave = Mat.glass('secondary', { glow: .16 }); core(F, c);
      blade(F, s, { inner: .42, z1: .47, m: Mat.brushed('metal', { tint: -.35 }), chamfer: .06 });
      F.ring(3, () => {
        const P = (r, u) => pol(r, s.at(0, u));
        F.sweep(F.spine([[...P(.44, -.20), .49, .05, .03], [...P(.60, -.05), .50, .10, .06], [...P(.72, .13), .505, .115, .085], [...P(.83, .32), .51, .085, .085], [...P(.90, .47), .505, .05, .055], [...P(.90, .55), .50, .010, .015]], 18), ridge(wave, Mat.glass('a', { glow: .30 }), wave));
        F.sweep(F.spine([[...P(.42, .22), .54, .030, .03], [...P(.53, .36), .55, .070, .070], [...P(.68, .50), .545, .115, .105], [...P(.83, .61), .52, .110, .095], [...P(.935, .68), .495, .060, .055], [...P(.975, .715), .485, .012, .015]], 20), round6(skin));
        F.plate(leaf(P(.665, .54), P(.585, .80), .058, .16, 8), .525, .572, Mat.paint('primary', { tint: -.15 }), { bevel: .010 });
        for (let i = 0; i < 9; i++) { const t = i / 8, u = lerp(-.02, .46, t), r = lerp(.70, .945, Math.pow(t, .8)); F.ball(...P(r, u), .515 + .012 * sin(i * 2.1), .019 + .010 * abs(sin(i * 1.7)), Mat.plastic('white', { coat: 1, rough: .2 }), 8, 6); }
        F.ball(...P(.80, .655), .588, .015, Mat.plastic('dark', { coat: 1, rough: .1 }), 8, 6);
      });
      F.lathe([[.465, .47, Mat.paint('secondary')], [.465, .55, Mat.paint('secondary')], [.44, .572, Mat.paint('secondary')], [.36, .58, Mat.paint('secondary')]], 48);
      hub(F, { chip: Mat.paint('secondary', { tint: -.35 }), rim: Mat.steel('primary', { rough: .2, tint: .3 }) });
    },
    paint(P, c) {
      const s = shape('whale');
      P.ring(3, () => { for (let i = 0; i < 4; i++) { const d = g => { const a = pol(.60 + i * .028, s.at(0, .535 + i * .018 - .012)), b = pol(.76 + i * .022, s.at(0, .645 + i * .012)), m = pol(.70 + i * .028, s.at(0, .60 + i * .018)); g.moveTo(a[0], a[1]); g.quadraticCurveTo(m[0], m[1], b[0], b[1]); }; P.groove(d, .010, .65); P.line(d, .007, '#dff8ff', .55); } });
      const tail = on(.24, g => { g.moveTo(0, .95); g.quadraticCurveTo(-.10, .20, -.30, -.10); g.quadraticCurveTo(-.70, -.10, -.98, -.62); g.quadraticCurveTo(-.40, -.66, 0, -.30); g.quadraticCurveTo(.40, -.66, .98, -.62); g.quadraticCurveTo(.70, -.10, .30, -.10); g.quadraticCurveTo(.10, .20, 0, .95); g.closePath(); });
      P.emblem(tail, '#e9fcff', .6); const w = on(.24, g => { g.moveTo(-.95, .66); g.quadraticCurveTo(-.6, .42, -.28, .66); g.moveTo(.28, .66); g.quadraticCurveTo(.6, .42, .95, .66); }); P.line(w, .024, '#7fe6ff'); P.glow(w, .02, .6);
    }
  };

  /* 魔像岩 — six hewn boulders clamped by iron, runes and seams glowing with molten light */
  D.golem = {
    colours: () => ({ a: '#8d7763', b: '#ffab45', dark: '#2a231d' }),
    build(F, c) {
      const s = shape('golem'), iron = Mat.steel('dark', { rough: .42, tint: .25 }); core(F, c, { fin: Mat.stone('primary') });
      blade(F, s, { inner: .50, z0: .33, z1: .485, m: Mat.gunmetal('dark'), edge: Mat.steel('metal', { rough: .3, tint: -.25 }), chamfer: .05, per: 8 });
      let q = 11; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
      F.ring(6, (w, i) => {
        const j = () => (rnd() - .5) * .035, st = Mat.stone(i % 2 ? 'a' : 'primary', { rough: .9 }), h = .60 + rnd() * .05;
        F.plate([pol(.955 + j(), -.38), pol(.985 + j(), -.12 + j()), pol(.965 + j(), .22 + j()), pol(.94 + j(), .41), pol(.72 + j(), .40 + j()), pol(.52, .28 + j()), pol(.485, 0), pol(.52, -.30 + j()), pol(.72 + j(), -.41 + j())], .45, (x, y) => h - (Math.hypot(x, y) - .7) * .10 + y * (rnd() - .5) * .05, st, { bevel: .042, edge: Mat.stone(i % 2 ? 'a' : 'primary', { tint: .12 }) });
        for (let k = 0; k < 3; k++) { const a = (rnd() - .5) * .55, r = .60 + rnd() * .28; F.move(...pol(r, a), h - .01, () => F.rot(rnd() * TAU, () => F.lathe([[.045 + rnd() * .025, -.02, st], [.040, .012, st], [.018, .026, st], [0, .028, st]], 6))); }
      }, s.at(0, .48));
      F.ring(6, () => { F.plate([pol(.90, -.085), pol(.90, .085), pol(.80, .095), pol(.80, -.095)], .56, .622, iron, { bevel: .014 }); F.bolt(...pol(.85, .062), .62, .018, iron); F.bolt(...pol(.85, -.062), .62, .018, iron); }, 0);
      hub(F, { z: .60, r: .285, collar: Mat.stone('a', { rough: .85 }), chip: Mat.stone('dark'), rim: iron, w: .10 });
    },
    paint(P, c) {
      let q = 3; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
      P.ring(6, i => {
        const runes = [[[.62, -.10], [.78, -.02], [.62, .08]], [[.60, 0], [.80, 0], [.72, -.10]], [[.62, -.09], [.62, .09], [.80, 0]], [[.60, .06], [.70, -.07], [.80, .06]], [[.62, -.08], [.80, .08]], [[.60, 0], [.70, .09], [.80, 0], [.70, -.09]]][i];
        P.groove(runes, .034, .8); P.line(runes, .020, '#ffb04a'); P.glow(runes, .020, 1);
        for (let k = 0; k < 2; k++) { let a = (rnd() - .5) * .6, r = .52; const d = [pol(r, a)]; while (r < .96) { r += .07; a += (rnd() - .5) * .16; d.push(pol(r, a)); } P.groove(d, .013, .7); P.line(d, .006, '#ff9a35', .8); P.glow(d, .006, .7); }
      }, .48 * TAU / 6);
      const f = on(.235, g => { g.moveTo(-.80, -.62); g.lineTo(-.24, -.62); g.lineTo(-.24, -.20); g.lineTo(.24, -.20); g.lineTo(.24, -.62); g.lineTo(.80, -.62); g.lineTo(.80, .12); g.lineTo(.30, .72); g.lineTo(-.30, .72); g.lineTo(-.80, .12); g.closePath(); });
      P.emblem(f, '#b79a7c', .6); for (const k of [-1, 1]) { const e = on(.235, polyPath([[k * .20, .02], [k * .60, -.12], [k * .52, .16], [k * .22, .20]])); P.fill(e, '#ffc26a'); P.glow(e, 0, 1); } P.groove(on(.235, [[-.22, .46], [.22, .46]].reduce((f0, q0) => f0, g => { g.moveTo(-.24, .46); g.lineTo(.24, .46); })), .024, .7);
    }
  };

  /* 弒杖獠牙 — black steel jaws: three pairs of blood-red fangs edged in cold blue light, hooked to break staffs */
  D.breaker = {
    colours: () => ({ a: '#ff4a5e', dark: '#10131c' }),
    build(F, c) {
      const s = shape('breaker'), red = Mat.paint('primary', { rough: .2 }), black = Mat.gunmetal('dark', { tint: .10, rough: .3 }), blue = Mat.glow('accent', 1); core(F, c, { fin: Mat.paint('primary', { tint: -.2 }) });
      blade(F, s, { inner: .42, z1: .475, m: Mat.brushed('dark', { tint: .22 }), edge: Mat.steel('metal', { rough: .12 }), chamfer: .06 });
      F.ring(3, () => {
        const P = (r, u) => pol(r, s.at(0, u));
        F.plate([P(.42, -.06), P(.58, .02), P(.70, .14), P(.80, .27), P(.83, .36), P(.68, .36), P(.58, .46), P(.42, .52)], .465, .535, black, { bevel: .018, edge: Mat.steel('dark', { tint: .4, rough: .2 }) });
        F.sweep(F.spine([[...P(.42, .34), .53, .060, .045], [...P(.56, .43), .545, .075, .085], [...P(.72, .54), .54, .066, .095], [...P(.87, .655), .515, .042, .065], [...P(.985, .745), .475, .003, .008]], 20), ridge(red, Mat.paint('a', { rough: .16 }), Mat.paint('primary', { tint: -.35 })));
        F.sweep(F.spine([[...P(.46, .03), .525, .046, .04], [...P(.58, .13), .535, .055, .07], [...P(.72, .26), .53, .044, .065], [...P(.86, .395), .49, .003, .008]], 16), ridge(red, Mat.paint('a', { rough: .16 }), Mat.paint('primary', { tint: -.35 })));
        F.sweep(F.spine([[...P(.56, .505), .548, .007, .02], [...P(.66, .562), .552, .009, .026], [...P(.76, .621), .545, .009, .026], [...P(.88, .690), .518, .006, .018], [...P(.975, .738), .486, .002, .005]], 14), ridge(blue)); 
        F.sweep(F.spine([[...P(.56, .180), .538, .006, .018], [...P(.65, .240), .540, .008, .022], [...P(.74, .312), .530, .006, .018], [...P(.85, .392), .496, .002, .005]], 12), ridge(blue));
      });
      hub(F, { collar: Mat.gunmetal('dark', { tint: .3, rough: .24 }), chip: Mat.plastic('dark', { coat: 1 }), rim: Mat.steel('primary', { rough: .2, tint: .1 }), notch: 6 });
    },
    paint(P, c) {
      const s = shape('breaker'); P.ring(3, () => { const d = [pol(.48, s.at(0, .20)), pol(.62, s.at(0, .24)), pol(.76, s.at(0, .31))]; P.groove(d, .012, .6); P.line(d, .007, c.accent); P.glow(d, .007, .9); });
      for (const k of [-1, 1]) { P.emblem(on(.24, g => { g.moveTo(k * .12, -.86); g.quadraticCurveTo(k * .98, -.62, k * .62, .92); g.quadraticCurveTo(k * .42, .10, k * .10, -.18); g.closePath(); }), k < 0 ? '#ff4458' : '#ffffff', .6); }
      P.line(on(.24, g => { g.moveTo(-.10, .10); g.lineTo(.06, .30); g.lineTo(-.06, .48); g.lineTo(.08, .72); }), .018, c.accent); P.glow(on(.24, g => { g.moveTo(-.10, .10); g.lineTo(.06, .30); g.lineTo(-.06, .48); g.lineTo(.08, .72); }), .018, 1);
    }
  };

  /* 傳統木陀螺 — turned from one block on a lathe: lacquer rings in red, black and gold, an iron band and nail tip */
  D.wooden = {
    half: 1.42,
    build(F, c) {
      const s = shape('wooden'), w = Mat.wood('primary'), pale = Mat.wood('secondary'), iron = Mat.steel('dark', { rough: .4, tint: .3 }), brass = Mat.steel('metal', { rough: .25, tint: .1 });
      const PF = window.ArenaPartForge, tip = PF?.of(c)?.tip; F.kit = { tip };
      F.lathe([...(tip || c.ptOnly ? [[0, .150, w], [.10, .152, w]] : [[0, 0, iron], [.022, .004, iron], [.045, .04, iron], [.050, .085, iron], [.085, .095, iron], [.090, .13, w]]), [.16, .165, w], [.36, .24, w], [.62, .315, w], [.86, .375, w], [.955, .41, w]], 72);
      const R = th => s.rho(th); F.loft(s.angles(8), [{ r: th => R(th) - .045, z: .41, m: brass }, { r: R, z: .425, m: brass }, { r: R, z: .505, m: brass }, { r: th => R(th) - .025, z: .525, m: w }, { r: .90, z: .545, m: w }, { r: .80, z: .585, m: w }, { r: .795, z: .575, m: pale }, { r: .775, z: .578, m: pale }, { r: .77, z: .592, m: w }, { r: .60, z: .632, m: w }, { r: .595, z: .620, m: pale }, { r: .572, z: .622, m: pale }, { r: .567, z: .638, m: w }, { r: .40, z: .668, m: w }, { r: .30, z: .682, m: w }]);
      if (tip) { const m = Mat.steel('tip', { rough: .18, decal: 0 }); PF.tip(F, tip); F.torus(.168, .014, .738, m, 40, 8); F.torus(.128, .012, .905, m, 32, 8); }
      F.lathe([[.30, .66, pale], [.30, .70, pale], [.265, .725, pale], [.17, .735, pale], [.135, .76, w], [.115, .84, w], [.125, .90, w], [.105, .93, w], [.05, .945, w], [0, .948, w]], 40);
      { const nail = Mat.steel('secondary', { rough: .34, tint: -.12, decal: 0 }); F.ring(16, () => F.dome(...pol(.915, 0), .530, .016, .012, nail, 10, 3), s.at(0, .5)); }
    },
    paint(P, c) {
      const band = (r0, r1, css, a = 1) => { const m = (r0 + r1) / 2; P.line(disc(m), r1 - r0, css, a); P.polish(disc(m), r1 - r0, .55); };
      band(.80, .865, '#b3201c'); band(.685, .765, '#1a1412'); band(.715, .735, '#e2b13f'); band(.60, .655, '#b3201c'); band(.42, .47, '#1f5b3c'); band(.355, .385, '#e2b13f');
      P.ring(12, i => { P.emblem(on(.034, star(4, .45), .725, 0, 0), '#f6d06c', .4); }); P.ring(8, () => P.fill(on(.052, g => { g.moveTo(-1, 0); g.quadraticCurveTo(0, -.9, 1, 0); g.quadraticCurveTo(0, .9, -1, 0); g.closePath(); }, .52, 0, PI / 2), '#f2d9a4', .9));
      band(.205, .235, '#b3201c');
    }
  };

  /* 雙生星核 — two crystal stars locked together, one cyan and one violet, with twin cores circling between them */
  const twinStar = (F, s, m, hi, z0, z1, phase) => { for (let i = 0; i < 3; i++) F.rot(phase + i * TAU / 3, () => { F.plate([pol(.34, -.80), pol(.60, -.34), pol(.985, 0), pol(.60, .34), pol(.34, .80)], z0, (x, y) => z1 + .05 - Math.hypot(x - .45, 0) * .10 - abs(y) * .22, m, { bevel: .020, edge: hi }); F.sweep(F.spine([[.42, 0, z1 + .02, .012, .03], [.70, 0, z1 + .012, .016, .035], [.965, 0, z1 - .035, .002, .008]], 8), ridge(hi)); }); };
  D.twinNova = {
    colours: () => ({ a: '#d9fbff', b: '#e6d8ff' }),
    build(F, c) {
      const s = shape('twinNova'), g1 = Mat.glass('primary', { glow: .20 }), g2 = Mat.glass('secondary', { glow: .20 }), e1 = Mat.glass('a', { glow: .45 }), e2 = Mat.glass('b', { glow: .45 }); core(F, c, { fin: Mat.glass('secondary', { glow: .3 }) });
      blade(F, s, { inner: .42, z0: .34, z1: .43, m: Mat.brushed('metal', { tint: -.2 }), chamfer: .05, drop: .03 });
      twinStar(F, s, g1, e1, .42, .485, s.at(0, .54)); twinStar(F, s, g2, e2, .455, .535, s.at(1, .54));
      F.torus(.565, .020, .575, Mat.steel('metal', { rough: .12 }), 72, 8);
      F.begin('orbit', 'orbit'); F.ball(.565, 0, .592, .062, Mat.glow('primary', 1), 16, 10); F.ball(-.565, 0, .592, .062, Mat.glow('secondary', 1), 16, 10); F.begin('body');
      hub(F, { z: .585, r: .285, collar: Mat.steel('metal'), chip: Mat.plastic('dark', { coat: 1 }), rim: Mat.steel('accent', { rough: .2 }) });
    },
    pose(p, q, t, f, st) { if (p.anim === 'orbit') { q.own = st * 3.1; const k = clamp((t.burstMeter || 0) / 34, 0, 1); q.s = 1 + k * .10 * sin(st * 14); } },
    paint(P, c) { const l = (k, a) => on(.23, g => { g.ellipse(k * .48, 0, .46, .36, 0, 0, TAU); }, 0, 0, a); P.line(l(-1, 0), .034, '#59e6ff'); P.line(l(1, 0), .034, '#b48cff'); P.glow(l(-1, 0), .030, .9); P.glow(l(1, 0), .030, .9); P.emboss(l(-1, 0), .034, .5); P.emboss(l(1, 0), .034, .5); P.emblem(on(.07, star(4, .3)), '#ffffff', .6); }
  };
  D.twinNovaChild = {
    colours: () => ({ a: '#eafcff', b: '#efe5ff' }),
    build(F, c) {
      const s = shape('twinNovaChild'); core(F, c, { fin: Mat.glass('primary', { glow: .3 }) });
      blade(F, s, { inner: .38, z0: .34, z1: .44, m: Mat.brushed('metal', { tint: -.2 }), chamfer: .055 });
      twinStar(F, s, Mat.glass('primary', { glow: .28 }), Mat.glass('a', { glow: .5 }), .43, .52, s.at(0, .58));
      F.begin('orbit', 'orbit'); F.ball(.52, 0, .575, .055, Mat.glow('secondary', 1), 14, 9); F.begin('body');
      hub(F, { z: .565, r: .30, chip: Mat.glow('primary', .35, { coat: 1 }), rim: Mat.steel('accent', { rough: .2 }) });
    },
    pose(p, q, t, f, st) { if (p.anim === 'orbit') q.own = st * 4.2; },
    paint(P, c) { P.emblem(on(.24, star(3, .34)), '#ffffff', .6); P.glow(on(.24, star(3, .34)), 0, .5); P.line(disc(.255), .014, c.accent); }
  };

  /* 天墜獵鷹 — a falcon seen from above, three times over: long flight feathers that lift and spread for the dive */
  D.skyPouncer = {
    half: 1.55, colours: () => ({ a: '#eafcff', b: '#17637e' }),
    build(F, c) {
      const s = shape('skyPouncer'), org = Mat.paint('secondary'), gold = Mat.steel('secondary', { rough: .2, decal: 0 }); core(F, c, { fin: Mat.paint('secondary') });
      blade(F, s, { inner: .42, z1: .465, m: Mat.brushed('metal', { tint: -.35, decal: 0 }), edge: Mat.steel('metal', { rough: .13, decal: 0 }), chamfer: .055 });
      const P = (r, u) => pol(r, s.at(0, u) - s.at(0, .45));
      for (let k = 0; k < 3; k++) {
        F.begin('wing' + k, 'wing', { at: s.at(k, .45), px: .42, pz: .50 });
        [[.13, .72, -.10], [.24, .79, .01], [.35, .86, .11], [.46, .925, .21], [.565, .975, .31]].forEach(([u, r, ur], i) => { const z = .468 + i * .017; F.plate(leaf(P(.40, ur), P(r, u), .080, -.12, 9, .32), z, (x, y) => z + .052 - (Math.hypot(x, y) - .4) * .05, Mat.paint(i % 2 ? 'primary' : 'primary', { tint: .10 + i * .07 }), { bevel: .015, edge: Mat.paint('a') }); });
        [[.24, .60, .04], [.36, .65, .13], [.48, .70, .22]].forEach(([u, r, ur], i) => { const z = .555 + i * .013; F.plate(leaf(P(.38, ur), P(r, u), .060, -.10, 8, .32), z, (x, y) => z + .038 - (Math.hypot(x, y) - .4) * .05, Mat.paint('a'), { bevel: .012, edge: Mat.paint('primary') }); });
        F.sweep(F.spine([[...P(.40, .36), .59, .040, .035], [...P(.60, .47), .595, .042, .055], [...P(.82, .575), .56, .030, .045], [...P(.99, .655), .505, .003, .01]], 14), ridge(org, Mat.paint('secondary', { tint: .35 }), Mat.paint('secondary', { tint: -.25 })));
        F.begin('body');
        F.rot(s.at(k, 0), () => { for (const [u, a, l] of [[.74, 1.05, .15], [.80, 1.15, .13], [.86, 1.25, .11]]) cone(F, ...pol(.60, u * TAU / 3), .485, u * TAU / 3 + a - .55, l, .030, Mat.steel('metal', { rough: .1, decal: 0 }), 0, 7); F.sweep(F.spine([[...pol(.44, .78 * TAU / 3), .50, .05, .04], [...pol(.60, .80 * TAU / 3), .495, .055, .05]], 4), round6(gold)); });
      }
      hub(F, { z: .60, chip: Mat.paint('b'), rim: gold, collar: Mat.steel('metal') });
    },
    pose(p, q, t) { if (p.anim === 'wing') { const h = clamp((t.skyJumpHeight || 0) / 1.35, 0, 1), dive = t.skyJumpState === 'direct' || (t.skyVelocity || 0) < -.1; const fold = p.own ? 0 : h; q.pitch = -(dive ? .16 : .42) * smooth(fold); q.s = 1 + .22 * smooth(fold); q.rot = p.at - (dive ? .34 : 0) * smooth(fold); } },
    paint(P, c) {
      const s = shape('skyPouncer');
      for (const g of [P]) { g.ring(1, () => [[.13, .72, -.10], [.24, .79, .01], [.35, .86, .11], [.46, .925, .21]].forEach(([u, r, ur]) => { const o = -s.at(0, .45), a = pol(.52, s.at(0, lerp(ur, u, .25)) + o), b = pol(r - .05, s.at(0, u) + o); P.groove([a, b], .010, .55); P.line([a, b], .007, '#ffffff', .5); })); }
      P.emblem(on(.25, g => { g.moveTo(-.98, .86); g.quadraticCurveTo(-.86, .10, -.60, -.28); g.quadraticCurveTo(-.26, -.80, .30, -.74); g.quadraticCurveTo(.72, -.66, .92, -.22); g.quadraticCurveTo(1.04, .10, .82, .42); g.quadraticCurveTo(.80, .12, .52, .06); g.quadraticCurveTo(.30, .10, .22, .34); g.lineTo(.06, .22); g.lineTo(-.06, .62); g.lineTo(-.26, .40); g.lineTo(-.44, .86); g.lineTo(-.62, .58); g.closePath(); }), '#f4fdff', .55);
      P.fill(on(.25, g => { g.moveTo(.50, -.60); g.quadraticCurveTo(.80, -.50, .92, -.22); g.quadraticCurveTo(1.04, .10, .82, .42); g.quadraticCurveTo(.80, .12, .52, .06); g.quadraticCurveTo(.44, -.24, .50, -.60); g.closePath(); }), '#ff9a35');
      P.fill(on(.25, polyPath([[-.02, -.36], [.46, -.22], [.30, -.10], [.06, -.12]])), '#0b1a24'); P.fill(on(.25, disc(.055, .22, -.22)), '#ffd23f'); P.line(on(.25, g => { g.moveTo(-.02, -.30); g.quadraticCurveTo(-.34, -.10, -.50, .34); }), .020, c.primary);
    }
  };

  /* 幻霧變色龍 — pearl skin that changes colour as it turns, a tail curled into a spiral, a turret eye that wanders */
  D.mirageChameleon = {
    colours: () => ({ a: '#c9fff6', b: '#3b2a9c' }),
    build(F, c) {
      const s = shape('mirageChameleon'), skin = Mat.pearl('primary'), skin2 = Mat.pearl('secondary'); core(F, c, { fin: Mat.pearl('secondary') });
      blade(F, s, { inner: .50, z0: .34, z1: .475, m: Mat.brushed('metal', { tint: -.25 }), chamfer: .05 });
      deck(F, s, { inner: .48, out: (u, r) => r - .055, z0: .46, z1: u => .535 + .035 * bell(u, .56, .5), bevel: .045, m: skin, dome: .012 });
      F.ring(6, () => {
        const P = (r, u) => pol(r, s.at(0, u)), pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = t * TAU * 1.35 + 2.2, q = lerp(.112, .018, t), m = P(.74, .56); pts.push([m[0] + cos(a) * q, m[1] + sin(a) * q, .585, lerp(.026, .010, t), lerp(.034, .020, t)]); }
        F.sweep(F.spine([[...P(.47, .22), .56, .030, .03], [...P(.57, .34), .578, .032, .04], ...pts], 40), round6(skin2));
        for (let i = 0; i < 4; i++) F.dome(...P(.885 - i * .012, .40 + i * .085), .555, .017, .014, Mat.pearl('a'), 8, 3);
      });
      hub(F, { z: .59, chip: Mat.pearl('b'), collar: Mat.pearl('primary', { metal: .7 }), rim: Mat.steel('accent', { rough: .15 }) });
      F.begin('eye', 'eye'); F.dome(0, 0, .640, .165, .095, Mat.pearl('primary'), 26, 7); F.dome(.035, 0, .690, .082, .062, Mat.plastic('white', { coat: 1, rough: .1 }), 20, 6); F.dome(.050, 0, .716, .046, .044, Mat.plastic('dark', { coat: 1, rough: .08 }), 14, 5); F.ball(.030, -.030, .765, .010, Mat.glow('white', .9), 6, 5); F.begin('body');
    },
    pose(p, q, t, f, st, ang) { if (p.anim === 'eye') { q.own = (t.eyeAngle ?? sin(st * .9) * 1.4 + sin(st * 2.3) * .5) ; } },
    paint(P, c) {
      P.ring(6, () => { for (let i = 0; i < 3; i++) { const d = g => g.arc(0, 0, .60 + i * .035, .06 + i * .02, .40 - i * .04); P.groove(d, .010, .45); } }, 0);
      for (let i = 0; i < 26; i++) P.emboss(disc(.012 + (i % 3) * .004, ...pol(.225 + (i % 2) * .016, i / 26 * TAU)), 0, .4);
    }
  };

  /* 魅月海妖 — five scallop shells in rose and violet, pearls held between them, a crescent moon over the chip */
  D.enchantressSiren = {
    colours: () => ({ a: '#ffd7f1', b: '#4a2bb0' }),
    build(F, c) {
      const s = shape('enchantressSiren'), rose = Mat.pearl('primary', { metal: .1 }), lace = Mat.paint('secondary'), gold = Mat.steel('accent', { rough: .16 }); core(F, c, { fin: Mat.paint('secondary') });
      blade(F, s, { inner: .46, z0: .34, z1: .465, m: Mat.brushed('metal', { tint: -.25 }), chamfer: .05, fit: [] });
      F.ring(5, (q0, i) => {
        // a scallop: ribs fan out from a hinge near the hub
        const ribs = 9, seg = ribs * 6, A = Array.from({ length: seg + 1 }, (_, k) => k / seg), rows = 9, R = t => .56 * (1 - .20 * Math.pow(abs(t - .5) * 2, 2.6)) , ang = t => lerp(-.66, .66, t);
        F.newGroup(70); const m = F.mid(rose), e = F.mid(Mat.paint('a')), base = [.40, 0], grid = [];
        for (let r = 0; r <= rows; r++) grid.push(A.map(t => { const k = r / rows, rib = abs(sin(t * ribs * PI)), rad = R(t) * k * (1 + .028 * rib * k), a = ang(t); return F.pt(base[0] + cos(a) * rad, base[1] + sin(a) * rad, .475 + .125 * sin(min(1, k * 1.05) * PI * .62) * (1 - .35 * Math.pow(abs(t - .5) * 2, 2)) + .022 * rib * k - (r === rows ? .045 : 0)); }));
        for (let r = 0; r < rows; r++) for (let k = 0; k < seg; k++) F.quad(grid[r][k], grid[r + 1][k], grid[r + 1][k + 1], grid[r][k + 1], r >= rows - 2 ? e : m);
      }, s.at(0, .5));
      F.ring(5, () => { F.ball(.785, 0, .540, .062, Mat.pearl('white', { metal: 0 }), 18, 11); F.lathe([[.078, .47, gold], [.078, .51, gold], [.060, .528, gold], [.055, .515, gold]], 18, [.785, 0, 0]); F.ball(.655, .055, .515, .026, Mat.pearl('white', { metal: 0 }), 10, 7); F.ball(.655, -.055, .515, .026, Mat.pearl('white', { metal: 0 }), 10, 7); }, s.at(0, 0));
      F.lathe([[.445, .47, lace], [.445, .585, lace], [.42, .605, lace], [.36, .61, lace]], 56); F.ring(15, () => F.dome(.415, 0, .600, .018, .014, gold, 8, 3));
      hub(F, { z: .605, collar: Mat.steel('primary', { rough: .2, tint: .1 }), chip: Mat.plastic('b', { coat: 1, rough: .2 }), rim: gold });
      F.begin('chip2', 'chip');
      F.sweep(Array.from({ length: 23 }, (_, i) => { const t = i / 22, a = PI + lerp(-2.05, 2.05, t) - .55, w = .058 * sin(t * PI) + .002; return { x: cos(a) * .155, y: sin(a) * .155, z: .655, ax: -cos(a), ay: -sin(a), w, h: .030 + w * .5 }; }), round6(gold), { crease: 60 });
      F.ball(.050, -.032, .672, .046, Mat.pearl('white', { metal: 0 }), 14, 9); F.begin('body');
    },
    paint(P, c) { P.ring(12, i => P.fill(on(.018, star(4, .3), .232 , 0), '#ffe6f7', .9)); P.glow(disc(.05, .09, 0), 0, .35); }
  };

  /* 血怒狂戰士 — four double-bitted axes in black iron; the cracks in them light up as the rage builds */
  D.bloodrageBerserker = {
    colours: () => ({ a: '#c9d2dc', b: '#7a1420', dark: '#1d2029' }),
    build(F, c) {
      const s = shape('bloodrageBerserker'), iron = Mat.hot('dark', { tint: .10 }), edgeM = Mat.steel('a', { rough: .12 }), red = Mat.paint('primary'); core(F, c, { fin: Mat.paint('primary') });
      blade(F, s, { inner: .42, z1: .455, m: Mat.brushed('dark', { tint: .2 }), edge: Mat.steel('metal', { rough: .25, tint: .2 }), chamfer: .05 });
      F.ring(4, () => {
        const arc = (r, a0, a1, k, cx = 0) => Array.from({ length: k + 1 }, (_, i) => { const p = pol(r, lerp(a0, a1, i / k)); return [p[0] + cx, p[1]]; });
        // the axe head: two crescents back to back, thick in the middle and ground thin at the cutting edge
        F.plate([...arc(1.0, -.50, .50, 12), [.74, .28], [.66, .14], [.52, .10], [.52, -.10], [.66, -.14], [.74, -.28]], .45, (x, y) => .575 - Math.pow(max(0, Math.hypot(x, y) - .70), 1.3) * .42, iron, { bevel: .022, edge: edgeM, side: Mat.gunmetal('dark') });
        F.plate([...arc(.995, -.485, .485, 12), ...arc(.930, -.47, .47, 12).reverse()], .47, .515, edgeM, { bevel: .018 });
        F.plate([[.66, -.055], [.83, -.040], [.875, 0], [.83, .040], [.66, .055]], .55, .612, red, { bevel: .014, edge: Mat.steel('secondary', { rough: .22 }) });
        cone(F, .60, 0, .60, 0, .11, .030, edgeM, .55, 7);
        for (const y of [-.17, .17]) F.bolt(.80, y, .548, .024, edgeM);
      }, s.at(0, .50));
      F.ring(4, () => { cone(F, .52, 0, .50, 0, .24, .055, edgeM, .02, 8); F.lathe([[.075, .45, red], [.075, .52, red], [.055, .54, red], [0, .545, red]], 12, [.55, 0, 0]); }, s.at(0, 0));
      F.lathe([[.47, .45, red], [.47, .565, red], [.44, .59, red], [.36, .595, red]], 56); F.ring(12, () => F.dome(.432, 0, .582, .020, .018, edgeM, 8, 3), .13);
      hub(F, { z: .60, collar: Mat.hot('dark', { tint: .15 }), chip: Mat.plastic('dark', { coat: 1 }), rim: Mat.steel('primary', { rough: .22 }) });
    },
    paint(P, c) {
      P.ring(4, () => { for (const k of [-1, 1]) { P.groove(g => g.arc(0, 0, .885, k > 0 ? .09 : -.42, k > 0 ? .42 : -.09), .011, .55); P.groove(g => g.arc(0, 0, .76, k > 0 ? .13 : -.27, k > 0 ? .27 : -.13), .009, .5); } }, .5 * TAU / 4);
      const helm = on(.24, g => { g.moveTo(-.58, -.30); g.quadraticCurveTo(-.98, -.36, -.98, -.96); g.quadraticCurveTo(-.70, -.62, -.40, -.62); g.quadraticCurveTo(0, -.86, .40, -.62); g.quadraticCurveTo(.70, -.62, .98, -.96); g.quadraticCurveTo(.98, -.36, .58, -.30); g.lineTo(.54, .30); g.lineTo(.20, .86); g.lineTo(.13, .20); g.lineTo(-.13, .20); g.lineTo(-.20, .86); g.lineTo(-.54, .30); g.closePath(); });
      P.emblem(helm, '#cdd5df', .6); for (const k of [-1, 1]) { const e = on(.24, polyPath([[k * .10, -.04], [k * .48, -.24], [k * .42, .04]])); P.fill(e, '#ff3340'); P.glow(e, 0, 1); } P.fill(on(.24, g => g.rect(-.055, -.64, .11, .86)), '#7d8794');
    }
  };

  /* 萬相觀測者 — a watching eye inside a ring of plates; each form has its own set of blades */
  const observerHub = (F, col) => {
    hub(F, { z: .585, r: .30, collar: Mat.steel('metal', { rough: .16 }), chip: Mat.plastic('white', { coat: 1, rough: .16 }), rim: Mat.glow(col, .9) });
    F.begin('iris', 'iris'); F.dome(0, 0, .640, .150, .030, Mat.glow('a', .55, { coat: 1 }), 28, 5); F.dome(0, 0, .660, .075, .024, Mat.plastic('dark', { coat: 1, rough: .06 }), 20, 5); F.ball(-.045, -.050, .682, .018, Mat.glow('white', .9), 8, 6); F.ball(.040, .045, .678, .009, Mat.glow('white', .7), 6, 5); F.begin('body');
  };
  const observerPose = (p, q, t, f, st, ang) => { if (p.anim === 'iris') { const a = t.eyeAngle ?? st * .7, k = .085; q.own = 0; q.rot = 0; q.x = cos(a) * k; q.y = sin(a) * k * (t.c.spin === 'L' ? -1 : 1); } else if (p.anim === 'gimbal') q.own = -ang * .35 + st * .8; };
  const observerRing = (F, n = 24) => { F.begin('gimbal', 'gimbal'); F.torus(.475, .020, .565, Mat.steel('metal', { rough: .14 }), 64, 8); F.ring(n / 4, () => F.ball(.475, 0, .582, .024, Mat.glow('a', .9), 8, 6)); F.begin('body'); };
  const seams = (P, n, c, col) => P.ring(n, () => { for (const k of [-1, 1]) { const q = [pol(.62, k * .235), pol(.79, k * .235), pol(.90, k * .315)]; P.groove(q, .014, .6); P.line(q, .009, col); P.glow(q, .009, .95); } });
  D.omniObserver = {
    colours: () => ({ a: '#46f0a0' }),
    build(F, c) {
      const s = shape('omniObserver'); core(F, c, { fin: Mat.plastic('secondary') }); blade(F, s, { inner: .50, z1: .465, m: Mat.brushed('metal', { tint: -.4 }), chamfer: .05, per: 10 });
      F.ring(6, () => {
        F.plate([pol(.955, -.41), pol(.975, -.20), pol(.98, 0), pol(.975, .20), pol(.955, .41), pol(.83, .43), pol(.76, .30), pol(.58, .30), pol(.54, 0), pol(.58, -.30), pol(.76, -.30), pol(.83, -.43)], .455, .535, Mat.plastic('white', { coat: 1, rough: .25, tint: -.04 }), { bevel: .022, edge: Mat.steel('metal', { rough: .14 }) });
        F.plate([pol(.93, -.24), pol(.945, 0), pol(.93, .24), pol(.80, .20), pol(.62, .19), pol(.59, 0), pol(.62, -.19), pol(.80, -.20)], .53, .578, Mat.paint('primary'), { bevel: .018, edge: Mat.paint('primary', { tint: .35 }) });
        F.plate([[.78, -.050], [.905, -.036], [.905, .036], [.78, .050]], .57, .615, Mat.steel('metal'), { bevel: .012 }); F.dome(.70, 0, .575, .034, .020, Mat.glow('a', .9), 14, 4);
      }, s.at(0, .5));
      F.ring(6, () => F.bolt(.90, 0, .49, .030, Mat.steel('metal'), Mat.glow('a', .8)), 0); observerRing(F); observerHub(F, 'a');
    },
    pose: observerPose, paint(P, c) { P.ring(1, () => seams(P, 6, c, '#7dffc4'), TAU / 12); P.ring(24, i => P.line([[.262, 0], [.285, 0]], .008, '#1c2a3a')); }
  };
  D['omniObserver:swift'] = {
    colours: () => ({ a: '#46f0ff' }),
    build(F, c) {
      const s = shape('omniObserver:swift'); core(F, c); blade(F, s, { inner: .42, z1: .465, m: Mat.brushed('metal', { tint: -.35 }), chamfer: .06 });
      F.ring(3, () => { const P = (r, u) => pol(r, s.at(0, u)); [[.20, .74, -.02], [.40, .86, .14], [.585, .975, .30]].forEach(([u, r, ur], i) => F.plate(leaf(P(.42, ur), P(r, u), .105, -.09, 9, .4), .46 + i * .024, (x, y) => .53 + i * .024 - (Math.hypot(x, y) - .4) * .05, Mat.paint('primary', { tint: i * .12 }), { bevel: .020, edge: Mat.steel('metal', { rough: .12 }) })); F.sweep(F.spine([[...P(.46, .36), .58, .012, .03], [...P(.70, .48), .57, .014, .03], [...P(.93, .60), .535, .003, .01]], 10), ridge(Mat.glow('a', 1))); });
      observerRing(F); observerHub(F, 'a');
    }, pose: observerPose, paint(P, c) { P.ring(24, i => P.line([[.262, 0], [.285, 0]], .008, '#1c2a3a')); }
  };
  D['omniObserver:aegis'] = {
    colours: () => ({ a: '#ffd76a' }),
    build(F, c) {
      const s = shape('omniObserver:aegis'); core(F, c); blade(F, s, { inner: .50, z0: .33, z1: .485, m: Mat.brushed('metal', { tint: -.35 }), chamfer: .05, per: 8 });
      F.ring(8, () => { F.plate([pol(.965, -.33), pol(.975, 0), pol(.965, .33), pol(.60, .30), pol(.56, 0), pol(.60, -.30)], .475, (x, y) => .60 - abs(y) * .10 - (Math.hypot(x, y) - .7) * .05, Mat.steel('primary', { rough: .22 }), { bevel: .028, edge: Mat.steel('metal', { rough: .12 }) }); F.plate([[.66, 0], [.76, -.055], [.90, 0], [.76, .055]], .585, .632, Mat.glow('a', .8), { bevel: .012 }); }, s.at(0, .5));
      observerRing(F, 32); observerHub(F, 'a');
    }, pose: observerPose, paint(P, c) { P.ring(24, i => P.line([[.262, 0], [.285, 0]], .008, '#1c2a3a')); }
  };
  D['omniObserver:viper'] = {
    colours: () => ({ a: '#b7ff4a' }),
    build(F, c) {
      const s = shape('omniObserver:viper'); core(F, c); blade(F, s, { inner: .42, z1: .465, m: Mat.brushed('metal', { tint: -.4 }), chamfer: .055 });
      F.ring(5, () => { const P = (r, u) => pol(r, s.at(0, u)); F.sweep(F.spine([[...P(.44, -.15), .51, .05, .05], [...P(.62, .12), .515, .085, .09], [...P(.80, .40), .51, .065, .08], [...P(.985, .64), .475, .003, .01]], 18), ridge(Mat.paint('primary'), Mat.paint('a'), Mat.paint('primary', { tint: -.3 }))); F.sweep(F.spine([[...P(.50, .42), .50, .035, .04], [...P(.66, .60), .50, .038, .05], [...P(.80, .79), .475, .003, .01]], 12), ridge(Mat.steel('metal', { rough: .1 }))); F.ball(...P(.66, .19), .595, .022, Mat.glow('a', 1), 8, 6); });
      observerRing(F, 20); observerHub(F, 'a');
    }, pose: observerPose, paint(P, c) { P.ring(24, i => P.line([[.262, 0], [.285, 0]], .008, '#1c2a3a')); }
  };
  D['omniObserver:reaper'] = {
    colours: () => ({ a: '#ff5a7a' }),
    build(F, c) {
      const s = shape('omniObserver:reaper'); core(F, c); blade(F, s, { inner: .42, z1: .455, m: Mat.brushed('dark', { tint: .2 }), edge: Mat.steel('metal', { rough: .1 }), chamfer: .065 });
      F.ring(4, () => {
        const P = (r, u) => pol(r, s.at(0, u));
        F.sweep(F.spine([[...P(.43, -.12), .51, .050, .05], [...P(.60, -.02), .52, .085, .085], [...P(.77, .18), .515, .088, .085], [...P(.90, .42), .50, .058, .060], [...P(.99, .655), .465, .003, .01]], 22), ridge(Mat.steel('metal', { rough: .10 }), Mat.steel('primary', { rough: .16 }), Mat.paint('secondary')));
        F.sweep(F.spine([[...P(.58, .10), .565, .007, .02], [...P(.72, .30), .56, .009, .024], [...P(.86, .50), .53, .007, .02], [...P(.955, .64), .485, .002, .006]], 14), ridge(Mat.glow('a', 1)));
        F.sweep(F.spine([[...P(.44, .40), .50, .034, .04], [...P(.62, .52), .505, .036, .045], [...P(.80, .66), .47, .003, .01]], 10), ridge(Mat.steel('metal', { rough: .10 })));
      });
      observerRing(F, 16); observerHub(F, 'a');
    }, pose: observerPose, paint(P, c) { P.ring(24, i => P.line([[.262, 0], [.285, 0]], .008, '#1c2a3a')); }
  };

  /* 太極玄輪 — white porcelain and black lacquer folded into each other, jade eyes, eight trigrams round the rim */
  D.taijiMysticWheel = {
    colours: () => ({ a: '#65e6c2', b: '#c8a24a', dark: '#0c1016' }),
    build(F, c) {
      const s = shape('taijiMysticWheel'), jade = Mat.glass('accent', { glow: .20 }), gold = Mat.steel('b', { rough: .2 }); core(F, c, { fin: Mat.steel('b', { rough: .3 }) });
      blade(F, s, { inner: .60, z0: .33, z1: .505, m: Mat.steel('dark', { rough: .28, tint: .16 }), edge: Mat.steel('metal', { rough: .13 }), chamfer: .05, per: 40, hollow: 0, fit: [] });
      F.torus(.955 - .27, .020, .515, gold, 96, 8); F.torus(.905, .012, .508, gold, 96, 6);
      const tri = [7, 3, 5, 1, 0, 4, 2, 6];
      F.ring(8, (q, i) => { for (let k = 0; k < 3; k++) { const x = .735 + k * .052, solid = tri[i] >> k & 1, m = Mat.glass('accent', { glow: .55 }); if (solid) F.plate([[x, -.105], [x + .032, -.105], [x + .032, .105], [x, .105]], .50, .545, m, { bevel: .008 }); else { F.plate([[x, -.105], [x + .032, -.105], [x + .032, -.022], [x, -.022]], .50, .545, m, { bevel: .008 }); F.plate([[x, .022], [x + .032, .022], [x + .032, .105], [x, .105]], .50, .545, m, { bevel: .008 }); } } }, TAU / 16);
      F.begin('plate', 'chip'); const R = .615, half = sgn => { const p = []; for (let i = 0; i <= 26; i++) p.push(pol(R, (sgn > 0 ? -PI / 2 : PI / 2) + i / 26 * PI)); for (let i = 1; i <= 13; i++) { const a = (sgn > 0 ? PI / 2 : -PI / 2) - i / 13 * PI * 1; p.push([0 + cos(a) * R / 2 * 1, sgn * R / 2 + sin(a) * R / 2]); } for (let i = 1; i < 13; i++) { const a = (sgn > 0 ? PI / 2 : -PI / 2) + i / 13 * PI; p.push([cos(a) * R / 2, -sgn * R / 2 + sin(a) * R / 2]); } return p; };
      const domeZ = .592; F.lathe([[R + .02, .47, gold], [R + .02, .555, gold], [R + .002, .575, gold], [R - .01, .56, gold], [R - .01, .50, gold], [.30, .50, gold]], 72);
      F.plate(half(1), .50, domeZ, Mat.plastic('primary', { coat: 1, rough: .16 }), { bevel: .016 }); F.plate(half(-1), .50, domeZ, Mat.plastic('dark', { coat: 1, rough: .12 }), { bevel: .016 });
      F.dome(0, R / 2, .590, .080, .040, Mat.plastic('dark', { coat: 1, rough: .1 }), 22, 5); F.dome(0, -R / 2, .590, .080, .040, jade, 22, 5); F.lathe([[.098, .58, gold], [.098, .606, gold], [.084, .612, gold], [.078, .60, gold]], 26, [0, R / 2, 0]); F.lathe([[.098, .58, gold], [.098, .606, gold], [.084, .612, gold], [.078, .60, gold]], 26, [0, -R / 2, 0]); F.begin('body');
    },
    pose(p, q, t, f, st, ang) { if (p.anim === 'chip') q.own = (t.taijiAngle ?? ang * .10 + st * .9); },
    paint(P, c) { P.ring(48, () => P.line([[.925, 0], [.945, 0]], .006, '#d9c07a', .9)); }
  };

  /* 七曜劍皇 — seven swords laid like the seven stars, gilded guards, and a throne of star steel. The drawn one slides out */
  D.sevenfoldSword = {
    half: 1.72, colours: () => ({ a: '#bdf3ff', b: '#3b2f86' }),
    build(F, c) {
      const s = shape('sevenfoldSword'), steel = Mat.steel('metal', { rough: .10 }), gold = Mat.steel('accent', { rough: .16 }), grip = Mat.paint('secondary'); core(F, c, { fin: Mat.paint('secondary') });
      F.loft(s.angles(18), [{ r: .40, z: .34, m: Mat.gunmetal('dark') }, { r: th => min(.64, s.rho(th) - .02), z: .34, m: Mat.gunmetal('dark') }, { r: th => min(.66, s.rho(th)), z: .37, m: Mat.steel('metal', { rough: .2 }) }, { r: th => min(.66, s.rho(th)), z: .425, m: Mat.steel('metal', { rough: .14 }) }, { r: th => min(.66, s.rho(th)) - .05, z: .455, m: Mat.brushed('b', { tint: .12 }) }, { r: .40, z: .47, m: Mat.brushed('b') }, { r: .40, z: .34, m: Mat.gunmetal('dark') }]);
      for (let k = 0; k < 7; k++) {
        F.begin('sword' + k, 'sword', { at: s.at(k, .50), px: .55, pz: .50, k });
        const L = [[.525, .060], [.58, .072], [.76, .066], [.89, .054], [.95, .036], [1.0, .002]];
        F.sweep(L.map(([x, w]) => ({ x, y: 0, z: .495, ax: 0, ay: 1, w, h: w > .02 ? .036 : .006 })), [[-1, 0, steel], [-.28, .92, Mat.glow('a', .55, { metal: .4 })], [.28, .92, steel], [1, 0, steel], [0, -.9, steel]], { crease: 20 });
        F.plate([[.480, -.112], [.515, -.128], [.530, -.05], [.548, 0], [.530, .05], [.515, .128], [.480, .112], [.490, 0]], .475, .552, gold, { bevel: .014 }); F.dome(.508, 0, .545, .026, .020, Mat.glass('a', { glow: .7 }), 10, 4);
        F.sweep([.37, .40, .43, .46, .49].map((x, i) => ({ x, y: 0, z: .50, ax: 0, ay: 1, w: .030 + (i % 2) * .006, h: .036 + (i % 2) * .006 })), round6(grip));
      }
      F.begin('body');
      F.lathe([[.385, .45, gold], [.385, .575, gold], [.365, .60, gold], [.30, .60, gold]], 56);
      hub(F, { r: .27, z: .60, collar: Mat.steel('metal', { rough: .14 }), chip: Mat.plastic('b', { coat: 1, rough: .2 }), rim: gold });
    },
    pose(p, q, t, f, st) {
      if (p.anim !== 'sword') return; const arts = ['flash', 'moon', 'pierce', 'swallow', 'shadow', 'draw', 'guard'], sel = arts.indexOf(t.swordArt), on = t.swordState && t.swordState !== 'idle', wind = t.swordState === 'windup' ? clamp(t.swordWindupProgress ?? .5, 0, 1) : 1;
      if (!on) { q.out = 0; return; } if (t.swordArt === 'guard' || t.swordState === 'guard') { q.out = .10 * wind; q.pitch = -.30 * wind; } else if (p.k === sel) { q.out = .34 * wind; q.s = 1 + .16 * wind; q.z = .03 * wind; } else q.out = -.045 * wind;
    },
    paint(P, c) { P.emblem(on(.245, star(7, .40)), '#fff4c8', .6); P.fill(on(.245, disc(.24)), c.primary); P.glow(on(.245, disc(.20)), 0, .8); P.ring(7, () => { P.fill(on(.018, star(4, .3), .228, 0), '#ffffff'); P.line(g => g.arc(0, 0, .228, .16, TAU / 7 - .16), .006, '#cfe9ff', .8); }, -PI / 2 + TAU / 14); }
  };

  /* 克羅納斯 — a twelve-toothed gear around a real clock face: the hands run, and stop when time stops */
  D.chronoClock = {
    colours: () => ({ a: '#fff3b8', b: '#0d2148', dark: '#0a1630' }),
    build(F, c) {
      const s = shape('chronoClock'), gold = Mat.steel('accent', { rough: .20 }), st = Mat.steel('metal', { rough: .13 }); core(F, c, { fin: Mat.steel('accent', { rough: .3 }) });
      blade(F, s, { inner: .74, z0: .34, z1: .52, m: Mat.brushed('metal', { tint: -.18 }), edge: st, chamfer: .035, drop: .030, hollow: 0, per: 10 });
      F.ring(12, () => { F.plate(fan(.895, .965, -.085, .085, 3), .515, .545, gold, { bevel: .010 }); }, s.at(0, .48));
      F.lathe([[.80, .50, gold], [.80, .565, gold], [.775, .585, gold], [.735, .585, gold], [.722, .57, gold], [.722, .53, Mat.paint('b')], [.30, .535, Mat.paint('b', { coat: 1, rough: .18 })], [.10, .535, Mat.paint('b', { coat: 1, rough: .18 })], [0, .535, Mat.paint('b')]], 84);
      F.ring(12, (q, i) => { const big = i % 3 === 0; F.plate([[big ? .575 : .62, big ? -.024 : -.013], [.70, big ? -.024 : -.013], [.70, big ? .024 : .013], [big ? .575 : .62, big ? .024 : .013]], .53, .565, big ? gold : st, { bevel: .008 }); });
      F.ring(60, (q, i) => { if (i % 5) F.plate([[.685, -.004], [.705, -.004], [.705, .004], [.685, .004]], .53, .548, st, { bevel: .002 }); });
      const cog = (name, x, y, r, n, m) => { F.begin(name, 'cog', { cx: x, cy: y }); const p = []; for (let i = 0; i < n; i++) for (const [q, k] of [[-.28, .84], [-.18, 1], [.18, 1], [.28, .84]]) p.push([cos((i + q) * TAU / n) * r * k + x, sin((i + q) * TAU / n) * r * k + y]); F.plate(p, .53, .562, m, { bevel: .007 }); F.lathe([[r * .34, .56, st], [r * .34, .575, st], [r * .2, .58, st], [0, .58, st]], 12, [x, y, 0]); };
      cog('cogA', .30, .22, .135, 10, gold); cog('cogB', -.33, .20, .105, 8, Mat.steel('secondary', { rough: .2 })); cog('cogC', -.10, -.36, .125, 9, st);
      const hand = (name, len, w, z, m) => { F.begin(name, 'hand', {}); F.plate([[-.10, -w * .7], [.05, -w], [len * .62, -w * 1.25], [len * .74, -w * 2.4], [len, 0], [len * .74, w * 2.4], [len * .62, w * 1.25], [.05, w], [-.10, w * .7]], z, z + .024, m, { bevel: .007 }); };
      hand('hour', .40, .022, .590, gold); hand('minute', .60, .015, .620, Mat.steel('white', { rough: .12 })); F.begin('second', 'hand'); F.plate([[-.16, -.005], [.64, -.003], [.64, .003], [-.16, .005]], .648, .656, Mat.glow('primary', 1), { bevel: .002 });
      F.begin('body'); F.lathe([[.075, .53, gold], [.075, .655, gold], [.055, .682, gold], [.030, .686, Mat.glow('primary', .9)], [0, .69, Mat.glow('primary', .9)]], 28);
    },
    pose(p, q, t, f, st, ang) {
      const still = t.chronoState === 'stop', k = t.handTime ?? st, fast = t.chronoState === 'charge' ? 4 : 1, slow = t.angle * .06;
      if (p.anim === 'cog') { const a = still ? 0 : k * (p.name === 'cogB' ? -2.6 : 2) * fast; const cx = p.cx, cy = p.cy; q.rot = a; q.x = cx - (cx * cos(a) - cy * sin(a)); q.y = cy - (cx * sin(a) + cy * cos(a)); }
      else if (p.anim === 'hand') { q.own = p.name === 'second' ? (still ? -PI / 2 : k * 5.2 * fast) : p.name === 'minute' ? (still ? -PI / 2 : k * 1.7 * fast) : (still ? -PI / 2 : k * .32 * fast + 2); }
    },
    paint(P, c) {
      P.line(disc(.505), .008, '#8fe9ff', .9); P.glow(disc(.505), .008, .7); P.line(disc(.545), .004, '#fff3b8', .8); P.line(disc(.27), .006, '#8fe9ff', .7);
      const num = ['III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'I', 'II'];
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12, [x, y] = pol(.455, a); for (const g of [P.c]) { g.save(); g.translate(x, y); g.rotate(a + PI / 2); g.scale(1, c.spin === 'L' ? 1 : 1); if (c.spin === 'L') g.scale(-1, 1); g.fillStyle = '#fff3b8'; g.font = '700 .085px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num[i], 0, 0); g.restore(); } }
      P.ring(12, () => { P.groove(g => g.arc(0, 0, .845, .08, TAU / 12 - .08), .010, .5); P.line(g => g.arc(0, 0, .845, .08, TAU / 12 - .08), .006, '#7de9ff'); P.glow(g => g.arc(0, 0, .845, .08, TAU / 12 - .08), .006, .8); }, 0);
    }
  };

  /* 鎮界巨神 — six armoured pillars bound in gold around a caged gravity core, with broken stone hanging in its pull */
  D.worldpressColossus = {
    half: 1.5, colours: () => ({ a: '#c9a8ff', b: '#4a3a86', dark: '#17142a' }),
    build(F, c) {
      const s = shape('worldpressColossus'), gold = Mat.steel('accent', { rough: .18 }), slabM = Mat.steel('b', { rough: .30 }), dark = Mat.gunmetal('dark', { tint: .12 }); core(F, c, { fin: gold, r: .40 });
      F.lathe([[.40, .06, gold], [.52, .10, dark], [.62, .20, dark], [.66, .33, dark]], 60);
      blade(F, s, { inner: .52, z0: .30, z1: .515, m: Mat.brushed('dark', { tint: .22 }), edge: Mat.steel('metal', { rough: .16, tint: -.1 }), chamfer: .045, per: 12 });
      F.ring(6, () => {
        F.plate([pol(.975, -.37), pol(.985, 0), pol(.975, .37), pol(.86, .40), pol(.62, .33), pol(.56, 0), pol(.62, -.33), pol(.86, -.40)], .50, (x, y) => .655 - (Math.hypot(x, y) - .6) * .10 - abs(y) * .10, slabM, { bevel: .035, edge: gold });
        F.plate([[.66, -.10], [.93, -.075], [.955, 0], [.93, .075], [.66, .10], [.70, 0]], .62, .690, dark, { bevel: .018, edge: gold }); F.plate([[.74, -.035], [.89, -.022], [.89, .022], [.74, .035]], .675, .705, Mat.glow('primary', 1), { bevel: .008 });
        for (const a of [-.27, .27]) F.bolt(...pol(.88, a), .612, .030, gold);
      }, s.at(0, .5));
      F.ring(6, () => { F.plate(fan(.60, .95, -.050, .050, 3), .49, .575, gold, { bevel: .014 }); F.dome(.80, 0, .57, .034, .026, Mat.glow('primary', .9), 12, 4); }, 0);
      F.lathe([[.55, .50, gold], [.55, .60, gold], [.525, .625, gold], [.49, .625, gold], [.475, .60, dark], [.36, .56, dark], [0, .55, dark]], 64);
      F.begin('core', 'core'); F.ball(0, 0, .655, .215, Mat.glow('primary', .85, { coat: 1, mode: 3, rough: .1 }), 30, 18); F.begin('cage', 'cage'); for (const [a, b] of [[0, .5], [PI / 3, -.4], [2 * PI / 3, .45]]) F.rot(a, () => F.move(0, 0, .655, () => F.roll(PI / 2 + b * .25, () => F.torus(.285, .018, 0, gold, 44, 7))));
      F.begin('rocks', 'rocks'); let q = 9; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; F.ring(9, () => { const r = .040 + rnd() * .026, st = Mat.stone('b', { tint: .22, glow: .05 }); F.move(.415 + rnd() * .03, 0, .665 + rnd() * .05, () => F.rot(rnd() * TAU, () => F.lathe([[.001, -r * .8, st], [r * .8, -r * .4, st], [r, .1 * r, st], [r * .6, r * .7, st], [0, r * .9, st]], 6))); }); F.begin('body');
    },
    pose(p, q, t, f, st) { const v = clamp(t.colossusVortexStrength || 0, 0, 1); if (p.anim === 'rocks') { q.own = st * (1.1 + v * 7); q.s = 1 + v * .5; q.z = v * .12; } else if (p.anim === 'cage') { q.own = -st * (.8 + v * 4); } else if (p.anim === 'core') { q.own = 0; q.s = 1 + .04 * sin(st * 5) + v * .22; } },
    paint(P, c) { P.ring(6, () => { const d = [pol(.90, -.29), pol(.66, -.25), pol(.62, 0), pol(.66, .25), pol(.90, .29)]; P.groove(d, .012, .55); P.line(d, .006, '#ffe7a3', .7); }, TAU / 12); }
  };
})();
