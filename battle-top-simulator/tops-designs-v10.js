/* Top designs V10 — the solid models of the ten new tops (see top-forge-v7.js for the shared parts and units).
   Every one has parts that move with its trait: poles that light up, legs that walk, petals that fall and grow back,
   drums that count, a wheel that turns. Drawing only. */
(() => {
  const flat = window.ArenaModels?.profiles;                                                             // and the plain pictures for phones without the 3D models
  if (flat) Object.assign(flat, {
    magnet: { style: 'plate', n: 4, depth: .74, heavy: true }, spider: { style: 'claw', n: 8, tip: 1.06, notch: .72, sweep: .20, thin: true }, armadillo: { style: 'lobe', n: 9, amp: .05 }, drill: { style: 'claw', n: 3, tip: 1.08, notch: .68, sweep: .88 }, scorpion: { style: 'claw', n: 3, tip: 1.07, notch: .70, sweep: .50, upper: true },
    lotus: { style: 'wave', n: 8, tip: 1.03, notch: .84, sweep: .20 }, drum: { style: 'lobe', n: 8, amp: .07 }, corsair: { style: 'gear', n: 8 }, gate: { style: 'wave', n: 2, tip: 1.05, notch: .74, sweep: .60 }, roulette: { style: 'gear', n: 12 }
  });
  const K = window.ArenaForgeKit; if (!K) return;
  const { D, Mat, TAU, PI, clamp, lerp, smooth, pol, bell, shape, fan, core, blade, deck, hub, ridge, slab, round6, leaf, shift, cone, on, polyPath, star, disc, mixc } = K, { sin, cos, abs, min, max, sqrt, pow, hypot } = Math;
  const only = (q, yes) => { if (!yes) q.hide = true; }, busy = (t, ...ids) => !!t.mvPh && ids.includes(t.mvId);
  /* a turned part lying along +x: profile [[radius, x, material], …] */
  const turned = (F, prof, seg = 12) => F.pitch(PI / 2, () => F.lathe(prof, seg));

  /* 雙極磁輪 — two horseshoe magnets back to back, red and blue arms with bright poles, copper coils in the gaps */
  D.magnet = {
    half: 1.45, colours: () => ({ a: '#ff9a5c', b: '#8fd8ff', dark: '#161b26' }),
    build(F, c) {
      const s = shape('magnet'), red = Mat.paint('primary'), blue = Mat.paint('secondary'), pole = Mat.steel('metal', { rough: .10 }), copper = Mat.steel('a', { rough: .22, tint: -.18 }), dark = Mat.gunmetal('dark', { tint: .1 }), A = s.at(0, .13), B = s.at(0, .68), M = (A + B) / 2, G = (B + s.at(1, .13)) / 2;
      core(F, c, { fin: Mat.steel('metal', { rough: .3 }) }); blade(F, s, { inner: .44, z1: .450, m: Mat.brushed('dark', { tint: .16 }), edge: Mat.steel('metal', { rough: .16 }), chamfer: .05, per: 46, fit: [] });
      F.ring(2, () => {
        for (const [a, sg, m] of [[A, 1, red], [B, -1, blue]]) {
          F.sweep(F.spine([[...pol(.90, a + sg * .02), .515, .128, .085], [...pol(.77, a + sg * .10), .525, .126, .10], [...pol(.635, a + sg * .36), .535, .120, .11], [...pol(.575, a + sg * .62), .54, .118, .115], [...pol(.565, M), .54, .118, .115]], 18), slab(m, { ...m, tint: .22 }));
          F.plate(fan(.835, .985, a - .150, a + .150, 6), .44, .625, pole, { bevel: .024 }); F.plate(fan(.80, .84, a - .155, a + .155, 6), .45, .640, Mat.steel('accent', { rough: .2 }), { bevel: .012 });
          for (const k of [-1, 1]) F.bolt(...pol(.872, a + k * .105), .622, .017, pole, dark);
        }
        F.plate(fan(.445, .700, M - .085, M + .085, 4), .50, .672, Mat.steel('accent', { rough: .18 }), { bevel: .016 }); F.bolt(...pol(.575, M), .668, .034, pole, dark);
        // the coil: a copper winding on an iron core
        F.plate(fan(.66, .90, G - .30, G - .262, 2), .43, .615, dark, { bevel: .012 }); F.plate(fan(.66, .90, G + .262, G + .30, 2), .43, .615, dark, { bevel: .012 }); F.plate(fan(.70, .86, G - .27, G + .27, 5), .43, .555, dark, { bevel: .01 });
        for (let k = -4; k <= 4; k++) F.plate(fan(.675, .885, G + k * .056 - .025, G + k * .056 + .025, 1), .44, .598, copper, { bevel: .022 });
      });
      F.lathe([[.455, .47, dark], [.455, .565, dark], [.43, .585, dark], [.36, .59, dark]], 56);
      const arrow = (r, dir) => [[r - dir * .045, 0], [r + dir * .02, .058], [r + dir * .02, .026], [r + dir * .06, .026], [r + dir * .06, -.026], [r + dir * .02, -.026], [r + dir * .02, -.058]];
      F.begin('pull', 'pull'); F.ring(2, () => { for (const a of [A, B]) F.rot(a, () => F.plate(arrow(.905, 1), .622, .642, Mat.glow('primary', .75), { bevel: .004 })); });
      F.begin('push', 'push'); F.ring(2, () => { for (const a of [A, B]) F.rot(a, () => F.plate(arrow(.905, -1), .622, .642, Mat.glow('secondary', .85), { bevel: .004 })); }); F.begin('body');
      hub(F, { z: .60, r: .28, collar: Mat.steel('metal', { rough: .16 }), chip: Mat.plastic('dark', { coat: 1, rough: .18 }), rim: copper });
    },
    pose(p, q, t) { if (p.anim === 'pull') only(q, !t.trN); else if (p.anim === 'push') only(q, !!t.trN); },
    paint(P, c) {
      const u = (sg, css) => { const d = on(.235, g => { g.moveTo(0, -.98 + .30); g.arc(0, .02, .70, -PI / 2, sg > 0 ? 0 : PI, sg < 0); g.lineTo(sg * .70, .62); }); P.line(d, .070, css); P.emboss(d, .060, .6); P.line(on(.235, g => { g.moveTo(sg * .70, .60); g.lineTo(sg * .70, .92); }), .070, '#eef4fa'); };
      u(-1, c.primary); u(1, c.secondary); for (const [x, y, r] of [[0, .55, .13], [-.16, .92, .08], [.18, .88, .09]]) { P.fill(on(.235, star(4, .3, 1), 0, 0), 'rgba(0,0,0,0)'); P.emblem(on(.235 * r * 2.2, star(4, .28), .235 * x, .235 * y), '#ffe6b0', .5); P.glow(on(.235 * r * 2, star(4, .28), .235 * x, .235 * y), 0, .8); }
    }
  };

  /* 織命蛛后 — a spider in the middle of its web: eight jointed legs that walk, silk strung between them */
  D.spider = {
    half: 1.5, colours: () => ({ a: '#d8ff6a', b: '#2b1a4a', dark: '#130c20' }),
    build(F, c) {
      const s = shape('spider'), shell = Mat.paint('primary'), leg = Mat.paint('primary', { tint: -.25 }), band = Mat.glow('secondary', .42, { coat: 1 }), claw = Mat.steel('metal', { rough: .12 }), silk = Mat.glow('white', .62); core(F, c, { fin: Mat.plastic('secondary') });
      blade(F, s, { inner: .42, z0: .33, z1: .405, m: Mat.brushed('dark', { tint: .22 }), edge: claw, chamfer: .045, drop: .03, fit: [] });
      F.lathe([[.60, .39, Mat.paint('b')], [.58, .44, Mat.paint('b')], [.40, .485, Mat.paint('b')], [.34, .49, Mat.paint('b')]], 48);
      // the web hangs between the knees
      F.ring(8, () => { for (const [r, z] of [[.50, .555], [.615, .60], [.73, .575], [.84, .50]]) F.sweep(F.spine([[...pol(r, s.at(0, .47)), z, .0055, .0055], [...pol(r * .945, s.at(0, .97)), z - .035, .0045, .0045], [...pol(r, s.at(0, 1.47)), z, .0055, .0055]], 6), round6(silk), { caps: false }); });
      for (let k = 0; k < 8; k++) {
        const P = (r, u) => pol(r, s.at(0, u) - s.at(0, .47)); F.begin('leg' + k, 'leg', { at: s.at(k, .47), px: .36, pz: .52, k });
        F.sweep(F.spine([[...P(.33, .34), .525, .050, .050], [...P(.46, .40), .635, .047, .052], [...P(.60, .445), .690, .042, .046], [...P(.73, .475), .645, .036, .040], [...P(.86, .50), .545, .028, .032], [...P(.95, .515), .455, .018, .020]], 20), round6(leg));
        F.sweep(F.spine([[...P(.92, .510), .490, .022, .024], [...P(.965, .518), .435, .015, .017], [...P(.995, .528), .385, .003, .004]], 8), round6(claw));
        for (const [r, u, z, w] of [[.485, .41, .655, .058], [.665, .462, .682, .050], [.80, .49, .602, .042]]) F.move(...P(r, u), z, () => F.rot(s.at(0, u) - s.at(0, .47), () => turned(F, [[w * .78, -.020, band], [w, -.010, band], [w, .010, band], [w * .78, .020, band]], 10)));
      }
      F.begin('body'); F.lathe([[.375, .47, Mat.steel('metal', { tint: -.2 })], [.375, .555, Mat.steel('metal', { tint: -.2 })], [.35, .575, Mat.steel('metal', { tint: -.2 })], [.30, .575, Mat.gunmetal('dark')], [0, .575, Mat.gunmetal('dark')]], 44);
      F.begin('chip', 'chip');                                                                             // she sits still while the web spins
      F.scale(1.22, 1, 1, () => F.lathe([[.205, .575, shell], [.232, .64, shell], [.215, .715, shell], [.160, .775, shell], [.080, .802, shell], [0, .808, shell]], 26, [-.062, 0, 0]));
      F.scale(1.05, 1, 1, () => F.lathe([[.125, .575, shell], [.140, .63, shell], [.115, .685, shell], [.055, .712, shell], [0, .716, shell]], 20, [.215, 0, 0]));
      F.plate([[-.205, -.088], [-.075, -.018], [.055, -.088], [.055, .088], [-.075, .018], [-.205, .088]], .770, .817, Mat.glow('secondary', .55, { coat: 1 }), { bevel: .010 }); for (const x of [-.232, .082]) F.dome(x, 0, x < 0 ? .768 : .776, .018, .016, band, 8, 3);
      for (const y of [-1, 1]) { for (const [x, w, z, r] of [[.318, .034, .672, .026], [.300, .082, .660, .019], [.262, .058, .700, .016], [.255, .102, .668, .013]]) F.ball(x, y * w, z, r, Mat.glow('secondary', .7, { coat: 1 }), 9, 6); cone(F, .335, y * .030, .610, y * .15, .075, .020, claw, -.35, 7); }
      F.begin('body');
    },
    pose(p, q, t, f, st) { if (p.anim === 'leg') { const w = busy(t, 'web', 'spit') ? 2.4 : 1, a = sin(st * 5.5 * w + p.k * PI) , up = max(0, cos(st * 5.5 * w + p.k * PI)); q.rot = p.at + .045 * a; q.pitch = -.075 * up; } },
    paint(P, c) {
      P.ring(8, () => P.line([[.40, 0], [.58, 0]], .006, '#ffffff', .5)); for (const r of [.43, .49, .55]) P.ring(8, () => P.line(g => { g.moveTo(...pol(r, 0)); g.quadraticCurveTo(...pol(r * .93, TAU / 16), ...pol(r, TAU / 8)); }, .005, '#ffffff', .5));
      const hair = i => { const a = i / 26 * TAU; return [[-.075 + cos(a) * .150, sin(a) * .125], [-.075 + cos(a) * .205, sin(a) * .170]]; }; for (let i = 0; i < 26; i++) P.line(hair(i), .006, mixc(c.primary, '#ffffff', .35), .6);
    }
  };

  /* 彈甲犰狳 — a rolled-up armadillo: bands of overlapping plates over a high dome, a small head and tail tucked in */
  D.armadillo = {
    half: 1.42, colours: () => ({ a: '#3fe0cf', b: '#7a4f22', dark: '#2c2118' }),
    build(F, c) {
      const s = shape('armadillo'), hide = Mat.plastic('primary', { rough: .46, coat: .5 }), pale = Mat.plastic('primary', { rough: .4, coat: .6, tint: .24 }), under = Mat.matte('b', { tint: -.25 }), gem = Mat.glass('a', { glow: .35 }), st = Mat.steel('metal', { rough: .18 }); core(F, c, { fin: Mat.plastic('secondary') });
      blade(F, s, { inner: .52, z0: .33, z1: .455, m: Mat.brushed('metal', { tint: -.35 }), edge: st, chamfer: .045, per: 12, fit: [] });
      const Z = r => .775 - pow(clamp((r - .10) / .88, 0, 1), 2.1) * .315; F.lathe([.945, .90, .82, .72, .60, .46, .34].map(r => [r, Z(r) - .034, r > .7 && r < .9 || r < .5 ? under : Mat.plastic('secondary', { rough: .3, glow: .18 })]).concat([[.30, .60, under]]), 54);
      // three bands of scutes, each row lying over the next one out, and every plate over its neighbour
      for (const [r0, r1, n, off, m] of [[.745, .958, 18, 0, hide], [.555, .770, 18, .5, pale], [.360, .580, 9, .25, hide]]) F.ring(n, () => {
        const w = PI / n * .965, L = 6, p = []; for (let i = 0; i <= L; i++) p.push(pol(r1 - .030 * pow(abs(i / L * 2 - 1), 2.4), lerp(-w, w, i / L))); for (let i = L; i >= 0; i--) p.push(pol(r0 + .030, lerp(-w, w, i / L) * .97));
        F.plate(p, Z(r1) - .055, (x, y) => lerp(Z(r0) + .012, Z(r1) + .032, (x - r0) / (r1 - r0)) + y * .12, m, { bevel: .021, edge: Mat.plastic('accent', { rough: .3, coat: 1 }) });
      }, off * TAU / n);
      F.ring(9, () => F.dome(.905, 0, Z(.905) + .012, .022, .020, gem, 10, 3), s.at(0, .02));
      for (let k = 0; k < 3; k++) { F.begin('coil' + k, 'coil', { k }); F.torus([.768, .572, .372][k], .013, Z([.768, .572, .372][k]) + .040, Mat.glow('a', 1), 72, 6); }
      F.begin('face', 'face');                                                                             // it peeps out while it is not rolling
      F.sweep(F.spine([[.76, 0, .585, .108, .075], [.87, 0, .570, .096, .082], [.970, 0, .540, .062, .060], [1.065, 0, .505, .030, .032], [1.105, 0, .497, .014, .016]], 14), round6(pale)); F.ball(1.105, 0, .512, .022, Mat.plastic('dark', { coat: 1 }), 8, 6);
      for (const y of [-1, 1]) { F.ball(.950, y * .058, .596, .019, Mat.plastic('dark', { coat: 1, rough: .08 }), 8, 6); F.move(.835, y * .080, .620, () => F.rot(y * .55, () => F.pitch(-.75, () => F.plate(leaf([-.01, 0], [.165, 0], .048, 0, 8, .5), 0, .018, hide, { bevel: .007, edge: Mat.plastic('accent') })))); }
      F.sweep(F.spine([[-.80, 0, .545, .055, .045], [-.90, .03, .520, .044, .036], [-.985, .085, .492, .030, .026], [-1.03, .165, .470, .006, .007]], 12), round6(hide)); F.begin('body');
      hub(F, { z: .735, r: .235, w: .07, collar: Mat.steel('accent', { rough: .22 }), chip: Mat.plastic('secondary', { coat: 1, rough: .22, tint: -.25 }), rim: st, dome: .03 });
    },
    pose(p, q, t) { if (p.anim === 'coil') only(q, (t.trN || 0) > p.k || busy(t, 'pinball')); else if (p.anim === 'face') { const r = busy(t, 'roll', 'pinball'); q.out = r ? -.24 : 0; only(q, !r); } },
    paint(P, c) {
      P.ring(18, () => { P.groove([[.80, -.05], [.80, .05]], .008, .4); for (const k of [-1, 0, 1]) P.emboss(disc(.012, .865, k * .055), 0, .45); }); P.ring(18, () => { for (const k of [-1, 1]) P.emboss(disc(.012, .665, k * .042), 0, .45); }, TAU / 36); P.ring(9, () => { for (const k of [-1, 0, 1]) P.emboss(disc(.012, .475, k * .070), 0, .45); }, .25 * TAU / 9);
      const sp = on(.195, g => { for (let i = 0; i <= 60; i++) { const q = i / 60, a = q * TAU * 1.9 - 1.2, r = lerp(.95, .10, q); g[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } }); P.line(sp, .034, '#ffe6b8'); P.emboss(sp, .030, .6); P.glow(sp, .010, .4);
    }
  };

  /* 遁地鑽王 — a rock drill standing on its head: three carbide flutes winding up to a bit that turns by itself */
  D.drill = {
    half: 1.45, colours: () => ({ a: '#ffd23a', b: '#1b2028', dark: '#14181f' }),
    build(F, c) {
      const s = shape('drill'), orange = Mat.paint('primary'), iron = Mat.gunmetal('dark', { tint: .12, rough: .3 }), carb = Mat.steel('metal', { rough: .10 }), warm = Mat.steel('a', { rough: .22 }); core(F, c, { fin: Mat.paint('primary') });
      blade(F, s, { inner: .44, z1: .455, m: Mat.brushed('secondary', { tint: -.1 }), edge: carb, chamfer: .06, fit: [] });
      F.lathe([[.70, .44, iron], [.66, .50, iron], [.56, .565, iron], [.555, .572, warm], [.535, .586, warm], [.53, .580, iron], [.46, .635, iron], [.385, .690, iron], [.36, .690, iron]], 48);
      F.ring(3, () => {
        const a0 = s.at(0, .60), path = (k0, k1, n, w, h, dz = 0) => Array.from({ length: n + 1 }, (_, i) => { const k = lerp(k0, k1, i / n), r = lerp(.965, .37, pow(k, .92)), a = a0 - 2.05 * k; return [...pol(r, a), lerp(.470, .690, pow(k, 1.15)) + dz, lerp(w, w * .62, k), lerp(h, h * .72, k)]; });
        F.sweep(F.spine(path(0, 1, 9, .108, .100), 40), ridge(orange, Mat.paint('primary', { tint: .06 }), Mat.paint('primary', { tint: -.38 })));
        F.sweep(F.spine(path(.02, .97, 9, .026, .040, .072), 40), slab(carb));                             // the cutting edge on its back
        // carbide teeth where the flute meets the ground
        for (const [r, u, l] of [[.90, .53, .105], [.94, .60, .115], [.955, .665, .100]]) F.move(...pol(r - .045, s.at(0, u)), .470, () => F.rot(s.at(0, u) + .85, () => F.plate([[-.045, -.046], [l * .55, -.040], [l, 0], [l * .55, .040], [-.045, .046]], 0, (x) => .085 - max(0, x) * .45, carb, { bevel: .014 })));
        for (const [r, u] of [[.60, .02], [.70, .16]]) F.bolt(...pol(r, s.at(0, u)), lerp(.55, .50, (r - .6) / .1), .026, warm, iron);
      });
      F.lathe([[.40, .64, warm], [.40, .700, warm], [.375, .722, warm], [.335, .722, iron], [.325, .70, iron]], 44); F.ring(12, () => F.plate(fan(.392, .425, -.06, .06, 2), .640, .700, carb, { bevel: .006 }));
      F.begin('bit', 'bit');                                                                               // the bit, with its own motor
      F.lathe([[.315, .66, iron], [.315, .715, carb], [.265, .780, carb], [.170, .900, carb], [.075, 1.020, carb], [.020, 1.085, carb], [0, 1.105, carb]], 30);
      F.ring(3, () => F.sweep(F.spine(Array.from({ length: 9 }, (_, i) => { const k = i / 8, r = lerp(.318, .016, pow(k, .9)), a = -4.6 * k; return [...pol(r, a), lerp(.715, 1.085, pow(k, .96)), lerp(.052, .010, k), lerp(.060, .016, k)]; }), 34), ridge(orange, Mat.paint('primary', { tint: .2 }), Mat.paint('primary', { tint: -.3 })))); F.begin('body');
    },
    pose(p, q, t, f, st, ang) { if (p.anim === 'bit') q.own = ang * .30 + st * (busy(t, 'bore', 'burrow') ? 26 : 5); },
    paint(P, c) { const s = shape('drill'); P.ring(3, () => { for (let i = 0; i < 6; i++) { const k = .06 + i * .105, a0 = s.at(0, .60) - 2.05 * k, r = lerp(.965, .37, pow(k, .92)), d = polyPath([pol(r + .11, a0 - .030), pol(r + .11, a0 + .055), pol(r - .11, a0 - .015), pol(r - .11, a0 - .100)]); P.fill(d, '#15181f', .92); } }); }
  };

  /* 金尾毒蠍 — three tails of amber plates curl to the rim, each with a bulb of violet venom; pincers in between */
  D.scorpion = {
    half: 1.45, colours: () => ({ a: '#c766ff', b: '#7a4a08', dark: '#17111d' }),
    build(F, c) {
      const s = shape('scorpion'), amber = Mat.plastic('primary', { coat: 1, rough: .20 }), amb2 = Mat.plastic('primary', { coat: 1, rough: .2, tint: -.28 }), dark = Mat.paint('secondary'), venom = Mat.glass('accent', { glow: .38 }), st = Mat.steel('metal', { rough: .10 }); core(F, c, { fin: Mat.paint('primary', { tint: -.2 }) });
      blade(F, s, { inner: .42, z1: .450, m: Mat.brushed('dark', { tint: .2 }), edge: st, chamfer: .055, fit: [] });
      deck(F, s, { inner: .40, out: (u, r) => r - .105, z0: .43, z1: u => .485 + .015 * bell(u, .62, .3), bevel: .024, m: dark, edge: amb2, side: dark, per: 26 });
      F.ring(3, () => {
        const P = (r, u) => pol(r, s.at(0, u));
        F.plate([P(.42, -.10), P(.58, -.06), P(.68, .05), P(.735, .14), P(.69, .24), P(.58, .33), P(.42, .40)], .475, .535, Mat.paint('secondary', { tint: .10 }), { bevel: .018, edge: amb2 });
        // the tail: seven plates, each a little smaller, then the bulb and the sting
        const Q = [[.455, .30, .565, .098], [.545, .355, .610, .096], [.640, .410, .640, .090], [.730, .465, .640, .082], [.810, .520, .610, .072], [.872, .572, .570, .062]];
        Q.forEach(([r, u, z, w], i) => { const n = Q[min(i + 1, Q.length - 1)], p = Q[max(0, i - 1)], a = P(n[0], n[1]), b = P(p[0], p[1]), d = Math.atan2(a[1] - b[1], a[0] - b[0]); F.move(...P(r, u), z, () => F.rot(d, () => { F.pitch(i < 2 ? -.30 : i > 3 ? .38 : 0, () => { F.scale(.86, 1, .82, () => F.ball(0, 0, 0, w, i % 2 ? amb2 : amber, 18, 10)); F.scale(.40, 1.05, .90, () => F.ball(-w * .95, 0, 0, w * .94, dark, 14, 8)); F.sweep(F.spine([[-w * .5, 0, w * .66, .010, .020], [0, 0, w * .80, .014, .030], [w * .55, 0, w * .56, .004, .010]], 5), ridge(amb2)); }); })); });
        F.ball(...P(.918, .618), .530, .068, venom, 18, 11); F.move(...P(.918, .618), .530, () => F.rot(s.at(0, .618) + 1.0, () => turned(F, [[.050, -.066, dark], [.062, -.052, dark], [.060, -.036, dark]], 14)));
        F.sweep(F.spine([[...P(.945, .650), .525, .040, .044], [...P(.985, .690), .505, .026, .030], [...P(1.0, .735), .475, .003, .004]], 9), round6(st));
        // a pincer
        F.move(...P(.70, .135), .520, () => F.rot(s.at(0, .16) + .15, () => { F.scale(1.2, 1, .75, () => F.ball(.03, 0, 0, .078, amber, 16, 9)); F.plate(leaf([.04, -.030], [.232, -.052], .040, -.30, 9, .36), -.035, .050, amber, { bevel: .014, edge: st }); F.plate(leaf([.04, .034], [.222, .022], .034, .34, 9, .36), -.035, .045, amb2, { bevel: .013, edge: st }); for (const x of [.10, .14, .18]) F.ball(x, -.006, .010, .010, st, 6, 5); }));
      });
      F.lathe([[.465, .46, dark], [.465, .555, dark], [.435, .580, dark], [.36, .585, dark]], 48); F.ring(12, () => F.dome(.425, 0, .578, .017, .013, Mat.steel('primary', { rough: .2 }), 8, 3));
      hub(F, { z: .595, collar: Mat.steel('primary', { rough: .20 }), chip: Mat.plastic('dark', { coat: 1 }), rim: Mat.steel('primary', { rough: .16, tint: .1 }) });
    },
    pose(p, q, t, f, st) { },
    paint(P, c) {
      const gold = mixc(c.primary, '#ffffff', .12), tail = on(.235, g => { g.moveTo(-.05, .96); g.bezierCurveTo(-.86, .92, -.92, -.10, -.30, -.42); g.quadraticCurveTo(.06, -.58, .16, -.24); }); P.line(tail, .044, gold); P.emboss(tail, .040, .6); for (let i = 0; i < 5; i++) { const a = [[-.42, .84], [-.68, .52], [-.72, .10], [-.52, -.24], [-.18, -.46]][i]; P.groove(on(.235, disc(.045, a[0], a[1])), 0, .5); }
      P.emblem(on(.235, polyPath([[.02, -.30], [.30, -.30], [.17, .16]])), '#d98cff', .6); P.glow(on(.235, polyPath([[.02, -.30], [.30, -.30], [.17, .16]])), 0, .9);
      for (const k of [0, 1]) P.emblem(on(.235, g => { const y = .30 + k * .44; g.moveTo(.26, y + .16); g.quadraticCurveTo(.62, y + .22, .94, y - .10); g.quadraticCurveTo(.70, y - .02, .60, y + .02); g.quadraticCurveTo(.72, y - .14, .66, y - .24); g.quadraticCurveTo(.36, y - .14, .26, y + .16); g.closePath(); }), gold, .5);
    }
  };

  /* 千瓣蓮華 — three rounds of petals, white at the heart and rose at the tips, round a golden seed pod; green sepals below */
  D.lotus = {
    half: 1.5, colours: c => ({ a: '#fff4f8', b: mixc(c.primary, '#c2185b', .45), dark: '#123a2b' }),
    build(F, c) {
      const s = shape('lotus'), leafM = Mat.paint('secondary', { rough: .3 }), gold = Mat.steel('accent', { rough: .2 }), white = Mat.pearl('a', { metal: .05 }), rose = Mat.pearl('primary', { metal: .08 }), deep = Mat.pearl('b', { metal: .08 }); core(F, c, { fin: Mat.paint('secondary') });
      blade(F, s, { inner: .48, z0: .33, z1: .425, m: Mat.brushed('secondary', { tint: -.15 }), edge: Mat.steel('metal', { rough: .14 }), chamfer: .045, per: 12, fit: [] });
      F.ring(8, () => F.plate(leaf([.44, 0], [.955, 0], .150, 0, 12, .52), .410, (x, y) => .455 + abs(y) * .10, leafM, { bevel: .014, edge: Mat.paint('secondary', { tint: .3 }) }), s.at(0, 0));
      // one petal: a cupped leaf with a coloured edge and a rib
      const petal = (r0, r1, w, z, cup, tip, m, e) => { F.plate(leaf([r0, 0], [r1, 0], w, 0, 14, .56, .82), z - .030, (x, y) => { const k = (x - r0) / (r1 - r0); return z + cup * pow(abs(y) / w, 1.7) + tip * k * k - .012 * sin(k * PI); }, m, { bevel: .012, edge: e }); for (const o of [-.42, 0, .42]) F.sweep(F.spine([[lerp(r0, r1, .20), o * w * .6, z + .014 + cup * .10 * abs(o), .0045, .008], [lerp(r0, r1, .58), o * w, z + .016 + tip * .33 + cup * .22 * abs(o), .005, .008], [lerp(r0, r1, .86), o * w * .45, z + .016 + tip * .74, .002, .004]], 6), ridge(e)); };
      F.begin('petals0', 'layer', { k: 0 }); F.ring(8, () => petal(.40, .995, .195, .480, .055, .060, rose, deep), s.at(0, .5));
      F.begin('petals1', 'layer', { k: 1 }); F.ring(8, () => petal(.34, .800, .165, .560, .055, .095, white, rose), s.at(0, 0));
      F.begin('petals2', 'layer', { k: 2 }); F.ring(8, () => petal(.28, .615, .125, .625, .050, .130, white, rose), s.at(0, .5)); F.begin('body');
      F.lathe([[.34, .47, gold], [.34, .640, gold], [.30, .665, gold], [.24, .67, gold]], 40); F.ring(26, (q, i) => cone(F, .255, 0, .660, 0, .115 + (i % 2) * .020, .012, gold, 1.05, 5));
      F.begin('chip', 'chip'); F.lathe([[.215, .62, Mat.plastic('accent', { rough: .35 })], [.232, .735, Mat.plastic('accent', { rough: .35, tint: .1 })], [.215, .757, Mat.plastic('accent', { rough: .3, tint: .2 })], [0, .762, Mat.plastic('accent', { rough: .4 })]], 34); F.ring(9, () => F.dome(.150, 0, .755, .031, .022, Mat.plastic('secondary', { coat: 1, tint: .15 }), 12, 4)); F.ring(4, () => F.dome(.063, 0, .757, .029, .022, Mat.plastic('secondary', { coat: 1, tint: .15 }), 12, 4), .4); F.begin('body');
    },
    pose(p, q, t, f, st) {
      if (p.anim !== 'layer') return; const n = t.trN ?? 3, k = 2 - p.k, open = busy(t, 'bloom') && t.mvPh === 2 ? 1.10 - .02 * p.k : busy(t, 'whorl') ? .86 : 1; let g = n > k ? 1 : n === k ? .30 + .62 * smooth(clamp(1 - (t.trT ?? 6) / 6, 0, 1)) : 0;          // the outermost round falls first and grows back slowly
      only(q, g > 0); q.s = g * (open + .012 * sin(st * 2.2 + p.k)); q.own = null;
    },
    paint(P, c) { P.ring(8, () => { for (const k of [-1, 0, 1]) P.line([[.46, k * .02], [.86, k * .075]], .006, '#c8ffe2', .45); }, 0); }
  };

  /* 震天雷鼓 — the thunder god's ring of eight drums round a great one; gold studs count the beats */
  D.drum = {
    half: 1.42, colours: () => ({ a: '#ffcf4a', b: '#5b0f16', dark: '#241012' }),
    build(F, c) {
      const s = shape('drum'), red = Mat.paint('primary', { rough: .26 }), gold = Mat.steel('secondary', { rough: .18 }), skin = Mat.plastic('accent', { rough: .5, coat: .25 }), bronze = Mat.steel('secondary', { rough: .32, tint: -.38 }); core(F, c, { fin: Mat.paint('primary') });
      F.lathe([[.40, .335, bronze], [.72, .335, bronze], [.80, .355, bronze], [.80, .400, bronze], [.74, .43, bronze], [.40, .45, bronze]], 56);
      F.begin('drums', 'drums'); F.ring(8, (q, i) => {
        F.lathe([[.205, .345, red], [.238, .385, red], [.250, .440, red], [.246, .500, red], [.232, .545, red], [.234, .552, gold], [.228, .572, gold], [.208, .578, gold], [.200, .566, skin], [.10, .570, skin], [0, .571, skin]], 26, [.745, 0, 0]);
        for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; F.dome(.745 + cos(a) * .2335, sin(a) * .2335, .540, .0165, .020, gold, 7, 2); }
      }, s.at(0, .5)); F.begin('body');
      F.ring(8, () => { F.plate([[.40, -.055], [.56, -.030], [.68, -.012], [.68, .012], [.56, .030], [.40, .055]], .43, .520, bronze, { bevel: .014 }); F.lathe([[.050, .50, gold], [.050, .535, gold], [.034, .550, gold], [0, .552, gold]], 12, [.905, 0, 0]); F.plate([[.80, -.040], [.93, -.018], [.93, .018], [.80, .040]], .40, .505, gold, { bevel: .010 }); }, s.at(0, 0));
      F.lathe([[.385, .44, red], [.425, .500, red], [.440, .565, red], [.430, .630, red], [.405, .680, red], [.408, .690, gold], [.398, .716, gold], [.362, .722, gold], [.350, .706, gold]], 52); F.ring(20, () => F.dome(.4085, 0, .665, .0185, .024, gold, 8, 3)); F.ring(20, () => F.dome(.4085, 0, .500, .0165, .020, gold, 7, 2), TAU / 40);
      F.begin('chip', 'chip'); F.lathe([[.352, .700, skin], [.346, .710, skin], [.18, .716, skin], [0, .718, skin]], 44); F.begin('body');
      for (let k = 0; k < 4; k++) { F.begin('beat' + k, 'beat', { k }); F.rot(k * TAU / 4 + s.at(0, .5), () => { F.lathe([[.058, .690, Mat.steel('metal', { rough: .15 })], [.058, .728, Mat.steel('metal', { rough: .15 })], [.044, .736, Mat.steel('metal', { rough: .15 })]], 14, [.380, 0, 0]); F.dome(.380, 0, .728, .042, .030, Mat.glow('a', 1), 14, 4); }); } F.begin('body');
    },
    pose(p, q, t) { if (p.anim === 'beat') only(q, t.trN === undefined || (t.trN || 0) > p.k || busy(t, 'thunder')); else if (p.anim === 'drums') q.z = .030 * clamp(t.ixHitFlash || 0, 0, 1) + (busy(t, 'thunder', 'paradiddle') ? .022 * abs(sin((t.mvT || 0) * 22)) : 0); },
    paint(P, c) {
      const swirl = (k, x = 0, y = 0, a = 0, css = c.primary) => { for (let i = 0; i < 3; i++) { const d = on(k, g => { g.moveTo(0, 0); for (let j = 1; j <= 22; j++) { const q = j / 22, r = .16 + .80 * q, b = q * 2.5; g.lineTo(cos(b) * r, sin(b) * r); } for (let j = 22; j >= 1; j--) { const q = j / 22, r = .16 + .80 * q, b = q * 2.5 + .92 * pow(1 - q, .7); g.lineTo(cos(b) * r, sin(b) * r); } g.closePath(); }, x, y, a + i * TAU / 3); P.fill(d, css); P.groove(d, 0, .22); } };
      swirl(.300); P.line(disc(.318), .012, c.secondary); P.ring(8, () => { swirl(.155, .745, 0, .4, mixc(c.primary, '#1a0508', .15)); P.line(disc(.174, .745, 0), .008, c.secondary, .9); }, .5 * TAU / 8);
    }
  };

  /* 破浪舵輪 — a ship's wheel in oiled mahogany and brass, eight handles, four small guns run out between them */
  D.corsair = {
    half: 1.45, colours: () => ({ a: '#7fd8ff', b: '#4a2410', dark: '#1a1c22' }),
    build(F, c) {
      const s = shape('corsair'), oak = Mat.wood('primary'), oak2 = Mat.wood('primary', { tint: -.25 }), brass = Mat.steel('accent', { rough: .20 }), iron = Mat.gunmetal('dark', { tint: .1, rough: .34 }), rope = Mat.matte('metal', { tint: .05 }), navy = Mat.paint('secondary'); core(F, c, { fin: Mat.steel('accent', { rough: .3 }) });
      blade(F, s, { inner: .60, z0: .335, z1: .425, m: Mat.brushed('accent', { tint: -.35 }), edge: Mat.steel('metal', { rough: .18 }), chamfer: .04, drop: .03, per: 14, fit: [] });
      F.lathe([[.535, .40, oak2], [.535, .555, oak], [.555, .585, oak], [.640, .598, oak], [.722, .585, oak], [.745, .555, oak], [.745, .40, oak2]], 72); F.torus(.560, .017, .583, brass, 72, 7); F.torus(.720, .017, .583, brass, 72, 7);
      F.ring(8, () => {
        F.move(0, 0, .520, () => turned(F, [[.030, .30, oak2], [.046, .335, oak], [.036, .37, oak], [.050, .42, oak], [.036, .47, oak], [.046, .52, brass], [.046, .545, brass], [.040, .56, oak], [.040, .74, oak], [.052, .752, brass], [.052, .775, brass], [.034, .79, oak], [.047, .825, oak], [.050, .87, oak], [.040, .915, oak], [.052, .950, oak], [.046, .985, oak], [.022, 1.0, oak], [.0005, 1.004, oak]], 14));
        F.plate(fan(.575, .705, -.060, .060, 3), .585, .622, brass, { bevel: .012 }); F.bolt(.640, 0, .618, .022, brass, iron);
      }, s.at(0, .5));
      F.ring(4, () => { F.move(.735, 0, .555, () => { F.pitch(-.05, () => turned(F, [[.0005, -.150, iron], [.030, -.135, iron], [.022, -.110, iron], [.062, -.085, iron], [.070, -.060, iron], [.064, .010, iron], [.068, .022, brass], [.068, .040, brass], [.056, .052, iron], [.050, .150, iron], [.066, .170, iron], [.066, .200, iron], [.044, .206, iron], [.038, .150, Mat.matte('dark', { tint: -.6 })], [0, .150, Mat.matte('dark', { tint: -.6 })]], 18)); F.plate([[-.105, -.085], [.055, -.085], [.055, .085], [-.105, .085]], -.075, -.030, oak2, { bevel: .012 }); }); }, s.at(0, 0));
      F.ring(4, () => { for (const k of [-1, 0, 1]) F.move(.640, k * .040, .520, () => F.roll(PI / 2, () => F.lathe([[.128, -.018, rope], [.134, -.009, rope], [.134, .009, rope], [.128, .018, rope]], 12))); }, s.at(1, 0));
      F.lathe([[.53, .43, navy], [.53, .500, navy], [.36, .520, navy]], 60);
      hub(F, { z: .580, r: .275, w: .09, collar: brass, chip: Mat.paint('secondary', { tint: -.15 }), rim: brass, notch: 8 });
    },
    paint(P, c) {
      P.ring(16, i => P.line([[.40, 0], [i % 4 ? .455 : .505, 0]], i % 4 ? .007 : .013, c.accent, .95)); P.line(disc(.515), .008, c.accent, .8);
      const G = c.accent, k = .225, L = (d, w) => { P.line(on(k, d), w, G); P.emboss(on(k, d), w * .9, .6); }; L(g => { g.moveTo(0, -.52); g.lineTo(0, .82); }, .034); L(g => { g.moveTo(-.34, -.26); g.lineTo(.34, -.26); }, .030); L(g => { g.arc(0, -.70, .18, 0, TAU); }, .028); L(g => { g.moveTo(-.80, .20); g.quadraticCurveTo(-.72, .88, 0, .86); g.quadraticCurveTo(.72, .88, .80, .20); }, .034);
      for (const sg of [-1, 1]) P.emblem(on(k, polyPath([[sg * .80, .02], [sg * .98, .36], [sg * .60, .36]])), G, .6);
    }
  };

  /* 雙月界門 — a silver and a golden crescent chase each other round a gate with stars behind it */
  D.gate = {
    half: 1.45, colours: () => ({ a: '#9fb4ff', b: '#14163f', dark: '#0a0b22' }),
    build(F, c) {
      const s = shape('gate'), night = Mat.paint('primary', { rough: .22, tint: -.35 }), glyph = Mat.glow('a', 1); core(F, c, { fin: Mat.paint('primary') });
      blade(F, s, { inner: .56, z1: .440, m: Mat.brushed('primary', { tint: -.3 }), edge: Mat.steel('metal', { rough: .13 }), chamfer: .05, per: 46, fit: [] });
      F.ring(2, (_, i) => {
        const m = i ? Mat.steel('accent', { rough: .22 }) : Mat.steel('white', { rough: .30, tint: -.06 }), e = i ? Mat.steel('accent', { rough: .10, tint: .25 }) : Mat.steel('white', { rough: .10 }), n = 30, A = Array.from({ length: n + 1 }, (_, k) => s.at(0, lerp(.02, .81, k / n))), q = i => clamp(i / n, 0, 1);
        const ro = (th, k) => s.rho(th) * .98, ri = (th, k) => lerp(ro(th) - .004, .612, pow(sin(q(k) * PI), .55)), b = (th, k) => min(.034, (ro(th, k) - ri(th, k)) * .30), z = (th, k) => .600 - .075 * pow(abs(q(k) * 2 - 1), 5);
        F.loft(A, [{ r: ri, z: .435, m }, { r: ro, z: .435, m: e }, { r: ro, z: (t, k) => z(t, k) - b(t, k), m: e }, { r: (t, k) => ro(t, k) - b(t, k), z, m }, { r: (t, k) => ri(t, k) + b(t, k), z, m: e }, { r: ri, z: (t, k) => z(t, k) - b(t, k), m: e }, { r: ri, z: .435, m: e }], { closed: false, crease: 24 });
        for (const [r, u, k] of [[.80, .40, .044], [.88, .50, .026], [.76, .55, .030], [.84, .29, .022], [.74, .33, .018], [.86, .60, .018]]) F.lathe([[k, .594, e], [k * .92, .609, e], [k * .72, .607, m], [k * .60, .601, { ...m, tint: (m.tint || 0) - .30 }], [0, .601, { ...m, tint: (m.tint || 0) - .30 }]], 16, [...pol(r, s.at(0, u)), 0]);
      });
      F.ring(2, () => { F.ball(...pol(.90, s.at(0, .905)), .490, .050, Mat.glass('a', { glow: .5 }), 14, 9); F.lathe([[.072, .43, Mat.steel('metal')], [.072, .475, Mat.steel('metal')], [.050, .490, Mat.steel('metal')]], 14, [...pol(.90, s.at(0, .905)), 0]); });
      // the gate: a dark ring with twelve lit signs, the sky inside
      F.lathe([[.595, .43, night], [.595, .560, night], [.572, .588, night], [.470, .600, night], [.452, .585, night]], 64); F.torus(.590, .012, .566, Mat.steel('metal', { rough: .12 }), 72, 6);
      F.ring(12, (q, i) => { const g = [[[-.020, -.034], [.020, -.034], [.020, .034], [-.020, .034]], [[-.030, 0], [0, -.034], [.030, 0], [0, .034]], [[-.030, -.026], [.030, 0], [-.030, .026]]][i % 3]; F.plate(shift(g, .520, 0), .592, .612, glyph, { bevel: .004 }); });
      F.begin('sky', 'sky'); F.lathe([[.455, .540, Mat.plastic('b', { coat: 1, rough: .08 })], [.30, .528, Mat.plastic('b', { coat: 1, rough: .08 })], [0, .520, Mat.plastic('b', { coat: 1, rough: .08 })]], 52);
      F.begin('orbit', 'orbit'); F.ball(.330, 0, .625, .050, Mat.pearl('secondary', { metal: .1 }), 16, 10); F.ball(-.330, 0, .625, .050, Mat.pearl('accent', { metal: .2 }), 16, 10); F.begin('body');
      F.torus(.455, .018, .600, Mat.steel('metal', { rough: .10 }), 72, 7);
    },
    pose(p, q, t, f, st) { if (p.anim === 'sky') q.own = -st * 1.1; else if (p.anim === 'orbit') q.own = st * (busy(t, 'slip', 'abyss') ? 9 : 2.0); },
    paint(P, c) {
      const arm = (a, css, w, g) => { const d = q => { for (let i = 0; i <= 30; i++) { const k = i / 30, r = .035 + .385 * k, b = a + k * 3.4; q[i ? 'lineTo' : 'moveTo'](cos(b) * r, sin(b) * r); } }; P.line(d, w, css, .9); P.glow(d, w, g); }; for (let i = 0; i < 4; i++) { arm(i * TAU / 4, '#5f6bff', .044, .55); arm(i * TAU / 4 + .22, '#b9c6ff', .014, .9); } P.fill(disc(.060), '#ffffff'); P.glow(disc(.075), 0, 1);
      let q = 9; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const a = rnd() * TAU, r = .08 + .35 * sqrt(rnd()), k = .004 + rnd() * .008; P.fill(disc(k, ...pol(r, a)), i % 5 ? '#ffffff' : '#ffe2a0'); P.glow(disc(k * 1.4, ...pol(r, a)), 0, 1); }
    }
  };

  /* 命運輪盤 — a roulette wheel: lacquer pockets with the five fates, gold frets, pegs round the rim, a ball that runs the other way */
  D.roulette = {
    half: 1.42, colours: () => ({ a: '#17925c', b: '#7a1020', dark: '#15131a' }),
    build(F, c) {
      const s = shape('roulette'), gold = Mat.steel('primary', { rough: .16 }), gold2 = Mat.steel('primary', { rough: .28, tint: -.2 }), lac = [Mat.plastic('secondary', { coat: 1, rough: .14 }), Mat.plastic('dark', { coat: 1, rough: .12 }), Mat.plastic('a', { coat: 1, rough: .14 })]; core(F, c, { fin: gold2 });
      blade(F, s, { inner: .74, z0: .335, z1: .500, m: gold2, edge: gold, chamfer: .040, drop: .035, hollow: 0, per: 12, fit: [] });
      F.lathe([[.885, .49, gold], [.880, .555, gold], [.855, .580, gold], [.825, .572, gold], [.800, .530, Mat.wood('b')], [.790, .500, Mat.wood('b')]], 84);
      F.ring(12, (q, i) => { F.lathe([[.036, .485, gold], [.036, .520, gold], [.022, .532, gold], [.018, .565, gold], [.031, .580, gold], [.028, .604, gold], [.014, .616, gold], [0, .618, gold]], 12, [.930, 0, 0]); }, s.at(0, .5));
      F.begin('wheel', 'wheel'); F.lathe([[.795, .470, gold2], [.795, .505, gold], [.775, .515, gold], [.30, .515, gold2]], 72);
      F.ring(12, (q, i) => { F.plate(fan(.415, .765, -.236, .236, 6), .505, .540, i === 0 ? lac[2] : lac[i % 2], { bevel: .010, edge: Mat.plastic(i === 0 ? 'a' : i % 2 ? 'dark' : 'secondary', { tint: .3, coat: 1 }) }); F.rot(PI / 12, () => F.plate([[.41, -.009], [.775, -.012], [.775, .012], [.41, .009]], .505, .562, gold, { bevel: .005 })); });
      F.lathe([[.420, .51, gold], [.420, .560, gold], [.395, .585, gold], [.33, .600, gold2], [.24, .625, gold], [.215, .655, gold]], 48);
      // the turret with its four handles
      F.lathe([[.220, .640, gold2], [.200, .690, gold], [.120, .715, gold], [.085, .760, gold], [.110, .800, gold], [.100, .840, gold], [.050, .865, gold], [0, .870, gold]], 30); F.ring(4, () => { F.move(0, 0, .775, () => turned(F, [[.026, .05, gold], [.020, .19, gold], [.030, .215, gold], [.046, .245, gold], [.040, .285, gold], [.0005, .300, gold]], 12)); F.dome(.165, 0, .690, .030, .022, lac[0], 10, 3); }, PI / 4);
      F.begin('ball', 'ball'); F.ball(.812, 0, .575, .034, Mat.plastic('white', { coat: 1, rough: .06 }), 14, 9); F.begin('body');
      F.rot(s.at(0, 0), () => { F.plate([[.755, 0], [.845, -.050], [.960, -.034], [.960, .034], [.845, .050]], .580, .640, gold, { bevel: .014 }); F.dome(.880, 0, .636, .028, .024, Mat.glass('secondary', { glow: .5 }), 14, 4); });                          // the pointer
    },
    pose(p, q, t, f, st, ang) { if (p.anim === 'wheel') q.own = ang * .06 + st * (t.trN === 0 || busy(t, 'jackpot') ? 7 : .7); else if (p.anim === 'ball') q.own = -st * (t.trN === 0 ? 8 : 3.1); },
    paint(P, c) {
      const W = '#fff6dc', I = {
        sword: g => { g.moveTo(0, -1); g.lineTo(.16, -.72); g.lineTo(.13, .22); g.lineTo(.42, .22); g.lineTo(.42, .40); g.lineTo(.10, .40); g.lineTo(.10, .92); g.lineTo(-.10, .92); g.lineTo(-.10, .40); g.lineTo(-.42, .40); g.lineTo(-.42, .22); g.lineTo(-.13, .22); g.lineTo(-.16, -.72); g.closePath(); },
        shield: g => { g.moveTo(-.68, -.76); g.quadraticCurveTo(0, -.96, .68, -.76); g.quadraticCurveTo(.80, .36, 0, .96); g.quadraticCurveTo(-.80, .36, -.68, -.76); g.closePath(); },
        turn: g => { g.arc(0, 0, .74, -.4, 4.4); g.lineTo(-.34, -1.02); g.lineTo(.34, -.62); g.lineTo(-.20, -.22); g.lineTo(-.14, -.46); g.arc(0, 0, .46, 4.3, -.4, true); g.closePath(); },
        wing: g => { g.moveTo(-.86, .62); g.quadraticCurveTo(-.62, -.72, .94, -.86); g.quadraticCurveTo(.70, -.42, .42, -.34); g.quadraticCurveTo(.60, -.10, .16, .02); g.quadraticCurveTo(.30, .26, -.16, .34); g.quadraticCurveTo(-.40, .66, -.86, .62); g.closePath(); },
        skull: g => { g.moveTo(-.34, .40); g.quadraticCurveTo(-.84, .22, -.74, -.36); g.quadraticCurveTo(-.58, -.94, 0, -.94); g.quadraticCurveTo(.58, -.94, .74, -.36); g.quadraticCurveTo(.84, .22, .34, .40); g.lineTo(.34, .84); g.lineTo(-.34, .84); g.closePath(); }
      }, order = ['sword', 'shield', 'turn', 'wing', 'sword', 'skull', 'shield', 'wing', 'turn', 'sword', 'shield', 'skull'];
      P.ring(12, i => { const k = order[i], d = on(.088, I[k], .610, 0, PI / 2); P.emblem(d, W, .35); if (k === 'skull') for (const y of [-1, 1]) P.fill(on(.088, disc(.20, y * .30, -.22), .610, 0, PI / 2), '#15131a'); P.line(g => g.arc(0, 0, .745, -.20, .20), .008, c.primary, .9); });
    }
  };
})();
