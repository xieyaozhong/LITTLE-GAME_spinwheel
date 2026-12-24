/* Top render V7 — puts the solid models into the game.
   Each frame every top in the arena is drawn once by the 3D renderer (with its real lean, spin blur, damage,
   heat, frost, charm glow …) and copied into the battle canvas where the old picture used to go. The panel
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
  const views = new WeakMap();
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
    v.rimCss = css; go('rim', r, 16, 6);
    go('glow', 1 + .9 * u(t.skillClashPulse) + (r > .4 ? .5 : 0), 14, 5);
    const foe = t.c?.adaptiveMorph || t.c?.phaseCloak ? (t.morphObservedTarget && !t.morphObservedTarget.out ? t.morphObservedTarget : nearestFoe(t)) : null;
    if (foe) { let e = atan2(foe.y - t.y, foe.x - t.x) - v.eye; e = atan2(sin(e), cos(e)); v.eye += e * (1 - exp(-dt * 7)); }
    v.yy += dt * (t.c?.taijiV2 ? (t.taijiMode === 'yang' ? 3.4 : -1.2) : 1); if (t.chronoState !== 'stop') v.hand += dt;
    v.state.eyeAngle = foe ? v.eye : undefined; v.state.taijiAngle = v.yy; v.state.handTime = v.hand;
    const over = (t.energy || 0) <= 0 ? .06 : 0; v.lean += (leanOf(+t.tilt || 0, v.clear) + over - v.lean) * (1 - exp(-dt * 30));
  }
  function fxOf(t, v) {
    return {
      flash: u(t.ixHitFlash) * .34 + u(t.skillClashPulse) * .10, crack: u(((t.burstMeter || 0) - 38) / 62), heat: v.heat, ice: v.ice, glow: v.glow,
      rim: v.rimCss, rimA: v.rim, holo: v.holo, alpha: 1, seed: (t.index || 0) + 1, tint: null
    };
  }

  /* ---------- one batch per frame ---------- */
  let frame = 0, batchFrame = -1, batchGen = -1, inScene = false, failed = false; const batch = new Map(), base = () => inScene && batchFrame === frame ? A3.state.used : 0;   // where free room starts in the tile picture
  const scaleOf = g => { const m = g.getTransform ? g.getTransform() : { a: 1, b: 0 }; return hypot(m.a, m.b); };
  const sizeFor = (r, half, px) => { const s = Math.ceil(r * 2 * half * px * Q.ss / 8) * 8; return clamp(s, 48, 768); };
  function prepare(px, extra) {                                                // extra: the props of this frame, drawn in the same go
    batch.clear(); batchFrame = frame; const now = (window.ArenaTime ? window.ArenaTime.now() : performance.now()), jobs = [];
    for (const t of tops) {
      if (!t || !t.c || t.out || t.burst) continue; const v = viewOf(t); advance(t, v, now); if (v.holo > .98) continue;
      const m = F.modelFor(t); if (!m) continue; const up = 1 + .16 * u(t.skyJumpHeight || 0);
      const j = F.jobOf(t, { size: sizeFor((+t.r || 16) * up, m.half, px), inc: INC, span: v.span, maxK: Q.maxK, lean: v.lean, fx: fxOf(t, v), state: v.state });
      if (j) { jobs.push(j); batch.set(t, j); }
    }
    const own = jobs.length; if (extra) jobs.push(...extra); let all = jobs.length > 0 && A3.draw(jobs); failed = own > 0 && !all;
    if (failed && jobs.length > own) { jobs.length = own; failed = !A3.draw(jobs); }                      // too much at once: the tops come first
    if (failed || !jobs.length) { A3.state.used = 0; batch.clear(); } batchGen = A3.state.gen; return all;
  }
  function place(g, j, x, y, r) { const h = j.view.half * r; g.drawImage(A3.canvas, j.tx, j.ty, j.size, j.size, x - h, y - h, h * 2, h * 2); }

  function render(g, t, opts = {}) {
    if (!t || !t.c || t.out || t.burst) return;
    if (opts.preview && A3.state.off) { A3.state.off = false; try { return render(g, t, opts); } finally { A3.state.off = true; } }     // stills are cheap on any phone
    if (!A3.ok) return V3.render(g, t, opts);
    const r = max(4, +t.r || 16), tx = +t.x || 0, ty = +t.y || 0, live = !opts.preview && tops.includes(t), px = opts.px3d || scaleOf(g);
    const entry = opts.preview ? 1 : clamp((time || 0) / .26, 0, 1), drop = 1 - entry * entry * (3 - 2 * entry);
    let j;
    if (live) { if (batchFrame !== frame || batchGen !== A3.state.gen) prepare(px); if (failed) return V3.render(g, t, opts); j = batch.get(t); }
    else {
      const m = F.modelFor(t); if (!m) return V3.render(g, t, opts); const half = opts.half || m.half;
      j = F.jobOf(t, { size: sizeFor(r, half, px), inc: opts.inc ?? (opts.preview ? .62 : INC), half, span: opts.span || 0, K: opts.K, maxK: Q.maxK, lean: opts.lean ?? leanOf(+t.tilt || 0, .33), fx: opts.fx || {}, time: opts.time, chip: opts.chip });
      if (!j || !A3.draw([j], base())) return V3.render(g, t, opts);
    }
    const v = live ? viewOf(t) : null, lean = v ? v.lean : 0, prec = +t.precession || 0;
    g.save();
    try {
      // ground shadow: MUST be the first fill (jumping tops skip exactly this one)
      const f = 1 - drop * .5, sx = tx + r * .17 + cos(prec) * lean * r * .35, sy = ty + r * .30 + sin(prec) * lean * r * .35, R = r * 1.22, sh = g.createRadialGradient(sx, sy, r * .30, sx, sy, R);
      sh.addColorStop(0, `rgba(2,5,12,${.62 * f})`); sh.addColorStop(.62, `rgba(2,5,12,${.40 * f})`); sh.addColorStop(1, 'rgba(2,5,12,0)');
      g.fillStyle = sh; g.beginPath(); g.arc(sx, sy, R, 0, TAU); g.fill();
      if (t.team && live && drop < .4) { g.strokeStyle = hex(t.team, .34 * entry); g.lineWidth = r * .05; g.beginPath(); g.ellipse(tx, ty + r * .17, r * 1.13, r * 1.07, 0, .35, Math.PI - .35); g.stroke(); }
      if (j) { g.globalAlpha *= min(1, .35 + 1.3 * entry); place(g, j, tx, ty - drop * r * 3.2, r * (1 + drop * 1.1)); }
    } finally { g.restore(); }
  }

  /* a still picture of the body, for burst pieces and after-images */
  const stills = new Map();
  function spriteOf(t, px = 2) {
    if (!A3.ok) return V3.spriteOf(t, px);
    const c = t.c || {}, R = Math.round(max(4, +t.r || 16)), key = [F.designOf(t), c.primary, c.secondary, c.spin, R, px].join('|'); let s = stills.get(key); if (s) return s;
    const size = Math.ceil(R * 2.5 * px), m = F.modelFor(t); if (!m) return V3.spriteOf(t, px);
    const q = F.tile({ c, angle: 0, precession: 0, morphMode: t.morphMode }, { size: min(768, size), inc: .20, half: 1.25, oy: .08, time: 0, chip: 0 }, base()); if (!q) return V3.spriteOf(t, px);
    const body = document.createElement('canvas'); body.width = body.height = size; body.getContext('2d').drawImage(q.canvas, q.sx, q.sy, q.s, q.s, 0, 0, size, size);
    const side = document.createElement('canvas'); side.width = side.height = size; const g = side.getContext('2d'); g.drawImage(body, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(6,9,16,.9)'; g.fillRect(0, 0, size, size);
    s = { body, side, size, R, px }; stills.set(key, s); if (stills.size > 40) stills.delete(stills.keys().next().value); return s;
  }
  window.ArenaModels = Object.freeze({ render, spriteOf, profiles: V3.profiles, version: 'v7', viewOf, leanOf, quality: Q, prepareNow(px, extra) { return A3.ok && (batchFrame !== frame || batchGen !== A3.state.gen) ? prepare(px, extra) : false; } });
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
    const g = cv.getContext('2d'); g.setTransform(dpr2, 0, 0, dpr2, 0, 0); g.clearRect(0, 0, w, h); const r = min(h * .385, w * .30), x = w / 2, y = h * .47;
    const glow = g.createRadialGradient(x, y + r * .5, r * .2, x, y + r * .5, r * 2.3); glow.addColorStop(0, hex(c.primary, .30)); glow.addColorStop(1, hex(c.primary, 0)); g.fillStyle = glow; g.fillRect(0, 0, w, h);
    const m = F.modelFor({ c }); if (!m) return false; const half = 1.36, sd = sin(b.inc);
    g.fillStyle = 'rgba(0,3,10,.55)'; g.beginPath(); g.ellipse(x + r * .08, y + r * .44 * sd * 1.3, r * .98, r * .98 * cos(b.inc) * .9, 0, 0, TAU); g.fill();
    g.strokeStyle = hex(c.primary, .5); g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y + r * .44 * sd * 1.3, r * 1.22, r * 1.22 * cos(b.inc), 0, 0, TAU); g.stroke();
    const now = performance.now() / 1000, j = F.jobOf({ c, angle: b.a, precession: 0 }, { size: clamp(Math.ceil(r * 2 * half * dpr2 / 8) * 8, 64, 768), inc: b.inc, half, span: b.v * dt * .5, maxK: 4, time: now, chip: b.a, fx: {} });
    if (!j || !A3.draw([j], base())) return false; const q = half * r; g.drawImage(A3.canvas, j.tx, j.ty, j.size, j.size, x - q, y - q, q * 2, q * 2);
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
     Slow frames? Try fewer blur samples; if that does not help, try the 2D models; if that does not help
     either (a phone in power saving runs at 30 frames whatever we draw) go back to full quality. Decided once. */
  const KEY = 'spinarena.gfx', G = { n: 0, sum: 0, bad: 0, stage: 'watch', base: 0, done: false }; let lastTs = 0;
  function level(l) { Q.level = l; Q.maxK = [coarse ? 5 : 7, 4, 3][l]; Q.ss = [1.2, 1.05, .85][l]; }
  function settle(v) { G.done = true; try { sessionStorage.setItem(KEY, v); } catch (_) { } }
  try { const v = sessionStorage.getItem(KEY); if (v) { G.done = true; if (v === 'off') A3.state.off = true; else level(+v || 0); } } catch (_) { }
  function govern() {
    const now = performance.now(), d = now - lastTs; lastTs = now; if (G.done || !running || paused || document.hidden || d > 1500 || d <= 0) return;
    G.sum += d; if (++G.n < 45 && (G.sum < 1100 || G.n < 5)) return; const avg = G.sum / G.n; G.n = G.sum = 0;
    if (G.stage === 'watch') { if (avg <= 25) { G.bad = 0; return; } if (++G.bad < 2) return; G.base = avg; level(2); G.stage = 'low'; }
    else if (G.stage === 'low') { if (avg <= 25) return settle('2'); G.base = min(G.base, avg); A3.state.off = true; G.stage = 'flat'; }
    else if (avg < G.base * .8) settle('off');
    else { A3.state.off = false; level(0); settle('0'); }
  }
  document.documentElement.dataset.arenaModels = 'v7';
})();
