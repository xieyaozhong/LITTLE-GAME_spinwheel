/* Move scenes, refined — V18. The solid things and the standing pictures of the moves: wings of flame, basalt columns, fangs, the wave,
   the whirlwind, the storm cage, the star seal, the meteor, the dragon that winds itself round its prey, the whip.
   Tools and materials come from moves-fine-v18.js. Visual only. */
(() => {
  const X = window.ArenaKit, FX = window.ArenaMovesFx, K = FX?.kit, G = window.ArenaFine, FK = window.ArenaForgeKit; if (!X || !K || !G) return;
  const { TAU, UP, rnd, rgba, clamp, lerp, easeOut, easeIn, smooth, back, glow, spark, shower, puff, dustRing, flutter, front, mark, actor, scene, after, PALETTE, reduced } = X, { sin, cos, abs, min, max, hypot, atan2, PI, floor, pow } = Math;
  const { swirl, flare, tongue, jag, spark2, poly, line, dot, scale, branch, grow, add, paint } = G.tools, { alive, busy, hold, dirOf, fast, liftOf, palOf, foeOf, slow, look, quake, flash, rocks, crater, rake, tint, solid, FLOOR, OVER, N } = K, P = FX.P, one = v => clamp(v, 0, 1), frac = v => v - floor(v), now = () => X.clock, W3 = '#ffffff';

  /* ======================================== solid things ======================================== */
  if (FK) {
    const { Mat, round6, leaf, pol } = FK, define = X.define;
    // a wing of flame: long dark feathers with burning edges, two shorter and brighter rows on them
    define('flamewing', 1.16, F => {
      const d = Mat.paint('primary', { glow: .16, rough: .4 }), m = Mat.paint('secondary', { glow: .30, rough: .4 }), y = Mat.paint('accent', { glow: .45 }), e = Mat.glow('a', 1), w = Mat.glow('white', 1);
      [[9, .60, 1.08, .080, d, 0, -1.34, .10], [7, .42, .74, .076, m, .045, -1.24, .06], [5, .26, .46, .070, y, .090, -1.1, .02]].forEach(([n, l0, l1, wd, mat, z, a0, a1], row) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), a = lerp(a0, a1, t), l = lerp(l0, l1, pow(t, .65)); F.plate(leaf(pol(.05, a + .26), pol(l, a), wd, -.12, 10, .42), z + i * .010, z + .022 + i * .010, mat, { bevel: .008, edge: e }); if (row < 2) F.sweep(F.spine([[...pol(l * .22, a + .06), z + .030 + i * .010, .009, .006], [...pol(l * .62, a), z + .030 + i * .010, .007, .005], [...pol(l * .94, a), z + .026 + i * .010, .002, .002]], 8), round6(row ? w : e)); } });
      F.sweep(F.spine([[-.06, .03, .11, .050, .050], [.35, .08, .13, .058, .060], [.72, .08, .11, .036, .044], [1.02, .02, .06, .004, .01]], 14), round6(Mat.steel('accent', { rough: .2, glow: .35 })));
    });
    // basalt: a sheaf of six-sided columns, broken off at different heights, light in the joints
    define('pillar', .95, F => {
      const m = Mat.stone('primary'), d = Mat.stone('dark', { tint: .22 }), top = Mat.stone('primary', { tint: .16 }), g = Mat.glow('accent', .9);
      const col = (x, y, r, h, s) => F.move(x, y, -.75, () => F.loft(Array.from({ length: 6 }, (_, i) => i / 6 * TAU + s), [[r * 1.05, 0, d], [r, .10, m], [r * .985, h * .34, m], [r * 1.05, h * .36, d], [r, h * .39, m], [r * .985, h * .70, m], [r * 1.05, h * .72, d], [r * .99, h * .75, m], [r * .97, h - .05, m], [r * .80, h, top], [0, h + .015, top]].map(([a, z, mt]) => ({ r: max(.0004, a), z: th => z + (z > h * .9 ? .07 * cos(th * 1 + s * 5) * (a / r) : 0), m: mt })), { crease: 16 }));
      col(0, 0, .185, 1.58, .2); [[.215, .02, .135, 1.12], [-.13, .19, .140, .92], [-.12, -.20, .145, 1.30], [.10, .235, .115, .56], [.14, -.215, .120, .72], [-.245, 0, .110, .48]].forEach(([x, y, r, h], i) => col(x, y, r, h, i * .9));
      for (const [a, z] of [[.5, .55], [2.5, .30], [4.3, .72]]) F.sweep(F.spine([[cos(a) * .235, sin(a) * .235, -.72, .014, .012], [cos(a + .10) * .225, sin(a + .10) * .225, -.72 + z * .5, .012, .012], [cos(a - .04) * .210, sin(a - .04) * .210, -.72 + z, .003, .004]], 8), round6(g));
    });
    // a fang: ivory, a ridge along its back, the inner edge ground sharp and lit
    define('fang', .62, F => {
      const iv = Mat.plastic('white', { coat: 1, rough: .14, tint: -.06 }), sh = Mat.plastic('white', { coat: 1, rough: .22, tint: -.24 }), b = Mat.paint('primary', { rough: .2, tint: -.30 }), e = Mat.glow('a', .9), st = Mat.steel('metal', { rough: .12 });
      F.sweep(F.spine([[-.40, -.12, 0, .130, .12], [-.20, -.01, 0, .128, .13], [.08, .07, 0, .098, .10], [.34, .06, 0, .052, .058], [.55, -.03, 0, .003, .005]], 22), [[-1, 0, e], [-.80, .30, sh], [-.25, .92, iv], [.05, 1, iv], [.70, .55, sh], [1, 0, sh], [.6, -.7, sh], [-.6, -.7, sh]], { crease: 30 });
      F.sweep(F.spine([[-.60, -.19, 0, .115, .105], [-.50, -.165, 0, .158, .145], [-.40, -.12, 0, .150, .140], [-.33, -.085, 0, .136, .130]], 8), round6(b)); F.sweep(F.spine([[-.365, -.105, 0, .152, .146], [-.335, -.09, 0, .152, .146]], 3), round6(st));
    });
    // a tooth: flat, curved, saw-edged on one side, set in a dark root
    define('tooth', .62, F => F.pitch(-PI / 2, () => {
      const iv = Mat.plastic('white', { coat: 1, rough: .14, tint: -.03 }), sh = Mat.plastic('white', { coat: 1, rough: .2, tint: -.22 }), rt = Mat.plastic('white', { coat: .6, rough: .5, tint: -.52 });
      F.sweep(F.spine([[-.52, 0, 0, .235, .15], [-.34, .005, 0, .25, .165], [-.10, .02, 0, .20, .135], [.18, .05, 0, .125, .09], [.38, .085, 0, .055, .045], [.52, .125, 0, .003, .004]], 20), [[-1, 0, sh], [-.6, .7, iv], [0, 1, iv], [.6, .7, iv], [1, 0, sh], [.6, -.7, sh], [0, -1, sh], [-.6, -.7, sh]], { crease: 34 });
      F.sweep(F.spine([[-.58, 0, 0, .20, .13], [-.50, 0, 0, .262, .172], [-.38, .003, 0, .262, .174], [-.33, .006, 0, .245, .160]], 7), round6(rt));
      for (let i = 0; i < 5; i++) { const q = i / 5, x = -.24 + q * .60, w = .235 * (1 - q) + .055 * q; F.plate([[x - .055, .02 + q * .06 - w * .84], [x + .055, .02 + q * .07 - w * .80], [x + .035, .02 + q * .06 - w * 1.10]], -.022, .022, iv, { bevel: .006, floor: true }); }
    }));
    // the tail of a whale: dark back, pale underside, ribs under the skin, a notched and worn hind edge
    define('fluke', 1.05, F => F.move(0, 0, -.55, () => F.pitch(-PI / 2, () => {
      const m = Mat.plastic('primary', { coat: 1, rough: .30, tint: -.10 }), dk = Mat.plastic('primary', { coat: 1, rough: .34, tint: -.34 }), b = Mat.plastic('secondary', { coat: 1, rough: .32 }), pale = Mat.plastic('white', { coat: 1, rough: .3 });
      F.sweep(F.spine([[-.30, 0, 0, .30, .24], [.10, 0, 0, .20, .17], [.48, 0, 0, .12, .11], [.76, 0, 0, .11, .07], [.96, 0, 0, .05, .03]], 20), [[-1, 0, m], [-.7, .8, m], [0, 1, dk], [.7, .8, m], [1, 0, m], [.7, -.8, b], [0, -1, pale], [-.7, -.8, b]], { crease: 70 });
      for (const s of [1, -1]) F.scale(1, s, 1, () => {
        F.plate([[.50, -.02], [.60, .16], [.76, .42], [.95, .70], [1.16, .93], [1.30, 1.02], [1.25, .86], [1.255, .72], [1.18, .60], [1.185, .46], [1.10, .34], [1.09, .20], [.99, .10], [.93, .02], [.84, -.02]], -.060, (x, y) => .088 - y * .062, m, { bevel: .040, floor: true, edge: dk, side: b });
        for (let i = 0; i < 6; i++) { const q = i / 5; F.sweep(F.spine([[.66 + q * .30, .10 + q * .52, .092 - q * .040, .014, .012], [.84 + q * .26, .16 + q * .56, .074 - q * .034, .013, .011], [1.03 + q * .19, .20 + q * .66, .052 - q * .028, .005, .004]], 8), round6(dk)); }
        F.sweep(F.spine([[.52, .06, .06, .030, .030], [.70, .32, .058, .032, .028], [.92, .64, .044, .026, .022], [1.14, .90, .030, .016, .012], [1.29, 1.00, .022, .003, .003]], 16), round6(m));
        for (const [x, y, r] of [[.74, .30, .020], [.80, .43, .015], [.70, .20, .013], [.96, .62, .014]]) F.ball(x, y, .082 - y * .05, r, pale, 7, 5);
      });
    })));
    // a ring of light set in an engraved band
    define('ring3', 1.16, F => {
      const g = Mat.glow('a', 1), gold = Mat.steel('accent', { rough: .16 }), dk = Mat.steel('accent', { rough: .3, tint: -.35 }), w = Mat.glow('white', 1);
      F.lathe([[.945, -.030, dk], [.945, .030, gold], [.965, .046, gold], [.985, .030, dk], [1.015, .030, dk], [1.035, .046, gold], [1.058, .030, gold], [1.058, -.030, dk], [1.035, -.046, dk], [.965, -.046, dk], [.945, -.030, dk]], 84); F.torus(1, .013, .034, g, 84, 6); F.torus(1, .013, -.034, g, 84, 6);
      F.ring(12, (q, i) => F.plate(i % 3 ? [[.955, -.016], [1.045, -.016], [1.045, .016], [.955, .016]] : [[1.03, -.050], [1.16, 0], [1.03, .050], [.985, 0]], -.052, .052, gold, { bevel: .010 })); F.ring(4, () => F.plate([[1.05, -.014], [1.10, 0], [1.05, .014], [1.02, 0]], .050, .060, w, { bevel: .003 }));
    });
  }

  Object.assign(K.NEED, { plumes: ['plume', 'flamewing'], rebirth: ['flamewing'], storm: [], whip: [] });                // what is built before the battle, while the page is idle

  /* ======================================== hooks for the shared performances ======================================== */
  G.wings = (t, id, sec, size, pal) => {
    if (!solid()) return true; const fire = pal.primary === K.PALE.fire.primary;
    for (const s of [-1, 1]) actor({ prop: fire ? 'flamewing' : 'wing', pal: PALETTE(fire ? { primary: tint(t, '#b8290c'), secondary: tint(t, '#f0641a'), accent: '#ffc04a', a: tint(t, '#ff9a2a'), white: '#fff0b8' } : pal), in: .08, out: .26, dur: sec, alpha: 1, rim: pal.a || '#ffd27a', rimA: fire ? .30 : .45, glow: 1.3, layer: 'over', half: fire ? 1.16 : 1.12, mirrorY: s, step(a) {
      const f = foeOf(t), d = fast(t) > 30 ? dirOf(t) : f ? atan2(f.y - t.y, f.x - t.x) : 0, k = back(a.age / .28), flap = sin(a.age * 9); a.s = t.r * size * (.35 + .65 * k); a.h = t.r * .4 + liftOf(t); a.x = t.x - cos(d) * t.r * .3; a.y = t.y - sin(d) * t.r * .3; a.rot = d + s * (1.95 - .55 * k - flap * .14); a.lean = .28 + flap * .24; a.prec = a.rot + PI;
      if (fire && a.dur - a.age > .2) for (let i = 0; i < 2; i++) if (rnd() < (reduced ? .15 : .55)) { const q = rnd(.45, 1.05) * a.s, b = a.rot + s * rnd(-.05, 1.15); flutter('ember', a.x + cos(b) * q, a.y + sin(b) * q * .9, a.h * .6, -cos(d) * 40 + rnd(-24, 24), -sin(d) * 40 + rnd(-24, 24), rnd(20, 80), rnd(1.4, 3), rnd() < .5 ? '#ff7a2a' : '#ffd27a', .7); }
    } });
    if (fire) scene({ dur: sec, over(s) { const o = one(s.t / .12) * one((sec - s.t) / .25), f = foeOf(t), d = fast(t) > 30 ? dirOf(t) : f ? atan2(f.y - t.y, f.x - t.x) : 0; if (!alive(t)) return; add(); for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const b = d + e * (1.05 + i * .20), R = t.r * size * (.98 - i * .07) * back(s.t / .28), x = t.x - cos(d) * t.r * .3 + cos(b) * R, y = t.y - sin(d) * t.r * .3 + sin(b) * R * .92 - 8, h = t.r * size * .20 * (.7 + .3 * sin(s.t * 27 + i * 2 + e)); tongue(x, y + h * .3, h * .34, h, -cos(d) * h * .5, '#ff6a1f', .5 * o); tongue(x, y + h * .3, h * .2, h * .6, -cos(d) * h * .3, '#ffc04a', .7 * o); } } }); return true;
  };
  // the point where the sky will come down: a shadow that grows, a burning ring that closes
  G.target = (t, id, f, css) => { scene({ dur: 3, step(s) { if (!busy(t, id)) s.t = 9; }, floor(s) { const k = t.mvPh === 1 ? 0 : clamp(t.mvT / .95, 0, 1), x = t.mvPh === 1 ? f.x : lerp(f.x, t.x, k * k), y = t.mvPh === 1 ? f.y : lerp(f.y, t.y, k * k), R = lerp(78, 32, k), o = one(s.t / .2); ctx.translate(x, y); paint(); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * .9); g.addColorStop(0, `rgba(2,2,8,${(.20 + .55 * k) * o})`); g.addColorStop(1, 'rgba(2,2,8,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * .9, 0, TAU); ctx.fill(); add(); glow(0, 0, R * 1.25, css, (.12 + .32 * k) * o); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + s.t * 2.6; swirl(R * 1.02, R, a, a + 1.65, 2.6 + 2.2 * k, css, .9 * o, .45); } for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * PI / 2 - s.t * 1.1); ctx.fillStyle = rgba(W3, .9 * o); poly([[R * .66, 0], [R * .90, -4.2], [R * .84, 0], [R * .90, 4.2]]); ctx.fill(); ctx.restore(); } line([[-7, 0], [7, 0]], W3, .7 * o, 1.1); line([[0, -7], [0, 7]], W3, .7 * o, 1.1); } }); return true; };
  // falling: the air burns in front of it and is torn upwards in sheets
  G.meteor = (t, id, css) => {
    front(t.x, t.y, t.r * .7, t.r * 3, css[1], .4, .2, .9); dustRing(t.x, t.y, t.r * .5, 130, N(10), '#a9b6c9', .3, .8); look(t, t.mvFoe, 1200, 1.8); const on = () => busy(t, id);
    scene({
      dur: 2, step(s) { if (!on()) { s.t = 9; return; } const y = t.y - liftOf(t) * UP; if (rnd() < .7) puff(t.x + rnd(-t.r, t.r) * .6, y - t.r * 1.2, 0, rnd(-20, 20), rnd(-20, 20) - 50, rnd(8, 13), css[1 + floor(rnd(1.99))], .30, .42, 1.3, true); if (t.wtV < 0 && rnd() < .8) spark(t.x + rnd(-t.r, t.r), y - t.r, 0, rnd(-60, 60), rnd(-150, -40), rnd(40, 160), rnd() < .5 ? css[0] : css[1], .5, 1.7); },
      over(s) {
        const fall = t.wtV < 0, k = fall ? clamp(-t.wtV / 480, 0, 1) : 0, y = t.y - liftOf(t) * UP, r = t.r * (1 + t.wtH / 300); add(); glow(t.x, y, r * 2.0, css[1], .26 + .30 * k);
        if (!fall) { for (let i = 0; i < 3; i++) { const a = s.t * 13 + i * 2.1; ctx.save(); ctx.translate(t.x, y + r * (.5 + i * .7)); swirl(r * (1.5 - i * .3), r * (1.3 - i * .3), a, a + 2.4, r * .10, css[1 + i % 2], .75, .3, .45); ctx.restore(); } return; }
        for (const [n, w, h, c, o, m] of [[5, .40, 6.4, css[2], .17, 1], [4, .32, 5.0, css[1], .24, 1], [2, .20, 3.4, css[0], .28, 1]]) for (let i = -n; i <= n; i++) { const f = .78 + .22 * sin(s.t * 44 + i * 2.3 + n), q = 1 - abs(i) / (n + 1.2), H = r * h * k * q * f; if (m) add(); else paint(); tongue(t.x + i * r * .92 / n, y - r * (.55 - .25 * q), r * w, H, sin(s.t * 21 + i) * r * .22 - i * r * .05, c, o * (.45 + .55 * q)); }
        add(); for (const e of [-1, 1]) { ctx.save(); ctx.translate(t.x, y); ctx.scale(e, 1); ctx.rotate(PI / 2); swirl(r * 1.36, r * 1.18, 1.75, .01, r * .20, css[1], .75 * k); swirl(r * 1.26, r * 1.12, 1.5, .01, r * .10, css[0], k, .5); ctx.restore(); }
      }
    }); return true;
  };
  // a small explosion: tongues in every direction, a puff of soot, a burnt spot
  G.boom = (x, y, r, css) => {
    const S = Array.from({ length: 11 }, (_, i) => [i / 11 * TAU + rnd(.4), rnd(.7, 1.25), rnd(.05)]); scene({ dur: .36, over(s) { add(); ctx.translate(x, y - 6); const p0 = s.t / s.dur; glow(0, 0, r * (1.4 + p0), css, (1 - p0) * .9); for (const [a, l, d] of S) { const p = one((s.t - d) / (s.dur - d)), o = (1 - p) * (1 - p), h = r * 1.9 * l * easeOut(p * 1.8); if (p <= 0) continue; ctx.save(); ctx.rotate(a + PI / 2); ctx.translate(0, -r * .5 * p); tongue(0, 0, r * .30 * (1 - p * .4), h, 0, css, .7 * o); tongue(0, 0, r * .18, h * .66, 0, '#ffc04a', .85 * o); tongue(0, 0, r * .09, h * .38, 0, '#fff4d0', o); ctx.restore(); } } });
    front(x, y, r * .3, r * 2.2, css, .34, .22, .8); shower(x, y, 6, 0, TAU, N(10), 70, 220, K.FIRE, .5, 1.5); for (let i = 0; i < N(4); i++) { const a = rnd(TAU); puff(x, y, 8, cos(a) * 46, sin(a) * 46, rnd(6, 10), '#2a2226', .7, .38, 2.3); } if (r > 10) G.tools.scorch(x, y, r * 1.05, css, '#ffc04a'); return true;
  };

  /* ======================================== water ======================================== */
  // a wall of water with weight: it rises out of the floor, curls over, and leaves streaks of foam behind
  OVER.wave = z => {
    const al = one(z.age / .10) * one((z.life - z.age) / .24), n = 30, T = now(), px = -z.uy, py = z.ux, away = z.uy < 0, H = 30 * al; if (al < .02) return;
    const B = [], C = [], D = [], E = i => pow(max(0, cos((i / n - .5) * PI)), .55);
    for (let i = 0; i <= n; i++) { const q = i / n * 2 - 1, e = E(i), s = z.s - q * q * 30 + 2.4 * sin(q * 8 + T * 11), w = q * (z.r + 8), bx = z.x + z.ux * s + px * w, by = z.y + z.uy * s + py * w, h = H * e * (1 + .10 * sin(q * 13 + T * 15) + .06 * sin(q * 23 - T * 21)); B.push([bx, by]); C.push([bx + z.ux * 9 * e, by + z.uy * 9 * e - h]); D.push([bx - z.ux * 36 * e, by - z.uy * 36 * e]); }
    // foam left on the floor
    ctx.lineCap = 'round'; add(); for (let k = 0; k < 11; k++) { const i = 2 + Math.round(k / 10 * (n - 4)), l = 26 + 22 * abs(sin(k * 3.7)), o = .5 * al * (.5 + .5 * sin(T * 7 + k * 2)); line([D[i], [D[i][0] - z.ux * l * .5 + px * 2 * sin(k), D[i][1] - z.uy * l * .5], [D[i][0] - z.ux * l, D[i][1] - z.uy * l]], '#bfeeff', o, 1.4); }
    const hull = (p, q, g0, g1) => { const m = n >> 1, g = ctx.createLinearGradient(...p[m], ...q[m]); g.addColorStop(0, g0); g.addColorStop(1, g1); ctx.fillStyle = g; ctx.beginPath(); p.forEach((e, i) => i ? ctx.lineTo(e[0], e[1]) : ctx.moveTo(e[0], e[1])); for (let i = n; i >= 0; i--) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath(); ctx.fill(); };
    const backside = () => { paint(); hull(D, C, `rgba(8,44,104,${.10 * al})`, `rgba(46,150,216,${.80 * al})`); add(); for (let i = 2; i < n - 1; i += 2) line([D[i], [lerp(D[i][0], C[i][0], .6), lerp(D[i][1], C[i][1], .5) + 2], C[i]], '#8fdcff', .20 * al, 1.1); };
    const face = () => { paint(); hull(B, C, `rgba(6,52,116,${.88 * al})`, `rgba(120,220,248,${.90 * al})`); for (let i = 1; i < n; i += 1) { const q = .25 + .5 * frac(i * .618 + T * 1.3); line([[lerp(B[i][0], C[i][0], q), lerp(B[i][1], C[i][1], q)], [lerp(B[i][0], C[i][0], min(1, q + .32)), lerp(B[i][1], C[i][1], min(1, q + .32))]], '#dff8ff', .38 * al, 1.1); } add(); line(B, '#8fe4ff', .55 * al, 1.6); };
    if (away) backside(); else { backside(); face(); }
    // the crest breaks: lobes of foam, a bright lip
    paint(); for (let i = 1; i < n; i++) { const e = E(i), k = .5 + .5 * sin(i * 2.7 + T * 17); dot(C[i][0] + z.ux * (2 + 5 * k) * e, C[i][1] + (away ? 1 : 3) * k, (1.6 + 2.4 * k) * e, '#f4fdff', .92 * al); dot(C[i][0], C[i][1] - 1, 2.2 * e, '#ffffff', .95 * al); } add(); line(C, W3, .8 * al, 1.6);
    if (!z.dead) for (let i = 0; i < 3; i++) { const j = 2 + floor(rnd(n - 4)), c = C[j]; spark(c[0], c[1] + H * .6, 24, z.ux * rnd(70, 200) + rnd(-26, 26), z.uy * rnd(70, 200) + rnd(-26, 26), rnd(20, 130), K.WATER[i % 3], rnd(.35, .6), rnd(1.4, 2.6), .5); }
  };

  /* ======================================== air ======================================== */
  // a funnel: a dark throat, five strands of wind winding up it, dust and gravel round its foot
  OVER.twister = z => {
    const al = one(z.age / .3) * (z.dead ? 0 : one((z.life - z.age) / .2)), T = now(), HT = 104, n = 22; if (al < .02) return; const at = q => [z.x + sin(T * 5 + q * 3.6) * 9 * q, z.y - q * HT, lerp(7, 42, pow(q, .85)) * (1 + .05 * sin(T * 17 + q * 14))];
    const L = [], R = []; for (let i = 0; i <= n; i++) { const [x, y, r] = at(i / n); L.push([x - r, y]); R.push([x + r, y]); } const top = at(1);
    paint(); const sh = ctx.createRadialGradient(z.x, z.y, 0, z.x, z.y, 44); sh.addColorStop(0, `rgba(4,10,22,${.6 * al})`); sh.addColorStop(1, 'rgba(4,10,22,0)'); ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(z.x, z.y, 44, 24, 0, 0, TAU); ctx.fill();
    const strand = (k, frontHalf) => { const p = [], css = k % 2 ? '#8fe8ff' : '#f0fcff'; const flush = () => { if (p.length > 2) { const a = [], b = []; p.forEach(([x, y, w], i) => { const e = w * sin((i + .5) / p.length * PI); a.push([x, y - e]); b.push([x, y + e]); }); ctx.fillStyle = rgba(css, (frontHalf ? (k % 2 ? .62 : .50) : .20) * al); poly([...a, ...b.reverse()]); ctx.fill(); } p.length = 0; }; for (let i = 0; i <= 60; i++) { const q = i / 60, [x, y, r] = at(q), a = -T * 15 + k / 5 * TAU + q * 9.5; if (sin(a) > 0 === frontHalf) p.push([x + cos(a) * r, y + sin(a) * r * .34, lerp(.8, 2.1, q)]); else flush(); } flush(); };
    add(); for (let k = 0; k < 5; k++) strand(k, false);
    paint(); const g = ctx.createLinearGradient(z.x - 42, 0, z.x + 42, 0); g.addColorStop(0, `rgba(190,232,248,${.30 * al})`); g.addColorStop(.30, `rgba(70,120,156,${.26 * al})`); g.addColorStop(.62, `rgba(40,78,112,${.34 * al})`); g.addColorStop(1, `rgba(206,240,252,${.34 * al})`); ctx.fillStyle = g; poly([...L, ...R.slice().reverse()]); ctx.fill(); ctx.fillStyle = `rgba(18,40,66,${.55 * al})`; ctx.beginPath(); ctx.ellipse(top[0], top[1], top[2], top[2] * .34, 0, 0, TAU); ctx.fill();
    add(); for (let k = 0; k < 5; k++) strand(k, true); for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(top[0], top[1]); const a = -T * 9 - i * 1.6; swirl(top[2] * (1.18 - i * .2), top[2] * (.95 - i * .2), a, a - 2.2, 2.4 - i * .3, i % 2 ? '#8fe8ff' : '#f0fcff', .8 * al, 0, .34); ctx.restore(); }
    for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(z.x, z.y); const a = -T * 11 + i * 2.1; swirl(34 + i * 6, 16 + i * 4, a, a - 2, 3.4, '#cfe6f2', .5 * al, 0, .55); ctx.restore(); }
    paint(); for (let i = 0; i < 11; i++) { const q = frac(i * .37 + T * .55), a = -T * (9 - 4 * q) + i * 2.4, [x, y, r] = at(q * .8), d = 1.9 + (i % 3); ctx.save(); ctx.translate(x + cos(a) * (r + 10), y + sin(a) * (r + 10) * .36); ctx.rotate(T * 12 + i); ctx.globalAlpha = al * (sin(a) > 0 ? 1 : .45); ctx.fillStyle = i % 3 ? '#8a97aa' : '#dff2fb'; poly([[-d, -d * .5], [d * .3, -d], [d, d * .4], [-d * .4, d * .8]]); ctx.fill(); ctx.restore(); } ctx.globalAlpha = 1;
    if (!z.dead && rnd() < .6) { const a = rnd(TAU); puff(z.x + cos(a) * 24, z.y + sin(a) * 14, 0, sin(a) * 90, -cos(a) * 60, 7, '#a9b6c9', .5, .28); } if (!z.dead && rnd() < .14) { const a = rnd(TAU); flutter('feather', z.x + cos(a) * 24, z.y + sin(a) * 24, 20, sin(a) * 150, -cos(a) * 150, rnd(70, 150), rnd(3, 6), rnd() < .5 ? W3 : '#6fd0ff', 1); }
  };

  /* ======================================== the storm cage ======================================== */
  FLOOR.storm = z => {
    const al = one(z.age / .2) * one((z.life - z.age) / .3), T = now(), R = z.r; ctx.translate(z.x, z.y); paint(); let g = ctx.createRadialGradient(0, 0, R * .2, 0, 0, R); g.addColorStop(0, `rgba(12,8,44,${.46 * al})`); g.addColorStop(.85, `rgba(20,10,66,${.40 * al})`); g.addColorStop(1, 'rgba(20,10,66,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill(); add();
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + T * 1.5; swirl(R * .98, R * (.34 + .1 * (i % 2)), a, a + 2.1, R * .075, i % 2 ? '#5f3dff' : '#3c2a9c', .15 * al, 0, 1, 20); swirl(R * .96, R * .40, a + .12, a + 2.0, R * .035, '#7a5cff', .22 * al, 0, 1, 20); } if (!z.fx) z.rimT = 0;
    const q = []; for (let i = 0; i <= 46; i++) { const a = i / 46 * TAU, e = R * (1 + .025 * sin(i * 5.1 + floor(T * 24) * 2.3) + .018 * sin(i * 11 + floor(T * 24))); q.push([cos(a) * e, sin(a) * e]); } line(q, '#7a5cff', .34 * al, 5); line(q, '#cdbbff', .85 * al, 1.4);
  };
  P.storm.go = (t, f) => {
    look(t, f, 1300, 1.9); front(t.x, t.y, t.r, 130, '#b79bff', .5, .16, 1); const C = tint(t, '#a07bff'); let arcs = [], n = 0;
    scene({
      dur: 4, step(s) { if (!busy(t, 'storm')) { if (s.t < 3.8) s.t = 3.8; return; } s.at = [0, 1, 2].map(i => { const a = i / 3 * TAU + s.t * 4.5, h = 18 + 6 * sin(a * 2); return [t.x + cos(a) * 104, t.y + sin(a) * 104, h]; }); if (n++ % 3 === 0) { arcs = []; const [a, b, c] = s.at, p = q => [q[0], q[1] - q[2] * UP]; for (const [u, v, w] of [[a, b, .5], [b, c, .5], [c, a, .5], [s.at[floor(rnd(2.99))], [t.x, t.y, 12], .7]]) if (rnd() < w) arcs.push(jag(...p(u), ...p(v), 13, 9)); if (rnd() < .5) { const q = s.at[floor(rnd(2.99))]; arcs.push(jag(...p(q), q[0] + rnd(-20, 20), q[1] + rnd(4, 20), 5, 4)); } } },
      floor(s) { if (!s.at) return; for (const [x, y] of s.at) glow(x, y, 26, C, .5 * one((4 - s.t) / .2)); },
      over(s) { if (!s.at) return; const o = one(s.t / .15) * one((4 - s.t) / .2); add(); for (const a of arcs) spark2(a, C, .85 * o, 1.1); for (const [x, y0, h] of s.at) { const y = y0 - h * UP; glow(x, y, 21, C, .95 * o); for (let i = 0; i < 4; i++) { const b = rnd(TAU), l = rnd(8, 15); spark2(jag(x, y, x + cos(b) * l, y + sin(b) * l, 4, 3), C, .8 * o, .8); } dot(x, y, 5.4, '#d9ccff', o); dot(x, y, 3.4, W3, o); } }
    });
  };

  /* ======================================== the star seal ======================================== */
  const RUNE = [[[-1, 1], [-1, -1], [1, -1]], [[0, 1], [0, -1], [1, 0]], [[-1, -1], [1, 1], [1, -1]], [[-1, 0], [1, 0], [0, -1], [0, 1]], [[-1, 1], [0, -1], [1, 1]]];
  P.stars.go = (t, f) => {
    look(t, f, 1500, 1.9); let x = t.mvX || f?.x || t.x, y = t.mvY || f?.y || t.y; const col = tint(t, '#ffb52a'), hi = t.mvCopy ? '#e4d9ff' : '#ffe9a8';
    scene({
      dur: 3, step(s) { if (busy(t, 'stars') && t.mvX) { x += (t.mvX - x) * .2; y += (t.mvY - y) * .2; s.n = t.mvN; } else if (!busy(t, 'stars') && s.t < 2.6) s.t = 2.6; },
      floor(s) {
        const k = back(s.t / .35), al = one(s.t / .2) * one((3 - s.t) / .4), R = 74 * k, T = s.t, w = one(T / .55), n = s.n || 0; ctx.translate(x, y); paint(); const g = ctx.createRadialGradient(0, 0, R * .1, 0, 0, R); g.addColorStop(0, `rgba(70,38,0,${.10 * al})`); g.addColorStop(.86, `rgba(56,30,4,${.42 * al})`); g.addColorStop(1, 'rgba(60,30,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill(); add(); glow(0, 0, R * 1.35, col, .24 * al); ctx.lineCap = 'butt';
        for (const [q, l, c, v] of [[1, 2.1, col, 1], [.955, .8, hi, -1], [.80, 1, hi, 1], [.40, 1.4, col, -1], [.365, .7, hi, 1]]) { ctx.strokeStyle = rgba(c, .95 * al); ctx.lineWidth = l; ctx.beginPath(); ctx.arc(0, 0, R * q, -PI / 2, -PI / 2 + v * TAU * w, v < 0); ctx.stroke(); }
        ctx.save(); ctx.rotate(-T * .5); for (let i = 0; i < 20; i++) { ctx.save(); ctx.rotate(i / 20 * TAU); ctx.translate(R * .877, 0); ctx.rotate(PI / 2); line(RUNE[i % 5].map(([a, b]) => [a * 2.7, b * 3.9]), i % 4 ? col : hi, .9 * al * one(w * 3 - i / 10), 1.15); ctx.restore(); } ctx.restore();
        ctx.save(); ctx.rotate(T * .9); const pt = i => [cos(i * TAU / 5) * R * .78, sin(i * TAU / 5) * R * .78]; for (let i = 0; i < 5; i++) { const a = pt(i * 2 % 5), b = pt((i * 2 + 2) % 5), q = one(w * 5 - i); if (q <= 0) continue; const e = [lerp(a[0], b[0], q), lerp(a[1], b[1], q)]; line([a, e], col, .30 * al, 5); line([a, e], hi, .95 * al, 1.3); }
        for (let i = 0; i < 5; i++) { const [a, b] = pt(i), on = n > i; dot(a, b, 5, '#2a1602', .9 * al); ctx.strokeStyle = rgba(on ? W3 : col, al); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(a, b, 5, 0, TAU); ctx.stroke(); if (on) { glow(a, b, 17, col, al); flare(a, b, 12, hi, al, T * 2, .10, .8); } else dot(a, b, 1.5, hi, .8 * al); } ctx.restore();
      },
      over(s) { const al = one(s.t / .2) * one((3 - s.t) / .4), n = s.n || 0; add(); for (let i = 0; i < 5; i++) if (n > i) { const a = i * TAU / 5 + s.t * .9, X1 = x + cos(a) * 58, Y1 = y + sin(a) * 58, g = ctx.createLinearGradient(0, Y1, 0, Y1 - 62); g.addColorStop(0, rgba(col, .55 * al)); g.addColorStop(1, rgba(hi, 0)); ctx.fillStyle = g; poly([[X1 - 2.6, Y1], [X1 - 5, Y1 - 62], [X1 + 5, Y1 - 62], [X1 + 2.6, Y1]]); ctx.fill(); } }
    });
  };

  /* ======================================== the dragon's body ======================================== */
  const liftHit = P.rise.hit; P.rise.hit = (t, f, e) => {
    if (e.k !== 'lift') return liftHit(t, f, e); const x = f.x, y = f.y, r = t.r, A = tint(t, '#2f7fe0'); slow(110, .12, 200); front(x, y, r * .6, r * 4, '#8fd0ff', .5, .2, 1); dustRing(x, y, r * .6, 150, N(12), '#a9b6c9', .3, .8); rocks(x, y, 5, .8, PALETTE({ primary: '#5b6472' })); const a0 = rnd(TAU), n = 46;
    const at = (q, T) => { const a = a0 + q * 11 + T * 9, R = r * (1.75 - .75 * q); return [f.x + cos(a) * R, f.y + sin(a) * R * .8 - q * 118 * .9, sin(a)]; };
    const body = (s, frontHalf) => {
      const p = s.t / s.dur, head = one(s.t / .40), tail = max(0, head - .80) + easeIn(one((p - .6) / .4)) * .8, al = one((1 - p) / .22); if (head - tail < .04) return; paint(); let L = null, Q = null;
      for (let i = 0; i <= n; i++) { const u = i / n, q = lerp(tail, head, u), a = at(q, s.t), b = at(q + .004, s.t), dx = b[0] - a[0], dy = b[1] - a[1], d = hypot(dx, dy) || 1, w = r * .30 * pow(sin(PI * (.08 + .80 * u)), .7) * (.35 + .65 * min(1, u * 2)), l = [a[0] - dy / d * w, a[1] + dx / d * w], m = [a[0] + dy / d * w, a[1] - dx / d * w]; if (L && a[2] > 0 === frontHalf) { const k = frontHalf ? 1 : .55; ctx.globalAlpha = al; ctx.fillStyle = frontHalf ? A : '#123a78'; poly([L, l, m, Q]); ctx.fill(); ctx.fillStyle = rgba('#a9dcff', .75 * k); poly([L, l, [lerp(l[0], m[0], .30), lerp(l[1], m[1], .30)], [lerp(L[0], Q[0], .30), lerp(L[1], Q[1], .30)]]); ctx.fill(); if (i % 2) { ctx.strokeStyle = `rgba(8,30,78,${.75 * k})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.quadraticCurveTo(a[0] + dx / d * w * .9, a[1] + dy / d * w * .9, m[0], m[1]); ctx.stroke(); } if (i % 3 === 0 && frontHalf) { ctx.fillStyle = '#ffc45a'; poly([[m[0] - dx / d * 3, m[1] - dy / d * 3], [m[0] + dy / d * w * .75 - dx / d * 3, m[1] - dx / d * w * .75 - dy / d * 3], [m[0] + dx / d * 2.6, m[1] + dy / d * 2.6]]); ctx.fill(); } ctx.globalAlpha = 1; } L = l; Q = m; }
    };
    scene({ dur: .70, floor(s) { body(s, false); }, over(s) { body(s, true); add(); const p = s.t / s.dur; for (let i = 0; i < 3; i++) { const a = -s.t * 12 + i * 2.1; ctx.save(); ctx.translate(f.x, f.y - 26 * i); swirl(r * (2.2 - i * .3), r * (1.7 - i * .3), a, a + 2, r * .09, i % 2 ? '#ffc45a' : '#8fd0ff', .7 * (1 - p), .3, .5); ctx.restore(); } } });
    actor({ prop: 'drake', pal: palOf(t, { a: '#9fe0ff', accent: '#ffd27a' }), s: r * 2.2, dur: .62, in: .05, out: .16, rim: '#8fd0ff', rimA: .5, layer: 'over', step(a) { const q = one(a.age / .40), g = a0 + q * 11 + a.age * 9, R = r * (1.75 - .75 * q); a.x = f.x + cos(g) * R; a.y = f.y + sin(g) * R * .8; a.h = q * 118 / UP * .9; a.rot = g + PI / 2; a.lean = -.3; a.prec = a.rot; } });
  };

  /* ======================================== the whip ======================================== */
  P.whip.part = (t, f, n) => {
    const d = f ? atan2(f.y - t.y, f.x - t.x) : 0, s = n % 2 ? 1 : -1, hx = t.x - cos(d) * 150 - sin(d) * 95 * s, hy = t.y - sin(d) * 150 + cos(d) * 95 * s - 40, wind = d + PI;
    // the cord runs out in a loop that travels along it, then bites round the top
    scene({
      dur: .52, over(q) {
        const go = one(q.t / .10), out = one((q.t - .16) / .36), al = 1 - easeIn(out), pts = []; if (al <= .01) return; for (let i = 0; i <= 40; i++) { const u = i / 40, loop = sin(u * PI * 1.35) * 62 * (1 - u * .55) * s * (1 - go * .35) + 40 * s * (1 - go) * sin(u * PI) + 26 * s * out * sin(u * PI * 2 + q.t * 18), e = [lerp(hx, t.x, u) - sin(d) * loop, lerp(hy, t.y, u) + cos(d) * loop - lerp(17, 3, u)]; pts.push(e); if (u > go * 1.2) break; }
        if (go >= 1) for (let i = 1; i <= 22; i++) { const a = wind + i / 22 * TAU * 1.5 * s + out * 5 * s, R = t.r * (1.10 + .9 * out); pts.push([t.x + cos(a) * R, t.y + sin(a) * R * .94 - 4]); }
        paint(); ctx.lineJoin = ctx.lineCap = 'round'; const m = pts.length - 1; for (const [c, w] of [['rgba(24,12,4,A)', 4.6], ['rgba(150,96,46,A)', 3.4]]) for (let i = 1; i <= m; i++) { ctx.strokeStyle = c.replace('A', al); ctx.lineWidth = w * lerp(1.15, .42, i / m); ctx.beginPath(); ctx.moveTo(...pts[i - 1]); ctx.lineTo(...pts[i]); ctx.stroke(); }
        for (let i = 1; i <= m; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = hypot(bx - ax, by - ay) || 1, w = 1.7 * lerp(1.15, .42, i / m), nx = -(by - ay) / l * w, ny = (bx - ax) / l * w, k = Math.ceil(l / 4); for (let j = 0; j < k; j++) { const u = (j + .5) / k, x = lerp(ax, bx, u), y = lerp(ay, by, u); line([[x - nx, y - ny], [x + nx + (bx - ax) / l * 1.6, y + ny + (by - ay) / l * 1.6]], '#f2cf96', .85 * al, .9); } }
        if (go >= 1 && q.t < .20) { add(); flare(...pts[m], 26 * (1 - (q.t - .10) / .10), '#fff0cf', 1, q.t * 20, .09, .8); }
      }
    });
    after(.10, () => {
      flash(t.x, t.y, t.r * 1.7, '#fff0cf', .13); front(t.x, t.y, t.r * .9, t.r * (2.6 + n * .5), '#ffe2b0', .40, .14, 1, false); shower(t.x, t.y, 8, d, TAU, N(12), 70, 220, ['#caa26a', '#ffe2b0', '#8d5b37'], .55, 1.9); for (let i = 0; i < N(7); i++) { const a = rnd(TAU); flutter('leaf', t.x, t.y, 9, cos(a) * rnd(40, 120), sin(a) * rnd(40, 120), rnd(40, 110), rnd(3, 6), ['#7fbf5a', '#c9a23f', '#5f9a4a', '#e07a3a'][i % 4], rnd(1, 1.8)); } quake(4 + n); slow(34, .15, 90);
      // the tree in the wood remembers: growth rings run out over the floor, one more with every lash
      const sd = rnd(TAU); scene({ dur: .8, floor(q) { const p = q.t / q.dur, o = (1 - p) * (1 - p); ctx.translate(t.x, t.y); for (let i = 0; i < 3 + n; i++) { const R = t.r * (1.25 + (i * .36 + .3) * easeOut(p * 1.6)), pt = []; for (let j = 0; j <= 44; j++) { const a = j / 44 * TAU, e = R * (1 + .035 * sin(a * 3 + sd) + .02 * sin(a * 5 - sd + i)); pt.push([cos(a) * e, sin(a) * e]); } line(pt, i % 2 ? '#c98d4c' : '#ffdca0', .95 * o * (1 - i / (6 + n)), i % 3 ? 1.1 : 2.2); } } });
    });
  };

  /* ======================================== the signature skills ======================================== */
  G.SKILL = { sword: 'blade', rage: 'rage', chrono: 'time', sky: 'wind', phase: 'mist', charm: 'song', morph: 'prism', taiji: 'ink', twin: 'star', breaker: 'thorn', wooden: 'wood', colossus: 'rune' };
  const skyPal = ['#8fe8ff', '#4fc0f0', '#f2fdff'], seenRun = new WeakMap(), PALS = G.PAL;
  const chase = (t, on, css, w, k = 1) => { if ((seenRun.get(t) || -9) > now() - .25) return; seenRun.set(t, now()); G.run(t, on, css, w, { n: 24 }); G.nose(t, on, css, k); };
  G.skill = (t, kind, st) => {
    const m = G.SKILL[kind], ph = st.split(':')[1] || st, C = t.c.primary; if (!m) return;
    if (kind === 'sword') { if (ph === 'windup' && t.swordArt !== 'guard') G.charge(t, 'blade', PALS.blade, .42, () => t.swordState === 'windup'); else if (/Rush|Turn/.test(ph)) chase(t, () => /Rush|Turn/.test(t.swordState || ''), '#8fe2ff', 1.1); }
    else if (kind === 'rage') { if (st === 'smashCharge') G.charge(t, 'rage', PALS.rage, .5, () => t.rageSkillState === 'smashCharge'); else if (st === 'smashRush' || st === 'hunt') chase(t, () => t.rageSkillState === st, '#ff4422', 1.3); }
    else if (kind === 'chrono') { if (st === 'charge') G.charge(t, 'time', PALS.time, .7, () => t.chronoState === 'charge'); else if (st === 'releaseCharge') G.charge(t, 'time', PALS.time, .3, () => t.chronoState === 'releaseCharge'); else if (st === 'releaseRush') chase(t, () => t.chronoState === 'releaseRush', '#79e8ff', 1.2); }
    else if (kind === 'sky') { if (st === 'climb') G.charge(t, 'wind', skyPal, .45, () => t.skyJumpState === 'climb'); }
    else if (kind === 'phase') { if (st === 'phase') G.charge(t, 'mist', PALS.mist, .35, () => !t.phaseInvisible); }
    else if (kind === 'charm') { if (st !== 'controlled') { const T0 = now(); G.charge(t, 'song', PALS.song, .7, () => now() - T0 < .8); } }
    else if (kind === 'morph') { const T0 = now(), css = { scan: '#46f0a0', swift: '#46f0ff', aegis: '#ffd76a', viper: '#b7ff4a', reaper: '#ff5a7a' }[st] || C; G.charge(t, 'prism', [css, '#ffffff', '#ffffff'], .30, () => now() - T0 < .30); }
    else if (kind === 'taiji') { if (st !== 'yang') { const T0 = now(); G.charge(t, 'ink', PALS.ink, .45, () => now() - T0 < .45); } }
    else if (kind === 'twin') { if (!/^inheritance|^split/.test(st) && t.splitPart !== 'β') G.tools.scatter(t.x, t.y, t.r, C, t.c.secondary); }
    else if (kind === 'breaker') { if (st === 'lunge') chase(t, () => (t.breakerLungeWindow || 0) > 0, '#ff3f58', 1.15); }
    else if (kind === 'colossus') { if (st === 'quakeCrouch' || st === 'windup') G.charge(t, 'rune', PALS.rune, .55, () => t.colossusSkillState === st || /Crouch|windup/.test(t.colossusSkillState || '')); }
  };
  // yang: one stroke light, one dark, thrown outwards from the brush
  G.ink = t => { const r = t.r, a0 = rnd(TAU), { brush } = G.tools; scene({ dur: .62, floor(s) { stroke(s, 0); }, over(s) { stroke(s, 1); } }); function stroke(s, k) { const p = s.t / s.dur, q = easeOut(p * 1.8), o = 1 - easeIn(p), a = a0 + k * PI + q * 2.6; paint(); ctx.translate(t.x, t.y - 4 * k); brush(r * (1.2 + 2.3 * q), a - 2.6 * q, a, r * (.30 - .10 * p), k ? '#f6fffb' : '#0a1118', .9 * o, k * 3); for (let i = 0; i < 7; i++) { const b = a + .08 + i * .09, R = r * (1.2 + 2.3 * q) + r * .2 * sin(i * 4); dot(cos(b) * R, sin(b) * R, r * .07 * (1 - i * .11), k ? '#f6fffb' : '#0a1118', .85 * o); } } };
  // the wooden top: its own growth rings run out over the floor
  G.grain = t => { const r = t.r, sd = rnd(TAU); scene({ dur: 1.15, floor(s) { const p = s.t / s.dur, o = pow(1 - p, 1.6), n = 9; ctx.translate(t.x, t.y); glow(0, 0, r * 3.4, '#ffb45a', .30 * o); for (let i = 0; i < n; i++) { const q = one(p * 2.6 - i * .10); if (q <= 0) continue; const R = r * (1.1 + i * .31) * (.5 + .5 * easeOut(q)), pt = []; for (let j = 0; j <= 52; j++) { const a = j / 52 * TAU, e = R * (1 + .04 * sin(a * 3 + sd) + .022 * sin(a * 5 - sd + i * .4)); pt.push([cos(a) * e, sin(a) * e]); } line(pt, i % 3 ? '#d39a55' : '#ffe3b0', o * q * (1 - i / (n + 3)), i % 3 ? 1.1 : 2.4); } for (let i = 0; i < 5; i++) { const a = sd + i * 1.31; line([[cos(a) * r * 1.2, sin(a) * r * 1.2], [cos(a + .03) * r * (1.2 + 2.2 * easeOut(p * 2)), sin(a + .03) * r * (1.2 + 2.2 * easeOut(p * 2))]], '#a8703a', .8 * o, 1.3); } } }); };
  // a star comes apart: a small constellation is thrown outwards and its lines snap
  G.tools.scatter = (x, y, r, A, B) => { const S = Array.from({ length: 9 }, (_, i) => [i / 9 * TAU + rnd(.4), rnd(2.2, 4.4)]); scene({ dur: .7, over(s) { const p = s.t / s.dur, q = easeOut(p * 1.7), o = 1 - easeIn(p); add(); ctx.translate(x, y - 5); const pt = S.map(([a, R]) => [cos(a + p * .5) * r * R * q, sin(a + p * .5) * r * R * q * .92]); pt.forEach((e, i) => { const n = pt[(i + 1) % 9], cutAt = one(p * 2.2); line([e, [lerp(n[0], e[0], cutAt), lerp(n[1], e[1], cutAt)]], i % 2 ? A : B, .8 * o, 1.2); flare(e[0], e[1], r * (.55 + .3 * sin(s.t * 14 + i)) * o, i % 2 ? A : B, o, i + s.t * 3, .10, .85); }); flare(0, 0, r * 4 * (1 - p), '#fff3ad', (1 - p) * (1 - p), PI / 4, .04, .5); } }); };
})();
