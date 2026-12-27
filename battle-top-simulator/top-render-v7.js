/* Top render V7 — puts the solid models into the game.
   Each frame every top in the arena is drawn once by the 3D renderer (with its real lean, spin blur, damage,
   heat, frost, charm glow …) and copied into the battle canvas where the old picture used to go. A top that is
   thrown off the floor is drawn at its real height, while its shadow (its own outline) stays down. The panel
   previews turn slowly and can be spun with a finger. Without WebGL the 2D models stay in place.
   Nothing here touches the physics. */
(() => {
  const F = window.ArenaForge, A3 = window.Arena3D, V3 = window.ArenaModels; if (!F || !A3 || !V3) return;
  if (new URLSearchParams(location.search).get('models') === '2d' || !A3.boot()) {
    document.documentElement.dataset.arenaModels = 'v3'; const css = document.createElement('style'); css.textContent = '.model-preview.forged-preview canvas{position:absolute;inset:0;width:100%!important;height:100%!important;object-fit:contain}'; document.head.appendChild(css); return;      // the flat pictures, whole on wide screens too
  }
  const { clamp, lerp, smooth, TAU } = A3, { sin, cos, abs, min, max, hypot, atan2, exp } = Math, u = v => clamp(+v || 0, 0, 1);
  const hex = (css, a) => { const h = String(css || '#7df'), n = parseInt(h.length === 4 ? h.slice(1).replace(/./g, q => q + q) : h.slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
  const INC = .38, coarse = matchMedia('(pointer:coarse)').matches;
  const Q = { maxK: coarse ? 5 : 7, ss: 1.2, level: 0 };                   // quality: spin-blur samples, supersampling
  const teamOf = t => t?.teamIndex ?? (t?.index ? 1 : 0);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- what a top looks like right now ---------- */
  const views = new WeakMap(), titan = () => window.ArenaTitan;             // the giant of titan-v11.js brings its own pose, height and shadow
  const danger = t => window.ArenaDanger?.view?.(t) || null;                // danger-fx-v12.js: how a top that is about to lose reels, works loose or hangs on the wall
  function viewOf(t) {
    let v = views.get(t); if (v) return v;
    v = { t, state: Object.create(t), last: +t.angle || 0, at: -1, span: 0, ice: 0, holo: 0, heat: 0, rim: 0, rimCss: '#ffffff', glow: 1, eye: 0, lean: 0, clear: window.ArenaContact ? window.ArenaContact.clearanceOf(t.c || {}) : .33, yy: 0, hand: 0 };
    views.set(t, v); return v;
  }
  function nearestFoe(t) { let b = null, bd = 1e9; for (const o of tops) { if (o === t || o.out || o.burst || teamOf(o) === teamOf(t)) continue; const d = hypot(o.x - t.x, o.y - t.y); if (d < bd) { bd = d; b = o; } } return b; }
  // physical tilt → visible lean: at the scrape angle the low edge really touches the floor, and it cannot go through it
  const leanOf = (tilt, clear) => { const q = max(0, tilt) / clear; return .41 * (q < 1 ? q : 1 + .10 * (1 - exp(-(q - 1) * 2))); };
  function advance(t, v, now) {
    if (v.at === now) return; const dt = v.at < 0 ? .016 : clamp((now - v.at) / 1000, 0, .1); v.at = now;
    const a = +t.angle || 0; let d = a - v.last; v.last = a; if (abs(d) > 4) d = 0; v.span = t.timeFrozenBy ? 0 : d * .36;
    const go = (k, to, up, down = up) => { v[k] += (to - v[k]) * (1 - exp(-dt * (to > v[k] ? up : down))); };
    go('ice', t.timeFrozenBy ? 1 : 0, 26, 9); go('holo', t.phaseInvisible ? 1 : 0, 12, 7);
    const rage = t.c?.rageEngine ? u((t.rageStageSeen || 0) / 3 * .8 + (t.rageSkillState === 'smashCharge' ? .35 : t.rageSkillState === 'smashRush' ? .5 : 0)) : 0; go('heat', rage, 8, 2.5);
    let css = t.team || '#ffffff', r = .09;                                          // a breath of team colour on the edges
    if (t.charmedBy) { css = '#ff5fc4'; r = .95; } else if (t.timeFrozenBy) { css = '#8fe4ff'; r = .8; } else if (rage > .4) { css = '#ff4a2a'; r = .25 + rage * .5; }
    else if (t.swordState && t.swordState !== 'idle') { css = t.c.primary; r = .6; } else if (t.morphTransformPulse > .05) { css = t.c.primary; r = .3 + .7 * u(t.morphTransformPulse); }
    else if (t.c?.taijiV2 && t.taijiMode === 'yang') { css = '#ffe08a'; r = .22 + .5 * u(t.taijiFx); } else if (t.c?.taijiV2) { css = '#65e6c2'; r = .12 + .5 * u(t.taijiFx); }
    else if (t.skyJumpHeight > .05) { css = t.c.primary; r = .5; } else if (t.twinInheritancePulse > .05) { css = t.c.accent; r = u(t.twinInheritancePulse); }
    else if (t.chronoState && t.chronoState !== 'idle') { css = t.c.primary; r = .7; } else if (t.colossusSkillState && t.colossusSkillState !== 'idle') { css = t.c.primary; r = .5; } else if (t.relayBondSkillPulse > .05) { css = t.relayBondColor || t.c.primary; r = u(t.relayBondSkillPulse) * .8; }
    if (r < .1 && window.ArenaTraitLook) { const q = window.ArenaTraitLook(t); if (q) { css = q[0]; r = q[1]; } }
    if (r < .1 && window.ArenaOwn?.is(t)) r = .34;                                    // one's own top in a match: its edges shine a little more
    v.rimCss = css; go('rim', r, 16, 6);
    go('glow', 1 + .9 * u(t.skillClashPulse) + (r > .4 ? .5 : 0), 14, 5);
    const foe = t.c?.adaptiveMorph || t.c?.phaseCloak ? (t.morphObservedTarget && !t.morphObservedTarget.out ? t.morphObservedTarget : nearestFoe(t)) : null;
    if (foe) { let e = atan2(foe.y - t.y, foe.x - t.x) - v.eye; e = atan2(sin(e), cos(e)); v.eye += e * (1 - exp(-dt * 7)); }
    v.yy += dt * (t.c?.taijiV2 ? (t.taijiMode === 'yang' ? 3.4 : -1.2) : 1); if (t.chronoState !== 'stop') v.hand += dt;
    v.state.eyeAngle = foe ? v.eye : undefined; v.state.taijiAngle = v.yy; v.state.handTime = v.hand;
    titan()?.look?.(t, v, dt);
    const over = (t.energy || 0) <= 0 ? .06 : 0, D = v.danger = danger(t), lean = D && D.tip > 0 ? D.tip : (leanOf(+t.tilt || 0, v.clear) + over) * (D ? D.lean : 1); v.lean += (lean - v.lean) * (1 - exp(-dt * 30));
  }
  function fxOf(t, v) {
    const D = v.danger; return {
      flash: ((window.ArenaImpact ? window.ArenaImpact.heat(t) * .60 : u(t.ixHitFlash) * .34) + u(t.skillClashPulse) * .10) * (t.c?.juggernautEngine ? .30 : 1), crack: u(((t.burstMeter || 0) - 38) / 62), heat: D ? max(v.heat, D.heat) : v.heat, ice: v.ice, glow: v.glow * (D ? D.flick : 1),
      rim: v.rimCss, rimA: v.rim, holo: v.holo, alpha: 1, seed: (t.index || 0) + 1, tint: D && D.dim > .01 ? '#070b16' : null, tintA: D ? D.dim : 0
    };
  }

  /* ---------- height and shadow ---------- */
  const RISE = .60, SH = 1.42, LX = .60, LY = .72, shades = new Map();              // how far up the screen a unit of height is; where the lamp throws shadows
  const sunk = t => clamp(+t.mvSink || 0, 0, 1), heightOf = t => max(0, +t.wtH || 0) + (t.c?.juggernautEngine ? max(0, +t.colossusJumpHeight || 0) * (t.r || 40) * 1.2 : 0), bigger = H => 1 + min(.6, H / 270);
  // a giant comes down out of the camera: the higher it is, the more of the picture it fills
  const scaleAt = (t, H) => t.c?.juggernautEngine ? 1 + min(2.4, H / 250) : bigger(H), riseAt = (t, H) => t.c?.juggernautEngine ? min(H, 140) * RISE + max(0, H - 140) * .16 : H * RISE;
  // the outline of a top as a soft shadow: `still` keeps the blades, `spun` is what is left of them at full speed
  function shadeOf(t) {
    const m = F.modelFor(t, false); if (!m) return null; const key = m.key + (t.morphMode || '') + (t.c.spin === 'L' ? 'L' : ''); let s = shades.get(key); if (s) return s;
    const q = F.tile({ c: t.c, angle: 0, precession: 0, morphMode: t.morphMode }, { size: 160, inc: 0, half: SH, oy: 0, persp: 0, time: 0, chip: 0, fine: false, only: m.design.upper ? 'lower' : null }, base()); if (!q) return null;
    const N = 96, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return [c, c.getContext('2d')]; }, [hard, hg] = mk(), [still, g] = mk(), [spun, z] = mk(); let i = 0;
    hg.drawImage(q.canvas, q.sx, q.sy, q.s, q.s, 0, 0, N, N); hg.globalCompositeOperation = 'source-in'; hg.fillStyle = '#01030a'; hg.fillRect(0, 0, N, N);
    for (const [r, n] of [[0, 1], [2, 6], [4.4, 10]]) for (let k = 0; k < n; k++) { g.globalAlpha = 1 / ++i; g.drawImage(hard, cos(k / n * TAU) * r, sin(k / n * TAU) * r); }
    z.translate(N / 2, N / 2); for (let k = 0; k < 36; k++) { z.globalAlpha = 1 / (k + 1); z.drawImage(still, -N / 2, -N / 2); z.rotate(TAU / 36); }
    s = { still, spun }; shades.set(key, s); if (shades.size > 24) shades.delete(shades.keys().next().value); return s;
  }
  function castShadow(g, t, x, y, r, H, lean, a) {
    // the tip's own contact shadow. MUST be the first fill (jumping tops skip exactly this one)
    const near = a * clamp(1 - H / 16, 0, 1), c = g.createRadialGradient(x + r * .05, y + r * .08, 0, x + r * .05, y + r * .08, r * .62); c.addColorStop(0, `rgba(1,3,9,${.72 * near})`); c.addColorStop(.5, `rgba(1,3,9,${.40 * near})`); c.addColorStop(1, 'rgba(1,3,9,0)');
    g.fillStyle = c; g.beginPath(); g.arc(x + r * .05, y + r * .08, r * .62, 0, TAU); g.fill();
    if (t.skyJumpHeight > .02 || t.colossusJumpHeight > .02) return; const s = shadeOf(t); if (!s) return;
    const z = r * .36 + H, p = +t.precession || 0, sx = x + z * LX - cos(p) * lean * r * .1, sy = y + z * LY - sin(p) * lean * r * .1, R = SH * r * (1 + H / 240), k = a * .74 / (1 + H / 75), f = smooth((abs(t.omega || 0) - 4) / 18), o = g.globalAlpha;
    g.save(); g.translate(sx, sy); if (f < .98) { g.save(); g.rotate(+t.angle || 0); g.globalAlpha = o * k * (1 - f); g.drawImage(s.still, -R, -R, R * 2, R * 2); g.restore(); } if (f > .02) { g.globalAlpha = o * k * f; g.drawImage(s.spun, -R, -R, R * 2, R * 2); } g.restore();
  }

  /* ---------- one batch per frame ---------- */
  const guests = () => window.ArenaGuests || [], onStage = t => tops.includes(t) || guests().includes(t);      // a partner that jumps in for a joint move (bonds-v14.js) is drawn like any other top
  let frame = 0, batchFrame = -1, batchGen = -1, inScene = false, failed = false; const batch = new Map(), tall = new Map(), base = () => inScene && batchFrame === frame ? A3.state.used : 0;   // where free room starts in the tile picture
  const scaleOf = g => { const m = g.getTransform ? g.getTransform() : { a: 1, b: 0 }; return hypot(m.a, m.b); };
  const sizeFor = (r, half, px) => { const s = Math.ceil(r * 2 * half * px * Q.ss / 8) * 8; return clamp(s, 48, 768); };
  function prepare(px, extra) {                                                // extra: the props of this frame, drawn in the same go
    batch.clear(); tall.clear(); batchFrame = frame; const now = (window.ArenaTime ? window.ArenaTime.now() : performance.now()), jobs = [];
    for (const t of guests().length ? [...tops, ...guests()] : tops) {
      if (!t || !t.c || t.out || t.burst) continue; const v = viewOf(t); advance(t, v, now); if (v.holo > .98) continue;
      const m = F.modelFor(t, false); if (!m) continue; shadeOf(t); const up = (1 + .16 * u(t.skyJumpHeight || 0)) * scaleAt(t, heightOf(t)), o = { size: sizeFor((+t.r || 16) * up, m.half, px), inc: INC, fine: false, span: v.span, maxK: v.danger?.apart ? min(3, Q.maxK) : Q.maxK, lean: v.lean, fx: fxOf(t, v), state: v.state }, two = m.design.upper;
      const j = F.jobOf(t, two ? { ...o, only: 'lower', half: SH, size: clamp(Math.ceil(o.size * SH / m.half / 8) * 8, 48, 768) } : o); if (two && j) { const h2 = m.half * 1.2, k = F.jobOf(t, { ...o, only: 'upper', K: 1, half: h2, size: clamp(Math.ceil(o.size * 1.2 / 8) * 8, 48, 768) }); if (k) { jobs.push(k); tall.set(t, k); } }
      if (j && v.danger) { const D = v.danger; if (D.apart) j.apart = D.apart; j.prec += D.prec; if (!(D.tip > 0) && !two) j.lift = .92 * max(0, sin(v.lean) - .407); }      // leaning further than its edge allows, it rolls on that edge and the tip leaves the floor
      if (j) { const sink = sunk(t); if (sink > 0) { j.lift = -sink * 1.24; j.floor = .02; } jobs.push(j); batch.set(t, j); }
    }
    const own = jobs.length; if (extra) jobs.push(...extra); let all = jobs.length > 0 && A3.draw(jobs); failed = own > 0 && !all;
    if (failed && jobs.length > own) { jobs.length = own; failed = !A3.draw(jobs); }                      // too much at once: the tops come first
    if (failed || !jobs.length) { A3.state.used = 0; batch.clear(); tall.clear(); } batchGen = A3.state.gen; return all;
  }
  /* the upper half of a giant: called once all the tops are drawn */
  function drawTall(g) {
    if (batchFrame !== frame || !tall.size) return; for (const [t, j] of tall) { if (!onStage(t)) continue; const H = heightOf(t), o = window.ArenaImpact?.offset?.(t) || [0, 0], a = titan()?.seen?.(t, H) ?? 1, low = H > 16 && batch.get(t); if (a <= .01) continue; g.save(); g.globalAlpha *= a; if (low) place(g, low, t.x + o[0], t.y + o[1] - riseAt(t, H), (+t.r || 16) * scaleAt(t, H)); place(g, j, t.x + o[0], t.y + o[1] - riseAt(t, H), (+t.r || 16) * scaleAt(t, H)); g.restore(); }
  }
  function place(g, j, x, y, r) { const h = j.view.half * r; g.drawImage(A3.canvas, j.tx, j.ty, j.size, j.size, x - h, y - h, h * 2, h * 2); }

  /* the flat models know nothing of heights: here they are lifted, too. A giant in the air is left to titan-fx-v11.js, which draws it over everything else */
  function flat(g, t, opts, gone) {
    const live = !opts.preview && onStage(t), H = live ? heightOf(t) : 0; if (H < .8 && !gone) return V3.render(g, t, opts);
    const r = max(4, +t.r || 16), k = scaleAt(t, H); if (H >= .8 && !titan()?.shade?.(g, t, H)) { g.fillStyle = `rgba(1,3,9,${.5 / (1 + H / 60)})`; g.beginPath(); g.ellipse(t.x + H * LX, t.y + H * LY, r * k, r * k * .94, 0, 0, TAU); g.fill(); }
    if (H > 16 && t.c.juggernautEngine) return; g.save(); g.globalAlpha *= 1 - gone; g.translate(t.x, t.y - riseAt(t, H)); g.scale(k, k); g.translate(-t.x, -t.y); try { return V3.render(g, t, opts); } finally { g.restore(); }
  }

  function render(g, t, opts = {}) {
    if (!t || !t.c || t.out || t.burst) return;
    if (opts.preview && A3.state.off) { A3.state.off = false; try { return render(g, t, opts); } finally { A3.state.off = true; } }     // stills are cheap on any phone
    const gone = sunk(t); if (gone > .97) return;
    if (!A3.ok) return flat(g, t, opts, gone);
    const r = max(4, +t.r || 16), tx = +t.x || 0, ty = +t.y || 0, live = !opts.preview && onStage(t), px = opts.px3d || scaleOf(g);
    const H = live ? heightOf(t) : 0, seen = live ? titan()?.seen?.(t, H) ?? clamp((t.bbAge ?? time ?? 1) / .05, 0, 1) : 1;               // launched from above: it falls into the picture
    let j;
    if (live) { if (batchFrame !== frame || batchGen !== A3.state.gen) prepare(px); if (failed) return V3.render(g, t, opts); j = batch.get(t); }
    else {
      const m = F.modelFor(t); if (!m) return V3.render(g, t, opts); const half = opts.half || m.half; shadeOf(t);       // its shadow is made in the same corner of the tile picture, so that has to come first
      j = F.jobOf(t, { size: sizeFor(r, half, px), inc: opts.inc ?? (opts.preview ? .62 : INC), half, span: opts.span || 0, K: opts.K, maxK: Q.maxK, lean: opts.lean ?? leanOf(+t.tilt || 0, .33), fx: opts.fx || {}, time: opts.time, chip: opts.chip, state: opts.preview && m.design.upper ? { c: t.c } : undefined });          // in a portrait the giant looks at you
      if (!j || !A3.draw([j], base())) return V3.render(g, t, opts);
    }
    const lean = live ? viewOf(t).lean : 0, under = live ? gone : 0;
    g.save();
    try {
      if (!(live && titan()?.shade?.(g, t, H))) castShadow(g, t, tx, ty, r, H, lean, seen * (1 - under));
      if (t.team && live && H < 40 && !under) { g.strokeStyle = hex(t.team, .34 * (1 - H / 40)); g.lineWidth = r * .05; g.beginPath(); g.ellipse(tx, ty + r * .17, r * 1.13, r * 1.07, 0, .35, Math.PI - .35); g.stroke(); }
      if (live && viewOf(t).danger?.apart) { const R = r * scaleAt(t, H), l = viewOf(t).lean, p = j?.prec || 0, up = j?.lift || 0; window.ArenaDanger.core(g, t, tx + cos(p) * sin(l) * .45 * R, ty - riseAt(t, H) + (sin(p) * sin(l) * .42 + (.42 - cos(l) * .45 - up) * sin(INC)) * R, R); }      // the light inside shows through the gaps
      if (j && !(H > 16 && live && tall.has(t))) { g.globalAlpha *= seen; place(g, j, tx, ty - (live ? riseAt(t, H) : 0), r * (live ? scaleAt(t, H) : 1)); }
    } finally { g.restore(); }
  }

  /* a still picture of the body, for burst pieces and after-images */
  const stills = new Map();
  function spriteOf(t, px = 2) {
    if (!A3.ok) return V3.spriteOf(t, px);
    const c = t.c || {}, R = Math.round(max(4, +t.r || 16)), key = [F.designOf(t), c.primary, c.secondary, c.spin, c.pt || '', R, px].join('|'); let s = stills.get(key); if (s) return s;
    const size = Math.ceil(R * 2.5 * px), m = F.modelFor(t, false); if (!m) return V3.spriteOf(t, px);
    const q = F.tile({ c, angle: 0, precession: 0, morphMode: t.morphMode }, { size: min(768, size), inc: .20, half: 1.25, oy: .08, time: 0, chip: 0, fine: false }, base()); if (!q) return V3.spriteOf(t, px);
    const body = document.createElement('canvas'); body.width = body.height = size; body.getContext('2d').drawImage(q.canvas, q.sx, q.sy, q.s, q.s, 0, 0, size, size);
    const side = document.createElement('canvas'); side.width = side.height = size; const g = side.getContext('2d'); g.drawImage(body, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(6,9,16,.9)'; g.fillRect(0, 0, size, size);
    s = { body, side, size, R, px }; stills.set(key, s); if (stills.size > 40) stills.delete(stills.keys().next().value); return s;
  }
  window.ArenaModels = Object.freeze({ render, flat: V3.render, drawTall, riseAt, scaleAt, spriteOf, shadeOf, heightOf, RISE, profiles: V3.profiles, version: 'v7', viewOf, leanOf, quality: Q, prepareNow(px, extra) { return A3.ok && (batchFrame !== frame || batchGen !== A3.state.gen) ? prepare(px, extra) : false; } });
  VisualTop.prototype.drawModel = function () { render(ctx, this); };
  const prevScene = drawScene; drawScene = function () { frame++; inScene = true; A3.state.used = 0; try { govern(); prevScene(); } finally { inScene = false; } };

  /* ---------- picking stage: turntables ---------- */
  const tables = { p1: { a: -.5, v: .55, inc: .86, drag: null }, p2: { a: .4, v: -.55, inc: .86, drag: null } };
  function drawTable(id, dt) { const off = A3.state.off; A3.state.off = false; try { return table(id, dt); } finally { A3.state.off = off; } }   // two still models are cheap even where battles use the 2D ones
  function table(id, dt) {
    const host = document.querySelector('#' + id + ' .model-preview'), cv = host?.querySelector('canvas'), c = cfg[id]; if (!cv || !c) return false;
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return false;
    const b = tables[id], dpr2 = min(2.5, devicePixelRatio || 1), W2 = Math.round(w * dpr2), H2 = Math.round(h * dpr2); if (cv.width !== W2 || cv.height !== H2) { cv.width = W2; cv.height = H2; }
    if (!b.drag) { const rest = (c.spin === 'L' ? -1 : 1) * .55; b.v += (rest - b.v) * (1 - exp(-dt * 1.6)); b.a += b.v * dt; b.inc += (.86 - b.inc) * (1 - exp(-dt * 1.2)); }
    const g = cv.getContext('2d'); g.setTransform(dpr2, 0, 0, dpr2, 0, 0); g.clearRect(0, 0, w, h); let r = min(h * .465, w * .36), y = h * .445; const x = w / 2;
    const glow = g.createRadialGradient(x, y + r * .5, r * .2, x, y + r * .5, r * 2.3); glow.addColorStop(0, hex(c.primary, .30)); glow.addColorStop(1, hex(c.primary, 0)); g.fillStyle = glow; g.fillRect(0, 0, w, h);
    const m = F.modelFor({ c }); if (!m) return false; const half = max(1.36, m.half), sd = sin(b.inc); if (half > 1.6) { r *= 1.5 / half; y += r * .16; }
    const sh = shadeOf({ c }); if (sh) { const R = SH * r * 1.04; g.save(); g.translate(x + r * .13, y + r * .44 * sd * 1.3 + r * .05); g.scale(1, cos(b.inc)); g.rotate(b.a); g.globalAlpha = .74; g.drawImage(sh.still, -R, -R, R * 2, R * 2); g.restore(); }
    g.strokeStyle = hex(c.primary, .5); g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y + r * .44 * sd * 1.3, r * 1.14, r * 1.14 * cos(b.inc), 0, 0, TAU); g.stroke();
    const now = performance.now() / 1000, j = F.jobOf({ c, angle: b.a, precession: 0 }, { size: clamp(Math.ceil(r * 2 * half * dpr2 * (dpr2 < 1.5 ? 2 : dpr2 < 2.2 ? 1.4 : 1) / 8) * 8, 64, coarse ? 680 : 768), inc: b.inc, half, span: b.v * dt * .5, maxK: 4, time: now, chip: b.a, fx: {} });
    if (!j || !A3.draw([j], base())) return false; const q = half * r; g.imageSmoothingQuality = 'high'; g.drawImage(A3.canvas, j.tx, j.ty, j.size, j.size, x - q, y - q, q * 2, q * 2);
    return true;
  }
  const onScreen = el => { if (!el) return false; const b = el.getBoundingClientRect(); return b.height > 0 && b.bottom > 0 && b.top < innerHeight; };
  /* The page comes first: no model is built before every script has run, so the buttons are in their final place
     and answer taps right away. Until the first model is ready the preview stays empty and then fades in. */
  const parsed = () => !!window.ArenaUpdate || performance.now() > 6000 && document.readyState === 'complete', root = document.documentElement; root.classList.add('forging'); const forged = () => root.classList.remove('forging'); setTimeout(forged, 6000);
  let lastTable = 0, cost = 0, drawn = 0, since = 0;                                 // where a preview frame is expensive the models stand still until you turn them
  function turn(ts) {
    requestAnimationFrame(turn);
    if (!parsed()) return; if (!since) since = ts; if (ts - since < 60) return;                        // let the finished page paint first
    if (running || document.hidden || ts - lastTable < (coarse ? 32 : 15)) return; const dt = clamp((ts - lastTable) / 1000, 0, .05); lastTable = ts;
    for (const id of ['p1', 'p2']) {
      const host = document.querySelector('#' + id + ' .model-preview'), b = tables[id]; if (!onScreen(host)) continue;
      if ((reduced.matches || cost > 9) && !b.drag && b.still === host.clientWidth) continue;
      const t0 = performance.now(); try { if (drawTable(id, reduced.matches && !b.drag ? 0 : dt)) { b.still = host.clientWidth; forged(); } } catch (e) { console.error(e); }
      if (++drawn > 8) cost += (min(80, performance.now() - t0) - cost) * .08;
    }
  }
  requestAnimationFrame(turn);
  const prevPanel = renderPanel; renderPanel = function (id) { prevPanel(id); tables[id].still = 0; if (drawn) try { drawTable(id, 0); } catch (_) { } };
  for (const id of ['p1', 'p2']) document.querySelector('#' + id)?.addEventListener('input', () => setTimeout(() => { tables[id].still = 0; }, 0));
  // drag to spin the model (sideways; vertical drags still scroll the page on a phone)
  document.addEventListener('pointerdown', e => { const host = e.target.closest?.('.model-preview'), id = host?.closest('#p1,#p2')?.id; if (!id) return; const b = tables[id]; b.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; b.v = 0; try { host.setPointerCapture(e.pointerId); } catch (_) { } });
  document.addEventListener('pointermove', e => { for (const b of Object.values(tables)) { const d = b?.drag; if (!d || d.id !== e.pointerId) continue; const dx = e.clientX - d.x, dy = e.clientY - d.y, now = performance.now(), dt = max(1, now - d.t) / 1000; b.a += dx * .014; b.v = clamp(lerp(b.v, dx * .014 / dt, .4), -26, 26); if (e.pointerType === 'mouse') b.inc = clamp(b.inc - dy * .006, .15, 1.35); d.x = e.clientX; d.y = e.clientY; d.t = now; } });
  for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, e => { for (const b of Object.values(tables)) if (b?.drag && b.drag.id === e.pointerId) b.drag = null; });
  const css = document.createElement('style'); css.textContent = '.model-preview.forged-preview{height:188px;cursor:grab;touch-action:pan-y}.model-preview.forged-preview:active{cursor:grabbing}.forged-preview canvas{object-fit:fill;transition:opacity .22s}.forging .forged-preview canvas{opacity:0}@media(max-width:700px){.model-preview.forged-preview{height:196px}}'; document.head.appendChild(css);

  /* ---------- keep it smooth ----------
     Slow frames? Lighter pictures are tried one after the other, about a second each: fewer blur samples, then a
     coarser picture (a tablet's big screen has four times the points of a phone's), and last the flat models.
     The first one that runs smoothly stays. If none does, the quickest stays, provided it really is quicker (a phone
     in power saving runs at 30 frames whatever we draw: that one goes back to full quality). Decided once, and
     remembered for three days, so a slow tablet starts its next battle right away with the picture it can manage. */
  const KEY = 'spinarena.gfx', LONG = 'spinarena.smooth', STEPS = [{ l: 0, px: 9 }, { l: 2, px: 9 }, { l: 2, px: 1.5 }, { l: 2, px: 1.15 }, { l: 2, px: .85 }, { l: 2, px: .85, flat: 1 }];
  const G = { n: 0, sum: 0, bad: 0, k: 0, skip: 0, ms: [], done: false }; let lastTs = 0, cap = 9;
  function level(l) { Q.level = l; Q.maxK = [coarse ? 5 : 7, 4, 3][l]; Q.ss = [1.2, 1.05, .85][l]; }
  function use(k) { const s = STEPS[k], old = cap; G.k = k; level(s.l); A3.state.off = !!s.flat; cap = s.px; G.n = G.sum = 0; G.skip = 420; if (old !== cap) window.ArenaOnline?.applyLogicalSize?.(); }
  function settle(k) { use(k); G.done = true; const v = k === 1 ? '2' : k ? 's' + k : '0'; try { sessionStorage.setItem(KEY, v); if (k > 1) localStorage.setItem(LONG, JSON.stringify({ k: min(k, 4), again: k > 4, at: Date.now() })); else localStorage.removeItem(LONG); } catch (_) { } }
  try {
    const v = sessionStorage.getItem(KEY), m = JSON.parse(localStorage.getItem(LONG) || 'null');
    if (v) { G.done = true; if (v === 'off') A3.state.off = true; else if (v[0] === 's') use(+v[1] || 0); else level(+v || 0); }
    else if (m && STEPS[m.k] && Date.now() - m.at < 3 * 864e5) { use(m.k); G.done = !m.again; }                        // the flat models have to prove again that they are needed
  } catch (_) { }
  /* The battle picture is drawn finer than the screen strictly needs (or, on the sharpest phones, closer to what
     it can show). That has to prove itself: if the middle frame of the first forty takes longer than a smooth
     sixtieth of a second allows, the picture goes back to the ordinary size for the rest of the visit. */
  const PX = 'spinarena.px', gaps = []; let sharp = (navigator.deviceMemory || 8) >= 8, proven = 0; try { if (sessionStorage.getItem(PX) === '0') sharp = false; } catch (_) { }
  window.ArenaPixelRatio = css => { const d = devicePixelRatio || 1, plain = min(d, 2, cap); return !sharp || A3.state.off || Q.level || cap < 9 ? plain : max(plain, min(d < 1.5 ? d * 1.6 : d < 2 ? 2 : min(d, 2.6), 1280 / max(240, css || 600))); };
  function prove(d) {
    gaps.push(d); if (gaps.length < 40 && !(gaps.length > 11 && gaps.every(g => g > 24))) return; const mid = gaps.sort((a, b) => a - b)[gaps.length >> 1]; gaps.length = 0; if (mid <= 19) { proven++; return; }
    sharp = false; try { sessionStorage.setItem(PX, '0'); } catch (_) { } window.ArenaOnline?.applyLogicalSize?.();
  }
  // the next step that really changes something on this screen
  const nextStep = k => { const d = min(devicePixelRatio || 1, 2); for (let q = k + 1; q < STEPS.length; q++) { const a = STEPS[k], b = STEPS[q]; if (a.l !== b.l || a.flat !== b.flat || min(d, b.px) < min(d, a.px) * .9) return q; } return -1; };
  function govern() {
    const now = performance.now(), d = now - lastTs; lastTs = now; if (!running || paused || document.hidden || d > 1500 || d <= 0) return;
    if (sharp && proven < 6 && !A3.state.off) return prove(d); if (G.done) return; if (G.skip > 0) { G.skip -= d; return; }
    G.sum += d; if (++G.n < 45 && (G.sum < 1000 || G.n < 5)) return; const avg = G.sum / G.n; G.n = G.sum = 0;
    if (!G.k) { if (avg <= 25) { G.bad = 0; return; } if (++G.bad < 2) return; } G.ms[G.k] = avg; if (G.k && avg <= 23) return settle(G.k);
    const q = nextStep(G.k); if (q > 0) return use(q);
    const best = min(...G.ms.filter(v => v)); if (best > G.ms[0] * .85) return settle(0);                  // nothing helps: the phone itself holds the pace
    const flat = STEPS.length - 1, solid = min(...G.ms.slice(0, flat).filter(v => v)), good = G.ms.findIndex((v, i) => v && (i < flat ? v <= best * 1.12 : v < solid * .75));   // flat models only if they are far quicker
    settle(good >= 0 ? good : G.ms.indexOf(solid));
  }
  window.ArenaSmooth = { G, STEPS, use, settle, get cap() { return cap; } };
  document.documentElement.dataset.arenaModels = 'v7';
})();
