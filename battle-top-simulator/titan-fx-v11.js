/* Titan FX V11 — how 鎮界巨神 fills the arena (see titan-v11.js for what it does).
   - Its body: the head follows the rival first, the shoulders come round after it; both fists take part in every
     stride, in the leap, in the roar and in its moves. All of that is read off the physics, so what is seen is
     what is about to happen.
   - Its weight: the floor grows dark around it, loose stones rise when it comes near and drop at every footfall,
     its fists leave cracks that stay, and the rival trembles in the light of its eyes with a long shadow behind it.
   - The camera: a giant that comes down fills the picture; hands come out of the camera, too.
   Same rules as moves-fx-v9.js: what exists is drawn every frame from the battle's state, what happens arrives as
   an event. Drawing only: it reads the battle and never writes to it. */
(() => {
  const GT = window.ArenaTitan, FX = window.ArenaMovesFx, KIT = FX?.kit, X = window.ArenaKit, S = window.ArenaStageKit, I = window.ArenaImpact; if (!GT || !KIT || !X) return;
  const { SHOT, LAND, TRAIT, PLAIN, UNDER, ABOVE, NEED, N, solid, hold, alive, now, foeOf, slow, look, quake, cracks, flash, rocks, crater, gather, teamOf } = KIT, P = FX.P, { TUNE, KEY, isTitan } = GT;
  const { TAU, UP, rnd, rgba, clamp, lerp, easeOut, easeIn, smooth, glow, spark, shower, puff, dustRing, flutter, front, mark, actor, scene, after, PALETTE, reduced, coarse } = X, { sin, cos, abs, min, max, hypot, atan2, PI, floor, sqrt, exp, pow } = Math;
  const H0 = 600, turn = a => atan2(sin(a), cos(a)), CALM = '#a98bff', RED = '#ff4a22', DUST = '#a79fb4', css = t => t.gtRage ? RED : CALM, STONE = { primary: '#4c4856', secondary: '#4c4856', dark: '#13111b', accent: '#ffd978', metal: '#d9d6e8' };
  // a shout, moved into the picture if the camera would cut it off
  const word = (text, x, y, color, size = 1, life = .9) => { const L = window.ArenaBattleFx?.texts, C = window.ArenaCamera; if (!L) return; if (C?.toScreen) { const w = W * .018 * size * text.length + 10, h = W * .05 * size, [sx, sy] = C.toScreen(x, y), [wx, wy] = C.toWorld(clamp(sx, w, W - w), clamp(sy, h, H0 - h)); x = wx; y = wy; } if (L.length > 6) L.shift(); L.push({ text, x, y, color, size, life, max: life }); };
  const cam = () => window.ArenaCamera, kick = (...a) => cam()?.kick?.(...a), giants = () => tops.filter(t => isTitan(t) && alive(t)), Q = () => window.ArenaModels, H = t => Q()?.heightOf ? Q().heightOf(t) : t.wtH || 0;

  /* ======================================== the body ======================================== */
  const kept = new WeakMap(), look0 = t => { const a = t.index ? PI : 0; return { head: a, body: a, L: [0, 0, 0], R: [0, 0, 0], fury: 0, nod: 0, dx: 0, up: 0, hit: 0, puls: 0 }; }, lookOf = t => { let g = kept.get(t); if (!g) kept.set(t, g = look0(t)); return g; };
  const REST = [0, 0, 0], arm = (g, k) => k > 0 ? g.R : g.L;
  // where a fist is right now, on the floor of the arena
  const fist = (t, k, x = 1.12, y = .86) => { const b = lookOf(t).body, c = cos(b), s = sin(b); return [t.x + t.r * (c * x - s * y * k), t.y + t.r * (s * x + c * y * k)]; };
  function pose(t, g, dt) {
    const st = t.colossusSkillState || 'idle', T = now(), T0 = t.gtDrop ? 1 : 0; let L = [.02 + .03 * sin(T * 1.7), 0, 0], R = [.02 + .03 * sin(T * 1.7 + 1.4), 0, 0], quick = 13, nod = 0, dx = 0, up = 0;
    const slam = [.27, -.06, .02], high = [-1.12, .16, 0], shiver = k => sin(T * 71) * k;
    if (!running) {                                                                                          // it is over: a roar for the victory, or it sinks into itself
      if (!g.over) { g.over = T; if (t.energy > .5) { window.ArenaSound?.play('bellow', { gain: 1.1, rate: .98, hit: true, echo: .9, delay: .28 }); after(.30, () => { for (let i = 0; i < 3; i++) after(i * .16, () => front(t.x, t.y, t.r * .8, t.r * (4 + i * .6), i % 2 ? '#ffe2b0' : css(t), .8, .12, .8 - i * .15)); dustRing(t.x, t.y, t.r, 200, N(16), DUST, .32, 1); }); } }
      const q = T - g.over; if (t.energy > .5) { const o = smooth(clamp((q - .12) / .3, 0, 1)); L = [-.78 * o + shiver(.03 * o), .66 * o, 0]; R = [-.78 * o - shiver(.03 * o), .66 * o, 0]; nod = -.36 * o; up = .03 * o; } else { L = [.22, -.12, -.05]; R = [.22, -.12, -.05]; nod = .55; up = -.10; quick = 4; }
    }
    else if (T0 || st === 'quakeLeap') { L = high.slice(); R = high.slice(); nod = .22; quick = 9; if (st === 'quakeLeap' && t.quakeVerticalVelocity < -2.6 || T0 && t.wtH < 170) { const q = T0 ? 1 - t.wtH / 170 : clamp((-t.quakeVerticalVelocity - 2.6) / 4.6, 0, 1); L[0] = R[0] = lerp(-1.12, .24, q * q); quick = 60; } }
    else if (st === 'quakeCrouch') { const q = 1 - clamp((t.colossusQuakeWindup || 0) / TUNE.leap.crouch, 0, 1); L = [.12 - .5 * q, .22, -.06]; R = [.12 - .5 * q, .22, -.06]; up = -.10 * q; nod = .12; }
    else if (st === 'quakeWaves' && (t.colossusQuakeFlash > .02 || g.plant > T)) { if (t.colossusQuakeFlash > .5) g.plant = T + .5; L = slam.slice(); R = slam.slice(); quick = 60; up = -.05; nod = .16; }
    else if (/vortex/.test(st)) { const v = clamp(t.colossusVortexStrength || 0, 0, 1); L = [-.26 + shiver(.02 * v), .62, 0]; R = [-.26 + shiver(-.02 * v), .62, 0]; nod = -.06; }
    else if (t.gtRest > 0 && t.gtRage) { const q = clamp(t.gtRest / .95, 0, 1), o = q > .25 ? 1 : q * 4; L = [-.72 * o + shiver(.03), .62 * o, 0]; R = [-.72 * o - shiver(.03), .62 * o, 0]; nod = -.34 * o; dx = shiver(.012); quick = 18; }
    else if (t.mvPh && t.mvId === 'palm') { const s = t.mvShots.find(q => q.k === 'palm'), hit = s && s.age >= s.down; R = hit ? slam.slice() : [-1.22, .05, 0]; if (s && !hit && s.age > s.down - .12) R[0] = lerp(-1.22, .26, (s.age - s.down + .12) / .12); quick = hit || s && s.age > s.down - .12 ? 60 : 10; nod = hit ? .16 : -.10; L = [.10, .10, 0]; }
    else if (t.mvPh && t.mvId === 'steles') { const T2 = t.mvPh === 2 ? t.mvT : -1; if (T2 < 1.75) { const q = T2 < 0 ? clamp(t.mvT / .5, 0, 1) : 1; L = [-.30 * q + shiver(.012), .46 * q, 0]; R = [-.30 * q - shiver(.012), .46 * q, 0]; } else if (T2 < 2.17) { L = high.slice(); R = high.slice(); quick = 11; nod = -.12; } else { L = slam.slice(); R = slam.slice(); quick = 60; nod = .18; } }
    else if (t.gtF && !t.mvPh) {                                                                             // 揮拳: the shoulder goes back, the whole body turns into it, the arm shoots out
      const F = TUNE.fist, a = t.gtFt, s = t.gtFs; let A, B = [-.20, .02, .10]; if (t.gtF === 1) { const q = smooth(clamp(a / t.gtFw / .6, 0, 1)); A = [-.46 * q, .16 * q, -.34 * q + shiver(.012 * q)]; quick = 15; dx = -.09 * q; nod = .06; up = -.03 * q; }
      else if (t.gtF === 2) { const q = clamp(a / F.swing, 0, 1); A = [lerp(-.40, -.02, q), lerp(.16, -.05, q), lerp(-.34, .74, q * q)]; quick = 95; dx = .16 * q; nod = .10; }
      else { const q = smooth(clamp((a - .15) / .36, 0, 1)); A = [lerp(-.02, .04, q), lerp(-.05, .02, q), lerp(.74, 0, q)]; B = [lerp(-.20, .03, q), .02, lerp(.10, 0, q)]; quick = 26; dx = .16 * (1 - q); nod = .10 * (1 - q); if (!t.gtFn) nod += .10 * sin(min(1, a / .5) * PI); } if (s > 0) { R = A; L = B; } else { L = A; R = B; }
    }
    else if (!(t.gtRest > 0) && !t.mvPh) {                                                                    // walking: the fist that comes next goes up, falls, and stays down for a moment
      const per = TUNE.stride[t.gtRage ? 1 : 0], q = 1 - clamp(t.gtT / per, 0, 1), next = t.gtN + 1 & 1 ? 1 : -1, up1 = q < .34 ? 0 : q < .84 ? smooth((q - .34) / .44) : 1, dn = q > .88 ? pow((q - .88) / .12, 2) : 0;
      const a = [lerp(lerp(.02, -.92, up1), .27, dn), lerp(0, .08, up1) * (1 - dn), -.04 * up1 * (1 - dn)], b = q < .24 && t.gtN ? slam.slice() : lerp3(slam, [.03, 0, 0], smooth((q - .24) / .3)); if (next > 0) { R = a; L = b; } else { L = a; R = b; } quick = q > .86 || q < .2 ? 55 : 16;
      dx = t.gtN ? .07 * (1 - smooth(q / .5)) - .05 * up1 * (1 - dn) : 0; up = t.gtN ? -.035 * (1 - smooth(q / .3)) : 0; nod = .05 + .06 * up1;
    }
    const D = running ? window.ArenaDanger?.view?.(t) : null; if (D) { const w = D.tire; if (w > .03) { nod += .34 * w; up -= .11 * w; dx += .045 * w * sin(T * 2.6); for (const A of [L, R]) { A[0] = lerp(A[0], .22, .5 * w); A[1] -= .06 * w; } quick = lerp(quick, 6, .55 * w); } if (D.loose > .5) dx += shiver(.012 * D.loose); }          // worn out it sags and its arms grow heavy; breaking up, it shakes
    for (const [k, V] of [['L', L], ['R', R]]) for (let i = 0; i < 3; i++) g[k][i] += (V[i] - g[k][i]) * (1 - exp(-quick * dt));
    const e = 1 - exp(-9 * dt); g.nod += (nod - g.nod) * e; g.dx += (dx - g.dx) * (1 - exp(-20 * dt)); g.up += (up - g.up) * (1 - exp(-20 * dt));
  }
  const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  GT.look = (t, v, dt) => {
    if (!isTitan(t)) return; const g = lookOf(t); v.state.gtLook = g; if (t.timeFrozenBy) return;
    const f = foeOf(t), palm = t.mvShots?.find(s => s.k === 'palm'), leap = t.colossusSkillState === 'quakeLeap', a = palm ? atan2(palm.y - t.y, palm.x - t.x) : f ? atan2(f.y - t.y, f.x - t.x) : g.head, near = f ? clamp(hypot(f.x - t.x, f.y - t.y) / (t.r * 1.2), .15, 1) : 1;
    g.head = turn(g.head + turn(a - g.head) * (1 - exp(-6.5 * near * dt))); g.body = turn(g.body + turn(g.head - g.body) * (1 - exp(-(leap ? 5 : 2.6) * near * dt))); const o = turn(g.head - g.body), m = .85; if (abs(o) > m) g.body = turn(g.head - m * Math.sign(o));
    if (t.gtF && running) { const F = TUNE.fist, q = t.gtF === 1 ? .62 * smooth(clamp(t.gtFt / t.gtFw / .7, 0, 1)) : t.gtF === 2 ? lerp(.62, -.52, clamp(t.gtFt / F.swing, 0, 1)) : -.52 * (1 - smooth(clamp((t.gtFt - .16) / .34, 0, 1))); g.head = turn(g.head + turn(t.gtFa - g.head) * (1 - exp(-10 * dt))); g.body = turn(g.body + turn(t.gtFa + q * t.gtFs - g.body) * (1 - exp(-(t.gtF === 2 ? 90 : 13) * dt))); }
    g.fury += ((t.gtRage ? 1 : 0) - g.fury) * (1 - exp(-4 * dt)); g.puls = max(0, g.puls - dt * 2.2); v.rimCss = css(t); v.rim = .012 + .10 * g.fury + .04 * g.puls; pose(t, g, dt);
  };
  // how much of it is to be seen while it comes down, and the shadow that tells where
  GT.seen = (t, h) => !isTitan(t) ? undefined : t.gtDrop ? clamp((TUNE.drop - h - 60) / 260, 0, 1) : 1;
  GT.shade = (g, t, h) => {
    if (!isTitan(t) || h < 3) return false; const top = t.gtDrop ? TUNE.drop : 130, q = 1 - clamp(h / top, 0, 1), R = t.r * lerp(3.4, 1.5, smooth(q)), a = lerp(.30, .92, q), s = g.createRadialGradient(t.x, t.y, R * .15, t.x, t.y, R);
    s.addColorStop(0, `rgba(2,1,8,${a})`); s.addColorStop(lerp(.35, .74, q), `rgba(2,1,8,${a * .86})`); s.addColorStop(1, 'rgba(2,1,8,0)'); g.fillStyle = s; g.beginPath(); g.arc(t.x, t.y, R, 0, TAU); g.fill();
    if (!reduced) { g.strokeStyle = rgba(css(t), .18 + .5 * q); g.lineWidth = 1.6; g.beginPath(); g.arc(t.x, t.y, t.r * lerp(2.6, 1.12, q), 0, TAU); g.stroke(); } return true;
  };

  /* the upper half goes over all the tops. Phones that draw flat tops get pictures instead, made from the same models:
     the giant from above, its open hand, its fist (titan-flat-v11.webp, three squares side by side) */
  const pic = new Image(), PICS = { giant: [0, 1.86], palm: [1, 1.42], fist: [2, 1.30] }; let asked = false; const fetchPic = () => { if (!asked) { asked = true; pic.src = 'titan-flat-v11.webp?v=1'; } return pic; };
  function flatPic(name, r, a = 1) { fetchPic(); if (!pic.complete || !pic.naturalWidth) return false; const [i, half] = PICS[name], s = pic.naturalHeight, R = r * half; ctx.save(); ctx.globalAlpha *= a; ctx.drawImage(pic, i * s, 0, s, s, -R, -R, R * 2, R * 2); ctx.restore(); return true; }
  GT.flatPicture = fetchPic; addEventListener('load', () => setTimeout(() => { if (!solid()) fetchPic(); }, 1500));
  function flatPunch(t) {
    if (!t.gtF || t.gtF > 3) return; const F = TUNE.fist, a = t.gtFa, s = t.gtFs, q = t.gtF === 1 ? -smooth(clamp(t.gtFt / t.gtFw / .7, 0, 1)) : t.gtF === 2 ? lerp(-1, 1, clamp(t.gtFt / F.swing, 0, 1)) : 1 - smooth(clamp((t.gtFt - .16) / .34, 0, 1)); if (t.gtF === 3 && q <= .02) return;
    const x = q < 0 ? lerp(1.05, .72, -q) : lerp(1.05, 1.92, q), y = q < 0 ? lerp(.86, 1.10, -q) : lerp(.86, .06, q), c = cos(a), n = sin(a); ctx.save(); ctx.translate(t.x + t.r * (c * x - n * y * s), t.y + t.r * (n * x + c * y * s)); ctx.rotate(a + (q < 0 ? s * .3 * -q : -s * .18 * q)); if (s < 0) ctx.scale(1, -1); if (!flatPic('fist', t.r * (.36 + .10 * abs(q)))) { ctx.fillStyle = '#5b5276'; ctx.strokeStyle = '#d8b45c'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, t.r * .34, 0, TAU); ctx.fill(); ctx.stroke(); } ctx.restore();
  }
  function flatGiant(t) {
    const g = lookOf(t), h = H(t), v7 = !!Q()?.scaleAt, k = v7 ? Q().scaleAt(t, h) : 1 + min(2.4, h / 250), y = t.y - (v7 ? Q().riseAt(t, h) : min(h, 140) * .6 + max(0, h - 140) * .16), a = GT.seen(t, h) ?? 1; if (a <= .01) return;
    ctx.save(); ctx.globalAlpha = a; if (h > 16) { ctx.save(); ctx.translate(t.x, y); ctx.scale(k, k); ctx.translate(-t.x, -t.y); try { (Q().flat || Q().render)(ctx, t, {}); } finally { ctx.restore(); } }
    ctx.translate(t.x, y); ctx.rotate(g.body); ctx.scale(k * (1 - g.up * .5), k * (1 - g.up * .5)); ctx.translate(g.dx * t.r, 0);
    if (!flatPic('giant', t.r)) {                                                                            // the picture has not come yet: a plain giant
      const r = t.r, C = t.gtRage ? RED : CALM; for (const s of [1, -1]) { ctx.strokeStyle = '#3b3450'; ctx.lineCap = 'round'; ctx.lineWidth = r * .30; ctx.beginPath(); ctx.moveTo(0, s * r * .70); ctx.lineTo(r * .42, s * r * .98); ctx.lineTo(r * 1.0, s * r * .90); ctx.stroke(); ctx.fillStyle = '#5b5276'; ctx.strokeStyle = '#d8b45c'; ctx.lineWidth = r * .04; ctx.beginPath(); ctx.arc(r * 1.12, s * r * .88, r * .23, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(-r * .02, s * r * .66, r * .30, r * .24, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#443c5c'; ctx.beginPath(); ctx.ellipse(-r * .02, 0, r * .46, r * .52, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#6b6188'; ctx.beginPath(); ctx.arc(r * .12, 0, r * .27, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = C; for (const s of [1, -1]) { ctx.beginPath(); ctx.ellipse(r * .27, s * r * .10, r * .05, r * .075, s * .5, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }
  // the light of its eyes, over everything it wears
  function eyes(t) {
    const g = lookOf(t), h = H(t), k = Q()?.scaleAt ? Q().scaleAt(t, h) : 1, r = t.r * k, y0 = t.y - (Q()?.riseAt ? Q().riseAt(t, h) : h * .6), c = cos(g.head), s = sin(g.head), al = (GT.seen(t, h) ?? 1) * (.5 + .3 * g.puls + .25 * g.fury) * (window.ArenaDanger?.view?.(t)?.flick ?? 1), C = g.fury > .5 ? RED : '#c4a6ff', z = solid() ? 1.27 : 0; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const q of [1, -1]) { const x = .30, y = .105 * q, X1 = t.x + r * (c * x - s * y), Y1 = y0 + r * ((s * x + c * y) * (solid() ? .93 : 1) - z * UP * 1.12); glow(X1, Y1, r * (.20 + .10 * g.fury), C, al); glow(X1, Y1, r * .085, '#ffffff', al * .9); if (g.fury > .4 && running && rnd() < .16) flutter('ember', X1, Y1, 4, rnd(-14, 14), rnd(-14, 14), rnd(30, 70), rnd(1.2, 2.2), '#ff7a3a', rnd(.5, .9)); }
    ctx.restore();
  }
  const prevFx = drawEffects;
  drawEffects = function () {
    try { const G = giants(); if (G.length) { if (solid()) Q()?.drawTall?.(ctx); else for (const t of G) { flatGiant(t); flatFist(t); flatPunch(t); } for (const t of G) eyes(t); } } catch (e) { console.error(e); }
    return prevFx.apply(this, arguments);
  };

  if (document.documentElement.dataset.arenaModels !== 'v7') { const PrevTop = Top; Top = class Top extends PrevTop { draw() { if (!isTitan(this) || this.out || this.burst) return super.draw(); const h = H(this); if (h <= 16) return super.draw(); GT.shade(ctx, this, h); } }; }

  /* ======================================== its weight on the arena ======================================== */
  const hash = (i, j) => { const q = sin(i * 127.1 + j * 311.7) * 43758.5453; return q - floor(q); }, CELL = coarse ? 50 : 44;
  // loose stones: they lie everywhere, rise as the giant comes near, and drop when its foot does
  function stones(t, over) {
    if (reduced) return; const per = TUNE.stride[t.gtRage ? 1 : 0], q = t.gtN && !t.mvPh ? 1 - clamp(t.gtT / per, 0, 1) : .7, lift = t.gtDrop || H(t) > 3 ? 0 : smooth((q - .10) / .7), R = t.r + 118, i0 = floor((t.x - R) / CELL), i1 = floor((t.x + R) / CELL), j0 = floor((t.y - R) / CELL), j1 = floor((t.y + R) / CELL), T = now();
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const a = hash(i, j), b = hash(i + 57, j - 31), x = (i + .15 + .7 * a) * CELL, y = (j + .15 + .7 * b) * CELL, d = hypot(x - t.x, y - t.y); if (d > R || d < t.r * .95 || hypot(x - W / 2, y - H0 / 2) > outerR - 6) continue; const k = 1 - (d - t.r) / 118, w = 1.1 + 2.9 * pow(hash(i - 11, j + 7), 2), h = 26 * k * lift * (.55 + .45 * a) + (lift > .3 ? 1.4 * sin(T * 5 + a * 20) * k : 0);
      if (!over) { ctx.fillStyle = `rgba(2,1,8,${.34 + .22 * k})`; ctx.beginPath(); ctx.ellipse(x + h * .35, y + h * .40 + w * .4, w * 1.15, w * .75, 0, 0, TAU); ctx.fill(); continue; }
      const Y = y - max(0, h) * .6, s = a * 6 + T * (h > 2 ? (b - .5) * 3 : 0); ctx.fillStyle = h > 3 ? '#564d70' : '#3a3450'; ctx.beginPath(); for (let n = 0; n < 5; n++) { const e = s + n * TAU / 5, o = w * (.55 + .75 * hash(i + n, j - n)); ctx[n ? 'lineTo' : 'moveTo'](x + cos(e) * o * 1.25, Y + sin(e) * o * .85); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = `rgba(214,200,255,${.25 + .35 * k})`; ctx.lineWidth = .6; ctx.beginPath(); ctx.moveTo(x - w * .8, Y - w * .2); ctx.lineTo(x - w * .1, Y - w * .62); ctx.lineTo(x + w * .6, Y - w * .35); ctx.stroke();
    }
  }
  function gaze(t) {                                                                                          // two beams from its eyes, and what stands in them throws a long shadow
    const f = foeOf(t); if (!f || !alive(f) || t.gtDrop || H(t) > 6 || f.phaseInvisible) return; const g = lookOf(t), C = g.fury > .5 ? '#ff6a3a' : '#b99bff', p = clamp(f.gtPress || 0, 0, 1), c = cos(g.head), s = sin(g.head), d = hypot(f.x - t.x, f.y - t.y), far = clamp(1 - (d - t.r) / 330, .25, 1), k = (.10 + .20 * p) * far * (1 + .5 * g.puls);
    ctx.globalCompositeOperation = 'lighter'; for (const q of [1, -1]) { const x0 = t.x + t.r * (c * .5 - s * .10 * q), y0 = t.y + t.r * (s * .5 + c * .10 * q), a = atan2(f.y - y0, f.x - x0), L = hypot(f.x - x0, f.y - y0) + f.r * .8, w = f.r * 1.15; const G = ctx.createLinearGradient(x0, y0, x0 + cos(a) * L, y0 + sin(a) * L); G.addColorStop(0, rgba(C, k * 1.5)); G.addColorStop(.75, rgba(C, k)); G.addColorStop(1, rgba(C, 0)); ctx.fillStyle = G; ctx.beginPath(); ctx.moveTo(x0 - sin(a) * 2.5, y0 + cos(a) * 2.5); ctx.lineTo(x0 + cos(a) * L - sin(a) * w, y0 + sin(a) * L + cos(a) * w); ctx.lineTo(x0 + cos(a) * L + sin(a) * w, y0 + sin(a) * L - cos(a) * w); ctx.lineTo(x0 + sin(a) * 2.5, y0 - cos(a) * 2.5); ctx.closePath(); ctx.fill(); }
    glow(f.x, f.y, f.r * 2.5, C, (.16 + .34 * p) * far); ctx.globalCompositeOperation = 'source-over';
    const a = atan2(f.y - t.y, f.x - t.x), L = f.r * (1.4 + 3.4 * far * (.35 + .65 * p)), G = ctx.createLinearGradient(f.x, f.y, f.x + cos(a) * L, f.y + sin(a) * L); G.addColorStop(0, `rgba(2,1,8,${.30 + .42 * p})`); G.addColorStop(1, 'rgba(2,1,8,0)'); ctx.fillStyle = G; const nx = -sin(a), ny = cos(a), w = f.r * .92, w2 = f.r * 1.5; ctx.beginPath(); ctx.moveTo(f.x + nx * w, f.y + ny * w); ctx.lineTo(f.x + cos(a) * L + nx * w2, f.y + sin(a) * L + ny * w2); ctx.lineTo(f.x + cos(a) * L - nx * w2, f.y + sin(a) * L - ny * w2); ctx.lineTo(f.x - nx * w, f.y - ny * w); ctx.closePath(); ctx.fill();
  }
  UNDER[KEY] = t => {
    const g = lookOf(t), high = H(t), C = g.fury > .5 ? RED : CALM, T = now(), up = clamp(1 - high / 60, 0, 1);
    if (up > .02 || t.gtDrop) { const n = t.gtDrop ? clamp((t.bbAge || 0) / .7, 0, 1) : 1; ctx.fillStyle = `rgba(${floor(7 + 13 * g.fury)},3,${floor(20 - 8 * g.fury)},${(.30 + .08 * g.puls) * n})`; ctx.fillRect(-60, -60, W + 120, H0 + 120); }
    if (up > .02) {
      // the floor goes dark and sinks: wide, soft, and deepest right under it
      const R = t.r + TUNE.field.R[t.gtRage ? 1 : 0] * .92, a = (.62 + .08 * g.fury + .14 * g.puls) * up, G = ctx.createRadialGradient(t.x, t.y, t.r * .7, t.x, t.y, R); G.addColorStop(0, `rgba(4,1,12,${a})`); G.addColorStop(.42, `rgba(5,2,15,${a * .60})`); G.addColorStop(.8, `rgba(6,2,16,${a * .20})`); G.addColorStop(1, 'rgba(6,2,16,0)'); ctx.fillStyle = G; ctx.beginPath(); ctx.arc(t.x, t.y, R, 0, TAU); ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const q = 1 - (T * (.34 + .22 * g.fury) + i / 3) % 1, e = t.r * 1.02 + (R - t.r) * q; ctx.strokeStyle = rgba(C, (1 - q) * min(1, q * 5) * (.15 + .16 * g.fury) * up); ctx.lineWidth = 1 + 2.4 * (1 - q); ctx.beginPath(); ctx.arc(t.x, t.y, e, 0, TAU); ctx.stroke(); } ctx.restore();
      ctx.save(); gaze(t); ctx.restore(); ctx.save(); stones(t, 0); ctx.restore(); if (t.gtF === 1 || t.gtF === 2) { ctx.save(); aim(t); ctx.restore(); }
      // the fists throw their own shadows, darker the lower they are
      if (solid()) for (const k of [1, -1]) { const q = arm(g, k)[0], h = clamp((.27 - q) / 1.4, 0, 1), [x, y] = fist(t, k, 1.10 - .35 * h, .88), o = t.r * h * .55, w = t.r * (.36 + .22 * h), G2 = ctx.createRadialGradient(x + o, y + o, 0, x + o, y + o, w); G2.addColorStop(0, `rgba(2,1,8,${.66 * (1 - .55 * h) * up})`); G2.addColorStop(.6, `rgba(2,1,8,${.42 * (1 - .55 * h) * up})`); G2.addColorStop(1, 'rgba(2,1,8,0)'); ctx.fillStyle = G2; ctx.beginPath(); ctx.arc(x + o, y + o, w, 0, TAU); ctx.fill(); }
    }
    // its three shock waves run through the floor: a dark trough behind a bright crest
    for (const w of t.colossusShockwaves || []) { if (!(w.age >= 0) || !(w.radius > 4)) continue; const k = clamp(w.pulse ?? 1, 0, 1), b = 20 + 12 * k, R = w.radius, G = ctx.createRadialGradient(w.x, w.y, max(0, R - b * 1.7), w.x, w.y, R + b * .5); G.addColorStop(0, 'rgba(3,1,10,0)'); G.addColorStop(.52, `rgba(3,1,10,${.62 * k})`); G.addColorStop(.70, rgba(C, .50 * k)); G.addColorStop(.80, `rgba(255,248,232,${.92 * k})`); G.addColorStop(1, rgba(C, 0)); ctx.fillStyle = G; ctx.beginPath(); ctx.arc(w.x, w.y, R + b * .5, 0, TAU); ctx.arc(w.x, w.y, max(0, R - b * 1.7), 0, TAU, true); ctx.fill(); if (!reduced && k > .1) for (let i = 0; i < 2; i++) { const a = rnd(TAU); if (hypot(w.x + cos(a) * R - W / 2, w.y + sin(a) * R - H0 / 2) < outerR) puff(w.x + cos(a) * R, w.y + sin(a) * R, 2, cos(a) * 50, sin(a) * 50, rnd(6, 11), DUST, .55, .30); } }
  };
  /* where the fist will strike: a piece of the floor lights up from the giant outwards. Whoever leaves it in time is not hit */
  function aim(t) {
    const F = TUNE.fist, q = t.gtF === 2 ? 1 : clamp(t.gtFt / t.gtFw, 0, 1), a = t.gtFa, r0 = t.r * .9, r1 = t.r + F.reach + 20, R = lerp(r0, r1, easeOut(q)), hot = t.gtRage ? '#ff3c1a' : '#ff8a3c', lock = t.gtF === 2 || t.gtFw - t.gtFt < F.lock;
    const path = (A, B) => { ctx.beginPath(); ctx.arc(t.x, t.y, B, a - F.arc, a + F.arc); ctx.arc(t.x, t.y, A, a + F.arc, a - F.arc, true); ctx.closePath(); }, G = ctx.createRadialGradient(t.x, t.y, r0, t.x, t.y, r1); G.addColorStop(0, rgba(hot, .10 + .30 * q)); G.addColorStop(1, rgba(hot, .04 + .26 * q)); path(r0, R); ctx.fillStyle = G; ctx.fill();
    ctx.globalCompositeOperation = 'lighter'; path(r0, r1); ctx.strokeStyle = rgba(lock ? '#fff1c8' : hot, .35 + .55 * q); ctx.lineWidth = lock ? 3 : 1.8; if (!lock) { ctx.setLineDash([9, 7]); ctx.lineDashOffset = -now() * 70; } ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = rgba('#ffe2b0', .75 * q); ctx.lineWidth = 2.6; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { const o = (now() * 2.2 + i / 3) % 1, x = lerp(r0, r1 - 8, o), w = 9 + 6 * o; ctx.globalAlpha = sin(o * PI) * (.4 + .6 * q); ctx.beginPath(); ctx.moveTo(t.x + cos(a) * x - sin(a) * w, t.y + sin(a) * x + cos(a) * w); ctx.lineTo(t.x + cos(a) * (x + 11), t.y + sin(a) * (x + 11)); ctx.lineTo(t.x + cos(a) * x + sin(a) * w, t.y + sin(a) * x - cos(a) * w); ctx.stroke(); } ctx.globalAlpha = 1;
  }
  // a top that flies from its fist drags the air along
  function flight(f) {
    const v = hypot(f.vx || 0, f.vy || 0); if (v < 80 || f.dgRim > 0) return; const a = atan2(f.vy, f.vx), q = clamp(v / 320, .3, 1.2), y = f.y - (Q()?.riseAt ? Q().riseAt(f, H(f)) : 0), c = cos(a), s = sin(a), T = now(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const o = (i - 3) / 3, L = f.r * (2.2 + 3.4 * q) * (1 - .55 * abs(o)) * (.75 + .25 * sin(T * 47 + i * 2.1)), x0 = f.x - c * f.r * .7 - s * o * f.r * .95, y0 = y - s * f.r * .7 + c * o * f.r * .95, G = ctx.createLinearGradient(x0, y0, x0 - c * L, y0 - s * L); G.addColorStop(0, rgba(i & 1 ? '#ffd9a0' : '#ffffff', .85 * q)); G.addColorStop(1, 'rgba(255,170,90,0)'); ctx.strokeStyle = G; ctx.lineWidth = 3.4 - 1.6 * abs(o); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 - c * L, y0 - s * L); ctx.stroke(); }
    ctx.strokeStyle = `rgba(255,240,214,${.75 * q})`; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(f.x + c * 3, y + s * 3, f.r * 1.45, a - .95, a + .95); ctx.stroke();
  }
  /* the rival under its weight: it trembles, and the air itself seems to press down on it */
  const shook = new WeakMap();
  ABOVE[KEY] = t => {
    if (H(t) < 60) { ctx.save(); stones(t, 1); ctx.restore(); } const C = t.gtRage ? '#ff9a6a' : '#cdb8ff', T = now();
    for (const f of tops) if (f.gtFlung > time && teamOf(f) !== teamOf(t) && alive(f)) { ctx.save(); flight(f); ctx.restore(); }
    for (const f of tops) {
      const p = f.gtPress || 0; if (teamOf(f) === teamOf(t) || !alive(f) || p < .12) continue; const ms = performance.now(); if (p > .25 && !reduced && ms - (shook.get(f) || 0) > 70) { shook.set(f, ms); const a = rnd(TAU); I?.rattle?.(f, cos(a), sin(a), .35 + 1.25 * p, .06); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; for (let i = 0; i < 7; i++) { const q = (T * (1.5 + .25 * (i % 3)) + i * .371) % 1, a = i * 2.4, x = f.x + cos(a) * f.r * (.35 + .75 * ((i * .37) % 1)), y1 = f.y + sin(a) * f.r * .5 - (1 - q) * 62 - 4, L = 9 + 13 * p; ctx.strokeStyle = rgba(C, sin(q * PI) * .62 * p); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y1 - L); ctx.lineTo(x, y1); ctx.stroke(); } ctx.restore();
    }
  };

  /* ======================================== what happens ======================================== */
  // cracks that stay in the floor until the next battle
  function scars(x, y, n, len, w = 1.3) { if (!I?.groove) return; I.dent?.(x, y, 5 + len * .12, .62); const a0 = rnd(TAU); for (let i = 0; i < n; i++) { let a = a0 + i / n * TAU + rnd(-.3, .3), px = x + cos(a) * 3, py = y + sin(a) * 3; const k = 3 + floor(rnd(2.99)); for (let j = 0; j < k; j++) { a += rnd(-.55, .55); const l = len / k * rnd(.7, 1.3), qx = px + cos(a) * l, qy = py + sin(a) * l; I.groove(px, py, qx, qy, w * (1 - j / k * .7), .62); px = qx; py = qy; } } }
  const heavy = (x, y, amp, roll = 0, push = 0) => { const f = 1; kick(0, 1, amp * f, (x < W / 2 ? -1 : 1) * roll, push); };
  const buzz = p => { if (reduced || !navigator.vibrate || window.ArenaSound && !window.ArenaSound.on) return; try { navigator.vibrate(p); } catch (_) { } };

  TRAIT.titanStep = (t, f, e) => {
    const g = lookOf(t), k = e.n & 1 ? 1 : -1, [x, y] = fist(t, k), near = clamp(e.near || 0, 0, 1), F = foeOf(t); g.puls = 1; arm(g, k)[0] = .27; if (e.both) { arm(g, -k)[0] = .27; const [x2, y2] = fist(t, -k); dustRing(x2, y2, t.r * .22, 74 + 40 * near, N(9), DUST, .34, .75); scars(x2, y2, 6, 22); front(t.x, t.y, t.r * .8, t.r * 3.6, '#ffe2b0', .5, .16, .9); }
    dustRing(x, y, t.r * .22, 74 + 40 * near, N(9), DUST, .34, .75); front(x, y, 6, 74 + 46 * near, e.rage ? '#ffb08a' : '#cbb6ff', .46, .18, .85); shower(x, y, 3, 0, TAU, N(9), 50, 190, ['#fff3d2', '#ffd08a', css(t)], .45, 1.2, .8); if (solid() && !reduced) rocks(x, y, 2, .55, PALETTE(STONE), 70, 150);
    scars(x, y, 5, 15 + 10 * near); heavy(x, y, 6.5 + 6 * near, .004 + .006 * near, .010 + .014 * near); quake(1.5 + 2.5 * near); I?.rattle?.(t, 0, 1, 1.6, .06); if (near > .35) buzz(floor(10 + 16 * near)); if (near > .55 && F) look(t, F, 760, 2.2);
  };
  TRAIT.titanLand = t => {
    const x = t.x, y = t.y, r = t.r, C = CALM, g = lookOf(t); g.puls = 1; g.L[0] = g.R[0] = .27; g.plant = now() + .5;
    slow(170, .04, 420); heavy(x, y, 26, .022, .07); quake(16); buzz([60, 30, 90]); crater(x, y, r * .9, C, 1.25); scars(x, y, 13, 74, 2.1); for (const k of [1, -1]) scars(...fist(t, k), 6, 26);
    after(.05, () => front(x, y, r, r * 5.4, '#ffe9c0', .8, .15, .9)); after(.16, () => front(x, y, r, r * 4.2, C, .8, .14, .8)); dustRing(x, y, r * .9, 260, N(26), DUST, .42, 1.3); if (solid()) rocks(x, y, 11, 1.15, PALETTE(STONE), 210, 300);
    const O = window.ArenaOverlay; if (O && !reduced && !O.cuts.length) O.cuts.push({ t, c: { ...t.c }, morph: t.morphMode, label: '巨神降臨', css: C, team: teamOf(t), at: performance.now(), dur: 1250 }); else word('巨神降臨', x, y - r * 2.1, '#d9c8ff', 1.7, 1.3);
  };
  TRAIT.titanLeap = t => { const x = t.x, y = t.y; heavy(x, y, 12, .008, .02); dustRing(x, y, t.r * .8, 170, N(16), DUST, .38, .9); front(x, y, t.r * .6, t.r * 3.4, css(t), .5, .18, .9); scars(x, y, 8, 34, 1.6); if (solid()) rocks(x, y, 5, .8, PALETTE(STONE), 120, 240); quake(6); look(t, foeOf(t), 1500, 1.7); };
  TRAIT.titanCrash = (t, f, e) => {
    const x = t.x, y = t.y, r = t.r, C = css(t); lookOf(t).puls = 1; slow(e.n ? 190 : 120, .04, 380); heavy(x, y, 24, .020, .06); quake(15); buzz([50, 25, 70]); crater(x, y, r * .85, C, 1.1); scars(x, y, 12, 62, 2); for (const k of [1, -1]) scars(...fist(t, k), 5, 22); dustRing(x, y, r * .9, 230, N(22), DUST, .40, 1.2); if (solid()) rocks(x, y, 9, 1.05, PALETTE(STONE), 190, 290); if (e.n) word('天墜！', x, y - r * 1.9, '#ffe2a8', 1.5, 1);
  };
  TRAIT.titanRage = t => {
    const x = t.x, y = t.y, r = t.r; slow(320, .22, 420); quake(14); buzz([40, 30, 40, 30, 90]); heavy(x, y, 14, .016, .06); look(t, foeOf(t), 1500, 2.05); word('震怒！', x, y - r * 2.1, '#ff8a5a', 1.8, 1.4);
    for (let i = 0; i < 4; i++) after(i * .13, () => { front(t.x, t.y, r * .8, r * (4.4 + i * .5), i % 2 ? '#ffd0a0' : RED, .75, .13, .95 - i * .12); kick(rnd(-1, 1), rnd(-1, 1), 6, 0, 0); }); dustRing(x, y, r, 240, N(22), DUST, .36, 1.1); scars(x, y, 10, 50, 1.7);
    for (let i = 0; i < N(34); i++) { const a = rnd(TAU), d = r * rnd(.6, 2); flutter('ember', x + cos(a) * d, y + sin(a) * d, 3, cos(a) * rnd(10, 90), sin(a) * rnd(10, 90), rnd(50, 170), rnd(1.6, 3.2), i % 3 ? '#ff6a2a' : '#ffc06a', rnd(.8, 1.7)); }
    screen.red = 1;
  };
  TRAIT.titanPress = (t, f, e, call, throttle) => { const b = e.b; if (b && (!throttle || throttle('press', 2600))) word('威壓', b.x, b.y - b.r * 1.9, t.gtRage ? '#ffb08a' : '#d9c8ff', 1.05, 1); };
  /* ---------- 揮拳 ---------- */
  const punch = (t, x = 1.12, y = .86) => { const g = lookOf(t), k = t.gtFs, A = arm(g, k); return fist(t, k, x + (A[2] || 0) + (g.dx || 0), y); };
  TRAIT.titanWind = (t, f, e) => {
    const C = t.gtRage ? '#ff7a3a' : '#ffc27a', dur = e.dur || .5, n = t.gtFs; let last = 0; look(t, foeOf(t), 1100, 1.95);
    scene({ dur, over(s) { if (!alive(t) || t.gtF !== 1 || t.gtFs !== n) return; const p = s.t / s.dur, [x, y] = punch(t); ctx.globalCompositeOperation = 'lighter'; glow(x, y, t.r * (.35 + .45 * p), C, .25 + .55 * p); ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { const o = (p * 2.4 + i / 3) % 1, r = t.r * lerp(1.05, .28, o); ctx.strokeStyle = rgba(i ? C : '#ffffff', .85 * sin(o * PI) * p); ctx.lineWidth = 3 - 1.4 * o; const b = i * 2.1 + s.t * 5; ctx.beginPath(); ctx.arc(x, y, r, b, b + 2.2); ctx.stroke(); } if (!reduced && s.t - last > .05) { last = s.t; const b = rnd(TAU), d = t.r * rnd(.5, .9); flutter('ember', x + cos(b) * d, y + sin(b) * d, 4, -cos(b) * 70, -sin(b) * 70, 20, rnd(1.2, 2.2), C, .35); } } });
  };
  TRAIT.titanSwing = (t, f, e) => { const a = t.gtFa, s = t.gtFs, C = t.gtRage ? '#ff8a4a' : '#ffe0b0', r = t.r; for (let i = 0; i < 3; i++) X.slash(t.x, t.y, 16 + i * 6, r * (1.42 + i * .26), a + s * (1.35 - i * .12), a + s * (.42 - i * .10), r * (.045 + i * .012), i === 1 ? '#ffffff' : C, .22); kick(cos(a), sin(a), 6, s * .006, .01); dustRing(t.x - cos(a) * r * .5, t.y - sin(a) * r * .5, r * .5, 90, N(8), DUST, .28, .6); };
  TRAIT.titanFist = (t, f, e) => {
    const b = e.b, a = atan2(e.uy, e.ux), x = e.x, y = e.y, C = css(t), r = t.r; lookOf(t).puls = 1; const g = arm(lookOf(t), t.gtFs); g[2] = .74; g[0] = -.02;
    slow(230, .035, 420); kick(e.ux, e.uy, 27, t.gtFs * .020, .075); quake(16); buzz([70, 20, 60]); flash(x, y, r * 1.5, '#fff0d0', .24); flash(x, y, r * .8, '#ffffff', .16);
    front(x, y, 8, r * 2.3, '#ffffff', .30, .22, .95); front(x, y, 8, r * 3.1, '#ffd08a', .46, .17, .9); front(x, y, 6, r * 1.7, C, .55, .14, .8); shower(x, y, 12, a, .95, N(34), 190, 620, ['#ffffff', '#ffe6b0', '#ffb45a', C], .7, 2.1, .8); dustRing(x, y, r * .4, 230, N(18), DUST, .40, 1); if (solid()) rocks(x, y, 7, .8, PALETTE(STONE), 190, 260);
    scars(x, y, 9, 40, 1.7); for (let i = 0; i < N(9); i++) { const q = a + rnd(-.5, .5), v = rnd(120, 330); puff(x, y, rnd(3, 12), cos(q) * v, sin(q) * v, rnd(8, 15), i % 3 ? DUST : '#fff0d8', rnd(.4, .8), .34, 2.6); }
    word('打飛！', b.x + e.ux * 16, b.y + e.uy * 16 - b.r * 2.4, '#ffe2a8', 1.6, 1.05); screen.red = max(screen.red, .45); look(t, b, 1000, 1.7);
  };
  TRAIT.titanWhiff = t => { const a = t.gtFa, x = t.x + cos(a) * t.r * 1.75, y = t.y + sin(a) * t.r * 1.75; dustRing(x, y, 8, 96, N(8), DUST, .28, .7); front(x, y, 5, 60, '#d8c8ff', .34, .14, .6); kick(cos(a), sin(a), 5, 0, 0); word('揮空', x, y - 26, '#c9bddf', .95, .7); };
  TRAIT.titanWaver = (t, f, e) => { const x = t.x + (e.ux || 0) * t.r * -1, y = t.y + (e.uy || 0) * t.r * -1; slow(140, .06, 280); quake(10); front(x, y, 8, t.r * 2, '#bfe6ff', .4, .18, .9); shower(x, y, 10, rnd(TAU), TAU, N(20), 120, 340, ['#ffffff', '#bfe6ff', '#ffd08a'], .55, 1.6, .9); word('架勢被撞歪！', t.x, t.y - t.r * 1.9, '#bfe6ff', 1.25, 1); };
  TRAIT.titanWind.plain = () => { }; TRAIT.titanFist.plain = (t, e, call) => { slow(170, .05, 300); quake(14); call?.('打飛！', e.b.x, e.b.y - e.b.r * 2.4, '#ffe2a8', 1.5); }; TRAIT.titanWhiff.plain = () => quake(3); TRAIT.titanWaver.plain = (t, e, call) => { quake(8); call?.('架勢被撞歪！', t.x, t.y - t.r * 1.9, '#bfe6ff', 1.2); };
  // thrown against the wall: the wall remembers it
  if (I?.event) { const prev = I.event; I.event = e => { prev(e); try { if (e.type === 'wall' && e.a?.gtFlung > time - .15 && (e.power || 0) > 90 && true) slam(e); } catch (x) { console.error(x); } }; }
  const slammed = new WeakMap(); function slam(e) { const f = e.a, ms = performance.now(), a = atan2(-e.uy, -e.ux), q = clamp(e.power / 260, .4, 1.3); if (ms - (slammed.get(f) || 0) < 700) return; slammed.set(f, ms); kick(e.ux, e.uy, 12 + 10 * q, .012, .03); quake(8 + 6 * q); buzz(40); for (let i = 0; i < 2; i++) front(e.x, e.y, 6, 90 + 70 * q + i * 36, i ? '#ffd08a' : '#ffffff', .4 + i * .12, .18, .9 - i * .2); shower(e.x, e.y, 9, a, 1.3, N(24), 140, 430, ['#ffffff', '#ffe0a8', '#ffb45a'], .6, 1.8, .9); dustRing(e.x, e.y, 8, 150, N(12), '#c2b8c8', .34, .9); scars(e.x - e.ux * 7, e.y - e.uy * 7, 7, 30, 1.6); }
  TRAIT.titanStep.plain = (t, e) => { quake(2 + 2 * (e.near || 0)); }; TRAIT.titanLand.plain = (t, e, call) => { quake(14); slow(150, .05, 300); call?.('巨神降臨', t.x, t.y - t.r * 2, '#d9c8ff', 1.5); }; TRAIT.titanCrash.plain = () => { quake(13); slow(110, .05, 260); }; TRAIT.titanRage.plain = (t, e, call) => { quake(12); call?.('震怒！', t.x, t.y - t.r * 2, '#ff8a5a', 1.6); screen.red = 1; }; TRAIT.titanLeap.plain = () => quake(5); TRAIT.titanPress.plain = (t, e, call) => { if (e.b) call?.('威壓', e.b.x, e.b.y - e.b.r * 1.9, '#d9c8ff', .9); };
  const golem = P.titan;                                                        // the golem's great move has the same name: its performance must survive
  P.titan = { ...golem, hit(t, f, e) { if (t.c.shape !== 'worldpressColossus') return golem?.hit?.(t, f, e); if (e.k === 'fist') return; if (e.k === 'crush') { flash(e.x, e.y, 46, '#ffe0b0', .2); shower(e.x, e.y, 9, atan2(e.uy, e.ux), 1.8, N(22), 110, 330, ['#ffffff', '#ffd08a', css(t)], .6, 1.7); } else if (f) dustRing(f.x, f.y, f.r * .4, 60, N(6), DUST, .24, .6); } };

  /* ---------- 巨掌鎮壓: a hand of stone out of the camera ---------- */
  if (S && window.ArenaForgeKit) {
    const { Mat, round6 } = window.ArenaForgeKit, define = X.define, mats = () => ({ rock: Mat.stone('b', { tint: -.12, decal: 0 }), pale: Mat.stone('b', { tint: .07, decal: 0 }), gold: Mat.steel('accent', { rough: .2, decal: 0 }), lamp: Mat.glow('primary', .85, { decal: 0 }), iron: Mat.gunmetal('dark', { tint: .2, decal: 0 }), ember: Mat.glow('primary', .30, { decal: 0 }) });
    const sleeve = (F, { rock, pale, gold, lamp, iron, ember }, x, z, tilt) => F.move(x, 0, z, () => F.pitch(tilt, () => { F.lathe([[.27, -.10, rock], [.31, .05, rock], [.31, .10, gold], [.35, .13, gold], [.35, .20, gold], [.33, .23, pale], [.39, .40, pale], [.41, .43, gold], [.41, .50, gold], [.35, .52, gold], [.33, .46, iron], [.29, .34, iron], [.27, .16, iron], [.25, .13, iron], [.135, .125, iron], [.125, .15, ember], [.075, .15, ember], [.065, .12, iron], [0, .12, iron]], 18); F.ring(6, () => F.plate([[.345, -.030], [.405, -.030], [.405, .030], [.345, .030]], .25, .39, lamp, { bevel: .004 }), .4); }));
    // an open hand, palm down, fingers along +x; the arm goes up towards the camera
    define('palm', 1.42, F => {
      const m = mats(), { rock, pale, gold, lamp } = m; F.plate([[-.46, -.32], [.06, -.44], [.20, -.40], [.26, 0], [.20, .40], [.06, .44], [-.46, .32], [-.54, .14], [-.54, -.14]], -.05, (x, y) => .27 - y * y * .55 - max(0, x) * .16, rock, { bevel: .06, edge: pale, floor: true });
      F.plate([[-.34, -.20], [.04, -.29], [.12, 0], [.04, .29], [-.34, .20], [-.40, 0]], .16, (x, y) => .335 - y * y * .5 - max(0, x) * .1, pale, { bevel: .035, edge: gold }); F.plate([[-.26, -.026], [.02, -.05], [.06, 0], [.02, .05], [-.26, .026]], .28, .352, lamp, { bevel: .01 });
      [[-.330, -.16, .92], [-.115, -.05, 1.06], [.105, .05, 1.02], [.325, .17, .86]].forEach(([y, a, L]) => F.move(.20, y, 0, () => F.rot(a, () => { let x = 0; for (const [l, w, h] of [[.34, .108, .255], [.29, .100, .215], [.26, .090, .165]]) { const q = l * L; F.plate([[x, -w], [x + q * .86, -w * .97], [x + q, -w * .5], [x + q, w * .5], [x + q * .86, w * .97], [x, w]], -.04, (u, v) => h - v * v * 4 - (u - x) * .06, x ? pale : rock, { bevel: .030, edge: x ? gold : pale, floor: true }); x += q * .97; } })));
      F.move(-.22, -.36, 0, () => F.rot(-.95, () => { let x = 0; for (const [l, w, h] of [[.36, .125, .25], [.30, .105, .19]]) { F.plate([[x, -w], [x + l * .84, -w * .95], [x + l, -w * .4], [x + l, w * .4], [x + l * .84, w * .95], [x, w]], -.04, (u, v) => h - v * v * 4, x ? pale : rock, { bevel: .032, edge: gold, floor: true }); x += l * .97; } })); sleeve(F, m, -.44, .12, -.62);
    });
    // a closed fist, knuckles along +x
    define('titanfist', 1.30, F => {
      const m = mats(), { rock, pale, gold } = m; F.plate([[-.46, -.46], [.34, -.52], [.48, -.34], [.48, .34], [.34, .52], [-.46, .46]], -.10, (x, y) => .52 - y * y * .5, rock, { bevel: .09, edge: pale, floor: true });
      for (const y of [-.36, -.12, .12, .36]) { F.plate([[.04, y - .104], [.42, y - .106], [.54, y], [.42, y + .106], [.04, y + .104]], .36, .64 - abs(y) * .16, pale, { bevel: .045, edge: gold }); F.plate([[.42, y - .10], [.66, y - .09], [.66, y + .09], [.42, y + .10]], -.08, .40, rock, { bevel: .05, floor: true }); }
      F.plate([[-.20, -.54], [.28, -.64], [.42, -.46], [.24, -.34], [-.16, -.36]], -.08, .30, pale, { bevel: .06, floor: true }); sleeve(F, m, -.36, .30, -.50);
    });
    NEED.palm = ['palm', 'rock']; NEED.steles = ['stele', 'rock', 'titanfist'];
  }
  const handPal = t => PALETTE({ ...STONE, b: '#4c4856', primary: t.gtRage ? '#ff4a22' : '#8f6dff', a: '#d9c2ff' });
  // the shadow of the hand on the floor, in the outline of a hand
  function handShade(x, y, rot, s, a) { if (a < .01) return; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.fillStyle = '#02010a'; ctx.strokeStyle = '#02010a'; ctx.lineCap = ctx.lineJoin = 'round'; for (const [g, o] of [[.20, .26], [.10, .34], [0, .52]]) { ctx.globalAlpha = a * o; ctx.beginPath(); ctx.ellipse(-.12, 0, .44 + g, .44 + g, 0, 0, TAU); ctx.fill(); ctx.lineWidth = .20 + g; ctx.beginPath(); for (const [fy, q, L] of [[-.33, -.16, .82], [-.115, -.05, .95], [.105, .05, .92], [.325, .17, .76]]) { ctx.moveTo(.2, fy); ctx.lineTo(.2 + cos(q) * L, fy + sin(q) * L); } ctx.moveTo(-.2, -.36); ctx.lineTo(.18, -.86); ctx.stroke(); } ctx.restore(); }
  SHOT.palm = (s, t) => {
    const size = s.r * 1.42; let rot = atan2(s.y - t.y, s.x - t.x), x = s.x, y = s.y; const pal = handPal(t), FALL = .30, gone = () => s.dead || !t.mvShots.includes(s);
    scene({ dur: s.end + .8, step(q, dt) { if (!gone()) { x = s.x; y = s.y; if (s.age < s.lock) rot = turn(rot + turn(atan2(y - t.y, x - t.x) - rot) * (1 - exp(-6 * dt))); } }, floor(q) {
      const A = s.age, k = clamp(A / s.down, 0, 1), out = A < s.end ? 1 : clamp(1 - (A - s.end) / .12, 0, 1); if (gone() && A < s.down) return; ctx.globalCompositeOperation = 'source-over'; handShade(x, y, rot, size * lerp(1.95, 1.0, smooth(k)), lerp(.42, 1.25, k) * out);
      if (A < s.down) { const C = css(t), on = A > s.lock; ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(on ? '#ffd9a0' : C, .30 + .5 * k); ctx.lineWidth = on ? 2.6 : 1.8; ctx.setLineDash(on ? [] : [10, 9]); ctx.lineDashOffset = -q.t * 60; ctx.beginPath(); ctx.arc(x, y, s.r * lerp(1.9, 1.06, smooth(k)), 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
    } });
    after(max(0, s.down - FALL), () => { if (gone()) return; const seen = solid(); if (!seen) return; actor({ prop: 'palm', pal, x, y, s: size, rot, dur: 9, in: .10, out: .16, layer: 'over', shadow: 0, rim: css(t), rimA: .015, step(a) { const A = s.age, down = A < s.down ? 1 - easeIn(clamp((A - s.down + FALL) / FALL, 0, 1)) : 0, lift = A > s.end || gone() ? easeIn(clamp((a.up = (a.up || 0) + .09), 0, 1)) : 0, h = down + lift; if ((gone() || A > s.end) && a.dur > a.age + .4) a.dur = a.age + .4; a.x = x; a.y = y; a.rot = rot; a.h = 4 + 470 * h; a.s = size * (1 + 2.1 * h); a.lean = .16 * h; a.prec = rot + PI; } }); });
  };
  // flat: the picture of the hand, large while it is still high. In the simplest mode there is no staging at all, so its shadow comes from here, too
  PLAIN.palm = (s, t) => {
    const size = s.r * 1.42, rot = atan2(s.y - t.y, s.x - t.x), k = clamp(s.age / s.down, 0, 1); if (!window.ArenaStageKit) { if (s.age < s.end) handShade(s.x, s.y, rot, size * lerp(1.95, 1, smooth(k)), lerp(.42, 1.25, k)); if (k < 1) { ctx.strokeStyle = rgba(css(t), .4 + .4 * k); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * lerp(1.9, 1.06, smooth(k)), 0, TAU); ctx.stroke(); } }
    const down = s.age < s.down ? 1 - easeIn(clamp((s.age - s.down + .30) / .30, 0, 1)) : s.age > s.end ? easeIn(clamp((s.age - s.end) / .12, 0, 1)) : 0; if (s.age < s.down - .30) return; ctx.translate(s.x, s.y); ctx.rotate(rot); flatPic('palm', size * (1 + 2.1 * down), 1 - down * .75);
  };
  const fists = new WeakMap(), flatFist = t => {
    let q = fists.get(t); if (!q && t.mvPh === 2 && t.mvId === 'steles' && t.mvT > 1.95) fists.set(t, q = { x: t.mvX, y: t.mvY, rot: atan2(t.mvY - t.y, t.mvX - t.x), at: now() }); if (!q) return; const a = now() - q.at; if (a > 1 || a < 0) return void fists.delete(t);
    const d = a < .30 ? 1 - easeIn(a / .30) : a > .78 ? easeIn((a - .78) / .22) : 0; ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); flatPic('fist', 62 * (1 + 2.2 * d), 1 - d * .8); ctx.restore();
  };
  LAND.palm = (t, e) => {
    const x = e.x, y = e.y, r = t.r, C = css(t), n = e.n; slow(n ? 170 : 90, .05, 320); heavy(x, y, n ? 22 : 15, .018, .05); quake(n ? 13 : 9); buzz(n ? [45, 20, 60] : 30); crater(x, y, r * .74, C, .95); scars(x, y, 11, 48, 1.9); dustRing(x, y, r * .8, 210, N(20), DUST, .42, 1.1); if (solid()) rocks(x, y, 8, .95, PALETTE(STONE), 170, 260); if (n) word('鎮壓！', x, y - r * 1.75, '#ffe2a8', 1.6, 1.1);
  };
  P.palm = { css: CALM, wind(t, f, sec) { gather(t, css(t), sec, { arcs: 4, css2: '#ffe2a8' }); look(t, f, 1700, 1.9); }, hit(t, f, e) { if (e.k === 'free') { front(f.x, f.y, 8, 84, '#ffe2a8', .42, .18, .9); dustRing(f.x, f.y, 6, 90, N(9), DUST, .3, .7); } else if (e.k === 'gust') dustRing(f.x, f.y, 6, 70, N(6), DUST, .26, .6); } };

  /* ---------- 界碑封場: the stones close the ring, then both fists come down in the middle ---------- */
  const oldS = P.steles || {}, oldPart = oldS.part, oldGo = oldS.go;
  P.steles = {
    ...oldS, css: oldS.css || '#ffcf7a',
    go(t, f) {
      oldGo?.(t, f); const x = t.mvX, y = t.mvY, on = () => alive(t) && t.mvPh === 2 && t.mvId === 'steles', HIT = 2.25, size = 62, pal = handPal(t), rot = atan2(y - t.y, x - t.x);
      scene({ dur: 3, step(s) { if (!on() && t.mvT < HIT - .1) s.t = 9; }, floor(s) { const k = clamp((s.t - .9) / (HIT - .9), 0, 1); if (k <= 0 || s.t > HIT + .25) return; ctx.globalCompositeOperation = 'source-over'; const R = lerp(150, 62, smooth(k)), a = lerp(.05, .84, k * k) * clamp((HIT + .25 - s.t) / .2, 0, 1), G = ctx.createRadialGradient(x, y, 4, x, y, R); G.addColorStop(0, `rgba(2,1,8,${a})`); G.addColorStop(.7, `rgba(2,1,8,${a * .82})`); G.addColorStop(1, 'rgba(2,1,8,0)'); ctx.fillStyle = G; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill(); } });
      after(HIT - .30, () => { if (!on() || !solid()) return; actor({ prop: 'titanfist', pal, x, y, s: size, rot, dur: 1.05, in: .08, out: .22, layer: 'over', rim: css(t), rimA: .015, step(a) { const d = a.age < .30 ? 1 - easeIn(a.age / .30) : a.age > .78 ? easeIn((a.age - .78) / .27) : 0; a.x = x; a.y = y; a.h = 4 + 480 * d; a.s = size * (1 + 2.2 * d); a.rot = rot; a.lean = .14 * d; a.prec = rot + PI; } }); });
    },
    part(t, f, n) { oldPart?.(t, f, n); const x = t.mvX, y = t.mvY; slow(200, .04, 420); heavy(x, y, 26, .022, .07); quake(16); buzz([60, 25, 90]); crater(x, y, t.r, css(t), 1.15); scars(x, y, 14, 76, 2.1); dustRing(x, y, t.r, 260, N(24), DUST, .42, 1.3); if (solid()) rocks(x, y, 10, 1.1, PALETTE(STONE), 210, 300); word('封場！', x, y - t.r * 1.9, '#ffe2a8', 1.6, 1.1); }
  };

  /* ======================================== the whole picture gets narrower ======================================== */
  const screen = { k: 0, red: 0, at: 0 }; GT.screen = screen;
  const over = window.ArenaOverlay;
  if (over?.draw) {
    const prev = over.draw; over.draw = function (ms) {
      try {
        const G = giants(), dt = clamp((ms - screen.at) / 1000, 0, .1); screen.at = ms; let want = 0, puls = 0, fury = 0;
        for (const t of G) { const g = lookOf(t); puls = max(puls, g.puls); fury = max(fury, g.fury); if (t.gtDrop) want = max(want, .8 * clamp((t.bbAge || 0) / .5, 0, 1)); else for (const f of tops) if (teamOf(f) !== teamOf(t)) want = max(want, .22 + .62 * (f.gtPress || 0)); if (t.mvShots?.some(s => s.k === 'palm' && s.age < s.down)) want = max(want, .7); }
        if (!running) want = 0; screen.k += (want - screen.k) * (1 - exp(-dt * 4)); screen.red = max(0, screen.red - dt * .55);
        if (screen.k > .02 && !reduced) { const a = screen.k * (.52 + .16 * puls), G2 = ctx.createRadialGradient(W / 2, H0 / 2, W * (.36 - .05 * puls * screen.k), W / 2, H0 / 2, W * .74); G2.addColorStop(0, 'rgba(4,1,12,0)'); G2.addColorStop(.55, `rgba(${floor(4 + 26 * fury)},2,12,${a * .55})`); G2.addColorStop(1, `rgba(${floor(3 + 44 * fury)},1,8,${a})`); ctx.fillStyle = G2; ctx.fillRect(0, 0, W, H0); }
        if (screen.red > .01) { const G3 = ctx.createRadialGradient(W / 2, H0 / 2, W * .22, W / 2, H0 / 2, W * .72); G3.addColorStop(0, 'rgba(255,60,20,0)'); G3.addColorStop(1, `rgba(255,50,16,${.55 * screen.red * screen.red})`); ctx.fillStyle = G3; ctx.fillRect(0, 0, W, H0); }
      } catch (e) { console.error(e); }
      return prev.apply(this, arguments);
    };
  }
  document.documentElement.dataset.titanFx = 'v11';
})();
