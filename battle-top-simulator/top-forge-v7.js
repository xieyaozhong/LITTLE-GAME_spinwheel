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
    flat: [[0, 0], [.118, 0], [.150, .012], [.150, .040], [.122, .055], [.122, .075], [.140, .085]],
    ball: [[0, 0], [.040, .005], [.074, .022], [.092, .050], [.084, .075], [.060, .088], [.074, .100]],
    point: [[0, 0], [.024, .004], [.040, .020], [.078, .052], [.090, .070], [.070, .082], [.080, .095]],
    taper: [[0, 0], [.052, 0], [.076, .016], [.096, .055], [.088, .072], [.070, .082], [.084, .095]]
  };
  /* what sits under the blades: the bit with its tip, the ratchet with as many arms as the combo says (3-60 …), and a ring if one is bolted on */
  function core(F, c, o = {}) {
    const P = window.ArenaPartForge, k = F.kit = P?.of(c) || {}, only = c.ptOnly || '';                     // changed parts (parts-forge-v13.js); ptOnly: 'blade' leaves all of them out, 'lock' or 'tip' builds nothing else
    if (!only || only === 'tip') k.tip ? P.tip(F, k.tip) : bit(F, c, o); if (!only || only === 'lock') k.lock ? P.lock(F, k.lock, o.r || .335) : ratchet(F, c, o);
    if (only) return; if (k.lock) F.raise(P.rise(k.lock)); if (k.ring) P.ring(F, k.ring, c);
  }
  // bit: a worn white tip, a coloured shaft with six ribs, a steel collar
  function bit(F, c, { fin = Mat.plastic('secondary') } = {}) {
    const s = String(c.combo || '').toLowerCase(), tip = /rush|flat|kick/.test(s) ? 'flat' : /ball|orb/.test(s) ? 'ball' : /point|hexa/.test(s) ? 'point' : 'taper', soft = Mat.plastic('white', { rough: .32, tint: -.10 }), steel = Mat.steel('metal', { rough: .22 }), dim = Mat.plastic('dark', { rough: .55, tint: .10 });
    F.lathe([...TIPS[tip].map(([a, z], i) => [a, z, i < 5 ? soft : fin]), [.178, .112, fin], [.196, .128, fin], [.196, .150, fin], [.172, .158, dim]], 20);
    F.ring(6, () => F.plate([[.12, -.020], [.216, -.016], [.216, .016], [.12, .020]], .104, .156, fin, { bevel: .008, floor: true }));
    F.lathe([[.205, .152, steel], [.262, .152, steel], [.272, .162, steel], [.272, .180, steel], [.262, .190, steel], [.205, .190, steel]], 24);
  }
  // ratchet: a drum with a bright belt, then the arms: stepped blocks with a lighter shoe and an engraved slot
  function ratchet(F, c, { m = Mat.plastic('dark', { rough: .5 }), fin = Mat.plastic('secondary'), r = .335 } = {}) {
    const sides = clamp(+(String(c.combo || '').match(/(\d+)\s*-\s*\d+/)?.[1] || 3), 1, 12) || 3, n = sides <= 2 ? sides * 3 : sides, w = .64 / max(3, n), steel = Mat.steel('metal', { rough: .22 });
    F.lathe([[.20, .186, m], [r - .035, .186, m], [r - .008, .200, m], [r - .008, .222, m], [r - .016, .228, steel], [r - .016, .238, steel], [r - .008, .244, m], [r, .300, m], [r - .03, .338, m], [.1, .338, m]], 28);
    F.ring(n, () => {
      F.plate(fan(r - .07, r + .075, -w, w, 5), .196, .322, m, { bevel: .012, floor: true });
      F.plate(fan(r - .01, r + .118, -w * .80, w * .80, 5), .210, .300, fin, { bevel: .016, floor: true });
      F.plate(fan(r + .112, r + .126, -w * .46, w * .46, 3), .236, .274, steel, { bevel: .005, floor: true });
    }, .3);
  }
  /* small hardware let into the metal of every blade: b = hex bolt, v / t = slot along / across the blade, d = dimple,
     o = enamel inlay in the top's own colour, a = lit arrow. Each entry is [where in the blade 0…1, how far in from the edge 0…1, kind, size]. Whatever
     a decoration covers simply stays out of sight */
  const FIT = {
    few: [[.10, .15, 'b'], [.86, .15, 'b'], [.30, .60, 'o', 1.15], [.40, .60, 'o', .92], [.485, .60, 'o', .70], [.80, .60, 'o', .92], [.05, .74, 'b']],
    some: [[.08, .60, 'b'], [.92, .15, 'b', .8], [.36, .60, 'o', .9], [.50, .60, 'o', .7]],
    many: [[.02, .56, 'b', .8], [.50, .60, 'o', .75]]
  };
  function fittings(F, s, list, where, m) {
    const steel = Mat.steel('metal', { rough: .16, tint: .12 }), hole = Mat.matte('dark', { tint: -.55, decal: 0 }), lamp = Mat.glow('primary', .55, { coat: 1 }), ink = Mat.plastic('primary', { coat: 1, rough: .16, glow: .10, decal: 0 });
    for (let i = 0; i < s.n; i++) for (const [u, q, kind, k = 1] of list) {
      if (F.k < 1 && kind === 'd') continue;
      const th = s.at(i, u), [rr, z] = where(th, q), [x, y] = pol(rr, th);
      F.move(x, y, z, () => F.rot(th, () => {
        if (kind === 'b') { F.lathe([[.026 * k, -.006, steel], [.026 * k, .006, steel], [.021 * k, .012, steel], [.013 * k, .012, steel], [.012 * k, .004, hole], [0, .004, hole]], 8); }
        else if (kind === 'd') F.lathe([[.012 * k, .000, steel], [.0085 * k, .004, hole], [0, .003, hole]], 7);
        else if (kind === 'o') F.lathe([[.0245 * k, -.004, steel], [.0245 * k, .003, steel], [.0205 * k, .0065, steel], [.0170 * k, .0065, steel], [.0155 * k, .001, hole], [.0145 * k, .001, ink], [.008 * k, .0042, ink], [0, .0052, ink]], 14);
        else if (kind === 'a') F.plate([[-.030 * k, -.018 * k], [.006 * k, -.018 * k], [.030 * k, 0], [.006 * k, .018 * k], [-.030 * k, .018 * k], [-.012 * k, 0]], -.004, .006, lamp, { bevel: .003 });
        else { const L = .044 * k, w = .0085 * k, d = kind === 't' ? PI / 2 : 0; F.rot(d, () => { F.plate([[-L - .007, -w - .004], [L + .007, -w - .004], [L + .013, 0], [L + .007, w + .004], [-L - .007, w + .004], [-L - .013, 0]], -.004, .0045, steel, { bevel: .003 }); F.plate([[-L, -w], [L, -w], [L + .006, 0], [L, w], [-L, w], [-L - .006, 0]], 0, .0056, hole, { bevel: .0008 }); }); }
      }));
    }
  }
  /* the metal blade ring, as if turned and milled from one block: a heavy hanging rim, a polished striking face,
     two bevels with a dark slit between them, a brushed top with a fine groove that follows the outline */
  /* the outline with its corners rounded off: lines cut into the metal flow along it instead of repeating every notch */
  function flowing(s, w = .15) {
    const N = 96, d = Math.max(1, Math.round(w / s.sector * N)), v = Array.from({ length: N }, (_, i) => s.rho((i + .5) / N * s.sector)); let a = v;
    for (let k = 0; k < 2; k++) a = a.map((_, i) => { let q = 0, n = 0; for (let j = -d; j <= d; j++) { const g = 1 - abs(j) / (d + 1); q += a[((i + j) % N + N) % N] * g; n += g; } return q / n; });
    return th => { const f = s.u(th) * N - .5, i = floor(f); return lerp(a[(i + N) % N], a[(i + 1 + N) % N], f - i); };
  }
  function blade(F, s, { inner = .46, z0 = .345, z1 = .50, edge = Mat.steel('metal', { rough: .13 }), m = Mat.brushed('metal'), low = Mat.gunmetal('metal', { tint: -.5 }), chamfer = .065, drop = .045, rise = null, per = 22, hollow = .015, scale = 1, fit = null, q0 = .30 } = {}) {
    const R = th => s.rho(th) * scale, up = rise ? th => rise(s.u(th), th) : () => 0, slit = Mat.gunmetal('metal', { tint: -.78, rough: .55, decal: 0 }), step = { ...edge, tint: (edge.tint || 0) + .10 }, zb = z0 - .040, ch = max(chamfer + .012, .064), top = th => z1 + up(th), foot = th => max(inner + .02, R(th) - .17);
    const at = q => th => lerp(R(th) - ch, inner, q), zt = q => th => z1 - hollow * (q < .5 ? q * 2 : (1 - q) * 2) + up(th) * (1 - q), line = th => min(.0095, max(.0035, room(th) * .05)), room = th => R(th) - ch - inner;
    const S = flowing(s), cut = th => max(inner + room(th) * .25, min(R(th) - ch - min(.03, room(th) * .2), lerp(S(th) * scale - ch, inner, q0))), dip = th => zt(q0)(th) - min(.012, room(th) * .05), shine = { ...edge, rough: .10, tint: (edge.tint || 0) + .16 };
    fittings(F, s, fit || (s.n <= 4 ? FIT.few : s.n <= 7 ? FIT.some : FIT.many), (th, q) => [at(q)(th), zt(q)(th)], m);
    return F.loft(s.angles(max(8, Math.round(min(per, max(12, Math.ceil(126 / s.n))) * F.k))), [
      { r: inner, z: z0, m: low }, { r: foot, z: z0, m: low }, { r: th => foot(th) + .030, z: zb, m: low }, { r: th => R(th) - .022, z: zb, m: edge }, { r: R, z: zb + .020, m: edge },
      { r: R, z: th => z1 - drop - .014 + up(th), m: step }, { r: th => R(th) - .022, z: th => z1 - drop + .010 + up(th), m: slit },
      { r: th => R(th) - .027, z: th => z1 - drop - .004 + up(th), m: slit }, { r: th => R(th) - .034, z: th => z1 - drop - .004 + up(th), m: edge }, { r: th => R(th) - .040, z: th => z1 - drop + .014 + up(th), m: edge },
      { r: th => R(th) - ch, z: top, m },
      { r: th => cut(th) + line(th), z: zt(q0 - .06), m: slit }, { r: th => cut(th) + line(th) * .6, z: dip, m: slit }, { r: th => cut(th) - line(th) * .5, z: dip, m: shine }, { r: th => cut(th) - line(th) * 1.7, z: zt(q0 + .06), m },
      { r: th => lerp(cut(th), inner, .46), z: zt(.62), m }, { r: inner, z: z1, m }, { r: inner, z: z0, m: low }], { crease: 26 });
  }
  /* a raised deck whose outline is any function of the blade outline */
  function deck(F, s, { inner = .38, out, z0 = .49, z1 = .575, bevel = .028, m = Mat.paint('primary'), edge = m, side = edge, per = 22, dome = 0, angles = null } = {}) {
    const R = th => out(s ? s.u(th) : 0, s ? s.rho(th) : 1, th), zt = typeof z1 === 'function' ? th => z1(s ? s.u(th) : 0, th) : () => z1;
    const lip = { ...edge, tint: clamp((edge.tint || 0) + .16, -1, 1), rough: max(.12, (edge.rough || .3) * .7) };
    return F.loft(angles || s.angles(max(8, Math.round(per * F.k))), [{ r: R, z: z0, m: side }, { r: R, z: th => zt(th) - bevel, m: lip }, { r: th => R(th) - bevel * .55, z: th => zt(th) - bevel * .30, m: lip }, { r: th => R(th) - bevel, z: zt, m }, { r: th => lerp(R(th) - bevel, inner, .5), z: th => zt(th) + dome, m }, { r: inner, z: th => zt(th) + dome * .6, m: side }, { r: inner, z: z0, m: side }]);
  }
  /* the middle: a metal collar and the chip with the emblem. The chip turns slowly so it stays readable */
  function hub(F, { r = .29, z = .575, collar = Mat.steel('metal'), chip = Mat.plastic('dark', { coat: 1, rough: .3 }), dome = .035, notch = 0, w = .085, rim = Mat.steel('accent', { rough: .2 }) } = {}) {
    const kit = F.kit || {}; if (kit.tip) rim = Mat.steel('tip', { rough: .16, decal: 0 }); if (kit.lock) window.ArenaPartForge.crown(F, kit.lock, r + .022, r + w - .012, z + .042);
    const slit = Mat.matte('dark', { tint: -.3, decal: 0 }), hi = { ...collar, rough: max(.08, (collar.rough || .24) * .6) };
    F.lathe([[r + w, z - .09, collar], [r + w, z + .004, hi], [r + w - .010, z + .016, slit], [r + w - .013, z + .010, slit], [r + w - .019, z + .010, hi], [r + w - .022, z + .024, collar], [r + w - .040, z + .042, collar], [r + .024, z + .042, hi], [r + .010, z + .030, slit], [r + .004, z + .012, slit], [r + .004, z - .06, collar]], 44, [0, 0, 0], 24);
    F.ring(26, () => F.plate([[r + w - .006, -.012], [r + w + .010, -.009], [r + w + .010, .009], [r + w - .006, .012]], z - .050, z - .006, collar, { bevel: 0 }));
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
  const cache = new Map(), LIMIT = 24, SKINS = matchMedia('(pointer:coarse)').matches ? 8 : 12, FINE = 125, inBattle = () => typeof running !== 'undefined' && (running || paused) && tops.length > 0;
  function designOf(t) { const k = Shapes.of(t).key; return D[k] ? k : 'balanced'; }
  /* every top exists twice: `fine` for the big pictures, and a lighter mesh with the same paint for the battle,
     where a triangle would be smaller than a pixel. Nothing new is built during a battle if the other twin is ready */
  function modelFor(t, fine = !inBattle()) {
    const c = t.c || {}, k = designOf(t), base = [k, c.combo, c.primary, c.secondary, c.accent, c.metal, c.pt || '', c.ptOnly || ''].join('|'), key = base + (fine ? '' : '~'), other = base + (fine ? '~' : '');
    let m = cache.get(key), twin = cache.get(other); if (!m && twin && inBattle()) { m = twin; twin = null; cache.delete(other); cache.set(other, m); return m; } if (m) { cache.delete(key); cache.set(key, m); return m; }
    if (!A3.boot()) return null;
    const dress = [k, c.primary, c.secondary, c.accent, c.metal].join('|'); let kin = twin; if (!kin) for (const q of cache.values()) if (q.dress === dress && q.skin) { kin = q; break; }      // the same top with other parts wears the same paint
    const d = D[k], F = new Forge(fine ? 1 : .48), low = (navigator.deviceMemory || 8) <= 3; d.build(F, c); window.ArenaPartForge?.seat(F, k); let P = null; if (!kin?.skin) { P = new Painter(low ? 512 : 1024); d.paint?.(P, c); }
    const mesh = F.finish(fine ? 192 : 144), pal = palette(c, d);
    m = { ...A3.upload({ mesh, painter: P, skin: kin?.skin, shade: true }), design: d, key: k, dress, n: Shapes.byKey(k).n, pal, half: d.half || 1.42, fine };
    if (P) P.colour.width = P.relief.width = 1; cache.set(key, m);
    while (cache.size > LIMIT || new Set([...cache.values()].map(q => q.skin)).size > SKINS) { const [old, q] = cache.entries().next().value; cache.delete(old); A3.release(q); }          // the paint is the heavy part: 11 MB a set
    return m;
  }
  function palette(c, d) {
    const p = c.primary || '#36c9ff', q = c.secondary || '#143f8f', extra = d.colours?.(c) || {};
    return [c.metal || '#d6e6f5', p, q, c.accent || '#f3fbff', extra.dark || mixc(mixc(p, q, .5), '#0b101b', .84), extra.a || mixc(p, '#ffffff', .45), extra.b || mixc(q, '#000000', .35), '#f6f8fb', ...(window.ArenaPartForge?.tones(c) || [])];
  }
  document.addEventListener('webglcontextlost', () => cache.clear(), true);
  /* one picture of one top. o: size (px), inc (view angle), span (how far it turned during the exposure), K, lean, fx …
     only: 'lower' / 'upper' leaves out the parts that are / are not marked `upper` (a design that towers over the others) */
  function jobOf(t, o = {}) {
    const m = modelFor(t, o.fine ?? ((o.size || 200) / (2 * (o.half || 1.42)) > FINE && !inBattle())); if (!m) return null;
    const c = t.c || {}, d = m.design, ang = +t.angle || 0, span = clamp(+o.span || 0, -2, 2), st = o.time ?? (typeof time === 'number' ? time : 0), chip = o.chip ?? ang * .06, inc = o.inc ?? .38, half = o.half || m.half;
    const K = o.K ?? (abs(span) < .015 ? 1 : clamp(Math.ceil(abs(span) * (o.size || 200) / (half * 2) / 5), 2, o.maxK || 6));
    return {
      model: m, size: o.size || 200, pal: d.tones ? d.tones(o.state || t, m.pal) : m.pal, K, time: st, mirror: c.spin === 'L', lean: o.lean || 0, prec: +t.precession || 0,
      angle: f => ang - span * (1 - f), view: { inc, half, zoom: o.zoom || 1, ox: o.ox || 0, oy: o.oy ?? .42 * sin(inc), persp: o.persp ?? .10 },
      pose(p, q, f) { if (o.only && !!p.upper !== (o.only === 'upper')) { q.hide = true; return; } if (p.anim === 'chip') q.own = chip; else if (p.anim === 'free') q.own = ang * .22; else if (p.anim.startsWith('pt')) window.ArenaPartForge?.pose(p, q, t, ang); else d.pose?.(p, q, o.state || t, f, st, ang); }, fx: o.fx || {}
    };
  }
  function tile(t, o = {}, base = 0) {
    const j = jobOf(t, o); if (!j || !A3.draw([j], base)) return null;
    return { canvas: A3.canvas, sx: j.tx, sy: j.ty, s: j.size, half: j.view.half, tris: j.model.tris, verts: j.model.verts };
  }
  window.ArenaForge = { D, tile, jobOf, modelFor, designOf, cache };
  window.ArenaForgeKit = { D, Forge, Painter, Mat, TAU, PI, clamp, lerp, smooth, pol, bell, shape, arcs, fan, core, blade, deck, hub, ridge, slab, round6, feather, leaf, shift, cone, on, polyPath, star, disc, mixc };
})();
