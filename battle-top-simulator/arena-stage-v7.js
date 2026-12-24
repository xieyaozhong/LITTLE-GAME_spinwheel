/* Arena stage V7 — the stadium as a solid, lit bowl that matches the 3D tops.
   The bowl is modelled once with the same renderer (honeycombed basin with steel steps, ridge, 24 fitted armour
   panels, toothed rail, braced outer wall with its two exit gaps exactly where the physics opens them, and the
   machine deck around it), with the parts shading each other, rendered tile by tile into one picture and reused every
   frame. On top of it only light moves: the core breathes, the rail lights up behind a riding top, the wall
   lamps run, and every top throws a little of its colour on the floor. Without WebGL the old arena stays. */
(() => {
  const A3 = window.Arena3D, K = window.ArenaForgeKit; if (!A3 || !K || document.documentElement.dataset.arenaModels !== 'v7') return;
  const { Forge, Painter, Mat, TAU, clamp, lerp, smooth, pol, fan, on, star, disc } = K, { sin, cos, abs, min, max, sqrt, hypot, atan2 } = Math, PI = Math.PI;
  const RO = .89, RI = .89 * .72, RR = .89 * .845;                         // outer wall, inner ridge, rail (1 = half the arena square)
  const GAP = Math.asin(.22), reduced = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer:coarse)');
  const BLUE = '#39c6ff', RED = '#ff4a72', GOLD = '#ffc45c', TEAL = '#6ff5cf';

  function build() {
    const F = new Forge(), floor = Mat.brushed('primary', { rough: .40, coat: .42, metal: .30 }), floor2 = Mat.brushed('secondary', { rough: .44, coat: .36, metal: .30 }), rim = Mat.steel('metal', { rough: .16 }), dark = Mat.gunmetal('dark', { rough: .42 }), gold = Mat.steel('accent', { rough: .20 }), slit = Mat.matte('dark', { tint: -.6, decal: 0 }), mid = Mat.steel('b', { rough: .28, tint: .10 });
    const bowl = r => .02 + .16 * Math.pow(r / RI, 2.4);                    // the basin's height
    const prof = []; for (let i = 0; i <= 26; i++) { const r = RI * .965 * (1 - i / 26); prof.push([max(r, .0004), bowl(r), i < 10 ? floor2 : floor]); }
    F.lathe(prof, 180, [0, 0, 0], 60);
    // core: a raised medal with a stepped collar, twelve teeth and six vanes
    F.lathe([[.126, bowl(.126) - .01, dark], [.126, bowl(.126) + .006, dark], [.119, bowl(.12) + .010, slit], [.115, bowl(.115) + .010, rim], [.115, bowl(.115) + .018, rim], [.106, bowl(.1) + .026, rim], [.096, bowl(.1) + .026, rim], [.089, bowl(.1) + .010, slit], [.050, bowl(0) + .012, dark], [0, bowl(0) + .014, dark]], 96);
    F.ring(24, () => F.plate(fan(.1155, .1235, -.055, .055, 2), bowl(.12), bowl(.12) + .015, rim, { bevel: .002 }));
    F.ring(6, () => { F.plate([[.022, 0], [.050, -.017], [.082, -.006], [.070, .012], [.040, .014]], .030, .048, gold, { bevel: .004 }); }); F.lathe([[.018, .03, gold], [.018, .046, gold], [.012, .052, gold], [0, .053, Mat.glow('a', .8)]], 20);
    // steps in the basin: a thin steel strip between two shadow gaps, with a screw every thirty degrees
    for (const r of [.235, .36, .485]) { F.lathe([[r + .011, bowl(r + .011) + .001, slit], [r + .007, bowl(r) + .001, slit], [r + .006, bowl(r) + .008, rim], [r - .006, bowl(r) + .008, rim], [r - .007, bowl(r) + .001, slit], [r - .011, bowl(r - .011) + .001, slit]], 180); F.ring(12, () => F.lathe([[.0085, bowl(r), mid], [.0085, bowl(r) + .012, mid], [.0060, bowl(r) + .015, mid], [.0045, bowl(r) + .011, slit], [0, bowl(r) + .011, slit]], 12, [r, 0, 0]), TAU / 24); }
    // ridge: a heavy rounded lip in twelve segments, with a lit groove on its inner side
    const zr = bowl(RI); F.lathe([[RI + .034, zr - .02, dark], [RI + .032, zr + .014, dark], [RI + .026, zr + .018, slit], [RI + .023, zr + .030, rim], [RI + .010, zr + .054, rim], [RI - .006, zr + .056, rim], [RI - .016, zr + .040, rim], [RI - .020, zr + .034, slit], [RI - .024, zr + .032, slit], [RI - .027, zr + .024, mid], [RI - .034, zr + .004, mid], [RI - .040, zr - .03, dark]], 216, [0, 0, 0], 60);
    F.ring(12, () => { F.plate(fan(RI - .010, RI + .020, -.0055, .0055, 1), zr + .02, zr + .0585, slit, { bevel: .001 }); for (const a of [-.030, .030]) F.rot(a, () => F.dome(RI + .003, 0, zr + .054, .0055, .004, mid, 8, 2)); }, TAU / 24);
    // slope between ridge and wall: 24 armour panels in two rows, each with its own frame and fittings
    const zs = r => zr + .01 + .16 * (r - RI) / (RO - RI);
    F.lathe([[RO + .040, zs(RO), slit], [RI + .030, zs(RI), slit]], 144);
    const panel = (r0, r1, a, m, m2, lift = .013) => { const A = Array.from({ length: 9 }, (_, i) => lerp(-a, a, i / 8)), up = r => zs(r) + lift; F.loft(A, [{ r: r1, z: zs(r1) - .01, m: m2 }, { r: r1, z: up(r1) - .005, m: m2 }, { r: r1 - .006, z: up(r1), m }, { r: lerp(r0, r1, .5), z: up((r0 + r1) / 2), m }, { r: r0 + .006, z: up(r0), m }, { r: r0, z: up(r0) - .005, m: m2 }, { r: r0, z: zs(r0) - .01, m: m2 }], { closed: false, crease: 24 }); };
    const slab = (r0, r1, a0, a1, lift, m, bevel = .003, edge = null) => F.plate(fan(r0, r1, a0, a1, 4), zs(r0), (x, y) => zs(hypot(x, y)) + lift, m, { bevel, edge });
    F.ring(24, (q, i) => {
      const a = TAU / 48 * .945, e = Mat.steel('b', { rough: .26, tint: .26 }), base = Mat.paint('b', { rough: .46, coat: .22, metal: .35, tint: i % 2 ? .02 : -.12 }), base2 = Mat.paint('b', { rough: .46, coat: .22, metal: .35, tint: i % 2 ? -.14 : .0 }), top = Mat.paint('b', { rough: .40, coat: .30, metal: .35, tint: i % 2 ? -.04 : .10 });
      panel(RI + .036, RR - .024, a, base, e); panel(RR + .026, RO - .020, a, base2, e);
      const r0 = RR + .036, r1 = RO - .032;
      if (i % 3 === 0) { for (let k = 0; k < 4; k++) slab(r0 + .008, r1 - .008, -.062 + k * .036, -.044 + k * .036, .0145, slit, .001); slab(r0, r1, .088, .108, .018, gold); }                       // vents
      else if (i % 3 === 1) { slab(r0, r1, -.094, .094, .0195, top, .004, e); slab(r0 + .012, r1 - .012, -.030, .070, .0225, base2, .002); }                                                // a raised hatch
      else { slab(r0, r0 + .026, -.094, .094, .0185, top, .003, e); slab(r1 - .020, r1, -.094, .094, .0185, top, .003, e); slab(r0 + .034, r1 - .028, -.080, -.020, .016, slit, .001); slab(r0 + .034, r1 - .028, .000, .080, .0185, dark, .002); }
      for (const [r, b] of [[RR + .032, -.108], [RR + .032, .108], [RO - .026, -.108], [RO - .026, .108]]) F.lathe([[.0048, zs(r) + .010, rim], [.0048, zs(r) + .017, rim], [.0030, zs(r) + .019, rim], [.0024, zs(r) + .016, slit], [0, zs(r) + .016, slit]], 8, [cos(b) * r, sin(b) * r, 0]);
      slab(RI + .048, RR - .034, -.092, .092, .0165, top, .002); if (i % 2) slab(RI + .054, RR - .040, -.012, .012, .019, Mat.glow('a', .32), .001);
    }, TAU / 48);
    // rail: a gold track with teeth, the tips mesh with it
    F.lathe([[RR + .020, zs(RR) - .01, dark], [RR + .019, zs(RR) + .009, dark], [RR + .0155, zs(RR) + .012, gold], [RR + .014, zs(RR) + .020, gold], [RR + .009, zs(RR) + .023, gold], [RR + .0065, zs(RR) + .004, slit], [RR - .0065, zs(RR) + .004, slit], [RR - .009, zs(RR) + .023, gold], [RR - .014, zs(RR) + .020, gold], [RR - .0155, zs(RR) + .012, gold], [RR - .019, zs(RR) + .009, dark], [RR - .020, zs(RR) - .01, dark]], 216, [0, 0, 0], 40);
    F.ring(96, () => F.plate([[RR - .0065, -.0090], [RR + .0065, -.0062], [RR + .0065, .0062], [RR - .0065, .0090]], zs(RR), zs(RR) + .019, gold, { bevel: .003 }));
    // outer wall: blue on the left, red on the right, low at the two exit gaps
    const wall = (a0, a1, hi, m, trim) => { const n = Math.max(4, Math.round((a1 - a0) / .05)), A = Array.from({ length: n + 1 }, (_, i) => lerp(a0, a1, i / n)), z0 = zs(RO) - .02; F.loft(A, [{ r: RO + .066, z: z0, m }, { r: RO + .064, z: hi - .034, m }, { r: RO + .058, z: hi - .020, m: trim }, { r: RO + .055, z: hi - .004, m: trim }, { r: RO + .050, z: hi, m: trim }, { r: RO + .043, z: hi, m: trim }, { r: RO + .040, z: hi - .006, m: slit }, { r: RO + .016, z: hi - .006, m: slit }, { r: RO + .013, z: hi, m: trim }, { r: RO + .006, z: hi - .004, m: trim }, { r: RO + .001, z: hi - .020, m: trim }, { r: RO + .000, z: hi - .030, m: slit }, { r: RO - .0002, z: hi - .034, m: slit }, { r: RO - .0004, z: z0, m: slit }], { closed: false }); };
    const h = zs(RO) + .10, lowH = zs(RO) + .024, body = Mat.steel('dark', { rough: .3, tint: .14 });
    wall(PI / 2 + .02, PI - GAP, h, body, rim); wall(PI + GAP, PI * 1.5 - .02, h, body, rim); wall(-PI / 2 + .02, -GAP, h, body, rim); wall(GAP, PI / 2 - .02, h, body, rim);
    wall(PI - GAP, PI + GAP, lowH, Mat.gunmetal('dark'), Mat.gunmetal('dark', { tint: .25 })); wall(-GAP, GAP, lowH, Mat.gunmetal('dark'), Mat.gunmetal('dark', { tint: .25 }));
    // ribs that brace the wall from outside, and clamps over its lamp channel
    for (let i = 0; i < 56; i++) { const a = (i + .5) / 56 * TAU; if (abs(sin(a)) < .27) continue; F.rot(a, () => { F.plate(fan(RO + .058, RO + .092, -.016, .016, 1), zs(RO) - .05, (x, y) => h - .012 - (hypot(x, y) - RO - .058) * 2.2, body, { bevel: .004, edge: mid }); if (i % 4 === 1) F.plate(fan(RO + .012, RO + .046, -.010, .010, 1), h - .012, h + .003, mid, { bevel: .003 }); }); }
    for (const a of [PI / 2, -PI / 2]) F.rot(a, () => { F.plate(fan(RO - .008, RO + .072, -.042, .042, 3), zs(RO) - .02, h + .010, gold, { bevel: .008 }); F.plate(fan(RO + .010, RO + .054, -.026, .026, 2), h, h + .018, dark, { bevel: .004 }); F.dome(RO + .032, 0, h + .016, .010, .008, Mat.glow('accent', 1), 14, 4); });
    for (const a of [0, PI]) F.rot(a, () => { for (const k of [-1, 1]) F.rot(k * GAP, () => { F.plate(fan(RO - .012, RO + .080, -.026, .026, 2), zs(RO) - .02, h + .014, gold, { bevel: .008 }); F.plate(fan(RO + .006, RO + .062, -.014, .014, 2), h, h + .022, dark, { bevel: .004 }); F.bolt(RO + .034, 0, h + .020, .008, rim); }); for (let k = -4; k <= 4; k++) F.rot(k * .043, () => F.plate(fan(RO + .012, RO + .050, -.008, .008, 1), lowH - .01, lowH + .006, k % 2 ? gold : slit, { bevel: .002 })); });
    // the machine the bowl sits in: a stepped deck with beams, hatches and corner feet
    const deck = Mat.gunmetal('dark', { rough: .46, tint: .05 }), deck2 = Mat.gunmetal('dark', { rough: .40, tint: .14 });
    F.lathe([[1.62, .02, deck], [1.13, .04, deck], [1.125, .060, deck2], [1.075, .064, deck2], [1.07, .050, slit], [1.055, .050, slit], [1.05, .080, deck2], [.985, .090, deck2], [.98, .070, slit], [RO + .05, .070, slit]], 120);
    F.ring(16, (q, i) => { if (i % 8 !== 0) F.plate(fan(.990, 1.115, -.030, .030, 2), .06, .108, deck2, { bevel: .008, edge: mid }); F.bolt(1.030, 0, .104, .009, mid); }, 0);
    F.ring(4, () => { F.plate([[1.14, -.30], [1.38, -.12], [1.38, .12], [1.14, .30], [1.105, .16], [1.105, -.16]], .03, .095, deck2, { bevel: .014, edge: mid }); F.lathe([[.052, .09, mid], [.052, .108, mid], [.040, .118, mid], [.030, .118, mid], [.026, .104, slit], [0, .104, slit]], 24, [1.235, 0, 0]); F.ring(1, () => { for (const y of [-.15, .15]) F.bolt(1.165, y, .092, .013, mid); }); }, PI / 4);
    const P = new Painter(2048);
    // printed and engraved lines
    P.ring(24, i => { P.line([[i % 2 ? .250 : .140, 0], [RI - .048, 0]], .0020, '#9fd2ff', i % 2 ? .10 : .20); });
    P.ring(12, () => { P.line(g => g.arc(0, 0, .30, -.19, .19), .009, '#6fc4ff', .20); P.glow(g => g.arc(0, 0, .30, -.19, .19), .005, .10); P.line(g => g.arc(0, 0, .425, -.10, .10), .007, '#6fc4ff', .24); P.fill([[.505, 0], [.545, -.016], [.538, 0], [.545, .016]], '#9fd2ff', .42); P.groove([[.505, 0], [.545, -.016], [.538, 0], [.545, .016]], 0, .25); }, TAU / 24);
    P.ring(72, i => P.line([[i % 6 ? .578 : .562, 0], [.592, 0]], .0026, '#bfe2ff', .5)); P.line(disc(.60), .0020, '#bfe2ff', .32);
    // honeycomb pressed into the outer basin: it fades in toward the ridge
    const hx = .0265, hex = r => g => { for (let j = -28; j <= 28; j++) for (let i = -28; i <= 28; i++) { const x = (i + (j & 1) / 2) * hx * 1.732, y = j * hx * 1.5, d = hypot(x, y); if (d < r[0] || d > r[1]) continue; for (let k = 0; k <= 6; k++) { const a = PI / 6 + k * PI / 3, u = x + cos(a) * hx * .92, v = y + sin(a) * hx * .92; k ? g.lineTo(u, v) : g.moveTo(u, v); } } };
    P.groove(hex([.505, .605]), .0024, .13); P.groove(hex([.375, .470]), .0020, .08); P.line(hex([.505, .605]), .0014, '#9fd2ff', .05);
    return { mesh: F.finish(720), painter: P, shade: true };
  }
  const PAL = ['#c9d8ea', '#1c3a63', '#132a4a', '#e8b252', '#0f1726', '#2a5fa8', '#22314c', '#f6f8fb'];
  let picture = null, wanted = 0, work = null;
  function* bake(px) {                                                        // in small steps, so the page stays responsive while it is made
    const made = build(); yield; const model = A3.upload(made), N = 3, T = Math.ceil(px / N / 8) * 8, size = T * N, cv2 = document.createElement('canvas'); cv2.width = cv2.height = size; const g = cv2.getContext('2d');
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const job = { model, size: T, pal: PAL, K: 1, time: 0, angle: () => 0, view: { inc: 0, persp: 0, half: 1 / N, ox: -(-1 + (2 * i + 1) / N), oy: -(-1 + (2 * j + 1) / N) }, fx: {} };
      if (!A3.draw([job])) return null; g.drawImage(A3.canvas, job.tx, job.ty, T, T, i * T, j * T, T, T); yield;
    }
    A3.release(model);
    // printed details, sharp at any size
    g.setTransform(size / 2, 0, 0, size / 2, size / 2, size / 2);
    const lamp = (a0, a1, css) => { g.lineCap = 'butt'; g.strokeStyle = css; g.lineWidth = .016; g.beginPath(); g.arc(0, 0, RO + .028, a0, a1); g.stroke(); };
    lamp(PI / 2 + .05, PI - GAP - .04, BLUE); lamp(PI + GAP + .04, PI * 1.5 - .05, BLUE); lamp(-PI / 2 + .05, -GAP - .04, RED); lamp(GAP + .04, PI / 2 - .05, RED);
    g.globalCompositeOperation = 'screen'; for (const [s, css] of [[-1, '57,198,255'], [1, '255,74,114']]) { const q = g.createRadialGradient(s * .98, 0, .02, s * .98, 0, .95); q.addColorStop(0, `rgba(${css},.20)`); q.addColorStop(1, `rgba(${css},0)`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); }
    g.globalCompositeOperation = 'source-over';
    const vig = g.createRadialGradient(0, 0, RO + .06, 0, 0, 1.36); vig.addColorStop(0, 'rgba(6,10,20,0)'); vig.addColorStop(.3, 'rgba(6,10,20,.42)'); vig.addColorStop(1, 'rgba(6,10,20,.86)'); g.fillStyle = vig; g.fillRect(-1, -1, 2, 2);
    for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * PI / 2); const e = g.createLinearGradient(.90, 0, 1, 0); e.addColorStop(0, 'rgba(6,10,20,0)'); e.addColorStop(1, 'rgba(6,10,20,1)'); g.fillStyle = e; g.fillRect(.90, -1, .1, 2); g.restore(); }       // the edges melt into the page
    for (const s of [0, PI]) { g.save(); g.rotate(s); g.fillStyle = 'rgba(255,196,92,.85)'; for (let k = 0; k < 3; k++) { const x = RO - .066 + k * .026; g.globalAlpha = .35 + k * .3; g.beginPath(); g.moveTo(x, -.045); g.lineTo(x + .020, 0); g.lineTo(x, .045); g.lineTo(x + .008, .045); g.lineTo(x + .028, 0); g.lineTo(x + .008, -.045); g.closePath(); g.fill(); } g.restore(); }
    g.globalAlpha = 1; const text = (s, r, css, k) => { g.fillStyle = css; g.font = `800 ${k}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const step = k * .82; [...s].forEach((ch, i) => { const a = -PI / 2 + (i - (s.length - 1) / 2) * step / r; g.save(); g.translate(cos(a) * r, sin(a) * r); g.rotate(a + PI / 2); g.fillText(ch, 0, 0); g.restore(); }); };
    g.strokeStyle = 'rgba(8,15,29,.82)'; g.lineWidth = .036; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, RI - .052, -PI / 2 - .235, -PI / 2 + .235); g.stroke(); g.strokeStyle = 'rgba(150,205,255,.30)'; g.lineWidth = .0022; for (const q of [-.018, .018]) { g.beginPath(); g.arc(0, 0, RI - .052 + q, -PI / 2 - .235, -PI / 2 + .235); g.stroke(); }
    g.save(); g.scale(.01, .01); text('SPIN ARENA', (RI - .052) * 100, 'rgba(205,232,255,.80)', 2.5); g.fillStyle = 'rgba(111,245,207,.50)'; g.font = '800 1.9px system-ui,sans-serif'; [...'GRAVITY CORE'].forEach((ch, i, l) => { const a = PI / 2 - (i - (l.length - 1) / 2) * 1.56 / 17.2; g.save(); g.translate(cos(a) * 17.2, sin(a) * 17.2); g.rotate(a - PI / 2); g.fillText(ch, 0, 0); g.restore(); }); g.restore();
    return cv2;
  }
  const oldArena = drawArenaBase, idle = (f, ms) => window.requestIdleCallback ? requestIdleCallback(f, { timeout: ms }) : setTimeout(f, 50);
  function step(w) {                                                         // one step; true while there is more to do
    try { const r = w.it.next(); if (!r.done) return true; if (work === w) work = null; if (r.value) { picture = r.value; wanted = w.need; } }
    catch (e) { console.error(e); work = null; if (!picture) picture = false; }
    return false;
  }
  function ensure() {
    const side = min(innerWidth, innerHeight * .85, 860), soon = running ? 0 : side * (window.ArenaPixelRatio ? window.ArenaPixelRatio(side) : min(2, devicePixelRatio || 1));          // the size the arena will have once a battle opens
    const need = clamp(Math.round(Math.max(cv.width, soon, 600) * 1.5 / 24) * 24, 960, coarse.matches ? 1536 : 1872);
    if (picture && wanted >= need * .8) return true; if (picture === false) return false;
    if (!work || work.need !== need) work = { it: bake(need), need, queued: false }; const w = work;
    if (running) { while (step(w)) { } return !!picture; }                     // a battle is on: finish it now
    if (!w.queued && (window.ArenaUpdate || performance.now() > 6000)) { w.queued = true; const go = () => { if (work === w && step(w)) idle(go, 200); }; idle(go, 900); }
    return !!picture;
  }

  /* ---------- moving light ---------- */
  const heat = new Float32Array(96); let lastNow = 0;                       // rail lamps, one per tooth
  const hex = (css, a) => { const h = String(css || '#7df'), n = parseInt(h.length === 4 ? h.slice(1).replace(/./g, q => q + q) : h.slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
  function draw() {
    if (!A3.ok && !picture || !ensure()) { oldArena(); window.ArenaImpact?.floorPass(); return; }
    const cx = W / 2, cy = H / 2, S = W / 2, now = (window.ArenaTime ? window.ArenaTime.now() : performance.now()) / 1000, dt = clamp(now - lastNow, 0, .1); lastNow = now; const t = reduced.matches ? 0 : now;
    ctx.drawImage(picture, 0, 0, W, H); window.ArenaImpact?.floorPass();                    // skid marks, scratches and dents belong to the floor
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    // the core breathes
    const p = .5 + .5 * sin(t * 1.7), core = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * .26); core.addColorStop(0, `rgba(111,245,207,${.16 + p * .10})`); core.addColorStop(.4, `rgba(70,190,255,${.05 + p * .04})`); core.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = core; ctx.beginPath(); ctx.arc(cx, cy, S * .26, 0, TAU); ctx.fill();
    // wall lamps run round the ring
    for (let i = 0; i < 2; i++) { const a = t * .5 + i * PI, q = ((a % TAU) + TAU) % TAU, blue = q > PI / 2 && q < PI * 1.5; if (abs(sin(q)) < .25) continue; ctx.strokeStyle = blue ? 'rgba(140,228,255,.55)' : 'rgba(255,150,175,.55)'; ctx.lineWidth = S * .014; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy, S * (RO + .028), q - .10, q + .10); ctx.stroke(); }
    // every top lights the floor around it
    for (const o of tops) { if (!o || o.out || o.burst || o.phaseInvisible) continue; const r = o.r * 3.1, g = ctx.createRadialGradient(o.x, o.y + o.r * .2, o.r * .7, o.x, o.y + o.r * .2, r), k = .10 + .12 * clamp(abs(o.omega || 0) / 55, 0, 1); g.addColorStop(0, hex(o.c.primary, k)); g.addColorStop(1, hex(o.c.primary, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y + o.r * .2, r, 0, TAU); ctx.fill(); }
    // rail teeth glow where a top has just run
    for (const o of tops) if (o.ctRide > 0 && !o.out && !o.burst) { const i = ((Math.round(atan2(o.y - cy, o.x - cx) / TAU * 96) % 96) + 96) % 96; for (let k = -1; k <= 1; k++) heat[(i + k + 96) % 96] = 1; }
    let hot = false; for (let i = 0; i < 96; i++) { if (heat[i] < .02) continue; hot = true; const a = i / 96 * TAU, r = S * RR; ctx.strokeStyle = `rgba(255,${190 + 50 * heat[i] | 0},${90 + 120 * heat[i] | 0},${heat[i] * .9})`; ctx.lineWidth = S * (.018 + .010 * heat[i]); ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(cx, cy, r, a - TAU / 230, a + TAU / 230); ctx.stroke(); heat[i] *= Math.exp(-dt * 2.6); }
    ctx.restore();
  }
  drawArenaBase = draw;
  window.ArenaStage = { draw, get picture() { return picture; }, prepare() { if (A3.ok) ensure(); } };
  document.documentElement.dataset.arenaStage = 'v7';
})();
