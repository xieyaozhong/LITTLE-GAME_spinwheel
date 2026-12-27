/* FX kit V7 — the physical vocabulary of the battle effects.
   Everything lives in arena space with a height above the floor: sparks fly in arcs, bounce and roll out, dust
   spreads along the ground, slashes are ribbons of light, and props (swords, clock hands, rocks, fangs, ice …)
   are solid 3D models thrown, planted and shattered under gravity. Runs on the battle's own (slow-motion)
   clock with its own random numbers; it never touches the physics. */
(() => {
  const TAU = Math.PI * 2, { sin, cos, abs, min, max, sqrt, hypot, atan2, exp, PI } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const A3 = window.Arena3D, K3 = window.ArenaForgeKit, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer:coarse)').matches;
  const INC = .38, UP = sin(INC);                                             // height → how far up the screen
  let seed = 20261224; const rnd = (a = 1, b) => { seed = (seed * 1664525 + 1013904223) >>> 0; const q = seed / 4294967296; return b === undefined ? q * a : a + (b - a) * q; };
  const rgb = new Map(); const col = css => { let v = rgb.get(css); if (v) return v; const h = String(css || '#9df').replace('#', ''), n = parseInt(h.length === 3 ? h.replace(/./g, q => q + q) : h.slice(0, 6), 16) || 0; v = [n >> 16 & 255, n >> 8 & 255, n & 255]; rgb.set(css, v); return v; };
  const rgba = (css, a) => { const c = col(css); return `rgba(${c[0]},${c[1]},${c[2]},${a < 0 ? 0 : a > 1 ? 1 : a})`; };
  const easeOut = p => 1 - Math.pow(1 - clamp(p, 0, 1), 3), easeIn = p => Math.pow(clamp(p, 0, 1), 2.4), smooth = p => { p = clamp(p, 0, 1); return p * p * (3 - 2 * p); }, back = p => { p = clamp(p, 0, 1); const q = p - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };

  /* soft light, one small picture per colour */
  const glows = new Map();
  function glowSprite(css) { let s = glows.get(css); if (s) return s; s = document.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, rgba(css, 1)); r.addColorStop(.22, rgba(css, .62)); r.addColorStop(.55, rgba(css, .16)); r.addColorStop(1, rgba(css, 0)); g.fillStyle = r; g.fillRect(0, 0, 64, 64); glows.set(css, s); if (glows.size > 60) glows.delete(glows.keys().next().value); return s; }
  function glow(x, y, r, css, a = 1, sy = 1) { if (a <= .01 || r <= 0) return; const o = ctx.globalAlpha; ctx.globalAlpha = o * min(1, a); ctx.drawImage(glowSprite(css), x - r, y - r * sy, r * 2, r * 2 * sy); ctx.globalAlpha = o; }

  /* sparks: hot metal in ballistic flight, bouncing on the floor */
  const sparks = [], SP = reduced ? 60 : coarse ? 190 : 300;
  function spark(x, y, h, vx, vy, vh, css = '#ffd58a', life = .6, w = 1.3, drag = .9) { if (sparks.length >= SP) sparks.shift(); sparks.push({ x, y, h, vx, vy, vh, css, life, max: life, w, drag }); }
  function shower(x, y, h, ang, spread, n, v0, v1, css, life = .6, w = 1.3, lift = .8) { const list = Array.isArray(css) ? css : [css]; if (reduced) n = Math.ceil(n * .35); for (let i = 0; i < n; i++) { const a = ang + (rnd() - .5) * spread, v = rnd(v0, v1), up = rnd(.15, 1) * lift; spark(x, y, h, cos(a) * v, sin(a) * v, v * up, list[i % list.length], life * rnd(.6, 1.25), w * rnd(.7, 1.3)); } }
  /* dust and smoke along the floor */
  const puffs = [], PU = reduced ? 14 : 70;
  function puff(x, y, h, vx, vy, r, css, life = .8, a = .3, grow = 2.2, add = false) { if (puffs.length >= PU) puffs.shift(); puffs.push({ x, y, h, vx, vy, r, css, life, max: life, a, grow, add }); }
  function dustRing(x, y, r, v, n, css = '#a9b6c9', a = .26, life = .7) { for (let i = 0; i < n; i++) { const q = i / n * TAU + rnd(.3), k = rnd(.7, 1.2); puff(x + cos(q) * r, y + sin(q) * r, 0, cos(q) * v * k, sin(q) * v * k, rnd(5, 9), css, life * rnd(.8, 1.2), a); } }
  /* light things that flutter down: feathers, leaves, petals, notes, embers */
  const floats = [], FL = reduced ? 10 : 64;
  function flutter(kind, x, y, h, vx, vy, vh, s, css, life = 1.8) { if (floats.length >= FL) floats.shift(); floats.push({ kind, x, y, h, vx, vy, vh, s, css, life, max: life, a: rnd(TAU), w: rnd(-4, 4), p: rnd(TAU) }); }
  /* what an effect is made of ('water', 'fire', 'steel' …). It is known while a move is being performed, and whatever that
     performance starts (rings, scenes, props, things that happen later) keeps it */
  let matter = ''; const RIM = {}; const within = (m, fn) => { const o = matter; matter = m || ''; try { return fn(); } finally { matter = o; } };
  /* pressure fronts */
  const fronts = [];
  function front(x, y, r0, r1, css, life = .45, w = .22, a = .7, floor = true, squash = 1) { if (fronts.length > 14) fronts.shift(); fronts.push({ x, y, r0, r1, css, life, max: life, w, a, floor, squash, m: matter, seed: rnd(TAU) }); }
  /* ribbons of light: slashes and trails. pts [[x, y, h, w], …] fade as a whole; core = white-hot middle */
  const ribbons = [];
  function ribbon(pts, css, life = .35, a = .9, core = .5, grow = 0) { if (ribbons.length > 26) ribbons.shift(); const r = { pts, css, life, max: life, a, core, grow, cut: 0 }; ribbons.push(r); return r; }
  function slash(x, y, h, rad, a0, a1, w, css, life = .34, tilt = 0, n = 20) { const p = []; for (let i = 0; i <= n; i++) { const t = i / n, a = lerp(a0, a1, t); p.push([x + cos(a) * rad, y + sin(a) * rad, h + sin(a - tilt) * 0, w * Math.pow(sin(t * PI), .8)]); } const r = ribbon(p, css, life, 1, .55); r.sweep = .09; return r; }
  function bolt(x0, y0, h0, x1, y1, h1, css, life = .16, w = 1.6, rough = .22) { const n = 9, p = [], d = hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d, ny = (x1 - x0) / d; for (let i = 0; i <= n; i++) { const t = i / n, j = i && i < n ? (rnd() - .5) * d * rough : 0; p.push([lerp(x0, x1, t) + nx * j, lerp(y0, y1, t) + ny * j, lerp(h0, h1, t) + (rnd() - .5) * d * rough * .5, w]); } return ribbon(p, css, life, 1, .8); }
  /* floor marks: scorches, cuts, frost, painted under the tops */
  const marks = [];
  function mark(m) { if (marks.length > 12) marks.shift(); marks.push({ life: 1.6, max: m.life || 1.6, a: 1, ...m }); return m; }

  /* ---------- solid props ---------- */
  const forged = new Map(), makers = {};
  function define(name, half, build, paint) { makers[name] = { half, build, paint }; }
  function model(name) {
    let m = forged.get(name); if (m && m.alive()) return m; const d = makers[name]; if (!d || !A3 || !A3.boot()) return null;
    const F = new K3.Forge(); try { d.build(F); } catch (e) { delete makers[name]; console.error(name, e); return null; } let P = null; if (d.paint) { P = new K3.Painter(512); d.paint(P); } const gen = A3.state.gl; m = { ...A3.upload({ mesh: F.finish(), painter: P }), half: d.half, alive: () => A3.ok && gen === A3.state.gl && !m.dead }; forged.set(name, m); return m;
  }
  document.addEventListener('visibilitychange', () => { if (!A3?.ok) forged.clear(); });
  const PALETTE = (c = {}) => [c.metal || '#d6e6f5', c.primary || '#7fdcff', c.secondary || '#4a6cff', c.accent || '#ffffff', c.dark || '#141b2a', c.a || c.primary || '#9fe6ff', c.b || c.secondary || '#3b2f86', typeof c.white === 'string' ? c.white : '#f6f8fb'];
  /* an actor is one prop in flight. s = size in arena units; lean/prec tilt its long axis; vh/g make it fall */
  const actors = [];
  function actor(o) {
    if (!A3?.ok) return null; if (actors.length > (coarse ? 26 : 40)) { const i = actors.findIndex(a => !a.hold); actors.splice(max(0, i), 1); }
    const a = { x: 300, y: 300, h: 0, s: 20, rot: 0, lean: 0, prec: 0, vx: 0, vy: 0, vh: 0, g: 0, vr: 0, vl: 0, age: 0, dur: 1, in: .08, out: .2, alpha: 1, holo: 0, glow: 1, layer: 'over', blend: '', rim: null, rimA: 0, pal: PALETTE(), floor: 'none', m: matter, ...o }; if (!a.pal && !a.top) a.pal = PALETTE(); actors.push(a); return a;          // without colours one prop would keep everything else from being drawn
  }
  function stepActor(a, dt) {
    a.age += dt; if (a.step) { matter = a.m; a.step(a, dt); matter = ''; } if (a.g) a.vh -= a.g * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.h += a.vh * dt; a.rot += a.vr * dt; a.lean += a.vl * dt;
    if (a.h < 0 && a.floor !== 'none') { if (a.floor === 'bounce') { a.h = 0; a.vh = abs(a.vh) * .36; a.vx *= .55; a.vy *= .55; a.vr *= .5; a.vl *= .5; if (a.vh < 26) { a.vh = 0; a.g = 0; a.vx = a.vy = a.vr = a.vl = 0; } } else if (a.floor === 'stick') { a.h = 0; a.vx = a.vy = a.vh = a.g = a.vr = a.vl = 0; if (a.onStick) { a.onStick(a); a.onStick = null; } } }
    return a.age < a.dur;
  }
  const alphaOf = a => a.alpha * clamp(a.age / a.in, 0, 1) * clamp((a.dur - a.age) / a.out, 0, 1);
  /* draw all visible props of this frame into the shared 3D canvas, together with the tops */
  let shot = []; const BIG = coarse ? 448 : 504, AREA = coarse ? 420000 : 900000;     // largest prop picture, and how much one frame may spend on props
  function shoot(px) {
    shot = []; if (!A3?.ok) return; const jobs = [];
    for (const a of actors) {
      const al = alphaOf(a); if (al < .02 || a.s < .5) continue;
      if (a.top) {                                                            // a real top (or a piece of one) thrown through the air
        const f7 = window.ArenaForge, m7 = f7.modelFor(a.top, false); if (!m7) continue; const h7 = m7.half, sz = clamp(Math.ceil(a.s * 2 * h7 * px / 8) * 8, 32, BIG); a.top.angle = (a.bodyAngle || 0) + a.rot; a.top.precession = a.prec;
        const j = f7.jobOf(a.top, { size: sz, inc: INC, fine: false, half: h7, lean: a.lean, K: 1, oy: .45 * UP, chip: a.top.angle, time: clock, fx: { glow: a.glow, alpha: a.fade === 'light' ? 1 : al, holo: a.holo, rim: a.rim, rimA: a.rimA, tint: a.tint || null, tintA: a.tintA || 0, crack: a.crack || 0, ice: a.ice || 0 } }); if (!j) continue; j.pivot = .45; j.cut = a.cut || null;
        if (a.hidePart || a.onlyPart) { const p0 = j.pose; j.pose = (p, q, f) => { p0(p, q, f); if (p.name === a.hidePart || (a.onlyPart && p.name !== a.onlyPart)) q.hide = true; }; }
        jobs.push(j); shot.push([a, j, a.s * h7, al]); continue;
      }
      const m = model(a.prop); if (!m) continue; const half = a.half || m.half;
      const size = clamp(Math.ceil(a.s * 2 * half * px / 8) * 8, 24, BIG), rot = a.rot; if (a.clip && -a.h / a.s > half) continue;
      jobs.push({ model: m, floor: a.clip ? -a.h / a.s : undefined, size, pal: a.pal, K: 1, time: clock, mirror: a.mirrorY > 0, lean: a.lean, prec: a.prec, angle: () => rot, view: { inc: a.inc ?? INC, half, persp: a.persp ?? .08 }, pose: a.pose ? (p, q, f) => a.pose(p, q, a) : null, fx: { glow: a.glow, alpha: a.fade === 'light' ? 1 : al, holo: a.holo, rim: a.rim, rimA: a.rimA, tint: a.tint || null, tintA: a.tintA || 0, ice: a.ice || 0, heat: a.heat || 0, flash: a.flash || 0 } });
      shot.push([a, jobs[jobs.length - 1], a.s * half, al]);
    }
    let area = 0; for (const j of jobs) area += j.size * j.size; if (area > AREA) { const k = Math.sqrt(AREA / area); for (const j of jobs) if (j.size > 72) j.size = max(72, Math.ceil(j.size * k / 8) * 8); }
    if (!window.ArenaModels.prepareNow?.(px, jobs) && jobs.length && !A3.draw(jobs, A3.state.used)) shot = [];
  }
  function drawProps(layer) { for (const [a, j, r, al] of shot) { if (a.layer !== layer) continue; const y = a.y - a.h * UP; if (a.shadow && a.h > 1) { ctx.globalAlpha = .3 * al; ctx.fillStyle = '#02050c'; ctx.beginPath(); ctx.ellipse(a.x + a.h * .16, a.y + a.h * .12, a.s * .5, a.s * .3, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; } if (a.blend) ctx.globalCompositeOperation = a.blend; if (a.fade === 'light') ctx.globalAlpha = al; ctx.drawImage(A3.canvas, j.tx, j.ty, j.size, j.size, a.x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } }

  /* ---------- scenes: a skill's choreography, stepped once per frame ---------- */
  const scenes = []; function scene(o) { const s = { t: 0, dur: 1, m: matter, ...o }; scenes.push(s); s.start?.(s); if (scenes.length > 32) scenes.shift(); return s; }
  const later = []; const after = (sec, fn) => later.push([clock + sec, fn, matter]);

  let clock = 0, last = 0, lastBattle = 0;
  function clear() { sparks.length = puffs.length = floats.length = fronts.length = ribbons.length = marks.length = actors.length = scenes.length = later.length = 0; shot = []; }
  function step() {
    const now = (window.ArenaTime ? window.ArenaTime.now() : performance.now()) / 1000, dt = clamp(now - (last || now), 0, .1); last = now;
    if (typeof time === 'number') { if (time + .02 < lastBattle) clear(); lastBattle = time; } if (!tops.length) { if (actors.length || scenes.length) clear(); return 0; }
    clock += dt; for (let i = later.length - 1; i >= 0; i--) if (later[i][0] <= clock) { const [, f, m] = later[i]; later.splice(i, 1); matter = m; try { f(); } catch (e) { console.error(e); } } matter = '';
    for (let i = scenes.length - 1; i >= 0; i--) { const s = scenes[i]; s.t += dt; matter = s.m; let live = s.t < s.dur; try { if (live) s.step?.(s, dt); else s.end?.(s); } catch (e) { console.error(e); live = false; } if (!live) scenes.splice(i, 1); } matter = '';
    for (let i = actors.length - 1; i >= 0; i--) if (!stepActor(actors[i], dt)) actors.splice(i, 1);
    for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.life -= dt; if (s.life <= 0) { sparks.splice(i, 1); continue; } s.vh -= 620 * dt; const k = exp(-s.drag * dt); s.vx *= k; s.vy *= k; s.x += s.vx * dt; s.y += s.vy * dt; s.h += s.vh * dt; if (s.h < 0) { s.h = 0; s.vh = abs(s.vh) * .45; s.vx *= .62; s.vy *= .62; s.life -= .05; } }
    for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.life -= dt; if (p.life <= 0) { puffs.splice(i, 1); continue; } const k = exp(-3.2 * dt); p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.h += 9 * dt; }
    for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.life -= dt; if (f.life <= 0) { floats.splice(i, 1); continue; } f.p += dt * 5; const k = exp(-1.7 * dt); f.vx *= k; f.vy *= k; const ember = f.kind === 'ember'; f.vh += ((ember ? 26 : -34) - f.vh) * (1 - exp(-2.2 * dt)); f.x += (f.vx + sin(f.p) * (ember ? 9 : 22)) * dt; f.y += (f.vy + cos(f.p * .8) * 8) * dt; f.h = max(0, f.h + f.vh * dt); f.a += (f.h > 0 ? f.w + cos(f.p) * 3 : 0) * dt; }
    for (const L of [fronts, ribbons, marks]) for (let i = L.length - 1; i >= 0; i--) { L[i].life -= dt; if (L[i].life <= 0) L.splice(i, 1); }
    return dt;
  }

  /* ---------- drawing ---------- */
  function drawFronts(floor) { // a soft swell with a thin crest; the crest looks like what the ring is made of
    for (const f of fronts) {
      if (f.floor !== floor) continue; const p = 1 - f.life / f.max, r = lerp(f.r0, f.r1, easeOut(p)), w = max(1.5, r * f.w * (1 - p * .6)), a = f.a * (1 - p) * (1 - p); if (a < .008 || r < .5) continue; const rim = RIM[f.m], o = rim ? .55 : 1;
      const g = ctx.createRadialGradient(f.x, f.y, max(0, r - w * 1.25), f.x, f.y, r + w * .16); g.addColorStop(0, rgba(f.css, 0)); g.addColorStop(.55, rgba(f.css, a * .16 * o)); g.addColorStop(.88, rgba(f.css, a * .70 * o)); g.addColorStop(1, rgba(f.css, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, r + w * .16, 0, TAU); ctx.arc(f.x, f.y, max(0, r - w * 1.25), 0, TAU, true); ctx.fill();
      if (rim) { ctx.save(); ctx.translate(f.x, f.y); try { rim(r, p, a, w, f.css, f.seed); } catch (e) { delete RIM[f.m]; console.error(e); } ctx.restore(); }
      else { ctx.strokeStyle = rgba('#ffffff', a * .95); ctx.lineWidth = clamp(r * .045, .9, 3) * (1 - p * .55); ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, TAU); ctx.stroke(); }
    }
  }
  function strip(pts, k, n0, n1) { // one smooth outline around the ribbon
    const L = [], R = []; for (let i = n0; i <= n1; i++) { const p = pts[i], a = pts[max(n0, i - 1)], b = pts[min(n1, i + 1)], dx = b[0] - a[0], dy = (b[1] - b[2] * UP) - (a[1] - a[2] * UP), d = hypot(dx, dy) || 1, w = p[3] * k * min(1, (i - n0 + .35) / 2.4, (n1 - i + .35) / 2.4), x = p[0], y = p[1] - p[2] * UP; L.push([x - dy / d * w, y + dx / d * w]); R.push([x + dy / d * w, y - dx / d * w]); }
    ctx.beginPath(); L.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath(); ctx.fill();
  }
  function drawRibbons() { for (const r of ribbons) { const p = 1 - r.life / r.max, n = r.pts.length - 1; let n1 = n, n0 = 0; if (r.sweep) { const age = p * r.max; n1 = max(1, Math.ceil(n * clamp(age / r.sweep, 0, 1))); n0 = Math.floor(n * clamp((age - r.sweep * 1.2) / (r.max - r.sweep) * 1.1, 0, .92)); if (n0 >= n1) continue; } const a = r.a * (1 - p * p); ctx.fillStyle = rgba(r.css, a * .38); strip(r.pts, 1.9 + r.grow * p, n0, n1); ctx.fillStyle = rgba(r.css, a * .75); strip(r.pts, 1 + r.grow * p * .5, n0, n1); if (r.core) { ctx.fillStyle = rgba('#ffffff', a); strip(r.pts, r.core * (1 - p * .7), n0, n1); } } }
  function shapeFloat(f, a) {
    const s = f.s, flip = f.h > 0 ? .35 + .65 * abs(cos(f.p)) : .8; ctx.save(); ctx.translate(f.x, f.y - f.h * UP); ctx.rotate(f.a); ctx.scale(1, flip); ctx.globalAlpha = a;
    if (f.kind === 'feather') { ctx.fillStyle = f.css; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(-s * .2, -s * .42, s, -s * .06); ctx.quadraticCurveTo(-s * .1, s * .36, -s, 0); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = s * .07; ctx.beginPath(); ctx.moveTo(-s * 1.15, 0); ctx.lineTo(s * .8, -s * .04); ctx.stroke(); }
    else if (f.kind === 'leaf') { ctx.fillStyle = f.css; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * .7, s, 0); ctx.quadraticCurveTo(0, s * .7, -s, 0); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,220,.5)'; ctx.lineWidth = s * .08; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.stroke(); }
    else if (f.kind === 'petal') { ctx.fillStyle = f.css; ctx.beginPath(); ctx.moveTo(-s * .8, 0); ctx.bezierCurveTo(-s * .4, -s * .9, s * .7, -s * .8, s * .6, 0); ctx.bezierCurveTo(s * .7, s * .8, -s * .4, s * .9, -s * .8, 0); ctx.fill(); }
    else if (f.kind === 'shard') { ctx.fillStyle = f.css; ctx.beginPath(); ctx.moveTo(-s, s * .3); ctx.lineTo(s * .2, -s * .6); ctx.lineTo(s, s * .1); ctx.lineTo(0, s * .5); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.moveTo(-s, s * .3); ctx.lineTo(s * .2, -s * .6); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  let prepared = -1, frameNo = 0;
  const act = (s, k) => { ctx.save(); try { s[k](s); } catch (e) { s.t = 1e9; console.error(e); } ctx.restore(); };          // a scene that fails is dropped, the frame goes on
  function floorPass() {                                                      // under the tops
    const dt = step(); if (!tops.length) return dt; const m = ctx.getTransform(); shoot(hypot(m.a, m.b));
    ctx.save(); for (const k of marks) { const p = 1 - k.life / k.max; ctx.save(); k.draw(p, clamp(k.life / (k.max * .45), 0, 1)); ctx.restore(); }
    for (const p of puffs) if (!p.add) { const q = p.life / p.max; glow(p.x, p.y - p.h * UP, p.r * lerp(p.grow, 1, q), p.css, p.a * q, .72); }
    ctx.globalCompositeOperation = 'lighter'; drawFronts(true); for (const s of scenes) if (s.floor) act(s, 'floor'); ctx.globalCompositeOperation = 'source-over'; drawProps('floor'); ctx.restore(); return dt;
  }
  function underPass(t) { /* reserved: props just behind a top */ }
  function overPass() {                                                       // above the tops
    if (!tops.length) return; ctx.save(); drawProps('over'); for (const s of scenes) if (s.over) act(s, 'over');
    for (const f of floats) { if (f.kind === 'ember') continue; shapeFloat(f, clamp(f.life / .5, 0, 1)); }
    ctx.globalCompositeOperation = 'lighter'; drawFronts(false); for (const p of puffs) if (p.add) { const q = p.life / p.max; glow(p.x, p.y - p.h * UP, p.r * lerp(p.grow, 1, q), p.css, p.a * q); }
    drawRibbons(); for (const f of floats) if (f.kind === 'ember') { const q = f.life / f.max; glow(f.x, f.y - f.h * UP, f.s * 2.4, f.css, q); glow(f.x, f.y - f.h * UP, f.s * .8, '#fff4d8', q); }
    // sparks: a thin white-hot head and a longer, dimmer tail in the colour it cools down to
    ctx.lineCap = 'round'; const fine = 1 / Math.sqrt(window.ArenaCamera?.z || 1); for (const s of sparks) { const q = s.life / s.max, y = s.y - s.h * UP, l = .034, dx = s.vx * l, dy = (s.vy - s.vh * UP) * l, w = s.w * fine * (.35 + q * .6), a = min(1, q * 1.8); ctx.strokeStyle = rgba(s.css, a * .55); ctx.lineWidth = w * 1.25; ctx.beginPath(); ctx.moveTo(s.x, y); ctx.lineTo(s.x - dx, y - dy); ctx.stroke(); ctx.strokeStyle = q > .5 ? `rgba(255,252,240,${a})` : rgba(s.css, a); ctx.lineWidth = w * .8; ctx.beginPath(); ctx.moveTo(s.x, y); ctx.lineTo(s.x - dx * .42, y - dy * .42); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over'; ctx.restore();
  }
  window.ArenaKit = { RIM, within, get matter() { return matter; }, TAU, INC, UP, rnd, rgba, clamp, lerp, easeOut, easeIn, smooth, back, glow, spark, shower, puff, dustRing, flutter, front, ribbon, slash, bolt, mark, define, model, actor, scene, after, clear, floorPass, overPass, drawProps, PALETTE, reduced, coarse, get clock() { return clock; }, lists: { sparks, puffs, floats, fronts, ribbons, marks, actors, scenes } };
})();
