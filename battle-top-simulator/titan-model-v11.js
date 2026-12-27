/* Titan model V11 — 鎮界巨神, seen from above: a stone giant that stands on its own fortress.
   The ring of walls spins like any other top. The giant on it does not: shoulders, head and arms are carried in a
   gimbal and always face the rival. Three boundary stones stand on its back, light glows in the cracks of its body,
   and both fists take part in every stride. In its rage all of that light turns red.
   The upper half is drawn after all the tops (top-render-v7.js), so a rival really passes under its arms.
   Drawing only. */
(() => {
  const K = window.ArenaForgeKit; if (!K) return;
  const { D, Mat, TAU, PI, clamp, lerp, smooth, pol, shape, fan, core, blade, round6, slab, cone, mixc } = K, { sin, cos, abs, min, max, hypot, pow } = Math;
  const HIP = .80;                                                  // height of the shoulder axis: the arms swing about it
  const both = (F, fn) => { fn(1); F.scale(1, -1, 1, () => fn(-1)); };           // the same on the other side

  D.worldpressColossus = {
    half: 1.86, upper: 1, colours: () => ({ a: '#d9c2ff', b: '#4c4856', dark: '#13111b' }),
    build(F, c) {
      const s = shape('worldpressColossus'), gold = Mat.steel('accent', { rough: .20, decal: 0 }), wallM = Mat.stone('b', { tint: -.16 }), dark = Mat.gunmetal('dark', { tint: .14 }), lamp = Mat.glow('primary', .82, { decal: 0 });
      const rock = Mat.stone('b', { tint: -.12, decal: 0 }), pale = Mat.stone('b', { tint: .06, decal: 0 }), deep = Mat.stone('b', { tint: -.45, decal: 0 }), iron = Mat.gunmetal('dark', { tint: .20, decal: 0 }), eye = Mat.glow('a', 1, { decal: 0 });
      /* ---------- the fortress: it spins ---------- */
      core(F, c, { fin: Mat.steel('accent', { rough: .18 }), r: .40 });
      const k = F.kit || {}, lit = (slot, i) => k[slot] ? Mat.glow(slot, i, { decal: 0 }) : Mat.glow('primary', i);      // changed parts show in the lights of the fortress: the tip in its towers, the ratchet on its walls
      F.lathe([[.40, .06, dark], [.52, .10, dark], [.62, .20, dark], [.66, .33, dark]], 60);
      blade(F, s, { inner: .52, z0: .30, z1: .515, m: Mat.brushed('dark', { tint: .22 }), edge: Mat.steel('metal', { rough: .16, tint: -.1 }), chamfer: .045, per: 12 });
      F.ring(6, () => {
        F.plate([pol(.985, -.37), pol(.995, 0), pol(.985, .37), pol(.80, .40), pol(.76, 0), pol(.80, -.40)], .50, (x, y) => .665 - abs(y) * .06, wallM, { bevel: .030, edge: Mat.stone('b', { tint: .16 }) });
        for (const a of [-.30, -.18, -.06, .06, .18, .30]) F.plate(fan(.905, .985, a - .038, a + .038, 2), .62, .745, wallM, { bevel: .012, edge: Mat.steel('accent', { rough: .22 }) });                      // battlements
        F.plate(fan(.80, .885, -.30, .30, 6), .64, .672, dark, { bevel: .006 }); for (const a of [-.2, 0, .2]) F.plate(fan(.822, .862, a - .045, a + .045, 2), .668, .682, lit('lock', .95), { bevel: .003 });
      }, s.at(0, .5));
      F.ring(6, () => { F.plate(fan(.62, 1.0, -.072, .072, 3), .49, .80, wallM, { bevel: .022, edge: Mat.steel('accent', { rough: .2 }) }); F.dome(.81, 0, .795, .046, .036, lit('tip', 1), 12, 4); if (k.tip) F.lathe([[.066, .792, Mat.steel('tip', { rough: .18 })], [.066, .806, Mat.steel('tip', { rough: .18 })], [.050, .812, Mat.steel('tip', { rough: .18 })]], 14, [.81, 0, 0]); }, 0);                             // gate towers
      F.lathe([[.70, .50, dark], [.70, .60, dark], [.66, .62, Mat.steel('accent', { rough: .2 })], [.60, .62, Mat.steel('accent', { rough: .2 })], [.58, .59, dark], [.3, .59, dark], [0, .59, dark]], 60);

      /* ---------- the giant: it looks at you ---------- */
      F.begin('trunk', 'trunk', { upper: 1 });
      F.lathe([[.46, .58, iron], [.46, .64, gold], [.43, .67, gold], [.40, .67, iron], [.40, .74, iron]], 40);
      F.plate([[.37, -.34], [.46, -.14], [.47, .14], [.37, .34], [.10, .52], [-.24, .50], [-.42, .24], [-.42, -.24], [-.24, -.50], [.10, -.52]], .66, (x, y) => 1.00 - max(0, x) * .34 - abs(y) * .22, rock, { bevel: .045, edge: pale });
      both(F, () => { F.plate([[.02, .03], [.35, .04], [.42, .14], [.33, .30], [.10, .40], [-.02, .30]], .84, (x, y) => 1.045 - max(0, x) * .36 - abs(y) * .20, pale, { bevel: .026, edge: gold }); });      // breast plates
      F.plate([[.23, -.055], [.40, 0], [.23, .055], [.13, 0]], .86, (x) => 1.045 - x * .30, lamp, { bevel: .014 });                                                                                         // the light inside
      for (const [p, w] of [[[[.10, .16], [.02, .26], [.05, .36], [-.05, .46]], .010], [[[.10, -.16], [.03, -.25], [.06, -.34], [-.03, -.45]], .010], [[[-.06, .06], [-.16, .13], [-.15, .24], [-.26, .33]], .011], [[[-.06, -.06], [-.15, -.14], [-.17, -.22], [-.25, -.34]], .011]]) F.sweep(F.spine(p.map(([x, y], i) => [x, y, 1.030 - max(0, x) * .34 - abs(y) * .21, i === 3 ? .003 : w, .016]), 7), round6(lamp));
      // shoulders like bastions, with battlements of their own
      both(F, () => {
        F.move(-.02, .66, 0, () => {
          F.plate([[-.25, -.16], [.20, -.17], [.29, -.04], [.25, .17], [.08, .245], [-.17, .22], [-.29, .06]], .74, (x, y) => 1.18 - x * x * .8 - max(0, y) * .42, rock, { bevel: .050, edge: gold });
          F.plate([[-.17, -.12], [.14, -.125], [.20, -.02], [.165, .10], [.03, .145], [-.13, .13], [-.20, .03]], 1.10, (x, y) => 1.245 - x * x * .8 - max(0, y) * .36, pale, { bevel: .030, edge: pale });
          for (const [x, y, a] of [[.235, .02, -.2], [.19, .145, .75], [.045, .215, 1.35], [-.11, .195, 1.75], [-.23, .085, 2.6]]) F.move(x, y, 0, () => F.rot(a, () => F.plate([[-.045, -.040], [.03, -.040], [.03, .040], [-.045, .040]], .98, 1.17 - abs(y) * .30, rock, { bevel: .014, edge: gold })));
          F.plate([[-.10, -.022], [.10, -.022], [.12, 0], [.10, .022], [-.10, .022], [-.12, 0]], 1.20, 1.262, lamp, { bevel: .006 });
        });
      });
      // three boundary stones on its back
      for (const [x, y, w, h] of [[-.50, 0, .150, 2.05], [-.40, .345, .122, 1.74], [-.40, -.345, .122, 1.74]]) F.move(x, y, 0, () => {
        F.plate([[-.085, -w], [.085, -w], [.085, w], [-.085, w]], .70, .92, deep, { bevel: .02, edge: gold });
        F.loft([PI / 4, PI * .75, PI * 1.25, PI * 1.75], [[1.10, .88, rock], [1.0, h - .22, rock], [1.06, h - .20, gold], [1.06, h - .15, gold], [.92, h - .13, pale], [.62, h - .02, pale], [.001, h, pale]].map(([k, z, m]) => ({ r: k * w * 1.05, z, m })), { crease: 14 });
        F.plate([[w * .70, -.022], [w * .84, -.022], [w * .84, .022], [w * .70, .022]], .96, h - .28, lamp, { bevel: .004 }); for (const q of [.30, .50, .70, .88]) { const z = lerp(.96, h - .28, q); F.plate([[w * .70, -.055], [w * .85, -.055], [w * .85, .055], [w * .70, .055]], z - .016, z + .016, lamp, { bevel: .003 }); }
      });

      /* the head: a helmet with a wall for a crown, and a mask that looks up out of it */
      F.begin('chip', 'head', { upper: 1, px: .02, pz: 1.02 });
      F.move(.10, 0, 0, () => {
        F.lathe([[.19, .96, iron], [.17, 1.04, iron]], 20);
        F.loft([.35, .95, 1.7, 2.4, PI, TAU - 2.4, TAU - 1.7, TAU - .95, TAU - .35], [[.245, 1.02, rock], [.265, 1.12, rock], [.245, 1.26, rock], [.19, 1.335, pale], [.10, 1.365, pale], [.001, 1.37, pale]].map(([r, z, m]) => ({ r, z, m })), { crease: 24 });
        for (const a of [1.15, 1.9, 2.65, PI + .49, PI + 1.24, PI + 1.99]) F.rot(a, () => F.plate([[.195, -.045], [.262, -.045], [.262, .045], [.195, .045]], 1.20, 1.415, rock, { bevel: .014, edge: gold }));
        F.plate([[-.24, -.026], [.06, -.040], [.13, 0], [.06, .040], [-.24, .026]], 1.30, x => 1.45 - abs(x + .02) * .10, gold, { bevel: .016 });                                                          // the crest
        F.move(.125, 0, 1.235, () => F.pitch(.56, () => {
          const f = [[-.17, -.155], [-.17, .155], [-.02, .205], [.10, .190], [.215, .115], [.265, .045], [.265, -.045], [.215, -.115], [.10, -.190], [-.02, -.205]];
          F.plate(f, -.12, (x, y) => .055 - abs(y) * .16 - max(0, x) * .06, pale, { bevel: .026, edge: gold });
          F.plate([[-.10, -.024], [.115, -.034], [.135, 0], [.115, .034], [-.10, .024]], .02, .108, rock, { bevel: .018, edge: pale });                                                                 // nose
          for (const k of [1, -1]) F.scale(1, k, 1, () => {
            F.plate([[-.130, .012], [-.165, .150], [-.130, .226], [-.070, .222], [-.050, .130], [-.022, .030]], .01, (x, y) => .150 - y * .22, rock, { bevel: .022, edge: gold });                          // a heavy brow
            F.plate([[-.016, .034], [-.044, .140], [-.026, .188], [.036, .168], [.068, .100], [.062, .040]], -.01, (x, y) => .092 - y * .16, eye, { bevel: .010 });                                                                       // the eyes
            F.plate([[.092, .058], [.086, .160], [.130, .156], [.205, .085], [.195, .048]], .0, (x, y) => .078 - y * .22, rock, { bevel: .016, edge: pale });                                              // cheeks
          });
          for (const y of [-.055, 0, .055]) F.plate([[.175, y - .016], [.262, y - .013], [.262, y + .013], [.175, y + .016]], -.02, .060, iron, { bevel: .008 });                                        // the grille of its mouth
        }));
      });

      /* the arms: they hang in front of it like two rams */
      for (const k of [1, -1]) { F.begin(k > 0 ? 'armR' : 'armL', 'arm', { upper: 1, px: 0, pz: HIP, k }); F.scale(1, k, 1, () => {
        F.ball(.04, .74, .84, .135, iron, 16, 9);
        F.sweep(F.spine([[.05, .76, .84, .130, .125], [.20, .90, .82, .142, .132], [.38, .985, .76, .132, .125]], 8), round6(rock)); F.ball(.42, .99, .735, .145, iron, 14, 8);
        F.sweep(F.spine([[.42, .99, .735, .155, .145], [.58, .985, .685, .200, .180], [.76, .955, .615, .212, .195], [.90, .925, .555, .180, .170]], 10), round6(pale));
        for (const [x, y, z, r] of [[.56, .987, .69, .208], [.82, .943, .59, .212]]) F.move(x, y, z, () => F.rot(-.17, () => F.pitch(PI / 2 + .42, () => F.lathe([[r * .82, -.026, gold], [r, -.018, gold], [r, .018, gold], [r * .82, .026, gold]], 14))));
        F.plate([[.61, .950], [.765, .920], [.79, .965], [.63, 1.000]], .74, (x) => .915 - (x - .6) * .36, lamp, { bevel: .008 });
        // the fist: a block of stone with four knuckles and a thumb
        F.move(1.08, .880, .480, () => F.rot(-.20, () => F.pitch(.16, () => F.scale(1.28, 1.28, 1.22, () => {
          F.plate([[-.15, -.165], [.13, -.185], [.18, -.12], [.18, .12], [.13, .185], [-.15, .165]], -.16, (x, y) => .155 - y * y * 1.0, rock, { bevel: .042, edge: pale, floor: true });
          for (const y of [-.129, -.043, .043, .129]) { F.plate([[.02, y - .037], [.165, y - .038], [.205, y], [.165, y + .038], [.02, y + .037]], .06, .198 - abs(y) * .20, pale, { bevel: .022, edge: gold }); F.plate([[.165, y - .036], [.245, y - .032], [.245, y + .032], [.165, y + .036]], -.13, .115, rock, { bevel: .022, floor: true }); }
          F.plate([[-.06, -.19], [.10, -.225], [.15, -.17], [.09, -.125], [-.05, -.13]], -.10, .10, pale, { bevel: .026, floor: true });
        }))));
      }); }
      F.begin('body');
    },
    /* what the moving parts do is worked out in titan-fx-v11.js and left in the picture's own state (gt…) */
    pose(p, q, t, f, st, ang) {
      if (!p.upper) return; const g = t.gtLook;
      if (!g && t.index !== undefined) return;                      // a piece that broke off tumbles as a whole
      q.own = g ? (p.anim === 'head' ? g.head : g.body) : PI / 2 + .42 * sin(ang * .5); if (!g) { if (p.anim === 'arm') q.pitch = .03 * sin(st * 1.7 + (p.k > 0 ? 0 : 1.4)); return; }
      const c = cos(g.body), s = sin(g.body); q.x = g.dx || 0; q.z = g.up || 0;
      if (p.anim === 'head') { q.pitch = g.nod; q.x = 0; const d = (g.dx || 0), a = g.head - g.body; q.x = d * cos(a); q.y = -d * sin(a); }
      else if (p.anim === 'arm') { const A = p.k > 0 ? g.R : g.L; q.pitch = A[0]; q.rot = A[1] * p.k; q.x += A[2] || 0; q.s = 1 + .30 * clamp(-A[0], 0, 1.1) + .20 * clamp((A[2] || 0) - .15, 0, .6); }      // raised, it comes towards the camera
    },
    /* the light of the giant: violet, and red once it is furious */
    tones(t, pal) { const k = t.gtLook ? t.gtLook.fury : t.gtRage ? 1 : 0; if (k < .02) return pal; const q = pal.slice(); q[1] = mixc(pal[1], '#ff3a1c', k); q[5] = mixc(pal[5], '#ff8a4a', k); return q; }
  };
  document.documentElement.dataset.titanModel = 'v11';
})();
