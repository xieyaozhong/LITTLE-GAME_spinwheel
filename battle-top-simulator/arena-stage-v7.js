/* Arena stage V7 — the stadium as a solid, lit bowl that matches the 3D tops.
   The bowl is modelled once with the same renderer (basin, ridge, toothed rail, coloured outer wall with its
   two exit gaps exactly where the physics opens them), rendered tile by tile into one picture and reused every
   frame. On top of it only light moves: the core breathes, the rail lights up behind a riding top, the wall
   lamps run, and every top throws a little of its colour on the floor. Without WebGL the old arena stays. */
(() => {
  const A3 = window.Arena3D, K = window.ArenaForgeKit; if (!A3 || !K || document.documentElement.dataset.arenaModels !== 'v7') return;
  const { Forge, Painter, Mat, TAU, clamp, lerp, smooth, pol, fan, on, star, disc } = K, { sin, cos, abs, min, max, sqrt, hypot, atan2 } = Math, PI = Math.PI;
  const RO = .89, RI = .89 * .72, RR = .89 * .845;                         // outer wall, inner ridge, rail (1 = half the arena square)
  const GAP = Math.asin(.22), reduced = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer:coarse)');
  const BLUE = '#39c6ff', RED = '#ff4a72', GOLD = '#ffc45c', TEAL = '#6ff5cf';

  function build() {
    const F = new Forge(), floor = Mat.plastic('primary', { rough: .46, coat: .30, metal: .15 }), floor2 = Mat.plastic('secondary', { rough: .5, coat: .26, metal: .15 }), rim = Mat.steel('metal', { rough: .18 }), dark = Mat.gunmetal('dark', { rough: .42 }), gold = Mat.steel('accent', { rough: .22 });
    const bowl = r => .02 + .16 * Math.pow(r / RI, 2.4);                    // the basin's height
    const prof = []; for (let i = 0; i <= 22; i++) { const r = RI * .965 * (1 - i / 22); prof.push([max(r, .0004), bowl(r), i < 9 ? floor2 : floor]); }
    F.lathe(prof, 144, [0, 0, 0], 60);
    // core: a raised medal with six vanes
    F.lathe([[.115, bowl(.115) - .01, rim], [.115, bowl(.115) + .012, rim], [.105, bowl(.1) + .020, rim], [.094, bowl(.1) + .020, rim], [.088, bowl(.1) + .008, dark], [0, bowl(0) + .010, dark]], 72);
    F.ring(6, () => F.plate([[.022, 0], [.050, -.017], [.082, -.006], [.070, .012], [.040, .014]], .030, .046, gold, { bevel: .003 }));
    // steps in the basin
    for (const r of [.235, .36, .485]) F.lathe([[r + .005, bowl(r) - .004, rim], [r + .004, bowl(r) + .006, rim], [r - .004, bowl(r) + .006, rim], [r - .005, bowl(r) - .004, rim]], 144);
    // ridge: a rounded lip between the basin and the high slope
    const zr = bowl(RI); F.lathe([[RI + .030, zr - .02, rim], [RI + .022, zr + .030, rim], [RI + .008, zr + .050, rim], [RI - .008, zr + .050, rim], [RI - .020, zr + .030, rim], [RI - .026, zr - .03, rim]], 192, [0, 0, 0], 70);
    // slope between ridge and wall, 24 armour panels
    const zs = r => zr + .01 + .16 * (r - RI) / (RO - RI);
    F.lathe([[RO - .008, zs(RO), dark], [RI + .026, zs(RI), dark]], 144);
    const panel = (r0, r1, a, m, m2) => { const A = Array.from({ length: 9 }, (_, i) => lerp(-a, a, i / 8)), A2 = A.map(v => v * .965), up = r => zs(r) + .013, sh = r => th => 0; F.loft(A, [{ r: r1, z: zs(r1) - .01, m: m2 }, { r: r1, z: up(r1) - .005, m: m2 }, { r: r1 - .006, z: up(r1), m }, { r: lerp(r0, r1, .5), z: up((r0 + r1) / 2), m }, { r: r0 + .006, z: up(r0), m }, { r: r0, z: up(r0) - .005, m: m2 }, { r: r0, z: zs(r0) - .01, m: m2 }], { closed: false, crease: 24 }); };
    F.ring(24, (q, i) => { const a = TAU / 48 * .93, e = Mat.steel('b', { rough: .3, tint: .22 }); panel(RI + .034, RR - .022, a, Mat.paint('b', { rough: .5, coat: .16, metal: .3, tint: i % 2 ? .03 : -.10 }), e); panel(RR + .024, RO - .020, a, Mat.paint('b', { rough: .5, coat: .16, metal: .3, tint: i % 2 ? -.12 : .0 }), e); if (i % 2) { F.bolt((RR + RO) / 2 + .034, 0, zs(RO) - .002, .007, rim); F.bolt(RR + .038, 0, zs(RR) + .020, .007, rim); } }, TAU / 48);
    // rail: a gold track with teeth, the tips mesh with it
    F.lathe([[RR + .016, zs(RR) - .01, gold], [RR + .015, zs(RR) + .012, gold], [RR + .009, zs(RR) + .018, gold], [RR + .006, zs(RR) + .004, dark], [RR - .006, zs(RR) + .004, dark], [RR - .009, zs(RR) + .018, gold], [RR - .015, zs(RR) + .012, gold], [RR - .016, zs(RR) - .01, gold]], 192);
    F.ring(96, () => F.plate([[RR - .0065, -.0085], [RR + .0065, -.0060], [RR + .0065, .0060], [RR - .0065, .0085]], zs(RR), zs(RR) + .015, gold, { bevel: .002 }));
    // outer wall: blue on the left, red on the right, low at the two exit gaps
    const wall = (a0, a1, hi, m, trim) => { const n = Math.max(4, Math.round((a1 - a0) / .05)), A = Array.from({ length: n + 1 }, (_, i) => lerp(a0, a1, i / n)), z0 = zs(RO) - .02; F.loft(A, [{ r: RO + .060, z: z0, m }, { r: RO + .058, z: hi - .012, m: trim }, { r: RO + .048, z: hi, m: trim }, { r: RO + .040, z: hi, m }, { r: RO + .016, z: hi, m: trim }, { r: RO + .008, z: hi - .006, m: trim }, { r: RO - .002, z: hi - .030, m: trim }, { r: RO - .006, z: z0, m }], { closed: false }); };
    const h = zs(RO) + .10, lowH = zs(RO) + .024, P1 = Mat.paint('a', { rough: .24 }), P2 = Mat.paint('white', { rough: .3 });
    wall(PI / 2 + .02, PI - GAP, h, Mat.steel('dark', { rough: .3, tint: .1 }), rim); wall(PI + GAP, PI * 1.5 - .02, h, Mat.steel('dark', { rough: .3, tint: .1 }), rim);
    wall(-PI / 2 + .02, -GAP, h, Mat.steel('dark', { rough: .3, tint: .1 }), rim); wall(GAP, PI / 2 - .02, h, Mat.steel('dark', { rough: .3, tint: .1 }), rim);
    wall(PI - GAP, PI + GAP, lowH, Mat.gunmetal('dark'), Mat.gunmetal('dark', { tint: .25 })); wall(-GAP, GAP, lowH, Mat.gunmetal('dark'), Mat.gunmetal('dark', { tint: .25 }));
    for (const a of [PI / 2, -PI / 2]) F.rot(a, () => F.plate(fan(RO - .006, RO + .066, -.035, .035, 3), zs(RO) - .02, h + .010, gold, { bevel: .006 }));
    for (const a of [0, PI]) F.rot(a, () => { for (const s of [-1, 1]) F.rot(s * GAP, () => F.plate(fan(RO - .008, RO + .068, -.020, .020, 2), zs(RO) - .02, h + .014, gold, { bevel: .006 })); });
    // apron outside the wall
    F.lathe([[1.62, .06, Mat.plastic('dark', { rough: .55, coat: .2 })], [RO + .05, .10, Mat.plastic('dark', { rough: .5, coat: .2 })]], 96);
    const P = new Painter(1024);
    P.ring(24, i => { P.line([[i % 2 ? .245 : .135, 0], [RI - .045, 0]], .0022, '#9fd2ff', i % 2 ? .10 : .20); });
    P.ring(12, () => { P.line(g => g.arc(0, 0, .30, -.19, .19), .010, '#6fc4ff', .16); P.line(g => g.arc(0, 0, .425, -.10, .10), .008, '#6fc4ff', .20); P.fill([[.505, 0], [.545, -.016], [.538, 0], [.545, .016]], '#9fd2ff', .38); }, TAU / 24);
    P.ring(72, i => P.line([[i % 6 ? .578 : .562, 0], [.592, 0]], .0030, '#bfe2ff', .45)); P.line(disc(.60), .0024, '#bfe2ff', .30);
    return { mesh: F.finish(), painter: P };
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
    const vig = g.createRadialGradient(0, 0, RO + .052, 0, 0, 1.0); vig.addColorStop(0, 'rgba(6,10,20,0)'); vig.addColorStop(1, 'rgba(6,10,20,1)'); g.fillStyle = vig; g.fillRect(-1, -1, 2, 2);
    for (const s of [0, PI]) { g.save(); g.rotate(s); g.fillStyle = 'rgba(255,196,92,.85)'; for (let k = 0; k < 3; k++) { const x = RO - .066 + k * .026; g.globalAlpha = .35 + k * .3; g.beginPath(); g.moveTo(x, -.045); g.lineTo(x + .020, 0); g.lineTo(x, .045); g.lineTo(x + .008, .045); g.lineTo(x + .028, 0); g.lineTo(x + .008, -.045); g.closePath(); g.fill(); } g.restore(); }
    g.globalAlpha = 1; const text = (s, r, css, k) => { g.fillStyle = css; g.font = `800 ${k}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const step = k * .82; [...s].forEach((ch, i) => { const a = -PI / 2 + (i - (s.length - 1) / 2) * step / r; g.save(); g.translate(cos(a) * r, sin(a) * r); g.rotate(a + PI / 2); g.fillText(ch, 0, 0); g.restore(); }); };
    g.save(); g.scale(.01, .01); text('SPIN ARENA', (RI - .052) * 100, 'rgba(190,225,255,.42)', 2.6); g.fillStyle = 'rgba(111,245,207,.50)'; g.font = '800 1.9px system-ui,sans-serif'; [...'GRAVITY CORE'].forEach((ch, i, l) => { const a = PI / 2 - (i - (l.length - 1) / 2) * 1.56 / 17.2; g.save(); g.translate(cos(a) * 17.2, sin(a) * 17.2); g.rotate(a - PI / 2); g.fillText(ch, 0, 0); g.restore(); }); g.restore();
    return cv2;
  }
  const oldArena = drawArenaBase, idle = (f, ms) => window.requestIdleCallback ? requestIdleCallback(f, { timeout: ms }) : setTimeout(f, 50);
  function step(w) {                                                         // one step; true while there is more to do
    try { const r = w.it.next(); if (!r.done) return true; if (work === w) work = null; if (r.value) { picture = r.value; wanted = w.need; } }
    catch (e) { console.error(e); work = null; if (!picture) picture = false; }
    return false;
  }
  function ensure() {
    const soon = running ? 0 : min(innerWidth, innerHeight * .85, 860) * min(2, devicePixelRatio || 1);          // the size the arena will have once a battle opens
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
    if (!A3.ok && !picture || !ensure()) return oldArena();
    const cx = W / 2, cy = H / 2, S = W / 2, now = (window.ArenaTime ? window.ArenaTime.now() : performance.now()) / 1000, dt = clamp(now - lastNow, 0, .1); lastNow = now; const t = reduced.matches ? 0 : now;
    ctx.drawImage(picture, 0, 0, W, H);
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
