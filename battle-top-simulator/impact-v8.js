/* Impact V8 — what a blow does to the picture, the floor and your hand.
   The physics decides who flies and how high (contact-v3); this file makes you feel it:
   - hit-stop: the battle holds its breath for a moment, longer the more weight is behind the blow, while the
     two tops rattle against each other and the bowl goes dark around them;
   - the camera is knocked in the direction of the push and springs back; a landing drops it, the wall jolts it;
   - the floor keeps the marks: tips draw their paths, struck tops leave skid marks, a low edge scratches,
     landings dent, the rail burns dark. The marks stay until the next battle;
   - phones that can vibrate do so on heavy blows.
   Visual only. It reads the battle's events and never writes to it, so online battles stay in step. */
(() => {
  const N = window.ArenaDet?.native || Math, { sin, cos, min, max, abs, hypot, exp, sqrt, pow, floor, PI } = Math, TAU = PI * 2, clamp = (v, a, b) => max(a, min(b, v)), rnd = (a = 1, b) => { const q = N.random(); return b === undefined ? q * a : a + (b - a) * q; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer:coarse)').matches, alive = t => !!t && !t.out && !t.burst;
  const T = () => window.ArenaTime, C = () => window.ArenaCamera, hop = (...a) => window.ArenaPhysicsFx?.shock?.(...a), kit = () => window.ArenaKit;

  /* ------------------------------------------------ marks that stay ------------------------------------------------ */
  const S = coarse ? 1.5 : 2, L = 600, scar = document.createElement('canvas'), sg = scar.getContext('2d'); scar.width = scar.height = 4; let marked = false;
  const paths = new WeakMap();
  function wipe() { if (marked) sg.clearRect(-L, -L, L * 3, L * 3); marked = false; }
  function open() { if (scar.width < 10) { scar.width = scar.height = L * S; sg.setTransform(S, 0, 0, S, 0, 0); } marked = true; }
  const line = (x0, y0, x1, y1, w, css) => { sg.strokeStyle = css; sg.lineWidth = w; sg.beginPath(); sg.moveTo(x0, y0); sg.lineTo(x1, y1); sg.stroke(); };
  // a groove: the wall facing away from the lamp is dark, the opposite lip catches the light
  function groove(x0, y0, x1, y1, w, a) { open(); sg.lineCap = 'round'; line(x0, y0, x1, y1, w, `rgba(1,4,12,${a})`); line(x0 + w * .45, y0 + w * .5, x1 + w * .45, y1 + w * .5, max(.35, w * .42), `rgba(206,228,255,${a * .62})`); }
  function rubber(x0, y0, x1, y1, w, a) { open(); sg.lineCap = 'butt'; line(x0, y0, x1, y1, w, `rgba(2,3,8,${a})`); line(x0, y0, x1, y1, w * .45, `rgba(2,3,8,${a})`); }
  function dent(x, y, r, a) {                                                // a bruise: a few overlapping, uneven hollows, lit on the far lip
    open(); const n = r > 4 ? 4 : 2;
    for (let i = 0; i < n; i++) {
      const q = rnd(TAU), d = i ? r * rnd(.15, .55) : 0, R = r * (i ? rnd(.3, .6) : .72), X = x + cos(q) * d, Y = y + sin(q) * d, g = sg.createRadialGradient(X - R * .2, Y - R * .25, 0, X, Y, R);
      g.addColorStop(0, `rgba(0,2,8,${a * .40})`); g.addColorStop(.7, `rgba(0,2,8,${a * .22})`); g.addColorStop(1, 'rgba(0,2,8,0)'); sg.fillStyle = g; sg.beginPath(); sg.ellipse(X, Y, R, R * rnd(.6, 1), q, 0, TAU); sg.fill();
      sg.lineCap = 'round'; sg.strokeStyle = `rgba(214,232,255,${a * .34})`; sg.lineWidth = max(.35, R * .10); const b = rnd(-.2, .6); sg.beginPath(); sg.arc(X, Y, R * .78, b, b + rnd(.6, 1.2)); sg.stroke();
    }
  }
  function scatter(x, y, n, r0, r1, a) { for (let i = 0; i < n; i++) { const q = rnd(TAU), d = rnd(r0, r1), l = rnd(2, 6), b = q + rnd(-.5, .5); groove(x + cos(q) * d, y + sin(q) * d, x + cos(q) * d + cos(b) * l, y + sin(q) * d + sin(b) * l, rnd(.4, 1), a * rnd(.5, 1)); } }

  /* ------------------------------------------------ rattle, dimming, vibration ------------------------------------------------ */
  const shaken = new WeakMap(); let dim = 0, dimTo = 0, dimX = 300, dimY = 300, lastStop = [0, 0, 0, 0];
  const rattle = (t, ux, uy, amp, tau = .085) => { if (t) shaken.set(t, { ux, uy, amp, tau, at: performance.now() }); };
  function offset(t) { const s = shaken.get(t); if (!s) return null; const q = (performance.now() - s.at) / 1000, a = s.amp * exp(-q / s.tau); if (a < .06) { shaken.delete(t); return null; } const k = a * (floor(q * 58) & 1 ? -1 : 1); return [s.ux * k + -s.uy * k * .3, s.uy * k + s.ux * k * .3]; }
  // the struck metal flashes white for a blink, in real time: long before the battle moves on
  const hot = new WeakMap(), heat = t => { const h = hot.get(t); if (!h) return 0; const p = (performance.now() - h.at) / h.ms; if (p >= 1) { hot.delete(t); return 0; } return h.k * pow(1 - p, 1.6); };
  let lastBuzz = 0; const buzz = p => { if (reduced.matches || !navigator.vibrate || window.ArenaSound && !window.ArenaSound.on) return; const now = performance.now(); if (now - lastBuzz < 160) return; lastBuzz = now; try { navigator.vibrate(p); } catch (_) { } };
  const stop = (tier, gap, ms, s, out) => { const now = performance.now(); if (now - max(...lastStop.slice(tier)) < gap) return false; lastStop[tier] = now; T()?.slow(ms, s, out); return true; };

  /* ------------------------------------------------ reading the battle ------------------------------------------------ */
  function event(e) {
    const a = e.a, b = e.b;
    switch (e.type) {
      case 'hit': {
        const k = clamp((e.impact || 0) / 330, 0, 1.35), ma = a?.mass || 1.5, mb = b?.mass || 1.5, heft = clamp(2 * ma * mb / (ma + mb) / 1.5, .7, 1.4), E = k * heft, s = ma >= mb ? 1 : -1;
        if (e.tier >= 3) { if (stop(3, 340, clamp(48 + E * 62, 54, 128), .03, 170)) { dimTo = clamp(.30 + E * .26, .3, .62); dimX = e.x; dimY = e.y; } buzz(floor(clamp(14 + E * 22, 16, 44))); }
        else if (e.tier === 2) { stop(2, 240, 30 + E * 46, .05, 110); buzz(10); }
        else if (k > .20) stop(1, 260, 10 + E * 44, .12, 70);
        const A = (e.tier >= 3 ? 11 : e.tier === 2 ? 8.5 : 6) * E; C()?.kick?.(e.ux * s, e.uy * s, A, (rnd() < .5 ? -1 : 1) * E * (e.tier >= 3 ? .016 : .007), e.tier >= 2 ? .030 * E : 0);
        for (const [t, o] of [[a, mb / ma], [b, ma / mb]]) if (t) { rattle(t, e.ux, e.uy, clamp(E * .085 * (t.r || 38) * sqrt(o), .3, 5), e.tier >= 3 ? .11 : .07); hot.set(t, { at: performance.now(), k: clamp((.22 + .55 * k) * sqrt(o), .15, .85), ms: 70 + e.tier * 22 }); }
        if (e.tier >= 2) scatter(e.x, e.y, e.tier >= 3 ? 7 : 3, 2, 10 + 18 * k, .16 + .14 * k);
        break;
      }
      case 'land': {
        const m = a?.mass || 1.5, x = e.x, y = e.y, r = a?.r || 38, X = kit();
        if (e.first) {
          C()?.kick?.(0, 1, 9 * sqrt(m / 1.5), (x < W / 2 ? -1 : 1) * .008, .02); buzz(26); dent(x, y, 4 + 1.6 * m, .55); scatter(x, y, 12, 3, 24, .3); hop(x, y, 150, 420 * m, 260, .35);
          X?.dustRing(x, y, r * .45, 150, reduced.matches ? 6 : 15, '#a9b8cf', .34, .85); X?.front(x, y, r * .4, r * 2.6, '#a8c8ee', .42, .20, .55); X?.shower(x, y, 2, 0, TAU, 14, 60, 210, ['#fff3d2', '#ffd08a'], .45, 1.1, .7); rattle(a, 0, 1, 1.8, .07);
        } else {
          const F = clamp(((e.power || 0) - 30) / 200, 0, 1.2) * pow(m / 1.5, .8); if (F < .06) break;
          C()?.kick?.(0, 1, 5.5 * F, 0, 0); dent(x, y, 1.8 + 4.2 * F, .22 + .42 * min(1, F)); if (F > .4) scatter(x, y, 4, 4, 16, .24); hop(x, y, 50 + 40 * F, 240 * F, 150 * F, .2);
          if (F > .16) { X?.dustRing(x, y, r * .42, 44 + 92 * F, 4 + floor(8 * F), '#a9b8cf', .14 + .20 * min(1, F), .5 + .35 * F); if (F > .5) X?.front(x, y, r * .4, r * (1.2 + F), '#9fb9da', .3, .18, .34); } rattle(a, 0, 1, 1.5 * F, .05);
        }
        break;
      }
      case 'wall': { const k = clamp((e.power || 0) / 260, .08, 1.2), m = a?.mass || 1.5; C()?.kick?.(e.ux, e.uy, 8 * k * sqrt(m / 1.5), (e.spin || 1) * .008 * k, 0); if (k > .45) { stop(2, 240, 26 + 42 * k, .06, 100); buzz(floor(8 + 14 * k)); } wallScuff(e.x, e.y, e.ux, e.uy, k, e.spin || 1); rattle(a, e.ux, e.uy, 2.6 * k, .06); break; }
      case 'rimSave': { const d = hypot(a.x - W / 2, a.y - H / 2) || 1; C()?.kick?.((a.x - W / 2) / d, (a.y - H / 2) / d, 10, .012, .02); stop(3, 260, 70, .05, 150); buzz(24); wallScuff(W / 2 + (a.x - W / 2) / d * outerR, H / 2 + (a.y - H / 2) / d * outerR, (a.x - W / 2) / d, (a.y - H / 2) / d, 1.2, 1); break; }
      case 'ridge': if ((e.power || 0) > 60) { C()?.kick?.(e.ux, e.uy, 1.6 * clamp(e.power / 200, 0, 1), 0, 0); const n = 1 + floor(e.power / 90); for (let i = 0; i < n; i++) { const q = rnd(-5, 5); groove(e.x - e.uy * q - e.ux * 3, e.y + e.ux * q - e.uy * 3, e.x - e.uy * (q + rnd(-2, 2)) + e.ux * 4, e.y + e.ux * (q + rnd(-2, 2)) + e.uy * 4, .9, .3); } } break;
      case 'dashEnd': C()?.kick?.(e.ux, e.uy, 3.5, 0, 0); break;
      case 'repel': C()?.kick?.(e.ux, e.uy, 2.2, 0, 0); break;
      case 'scrape': { const p = pathOf(a), q = p.edge, now = time; if (q && now - q[2] < .14 && hypot(e.x - q[0], e.y - q[1]) < 34) groove(q[0], q[1], e.x, e.y, .55 + min(.8, (e.power || 0) * .08), clamp(.06 + (e.power || 0) * .022, .06, .30)); p.edge = [e.x, e.y, now]; break; }
      case 'burst': C()?.kick?.(0, 1, 13, rnd() < .5 ? .022 : -.022, .05); buzz([36, 28, 70]); if (a) { dent(a.x, a.y, 15, .7); scatter(a.x, a.y, 22, 8, 62, .42); burn(a.x, a.y, 46, .55); } break;
      case 'out': C()?.kick?.((a.x - W / 2) / 260, (a.y - H / 2) / 260, 12, .018, .03); buzz([28, 24, 50]); { const d = hypot(a.x - W / 2, a.y - H / 2) || 1; wallScuff(W / 2 + (a.x - W / 2) / d * outerR, H / 2 + (a.y - H / 2) / d * outerR, (a.x - W / 2) / d, (a.y - H / 2) / d, 1.6, 1); } break;
    }
  }
  function burn(x, y, r, a) { open(); const g = sg.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(3,3,6,${a})`); g.addColorStop(.5, `rgba(3,3,6,${a * .5})`); g.addColorStop(1, 'rgba(3,3,6,0)'); sg.fillStyle = g; sg.beginPath(); sg.arc(x, y, r, 0, TAU); sg.fill(); }
  function wallScuff(x, y, ux, uy, k, sp) { const n = 2 + floor(5 * k), tx = -uy * sp, ty = ux * sp; for (let i = 0; i < n; i++) { const o = rnd(-10, 10) * k, d = rnd(-3, 7), l = rnd(5, 15) * k; const x0 = x + tx * o + ux * d, y0 = y + ty * o + uy * d; groove(x0, y0, x0 + tx * l + ux * rnd(-1.5, 1.5), y0 + ty * l + uy * rnd(-1.5, 1.5), rnd(.6, 1.5), .22 + .3 * k); } if (k > .6) dent(x + ux * 2, y + uy * 2, 3 + 3 * k, .5); }
  function pathOf(t) { let p = paths.get(t); if (!p) paths.set(t, p = { x: t.x, y: t.y, edge: null, at: -1 }); return p; }

  /* tips draw their way across the floor; a struck top skids, the rail heats up */
  let lastBattle = 0;
  function follow() {
    if (time + .02 < lastBattle || !tops.length) { wipe(); dim = dimTo = 0; } lastBattle = time; if (!running || paused) return;
    for (const t of tops) {
      const p = pathOf(t), x = t.x, y = t.y, d = hypot(x - p.x, y - p.y); if (!alive(t) || (t.wtH || 0) > 1 || t.skyJumpHeight > .02 || t.phaseInvisible || d > 60) { p.x = x; p.y = y; continue; } if (d < 2.2) continue;
      const v = hypot(t.vx || 0, t.vy || 0), flat = clamp(((t.tip?.mu || .2) - .08) / .26, 0, 1);                       // wide rubbery tips mark more than a ball
      if (t.ctRide > 0) { rubber(p.x, p.y, x, y, 4.2, .11); groove(p.x, p.y, x, y, .7, .16); }
      else if (t.wtSkid > 0 && v > 90) rubber(p.x, p.y, x, y, 3.2 + flat * 2.4, clamp(v / 1500, .05, .17) * sqrt((t.mass || 1.5) / 1.5));
      else groove(p.x, p.y, x, y, .6 + flat * .9, .045 + flat * .05);
      p.x = x; p.y = y;
    }
  }
  /* under the tops: the marks, and the bowl going dark while a heavy blow holds */
  function floorPass() {
    follow(); if (marked) ctx.drawImage(scar, 0, 0, L, L);
    const held = T() ? 1 - clamp((T().scale - .03) / .6, 0, 1) : 0; if (dimTo > 0 && held <= .02 && performance.now() - lastStop[3] > 60) dimTo = 0; dim += ((dimTo > 0 ? dimTo * held : 0) - dim) * .55;
    if (dim > .02 && !reduced.matches) { const g = ctx.createRadialGradient(dimX, dimY, 30, dimX, dimY, 330); g.addColorStop(0, `rgba(1,4,14,${dim * .12})`); g.addColorStop(.35, `rgba(1,4,14,${dim * .75})`); g.addColorStop(1, `rgba(1,3,10,${dim})`); ctx.fillStyle = g; ctx.fillRect(-60, -60, W + 120, H + 120); }
  }
  /* the flash where two blades meet: it burns out in real time, even while the battle holds */
  const blasts = []; const blast = (x, y, r, ang, tier) => { if (blasts.length > 5) blasts.shift(); blasts.push({ x, y, r, ang, tier, at: performance.now(), s: rnd() < .5 ? -1 : 1 }); };
  function overPass() {
    const now = performance.now(), X = kit(); if (!X) { blasts.length = 0; return; }
    for (let i = blasts.length - 1; i >= 0; i--) {
      const b = blasts[i], q = (now - b.at) / 1000, dur = .07 + b.tier * .035; if (q > dur || q < 0) { blasts.splice(i, 1); continue; } const p = q / dur, k = 1 - p, r = b.r;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; X.glow(b.x, b.y, r * (1.3 + p * 1.1), '#ff9a3c', k * k * .9); X.glow(b.x, b.y, r * (.95 - p * .3), '#ffe3a8', k); X.glow(b.x, b.y, r * .55 * k, '#ffffff', 1);
      ctx.translate(b.x, b.y); ctx.rotate(b.ang); ctx.fillStyle = `rgba(255,250,236,${k})`;                      // glints: long along the blades' travel, short across, two thin ones in between
      for (const [l, w, d] of [[2.5, .075, 0], [1.05, .06, PI / 2], [1.15, .035, .62 * b.s], [.85, .03, -1.05 * b.s]]) { const len = r * l * (.55 + .6 * p), wid = r * w * k; ctx.save(); ctx.rotate(d); ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(0, -wid); ctx.lineTo(len, 0); ctx.lineTo(0, wid); ctx.fill(); ctx.restore(); }
      ctx.restore();
    }
  }
  // tops rattle in place while the battle holds
  const PrevTop = Top;
  const solid = document.documentElement.dataset.arenaModels === 'v7';                                    // the 3D tops draw their own height and shadow
  Top = class Top extends PrevTop {
    draw() {
      const o = reduced.matches ? null : offset(this), H = solid || this.out ? 0 : max(0, +this.wtH || 0); if (!o && H < .8) return super.draw();
      ctx.save(); if (o) ctx.translate(o[0], o[1]);
      if (H >= .8) { const k = 1 + min(.5, H / 270), r = this.r || 22; ctx.fillStyle = `rgba(1,3,9,${.5 / (1 + H / 60)})`; ctx.beginPath(); ctx.ellipse(this.x + H * .6, this.y + H * .72, r * k, r * k * .94, 0, 0, TAU); ctx.fill(); ctx.translate(this.x, this.y - H * .6); ctx.scale(k, k); ctx.translate(-this.x, -this.y); }
      try { super.draw(); } finally { ctx.restore(); }
    }
  };

  if (!window.ArenaStage) { const prev = drawArenaBase; drawArenaBase = function () { prev(); try { floorPass(); } catch (e) { console.error(e); } }; }      // the flat arena has no hook of its own
  window.ArenaImpact = { event, floorPass, overPass, blast, rattle, heat, wipe, scar, groove, dent, offset, stops: lastStop, get dim() { return dim; } };
  document.documentElement.dataset.arenaImpact = 'v8';
})();
