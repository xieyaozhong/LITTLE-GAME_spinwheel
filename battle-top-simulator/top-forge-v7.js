/* Top Forge V7 — solid 3D models for every top, built from the same blade outlines the physics uses.
   Each design below is original: a build() that forges the parts, a paint() that engraves and colours the
   upper faces, and, where the top has a mechanism, a pose() that moves its parts with the live skill state
   (wings unfold, swords slide out, clock hands stop, axes heat up…).
   Units: blade radius = 1, the tip stands on z = 0, blades meet at about z = .45. */
(() => {
  const A3 = window.Arena3D, Shapes = window.ArenaShapes; if (!A3 || !Shapes) return;
  const { Forge, Painter, Mat, TAU, clamp, lerp, smooth } = A3, { sin, cos, abs, min, max, floor, sqrt, hypot, atan2 } = Math, PI = Math.PI;
  const pol = (r, a) => [cos(a) * r, sin(a) * r], bell = (u, c, w) => { let d = abs(u - c); d = min(d, 1 - d); return d >= w ? 0 : .5 + .5 * cos(d / w * PI); };

  /* a blade outline prepared for modelling */
  function shape(key) {
    const sh = Shapes.byKey(key), n = sh.n, u = th => { let q = th / TAU * n; return q - floor(q); };
    return {
      n, key, u, rho: th => sh.rho(u(th)), at: (s, q) => (s + q) * TAU / n, sector: TAU / n, line: !!sh.def.line,
      angles(per = 22) { const us = new Set(); for (let i = 0; i < per; i++) us.add(+(i / per).toFixed(5)); if (sh.def.line) for (const [q] of sh.def.pts) us.add(+q.toFixed(5)); const l = [...us].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > .004 || sh.def.pts.some(([q]) => abs(q - v) < 1e-4)); const out = []; for (let s = 0; s < n; s++) for (const v of l) out.push((s + v) * TAU / n); return out; }
    };
  }
  const arcs = n => Array.from({ length: n }, (_, i) => i / n * TAU);
  const fan = (r0, r1, a0, a1, k = 8) => { const p = []; for (let i = 0; i <= k; i++) p.push(pol(r1, lerp(a0, a1, i / k))); for (let i = k; i >= 0; i--) p.push(pol(r0, lerp(a0, a1, i / k))); return p; };

  /* ---------- shared parts ---------- */
  const TIPS = {
    flat: [[0, 0], [.125, 0], [.15, .025], [.115, .055], [.13, .10], [.21, .13], [.245, .175]],
    ball: [[0, 0], [.045, .008], [.08, .035], [.09, .07], [.085, .10], [.19, .13], [.245, .175]],
    point: [[0, 0], [.03, .012], [.075, .06], [.10, .10], [.20, .135], [.245, .175]],
    taper: [[0, 0], [.055, 0], [.085, .03], [.10, .08], [.20, .13], [.245, .175]]
  };
  function core(F, c, { m = Mat.plastic('dark', { rough: .5 }), fin = Mat.plastic('secondary'), r = .335 } = {}) {
    const combo = String(c.combo || ''), sides = clamp(+(combo.match(/(\d+)\s*-\s*\d+/)?.[1] || 3), 1, 12) || 3, s = combo.toLowerCase();
    const tip = /rush|flat|kick/.test(s) ? 'flat' : /ball|orb/.test(s) ? 'ball' : /point|hexa/.test(s) ? 'point' : 'taper';
    F.lathe(TIPS[tip].map(([a, z], i) => [a, z, i < 3 ? Mat.plastic('white', { rough: .3, tint: -.12 }) : fin]), 24);
    F.lathe([[.0, .165, m], [r - .04, .165, m], [r, .185, m], [r, .30, m], [r - .03, .335, m], [.1, .335, m]], 36);
    F.ring(sides <= 2 ? sides * 3 : sides, () => F.plate(fan(r - .06, r + .115, -.62 / max(3, sides), .62 / max(3, sides), 4), .185, .315, fin, { bevel: .018 }), .3);
  }
  /* the metal blade ring: flat or sloped top, a sharpened bright edge all round */
  function blade(F, s, { inner = .46, z0 = .345, z1 = .50, edge = Mat.steel('metal', { rough: .13 }), m = Mat.brushed('metal'), low = Mat.gunmetal('metal', { tint: -.5 }), chamfer = .065, drop = .045, rise = null, per = 22, hollow = .015, scale = 1 } = {}) {
    const R = th => s.rho(th) * scale, up = rise ? th => rise(s.u(th), th) : () => 0;
    return F.loft(s.angles(per), [
      { r: inner, z: z0, m: low }, { r: th => R(th) - .035, z: z0, m: low }, { r: R, z: z0 + .03, m: edge },
      { r: R, z: th => z1 - drop + up(th), m: edge }, { r: th => R(th) - chamfer, z: th => z1 + up(th), m },
      { r: th => lerp(R(th) - chamfer, inner, .5), z: th => z1 - hollow + up(th) * .5, m }, { r: inner, z: z1, m }, { r: inner, z: z0, m: low }]);
  }
  /* a raised deck whose outline is any function of the blade outline */
  function deck(F, s, { inner = .38, out, z0 = .49, z1 = .575, bevel = .028, m = Mat.paint('primary'), edge = m, side = edge, per = 22, dome = 0, angles = null } = {}) {
    const R = th => out(s ? s.u(th) : 0, s ? s.rho(th) : 1, th), zt = typeof z1 === 'function' ? th => z1(s ? s.u(th) : 0, th) : () => z1;
    return F.loft(angles || s.angles(per), [{ r: R, z: z0, m: side }, { r: R, z: th => zt(th) - bevel, m: edge }, { r: th => R(th) - bevel, z: zt, m }, { r: th => lerp(R(th) - bevel, inner, .5), z: th => zt(th) + dome, m }, { r: inner, z: th => zt(th) + dome * .6, m: side }, { r: inner, z: z0, m: side }]);
  }
  /* the middle: a metal collar and the chip with the emblem. The chip turns slowly so it stays readable */
  function hub(F, { r = .29, z = .575, collar = Mat.steel('metal'), chip = Mat.plastic('dark', { coat: 1, rough: .3 }), dome = .035, notch = 0, w = .085, rim = Mat.steel('accent', { rough: .2 }) } = {}) {
    F.lathe([[r + w, z - .09, collar], [r + w, z + .012, collar], [r + w - .028, z + .042, collar], [r + .022, z + .042, collar], [r + .004, z + .02, collar], [r + .004, z - .06, collar]], 48);
    if (notch) F.ring(notch, () => F.plate([[r + w - .008, -.045], [r + w + .035, -.03], [r + w + .035, .03], [r + w - .008, .045]], z - .06, z + .02, collar, { bevel: .01 }));
    F.begin('chip', 'chip');
    F.lathe([[r - .004, z - .05, rim], [r - .004, z + .028, rim], [r - .022, z + .048, rim], [r - .040, z + .048, rim], [r - .046, z + .038, chip], [r * .55, z + .038 + dome * .7, chip], [r * .25, z + .038 + dome * .95, chip], [0, z + .038 + dome, chip]], 44);
    F.begin('body');
  }
  /* cross sections for swept parts: [across, up, material] — left edge → ridge → right edge → underside */
  const ridge = (a, b = a, u = a) => [[-1, 0, a], [0, 1, b], [1, 0, u], [0, -.35, u]];
  const slab = (m, e = m) => [[-1, 0, e], [-.8, .85, m], [.8, .85, e], [1, 0, e], [.8, -.4, e], [-.8, -.4, e]];
  const round6 = m => [[-1, 0, m], [-.62, .72, m], [0, 1, m], [.62, .72, m], [1, 0, m], [.5, -.4, m], [-.5, -.4, m]];
  const feather = (len, w, back = .35, k = 7) => { const a = [], b = []; for (let i = 0; i <= k; i++) { const t = i / k, x = t * len, hw = w * sqrt(max(0, 1 - Math.pow(t, 3.2))) * (.55 + .45 * min(1, t * 3)), y = -back * t * t * len; a.push([x, y - hw * .55]); b.unshift([x, y + hw * .75]); } return a.concat(b.slice(1)); };
  /* a leaf from point a to point b: feathers, flames, plates. bend bows it sideways, belly = where it is widest */
  const leaf = (a, b, w, bend = 0, k = 9, belly = .34, blunt = 1) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = [], R = [];
    for (let i = 0; i <= k; i++) {
      const t = i / k, q = bend * 4 * t * (1 - t), hw = w * (t < belly ? .42 + .58 * sin(t / belly * PI / 2) : Math.pow(max(0, 1 - Math.pow((t - belly) / (1 - belly), 1.6)), .8 * blunt));
      const tx = dx + -dy * bend * 4 * (1 - 2 * t), ty = dy + dx * bend * 4 * (1 - 2 * t), tl = hypot(tx, ty) || 1, cx = a[0] + dx * t - dy * q, cy = a[1] + dy * t + dx * q;
      if (i === k) { L.push([cx, cy]); break; } L.push([cx + ty / tl * hw, cy - tx / tl * hw]); R.unshift([cx - ty / tl * hw, cy + tx / tl * hw]);
    }
    return L.concat(R);
  };
  const shift = (p, x, y, a = 0) => p.map(([u, v]) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)]);
  const cone = (F, x, y, z, a, len, r, m, up = 0, seg = 8) => F.move(x, y, z, () => F.rot(a, () => F.pitch(-up, () => F.sweep([[0, r], [len * .45, r * .78], [len * .8, r * .36], [len, .003]].map(([d, q]) => ({ x: d, y: 0, z: 0, ax: 0, ay: 1, w: q, h: q })), Array.from({ length: seg }, (_, i) => { const t = PI - i / seg * TAU; return [cos(t), sin(t), m]; })))));
  /* emblem paths are drawn in a unit circle and scaled onto the chip */
  const on = (k, fn, x = 0, y = 0, a = 0) => g => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); fn(g); g.restore(); };
  const polyPath = p => g => { p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
  const star = (n, r0 = .42, r1 = 1, a0 = -PI / 2) => polyPath(Array.from({ length: n * 2 }, (_, i) => pol(i % 2 ? r0 : r1, a0 + i * PI / n)));
  const disc = (r, x = 0, y = 0) => g => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };
  const hex2 = css => { let h = css.slice(1); if (h.length === 3) h = [...h].map(q => q + q).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mixc = (a, b, k) => { const p = hex2(a), q = hex2(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], k)).toString(16).padStart(2, '0')).join(''); };

  const D = {};
  /* ---------- models are built the first time a top is shown ---------- */
  const cache = new Map(), LIMIT = 16;
  function designOf(t) { const k = Shapes.of(t).key; return D[k] ? k : 'balanced'; }
  function modelFor(t) {
    const c = t.c || {}, k = designOf(t), key = [k, c.combo, c.primary, c.secondary, c.accent, c.metal].join('|');
    let m = cache.get(key); if (m) { cache.delete(key); cache.set(key, m); return m; }
    if (!A3.boot()) return null;
    const d = D[k], F = new Forge(), low = (navigator.deviceMemory || 8) <= 3; d.build(F, c); const P = new Painter(low ? 512 : 1024); d.paint?.(P, c);
    const mesh = F.finish(), pal = palette(c, d);
    m = { ...A3.upload({ mesh, painter: P }), design: d, key: k, n: Shapes.byKey(k).n, pal, half: d.half || 1.42 };
    P.colour.width = P.relief.width = 1; cache.set(key, m);
    if (cache.size > LIMIT) { const [old, q] = cache.entries().next().value; cache.delete(old); A3.release(q); }
    return m;
  }
  function palette(c, d) {
    const p = c.primary || '#36c9ff', q = c.secondary || '#143f8f', extra = d.colours?.(c) || {};
    return [c.metal || '#d6e6f5', p, q, c.accent || '#f3fbff', extra.dark || mixc(mixc(p, q, .5), '#0b101b', .84), extra.a || mixc(p, '#ffffff', .45), extra.b || mixc(q, '#000000', .35), '#f6f8fb'];
  }
  document.addEventListener('webglcontextlost', () => cache.clear(), true);
  /* one picture of one top. o: size (px), inc (view angle), span (how far it turned during the exposure), K, lean, fx … */
  function jobOf(t, o = {}) {
    const m = modelFor(t); if (!m) return null;
    const c = t.c || {}, d = m.design, ang = +t.angle || 0, span = clamp(+o.span || 0, -2, 2), st = o.time ?? (typeof time === 'number' ? time : 0), chip = o.chip ?? ang * .06, inc = o.inc ?? .38, half = o.half || m.half;
    const K = o.K ?? (abs(span) < .015 ? 1 : clamp(Math.ceil(abs(span) * (o.size || 200) / (half * 2) / 5), 2, o.maxK || 6));
    return {
      model: m, size: o.size || 200, pal: m.pal, K, time: st, mirror: c.spin === 'L', lean: o.lean || 0, prec: +t.precession || 0,
      angle: f => ang - span * (1 - f), view: { inc, half, zoom: o.zoom || 1, ox: o.ox || 0, oy: o.oy ?? .42 * sin(inc), persp: o.persp ?? .10 },
      pose(p, q, f) { if (p.anim === 'chip') q.own = chip; d.pose?.(p, q, o.state || t, f, st, ang); }, fx: o.fx || {}
    };
  }
  function tile(t, o = {}, base = 0) {
    const j = jobOf(t, o); if (!j || !A3.draw([j], base)) return null;
    return { canvas: A3.canvas, sx: j.tx, sy: j.ty, s: j.size, half: j.view.half, tris: j.model.tris, verts: j.model.verts };
  }
  window.ArenaForge = { D, tile, jobOf, modelFor, designOf, cache };
  window.ArenaForgeKit = { D, Forge, Painter, Mat, TAU, PI, clamp, lerp, smooth, pol, bell, shape, arcs, fan, core, blade, deck, hub, ridge, slab, round6, feather, leaf, shift, cone, on, polyPath, star, disc, mixc };
})();
