/* Arena 3D — a small WebGL renderer made for spinning tops. No libraries, no downloads.
   - Forge: builds the solid models (lofts along the blade outlines, bevelled plates, swept blades, turned
     parts), finds smooth normals, bakes soft contact shadows, and packs everything into one buffer.
   - Paint: a colour map and a relief map per top (engraving, embossing, glowing lines) drawn with the 2D
     canvas and laid over the upper faces.
   - Shader: studio lighting for metal, paint, plastic, glass, wood, stone, pearl and hot metal. A height map of
     every model lets its parts throw real shadows on each other and darkens the gaps between them.
   - Spin: every frame a fast top is drawn at several moments of the exposure and averaged, so the blur is
     the real blur of the moving blades, not a trick.
   Drawing goes to a hidden canvas; the game copies the finished picture into its own canvas. */
(() => {
  const TAU = Math.PI * 2, { sin, cos, sqrt, abs, min, max, floor, atan2, hypot, round } = Math;
  const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const SLOT = { metal: 0, primary: 1, secondary: 2, accent: 3, dark: 4, a: 5, b: 6, white: 7, ring: 8, lock: 9, tip: 10, lit: 11 };      // the last four: changed parts (parts-forge-v13.js)
  const MODE = { plain: 0, wood: 1, stone: 2, glass: 3, pearl: 4, hot: 5, brushed: 6, carbon: 7 };
  const DECAL = 1.12;                                 // half width of the painted square, in blade radii
  const HMAX = .95, STEPS = matchMedia('(pointer:coarse)').matches ? 7 : 10;      // tallest height the shadow map holds; how finely the shadows are traced

  /* ------------------------------------------------ materials ------------------------------------------------ */
  const mat = (slot, o = {}) => ({ slot: SLOT[slot] ?? 0, metal: 0, rough: .4, glow: 0, coat: 0, mode: 0, decal: 0, tint: 0, ...o });
  const Mat = {
    steel: (slot = 'metal', o) => mat(slot, { metal: 1, rough: .24, decal: 1, ...o }),
    brushed: (slot = 'metal', o) => mat(slot, { metal: 1, rough: .34, mode: MODE.brushed, decal: 1, ...o }),
    gunmetal: (slot = 'dark', o) => mat(slot, { metal: 1, rough: .36, decal: 1, ...o }),
    paint: (slot = 'primary', o) => mat(slot, { metal: .45, rough: .32, coat: 1, decal: 1, ...o }),
    plastic: (slot = 'primary', o) => mat(slot, { metal: 0, rough: .42, coat: .55, decal: 1, ...o }),
    matte: (slot = 'dark', o) => mat(slot, { metal: 0, rough: .78, coat: 0, decal: 1, ...o }),
    glow: (slot = 'accent', g = 1, o) => mat(slot, { rough: .5, glow: g, ...o }),
    glass: (slot = 'primary', o) => mat(slot, { rough: .12, coat: 1, mode: MODE.glass, ...o }),
    pearl: (slot = 'primary', o) => mat(slot, { metal: .3, rough: .24, coat: 1, mode: MODE.pearl, decal: 1, ...o }),
    stone: (slot = 'primary', o) => mat(slot, { rough: .9, mode: MODE.stone, decal: 1, ...o }),
    wood: (slot = 'primary', o) => mat(slot, { rough: .5, coat: .45, mode: MODE.wood, decal: 1, ...o }),
    hot: (slot = 'dark', o) => mat(slot, { metal: 1, rough: .4, mode: MODE.hot, decal: 1, ...o }),
    carbon: (slot = 'dark', o) => mat(slot, { metal: .2, rough: .36, coat: .9, mode: MODE.carbon, ...o })
  };

  /* edges catch the light: the bevel of a painted or plastic plate is a shade brighter and smoother than its face */
  const lit = new Map();
  function bright(m) { if (m.metal > .8 || m.glow > .3 || m.mode && m.mode !== MODE.wood) return m; let e = lit.get(m); if (!e) { e = { ...m, tint: clamp((m.tint || 0) + .20, -1, 1), rough: max(.12, m.rough * .7) }; lit.set(m, e); if (lit.size > 400) lit.clear(); } return e; }

  /* ------------------------------------------------ the forge ------------------------------------------------ */
  class Forge {
    /* k < 1 builds a lighter mesh of the same thing: fewer steps round every curve */
    constructor(k = 1) { this.k = k; this.P = []; this.T = []; this.mats = []; this.parts = []; this.stack = [[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]]; this.flip = 1; this.group = 0; this.creases = [40]; this.begin('body'); }
    newGroup(deg) { this.creases[++this.group] = deg; }
    begin(name, anim = 'spin', opts = {}) { this.end(); this.cur = { name, anim, from: this.T.length, ...opts }; if (this.dz && opts.pz !== undefined) this.cur.pz = opts.pz + this.dz; return this; }
    raise(dz) { this.dz = (this.dz || 0) + dz; this.stack[0][11] += dz; return this; }                              // everything from here on sits higher (or lower)
    end() { if (this.cur) { this.cur.to = this.T.length; if (this.cur.to > this.cur.from) this.parts.push(this.cur); this.cur = null; } }
    /* transforms: 3×4 matrices, applied while building */
    with(m, fn) {
      const a = this.stack[this.stack.length - 1], r = new Array(12);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) r[i * 4 + j] = a[i * 4] * m[j] + a[i * 4 + 1] * m[4 + j] + a[i * 4 + 2] * m[8 + j] + (j === 3 ? a[i * 4 + 3] : 0);
      const det = r[0] * (r[5] * r[10] - r[6] * r[9]) - r[1] * (r[4] * r[10] - r[6] * r[8]) + r[2] * (r[4] * r[9] - r[5] * r[8]);
      const old = this.flip; this.flip = det < 0 ? -1 : 1;
      this.stack.push(r); fn(this); this.stack.pop(); this.flip = old; return this;
    }
    rot(a, fn) { const c = cos(a), s = sin(a); return this.with([c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0], fn); }
    move(x, y, z, fn) { return this.with([1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z], fn); }
    scale(x, y, z, fn) { return this.with([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0], fn); }
    pitch(a, fn) { const c = cos(a), s = sin(a); return this.with([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0], fn); }   // about y: +x end goes down for a > 0
    roll(a, fn) { const c = cos(a), s = sin(a); return this.with([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0], fn); }       // about x
    ring(n, fn, phase = 0) { for (let i = 0; i < n; i++) this.rot(phase + i * TAU / n, () => fn(this, i)); return this; }
    mid(m) { let i = this.mats.indexOf(m); if (i < 0) { i = this.mats.length; this.mats.push(m); } return i; }
    pt(x, y, z) { const m = this.stack[this.stack.length - 1]; const i = this.P.length / 3; this.P.push(m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]); return i; }
    tri(a, b, c, m) { if (this.flip < 0) this.T.push([a, c, b, m, this.group]); else this.T.push([a, b, c, m, this.group]); }
    quad(a, b, c, d, m) { this.tri(a, b, c, m); this.tri(a, c, d, m); }

    /* polar loft: rings of points at the given angles. ring = {r, z, m, x?, y?}; r and z may be functions of (θ, i).
       Rings run so that outward faces look out: bottom-inner → bottom-outer → top-outer → top-inner. */
    loft(angles, rings, { closed = true, crease = 32 } = {}) {
      this.newGroup(crease);
      const n = angles.length, grid = rings.map(k => angles.map((th, i) => { const r = typeof k.r === 'function' ? k.r(th, i) : k.r, z = typeof k.z === 'function' ? k.z(th, i) : k.z; return this.pt(cos(th) * r + (k.x || 0), sin(th) * r + (k.y || 0), z); }));
      for (let j = 0; j < rings.length - 1; j++) { const m = this.mid(rings[j].m); for (let i = 0; i < (closed ? n : n - 1); i++) { const k = (i + 1) % n; this.quad(grid[j][i], grid[j][k], grid[j + 1][k], grid[j + 1][i], m); } }
      return grid;
    }
    lathe(profile, seg = 48, at = [0, 0, 0], crease = 36) {
      if (this.k < 1) seg = max(min(seg, 5), round(seg * this.k));
      const A = Array.from({ length: seg }, (_, i) => i / seg * TAU);
      return this.loft(A, profile.map(([r, z, m]) => ({ r: max(r, .0004), z: z + at[2], m, x: at[0], y: at[1] })), { crease });
    }
    dome(x, y, z, r, h, m, seg = 20, rows = 5) { if (this.k < 1) rows = max(min(rows, 2), round(rows * this.k)); const p = [[r, z, m]]; for (let i = 1; i <= rows; i++) { const a = i / rows * Math.PI / 2; p.push([r * cos(a), z + h * sin(a), m]); } return this.lathe(p, seg, [x, y, 0]); }
    ball(x, y, z, r, m, seg = 16, rows = 9) { if (this.k < 1) rows = max(4, round(rows * this.k)); const p = []; for (let i = 0; i <= rows; i++) { const a = -Math.PI / 2 + i / rows * Math.PI; p.push([r * cos(a), z + r * sin(a), m]); } return this.lathe(p, seg, [x, y, 0]); }
    bolt(x, y, z, r, m, inner = m) { this.lathe([[r, z, m], [r, z + r * .45, m], [r * .82, z + r * .62, m], [r * .46, z + r * .62, inner], [r * .40, z + r * .30, inner], [0, z + r * .30, inner]], 6, [x, y, 0]); return this; }
    torus(R, r, z, m, seg = 64, rows = 10, squash = 1) { if (this.k < 1) rows = max(5, round(rows * this.k)); const p = []; for (let i = 0; i <= rows; i++) { const a = -Math.PI / 2 + i / rows * TAU; p.push([R + r * cos(a), z + r * squash * sin(a), m]); } return this.lathe(p, seg); }

    /* bevelled plate from a polygon [[x, y], …]. z1 may be a function (x, y) for sloped tops */
    plate(pts, z0, z1, m, { bevel = .02, side = m, edge = null, floor: under = false } = {}) {
      this.newGroup(30);
      let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
      const p = area < 0 ? pts.slice().reverse() : pts.slice(), n = p.length, top = typeof z1 === 'function' ? z1 : () => z1;
      const ins = p.map((q, i) => {
        const a = p[(i + n - 1) % n], b = p[(i + 1) % n]; let ax = q[0] - a[0], ay = q[1] - a[1], bx = b[0] - q[0], by = b[1] - q[1];
        const al = hypot(ax, ay) || 1, bl = hypot(bx, by) || 1; ax /= al; ay /= al; bx /= bl; by /= bl;
        const nx = -(ay + by), ny = ax + bx, nl = hypot(nx, ny) || 1, dot = max(.45, (nx / nl) * -ay + (ny / nl) * ax);
        const d = min(bevel / dot, al * .48, bl * .48); return [q[0] + nx / nl * d, q[1] + ny / nl * d];
      });
      const ms = this.mid(side), me = this.mid(edge || bright(m)), mt = this.mid(m);
      const lo = p.map(q => this.pt(q[0], q[1], z0)), hi = p.map(q => this.pt(q[0], q[1], top(q[0], q[1]) - bevel)), cap = ins.map(q => this.pt(q[0], q[1], top(q[0], q[1])));
      for (let i = 0; i < n; i++) { const k = (i + 1) % n; this.quad(lo[i], lo[k], hi[k], hi[i], ms); this.quad(hi[i], hi[k], cap[k], cap[i], me); }
      for (const [a, b, c] of earcut(ins)) this.tri(cap[a], cap[b], cap[c], mt);
      if (under) { const dn = p.map(q => this.pt(q[0], q[1], z0)); for (const [a, b, c] of earcut(p)) this.tri(dn[a], dn[c], dn[b], ms); }
      return this;
    }
    /* blade swept along a spine: stations {x, y, z, ax, ay, w, h}, section [[across −1…1, up 0…1, material], …] as a closed loop */
    sweep(st, section, { caps = true, crease = 56 } = {}) {
      this.newGroup(crease);
      const L = section.length, g = st.map(s => section.map(([u, v]) => this.pt(s.x + s.ax * u * s.w, s.y + s.ay * u * s.w, s.z + v * s.h)));
      for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < L; j++) { const k = (j + 1) % L; this.quad(g[i][j], g[i + 1][j], g[i + 1][k], g[i][k], this.mid(section[j][2])); }
      if (caps) for (const [e, dir] of [[g[0], 1], [g[g.length - 1], -1]]) { const m = this.mid(section[0][2]); for (let j = 1; j < L - 1; j++) dir > 0 ? this.tri(e[0], e[j], e[j + 1], m) : this.tri(e[0], e[j + 1], e[j], m); }
      return this;
    }
    /* spine helper: a curve through [[x, y, z, w, h], …] resampled smoothly; the lateral axis follows it */
    spine(pts, steps = 14) {
      if (this.k < 1) steps = max(4, round(steps * this.k));
      const out = [], n = pts.length, at = (i, k) => pts[clamp(i, 0, n - 1)][k];
      const ev = f => { const i = min(n - 2, floor(f)), t = f - i; return [0, 1, 2, 3, 4].map(k => { const a = at(i - 1, k), b = at(i, k), c = at(i + 1, k), d = at(i + 2, k); return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }); };
      for (let s = 0; s <= steps; s++) { const f = s / steps * (n - 1), q = ev(f), a = ev(max(0, f - .02)), b = ev(min(n - 1, f + .02)), dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1; out.push({ x: q[0], y: q[1], z: q[2], ax: -dy / l, ay: dx / l, w: max(.0015, q[3]), h: max(.0015, q[4]) }); }
      return out;
    }

    /* normals, contact shadows, packing */
    finish(res = 192, open = false) {                                           // open: a small part looked at from all sides, nothing above it takes its light
      this.end();
      const P = this.P, T = this.T, nT = T.length, lims = this.creases.map(d => cos(d * Math.PI / 180));
      // corners at the same place share an id (open hash table: far quicker than a Map for tens of thousands of points)
      const nP = P.length / 3, ids = new Int32Array(nP), qx = new Int32Array(nP), qy = new Int32Array(nP), qz = new Int32Array(nP); let nid = 0, cap = 1024; while (cap < nP * 2) cap *= 2; const table = new Int32Array(cap).fill(-1);
      for (let i = 0; i < nP; i++) { const x = qx[i] = Math.round(P[i * 3] * 3000), y = qy[i] = Math.round(P[i * 3 + 1] * 3000), z = qz[i] = Math.round(P[i * 3 + 2] * 3000); let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (cap - 1), j; while ((j = table[h]) >= 0 && (qx[j] !== x || qy[j] !== y || qz[j] !== z)) h = h + 1 & cap - 1; if (j < 0) { table[h] = i; ids[i] = nid++; } else ids[i] = ids[j]; }
      const N = new Float32Array(nT * 3), A = new Float32Array(nT), head = new Int32Array(nid).fill(-1), next = new Int32Array(nT * 3);       // the triangles round every point, as linked lists
      for (let t = 0; t < nT; t++) {
        const [a, b, c] = T[t], ax = P[b * 3] - P[a * 3], ay = P[b * 3 + 1] - P[a * 3 + 1], az = P[b * 3 + 2] - P[a * 3 + 2], bx = P[c * 3] - P[a * 3], by = P[c * 3 + 1] - P[a * 3 + 1], bz = P[c * 3 + 2] - P[a * 3 + 2];
        const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = sqrt(nx * nx + ny * ny + nz * nz); A[t] = l;
        if (l > 1e-9) { N[t * 3] = nx / l; N[t * 3 + 1] = ny / l; N[t * 3 + 2] = nz / l; for (let k = 0; k < 3; k++) { const i = ids[T[t][k]], e = t * 3 + k; next[e] = head[i]; head[i] = e; } }
      }
      // height map of the assembled top, for soft contact shadows
      const G = res, H = new Float32Array(G * G).fill(-1), s = G / (2 * DECAL), gx = x => (x + DECAL) * s, fixed = new Uint8Array(nT); let rest = null; for (const p of this.parts) if (p.flat) fixed.fill(2, p.from, p.to);                // `flat` parts (thin rings, light lines) throw none at all
      for (const p of this.parts) if (p.anim === 'spin' && !p.at) fixed.fill(1, p.from, p.to);       // moving parts (hands, wings, swords …) throw no baked shadow
      for (const now of [1, 0]) { if (!now) rest = H.slice(); for (let t = 0; t < nT; t++) {
        if (A[t] < 1e-9 || fixed[t] !== now || N[t * 3 + 2] < .02) continue;                                        // only what faces up can be the highest
        const tr = T[t], a = tr[0] * 3, b = tr[1] * 3, c = tr[2] * 3, x0 = (P[a] + DECAL) * s, y0 = (P[a + 1] + DECAL) * s, x1 = (P[b] + DECAL) * s, y1 = (P[b + 1] + DECAL) * s, x2 = (P[c] + DECAL) * s, y2 = (P[c + 1] + DECAL) * s, d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2); if (d < 1e-6 && d > -1e-6) continue;
        const z0 = P[a + 2], z1 = P[b + 2], z2 = P[c + 2], ux = (y1 - y2) / d, uy = (x2 - x1) / d, vx = (y2 - y0) / d, vy = (x0 - x2) / d, xa = Math.max(0, Math.floor(Math.min(x0, x1, x2))), xb = Math.min(G - 1, Math.max(x0, x1, x2)), yb = Math.min(G - 1, Math.max(y0, y1, y2)), gu = ux * (z0 - z2) + vx * (z1 - z2);
        for (let y = Math.max(0, Math.floor(Math.min(y0, y1, y2))); y <= yb; y++) {
          let u = ux * (xa + .5 - x2) + uy * (y + .5 - y2), v = vx * (xa + .5 - x2) + vy * (y + .5 - y2), z = z2 + u * (z0 - z2) + v * (z1 - z2), i = y * G + xa;
          for (let x = xa; x <= xb; x++, i++, u += ux, v += vx, z += gu) if (u >= -.05 && v >= -.05 && u + v <= 1.05 && z > H[i]) H[i] = z;
        }
      } }
      // the same map smoothed: tells the shader what sticks out and what lies in a gap
      const soft = new Float32Array(G * G); { const rad = max(2, round(G * .026)), tmp = new Float32Array(G * G); for (let i = 0; i < soft.length; i++) soft[i] = max(0, rest[i]); for (let pass = 0; pass < 2; pass++) for (const [src, dst, di, dj] of [[soft, tmp, 1, G], [tmp, soft, G, 1]]) for (let j = 0; j < G; j++) { let sum = 0; for (let k = -rad; k <= rad; k++) sum += src[j * dj + clamp(k, 0, G - 1) * di]; for (let i = 0; i < G; i++) { dst[j * dj + i * di] = sum / (rad * 2 + 1); sum += src[j * dj + min(G - 1, i + rad + 1) * di] - src[j * dj + max(0, i - rad) * di]; } } }
      // two light passes over the hard map: without them the outline of a shadow shows the steps of its pixels
      for (let pass = 0, tmp = new Float32Array(G * G); pass < 2; pass++) for (const [src, dst, di, dj] of [[rest, tmp, 1, G], [tmp, rest, G, 1]]) for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const q = j * dj + i * di; dst[q] = (max(0, src[i ? q - di : q]) + 2 * max(0, src[q]) + max(0, src[i < G - 1 ? q + di : q])) / 4; }
      const map = new Uint8Array(G * G * 4); for (let i = 0; i < H.length; i++) { map[i * 4] = clamp(round(max(0, rest[i]) / HMAX * 255), 0, 255); map[i * 4 + 1] = clamp(round(soft[i] / HMAX * 255), 0, 255); map[i * 4 + 3] = 255; }
      const height = (x, y) => { const i = floor(gx(x)), j = floor(gx(y)); return i < 0 || j < 0 || i >= G || j >= G ? -1 : H[j * G + i]; };
      const shade = (x, y, z, nx, ny, nz) => {
        let o = 0; const px = x + nx * .03, py = y + ny * .03, pz = z + nz * .02;
        for (let i = 0; i < 10; i++) { const a = i * 2.39996, d = .035 + .30 * sqrt((i + .5) / 10) * .85, h = height(px + cos(a) * d, py + sin(a) * d) - pz; if (h > .012) o += min(1, h / d * 1.15); }
        const over = height(px, py) - pz; if (over > .05) o += 5 * min(1, over * 5);
        return clamp(1 - o / 10 * .95, .18, 1);
      };
      const verts = new Map(), pos = [], nor = [], mid = [], ao = [], idx = [];
      for (const part of this.parts) {
        const start = idx.length;
        for (let t = part.from; t < part.to; t++) {
          if (A[t] < 1e-9) continue; const tr = T[t], fx = N[t * 3], fy = N[t * 3 + 1], fz = N[t * 3 + 2], lim = lims[tr[4]];
          for (let k = 0; k < 3; k++) {
            const v = tr[k], id = ids[v]; let nx = 0, ny = 0, nz = 0;
            for (let e = head[id]; e >= 0; e = next[e]) { const o = (e / 3) | 0; if (T[o][4] !== tr[4]) continue; const d = N[o * 3] * fx + N[o * 3 + 1] * fy + N[o * 3 + 2] * fz; if (d >= lim) { nx += N[o * 3] * A[o]; ny += N[o * 3 + 1] * A[o]; nz += N[o * 3 + 2] * A[o]; } }
            const l = sqrt(nx * nx + ny * ny + nz * nz) || 1; nx = round(nx / l * 127); ny = round(ny / l * 127); nz = round(nz / l * 127);
            const key = ((((id * 256 + nx + 128) * 256 + ny + 128) * 256 + nz + 128) * 64 + tr[3]) ;
            let q = verts.get(key);
            if (q === undefined) { q = pos.length / 3; verts.set(key, q); pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); nor.push(nx, ny, nz); mid.push(tr[3]); ao.push(open ? 1 : shade(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], nx / 127, ny / 127, nz / 127)); }
            idx.push(q);
          }
        }
        part.start = start; part.count = idx.length - start; verts.clear();
      }
      const nv = pos.length / 3, buf = new ArrayBuffer(nv * 24), f = new Float32Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf), b = v => clamp(round(v * 255), 0, 255);
      for (let i = 0; i < nv; i++) {
        const o = i * 24, m = this.mats[mid[i]]; f[i * 6] = pos[i * 3]; f[i * 6 + 1] = pos[i * 3 + 1]; f[i * 6 + 2] = pos[i * 3 + 2];
        i8[o + 12] = nor[i * 3]; i8[o + 13] = nor[i * 3 + 1]; i8[o + 14] = nor[i * 3 + 2]; i8[o + 15] = round((m.tint || 0) * 127);
        u8[o + 16] = m.slot; u8[o + 17] = b(m.metal); u8[o + 18] = b(m.rough); u8[o + 19] = b(m.glow); u8[o + 20] = b(ao[i]); u8[o + 21] = b(m.coat); u8[o + 22] = m.mode; u8[o + 23] = b(m.decal);
      }
      return { map, res: G, buf, index: nv > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), verts: nv, tris: idx.length / 3, parts: this.parts.map(({ name, anim, start, count, ...r }) => ({ name, anim, start, count, ...r })) };
    }
  }
  /* ear clipping for the small polygons used here */
  function earcut(p) {
    const n = p.length, v = Array.from({ length: n }, (_, i) => i), out = []; let guard = 0;
    const cross = (a, b, c) => (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[c][0] - p[a][0]);
    while (v.length > 3 && guard++ < 4000) {
      let cut = false;
      for (let i = 0; i < v.length; i++) {
        const a = v[(i + v.length - 1) % v.length], b = v[i], c = v[(i + 1) % v.length]; if (cross(a, b, c) <= 1e-12) continue;
        let inside = false; for (const q of v) { if (q === a || q === b || q === c) continue; if (cross(a, b, q) >= -1e-12 && cross(b, c, q) >= -1e-12 && cross(c, a, q) >= -1e-12) { inside = true; break; } }
        if (inside) continue; out.push([a, b, c]); v.splice(i, 1); cut = true; break;
      }
      if (!cut) { out.push([v[0], v[1], v[2]]); v.splice(1, 1); }
    }
    if (v.length === 3) out.push(v.slice()); return out;
  }

  /* ------------------------------------------------ painted maps ------------------------------------------------ */
  class Painter {
    constructor(size) {
      this.size = size; const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.setTransform(size / (2 * DECAL), 0, 0, size / (2 * DECAL), size / 2, size / 2); g.lineJoin = g.lineCap = 'round'; return [c, g]; };
      [this.colour, this.c] = mk(); [this.relief, this.r] = mk();
      this.r.fillStyle = 'rgb(128,0,128)'; this.r.fillRect(-2, -2, 4, 4);
    }
    both(fn) { fn(this.c); fn(this.r); }
    ring(n, fn, phase = 0) { for (let i = 0; i < n; i++) { this.c.save(); this.r.save(); this.c.rotate(phase + i * TAU / n); this.r.rotate(phase + i * TAU / n); fn(i); this.c.restore(); this.r.restore(); } }
    path(g, d) { g.beginPath(); if (typeof d === 'function') d(g); else d.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); }
    fill(d, css, a = 1) { const g = this.c; g.save(); g.globalAlpha = a; g.fillStyle = css; this.path(g, d); g.fill(); g.restore(); return this; }
    line(d, w, css, a = 1) { const g = this.c; g.save(); g.globalAlpha = a; g.strokeStyle = css; g.lineWidth = w; this.path(g, d); g.stroke(); g.restore(); return this; }
    _rel(op, css, d, w) { const g = this.r; g.save(); g.globalCompositeOperation = op; this.path(g, d); if (w) { g.strokeStyle = css; g.lineWidth = w; g.stroke(); } else { g.fillStyle = css; g.fill(); } g.restore(); return this; }
    groove(d, w = 0, depth = .5) { const v = round(255 * (1 - depth)); if (w) this._rel('multiply', `rgb(${round((v + 255) / 2)},255,255)`, d, w * 1.9); return this._rel('multiply', `rgb(${v},255,255)`, d, w); }
    emboss(d, w = 0, up = .5) { const v = round(255 * up); if (w) this._rel('screen', `rgb(${round(v / 2)},0,0)`, d, w * 1.9); return this._rel('screen', `rgb(${v},0,0)`, d, w); }
    glow(d, w = 0, g = 1) { return this._rel('lighter', `rgb(0,${round(255 * g)},0)`, d, w); }
    matte(d, w = 0, k = .5) { return this._rel('screen', `rgb(0,0,${round(255 * k)})`, d, w); }        // rougher, less metallic
    polish(d, w = 0, k = .5) { return this._rel('multiply', `rgb(255,255,${round(255 * (1 - k))})`, d, w); }
    /* an emblem: filled shape that stands up from the chip */
    emblem(d, css, up = .55) { this.fill(d, css); this.emboss(d, 0, up); return this; }
  }

  /* ------------------------------------------------ shaders ------------------------------------------------ */
  const VERT = `
attribute vec3 aPos; attribute vec4 aNor, aA, aB;
uniform mat4 uM; uniform vec4 uView; uniform vec4 uTile; uniform vec3 uPal[12];
varying vec3 vO, vNo, vBase; varying vec4 vA, vB; varying float vTint, vZ; varying vec2 vS;
invariant gl_Position;
void main(){
  vec4 w = uM * vec4(aPos, 1.);
  float dep = w.y * uView.x + w.z * uView.y, k = 1. / (1. - dep * uView.z);
  vec2 s = vec2(w.x, w.y * uView.y - w.z * uView.x) * k + uTile.xy;
  gl_Position = vec4(s.x * uTile.z, -s.y * uTile.z, -dep * .22, 1.);
  int slot = int(aA.x * 255. + .5);
  vS = w.xy; vZ = w.z; vBase = uPal[slot]; vO = aPos; vNo = aNor.xyz; vTint = aNor.w;
  vA = aA; vB = vec4(aB.x, aB.y, floor(aB.z * 255. + .5), aB.w);
}`;
  const CUT = `uniform vec4 uCut; uniform float uFloor; varying float vZ; void cut(vec3 o){ if (vZ < uFloor) discard; if (uCut.w > .5) { float l = length(o.xy); if (l > .02 && dot(o.xy / l, uCut.xy) < uCut.z + .05 * sin(l * 23. + o.z * 9.)) discard; } }`;   // what is still below the floor; a broken-off sector of a top
  const FRAG_DEPTH = `precision highp float; varying vec3 vO; ${CUT} void main(){ cut(vO); gl_FragColor = vec4(0.); }`;
  const FRAG = `
precision highp float;
#define HU ${(0.5 / DECAL).toFixed(5)}
#define HM ${HMAX.toFixed(2)}
#define STEPS ${STEPS}
uniform sampler2D uCol, uRel, uHgt; uniform float uSh; uniform mat3 uR; uniform vec4 uView, uTint, uRim, uFx, uFx2; uniform float uTime, uOut, uPx, uFill;
varying vec3 vO, vNo, vBase; varying vec4 vA, vB; varying float vTint; varying vec2 vS;
${CUT}
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return noise(p) * .55 + noise(p * 2.13 + 7.1) * .28 + noise(p * 4.31 + 3.7) * .17; }
vec3 lin(vec3 c){ return c * c * (c * .305 + .682) + c * .0125; }
float box(vec3 r, vec3 k, vec2 s, float w){ vec3 x = normalize(cross(k, vec3(.02, .01, 1.))), y = cross(x, k); vec2 q = abs(vec2(dot(r, x), dot(r, y))); return smoothstep(s.x + w, s.x - w, q.x) * smoothstep(s.y + w, s.y - w, q.y) * step(0., dot(r, k)); }
vec3 env(vec3 r, float ro){
  float w = .03 + ro * .55;
  vec3 c = mix(vec3(.016, .021, .036), vec3(.125, .155, .215), smoothstep(-.45, 1., r.z));
  float lo = (r.z - .30) / (.20 + ro * .5); c *= 1. - .55 * exp(-lo * lo);
  c += vec3(1., .97, .91) * box(r, vec3(-.515, -.618, .594), vec2(.36, .12), w) * mix(2.9, .74, ro);
  c += vec3(.60, .79, 1.) * box(r, vec3(.780, -.312, .543), vec2(.085, .55), w) * mix(2.2, .62, ro);
  c += vec3(1., .64, .36) * box(r, vec3(.262, .873, .411), vec2(.44, .10), w) * mix(1.5, .45, ro);
  c += vec3(.52, .62, .95) * box(r, vec3(-.86, .40, .30), vec2(.10, .34), w) * mix(1.1, .35, ro);
  c += vec3(.86, .93, 1.) * box(r, vec3(-.49, -.842, .226), vec2(.66, .12), w) * mix(1.9, .5, ro);
  float ring = smoothstep(.045 + w * .4, .0, abs(r.z - .78)); c += vec3(.90, .95, 1.) * ring * mix(.62, .16, ro);
  return c;
}
void main(){
  cut(vO); vec3 no = normalize(vNo), base = vBase; float metal = vA.y, ro = vA.z, glow = vA.w, ao = vB.x, coat = vB.y, mode = vB.z;
  base = mix(base, vTint < 0. ? vec3(0.) : vec3(1.), abs(vTint));
  vec2 uv = vO.xy * ${(0.5 / DECAL).toFixed(5)} + .5; float up = smoothstep(.12, .55, no.z) * vB.w;
  if (up > .01) {
    vec4 d = texture2D(uCol, uv); if (d.a > .004) { base = mix(base, lin(d.rgb / d.a), d.a * up); }
    vec4 h = texture2D(uRel, uv); float e = 1. / 420.;
    vec2 g = vec2(texture2D(uRel, uv + vec2(e, 0.)).r - texture2D(uRel, uv - vec2(e, 0.)).r, texture2D(uRel, uv + vec2(0., e)).r - texture2D(uRel, uv - vec2(0., e)).r);
    no = normalize(no - vec3(g * 2.1 * up, 0.));
    ao *= mix(1., clamp(.42 + h.r * 1.16, .4, 1.12), up);
    glow = max(glow, h.g * up); float k = (h.b - .502) * 2. * up; ro = clamp(ro + k * .5, .06, 1.); metal *= 1. - max(k, 0.) * .8;
  }
  float r = length(vO.xy), ang = atan(vO.y, vO.x);
  if (mode > .5) {
    if (mode < 1.5) {                              // wood: growth rings through a turned block, fine pores
      vec2 q = vO.xy * vec2(1., .82) + vec2(.16, .05) + (fbm(vO.xy * 2.2) - .5) * .16; float g = length(q) * 15. + vO.z * 5.;
      float ringv = .5 + .5 * sin(g * 2.2 + fbm(vO.xy * 5.) * 2.5), pore = noise(vec2(ang * 26., r * 70. + vO.z * 60.));
      base = mix(base * .62, base * 1.35 + vec3(.05, .025, .0), ringv * .75 + pore * .25); ro = mix(ro, .62, pore * .4);
    } else if (mode < 2.5) {                       // stone: grain, speckle and chipped shading
      float f = fbm(vO.xy * 6. + vO.z * 3.), s = noise(vO.xy * 46. + vO.z * 30.); base *= .55 + f * .75; base = mix(base, base * 1.6 + .04, smoothstep(.72, .95, s) * .5);
      vec2 g = vec2(fbm(vO.xy * 14. + vec2(.05, 0.)) - fbm(vO.xy * 14. - vec2(.05, 0.)), fbm(vO.xy * 14. + vec2(0., .05)) - fbm(vO.xy * 14. - vec2(0., .05))); no = normalize(no - vec3(g * 1.5, 0.));
    } else if (mode > 4.5 && mode < 5.5) {         // hot metal: cracks glow as the heat rises
      float f = abs(fbm(vO.xy * 5.5 + 11.) - .5) * 2.; float c = smoothstep(.10 + uFx.z * .10, .0, f) * uFx.z; glow = max(glow, c * 1.3); base = mix(base, vec3(1., .16, .02), c); base = mix(base, base + vec3(.55, .05, .01) * uFx.z, .5 * smoothstep(.55, 1., r));
    } else if (mode > 6.5) {                       // woven carbon
      vec2 q = vO.xy * 34.; float wv = step(.5, fract((floor(q.x) + floor(q.y)) * .5)); no = normalize(no + vec3((fract(q.x) - .5) * .34 * wv, (fract(q.y) - .5) * .34 * (1. - wv), 0.)); base *= .7 + .5 * wv;
    }
  }
  vec3 V = vec3(0., uView.x, uView.y), N = normalize(uR * no); if (dot(N, V) < 0.) N = -N;
  float nv = clamp(dot(N, V), .02, 1.); vec3 Nr = N, cone = vec3(0.);
  if (mode > 5.5 && mode < 6.5) { vec3 T = normalize(uR * vec3(-vO.y, vO.x, 0.)), B = normalize(cross(T, V)); Nr = normalize(mix(N, normalize(cross(B, T)), .52)); if (dot(Nr, V) < 0.) Nr = -Nr; float f1 = smoothstep(70., 170., uPx), f2 = smoothstep(170., 380., uPx), turned = .5 + (noise(vec2(r * 18., 5.)) - .5) * .40 * (1. - f1) + (noise(vec2(r * 150., 3.)) - .5) * .62 * f1 + (noise(vec2(r * 390., 7.)) - .5) * .55 * f2; ro *= .86 + .28 * turned; base *= .94 + .12 * turned;
    vec3 h1 = normalize(vec3(-.471, -.565, .677) + V), h2 = normalize(vec3(.262, .873, .411) + V), h3 = normalize(vec3(.780, -.312, .543) + V); float t1 = dot(T, h1), t2 = dot(T, h2), t3 = dot(T, h3); t1 = max(1. - t1 * t1, .0001); t2 = max(1. - t2 * t2, .0001); t3 = max(1. - t3 * t3, .0001);
    cone = (vec3(1., .97, .92) * (pow(t1, 7.) * .34 + pow(t1, 34.) * .72) * pow(max(dot(N, h1), .0001), 5.) + vec3(1., .74, .48) * pow(t2, 24.) * .26 * pow(max(dot(N, h2), .0001), 5.) + vec3(.62, .80, 1.) * pow(t3, 26.) * .34 * pow(max(dot(N, h3), .0001), 5.)) * (.70 + .60 * turned); }
  if (mode > 3.5 && mode < 4.5) { float ph = nv * 1.15 + r * .55 + ang * .16 + uTime * .05; vec3 ir = .5 + .5 * cos(6.2832 * (ph + vec3(0., .33, .67))); base = mix(base, base * .35 + ir * ir * .85, .62); }
  vec3 L = vec3(-.471, -.565, .677); float sun = 1.;
  if (uSh > .01) {                                 // shadows of the parts on each other, and dark gaps between them
    float cav = clamp((vO.z - texture2D(uHgt, vO.xy * HU + .5).g * HM) * 12., -1., 1.); ao *= 1. + min(cav, 0.) * .50; base *= 1. + max(cav, 0.) * .16 * metal; ro *= 1. - max(cav, 0.) * .22 * metal;
    vec3 l = L * uR; if (l.z > .15) {
      vec2 d = l.xy / l.z * 1.35; float room = clamp(HM - vO.z, 0., .44); vec3 p = vO + no * .012;
      for (int i = 0; i < STEPS; i++) { if (float(i) >= uView.w) break; float q = (float(i) + .55) / uView.w, t = room * q * sqrt(q), h = texture2D(uHgt, (p.xy + d * t) * HU + .5).r * HM; sun = min(sun, 1. - clamp((h - p.z - t - .010) / (.014 + t * .24), 0., 1.)); }
      sun = mix(1., sun, uSh);
    }
    base *= mix(1., .80 + .34 * smoothstep(.44, .60, vO.z), (1. - metal) * uSh);      // coloured parts: deeper at the foot, clear at the top
  }
  vec3 R = normalize(reflect(-V, Nr) + vec3(vS * .46, 0.)); float nl = max(dot(N, L), 0.) * sun;
  vec3 F0 = mix(vec3(.045), base, metal), F = F0 + (max(vec3(1. - ro), F0) - F0) * pow(1. - nv, 5.);
  vec3 sky = mix(vec3(.09, .08, .09), vec3(.21, .25, .32), N.z * .5 + .5);
  float fall = clamp(1.02 - dot(vS, vec2(.471, .565)) * .30, .5, 1.4), wrap = max(0., dot(N, L) * .78 + .22) * fall * mix(.34, 1., sun);
  vec3 dif = base * (1. - metal) * (sky * ao + vec3(1.05, 1., .94) * .98 * wrap * (.30 + .70 * ao) + vec3(1., .62, .36) * .16 * max(dot(N, vec3(.262, .873, .411)), 0.));
  float so = clamp(ao * 1.15 - .05 + (1. - ao) * nv * .2, 0., 1.) * mix(.46, 1., sun);
  vec3 spec = (env(R, ro) + cone * mix(.45, 1., sun)) * F * so;
  vec3 H = normalize(L + V); float nh = max(dot(N, H), 0.), a2 = ro * ro; a2 *= a2; float dn = nh * nh * (a2 - 1.) + 1.; spec += F * min(a2 / (3.1416 * dn * dn), 7.) * nl * .42 * so;
  vec3 c = dif + spec;
  if (metal > .5) c += base * sky * .10 * ao;
  if (coat > .01) { float fc = coat * (.05 + .95 * pow(1. - nv, 5.)); c = c * (1. - fc * .6) + min(env(normalize(reflect(-V, N) + vec3(vS * .60, 0.)), .06), vec3(2.2)) * fc * 1.15 * so; }
  if (mode > 2.5 && mode < 3.5) {                  // glass / crystal: light gathers at the edges and deep inside
    float ed = pow(1. - nv, 1.4); vec3 rf = refract(-V, N, .68); float inner = .5 + .5 * sin(dot(rf, vec3(9., 7., 13.)) + fbm(vO.xy * 5. + rf.xy * 1.4) * 5.5);
    vec3 deep = base * base * .42, lit = base * 1.02 + .015; c = mix(deep, lit, clamp(ed * .9 + inner * inner * .55 + wrap * .22, 0., 1.)) + env(R, .05) * (.16 + .8 * pow(1. - nv, 4.)); }
  if (uFill > .01) { float fv = max(dot(N, V), 0.); c += base * uFill * (.10 + .52 * fv * fv) * mix(1., .80, metal) + vec3(uFill * .10) * pow(fv, 24.) * (1. - ro); }      // a lamp beside the camera: for parts shown on their own
  c += (base * 1.7 + .02) * glow * uFx.x;
  // damage: cracks open and glow as the burst meter fills
  if (uFx.y > .01) { float f = abs(fbm(vO.xy * 4.3 + vec2(uFx2.w * 3.7, 5.)) - .5) * 2.; float k = smoothstep(.055 * uFx.y + .012, .0, f) * smoothstep(.22, .5, r); c = mix(c, vec3(.01, .008, .01), k * .85); c += vec3(2.2, .45, .12) * smoothstep(.03, .0, f) * smoothstep(.55, 1., uFx.y) * smoothstep(.22, .5, r); }
  float fres = pow(1. - nv, 2.2);
  c = mix(c, uTint.rgb, uTint.a); c += uRim.rgb * uRim.a * (fres * 1.7 + .10);
  if (uFx2.x > .01) { float fr = smoothstep(.35, .8, fbm(vO.xy * 7.) + uFx2.x * .5 - .15); vec3 ice = vec3(.55, .82, 1.) * (.45 + .8 * wrap) + env(R, .2) * .35; c = mix(c, ice, fr * uFx2.x * .8); }
  if (uCut.w > 1.001) { float l = length(vO.xy), e = dot(vO.xy / max(l, .001), uCut.xy) - uCut.z; c += vec3(3.4, 1.25, .30) * smoothstep(.085 / max(l, .30), .0, e) * smoothstep(.10, .34, l) * (uCut.w - 1.); }      // light leaking out where a loose top comes apart
  c += uFx.w;                                      // hit flash
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
  float al = uFx2.y;
  if (uFx2.z > .01) { float sc = .72 + .28 * sin((vO.y + vO.x * .3) * 60. + uTime * 9.); vec3 ho = (uRim.rgb * .9 + .1) * (.12 + 1.25 * fres) * sc; c = mix(c, ho, uFx2.z); al *= mix(1., clamp(.10 + fres * .95, 0., 1.), uFx2.z); }
  gl_FragColor = vec4(c * al, al) * uOut;
}`;

  /* ------------------------------------------------ the renderer ------------------------------------------------ */
  const hexLin = new Map();
  function toLin(css) {
    let v = hexLin.get(css); if (v) return v;
    let h = String(css || '#888').trim(); if (h[0] === '#') { if (h.length === 4) h = '#' + [...h.slice(1)].map(q => q + q).join(''); const n = parseInt(h.slice(1, 7), 16); v = [n >> 16 & 255, n >> 8 & 255, n & 255]; } else { const m = h.match(/[\d.]+/g) || [128, 128, 128]; v = m.slice(0, 3).map(Number); }
    v = v.map(q => Math.pow(clamp(q / 255, 0, 1), 2.2)); hexLin.set(css, v); return v;
  }
  const S = { gl: null, canvas: null, ok: false, lost: false, prog: null, dprog: null, models: new Map(), used: 0, gen: 0, peak: 0, calm: 0, maxH: 4096 };
  function compile(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    ['aPos', 'aNor', 'aA', 'aB'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('link: ' + gl.getProgramInfoLog(p));
    const u = {}; for (const n of ['uM', 'uR', 'uView', 'uTile', 'uPal', 'uCol', 'uRel', 'uTint', 'uRim', 'uFx', 'uFx2', 'uTime', 'uOut', 'uCut', 'uFloor', 'uHgt', 'uSh', 'uPx', 'uFill']) u[n] = gl.getUniformLocation(p, n) || gl.getUniformLocation(p, n + '[0]');
    return { p, u };
  }
  function boot() {
    if (S.gl || S.failed) return S.ok;
    try {
      const cv = S.canvas = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
      const at = { alpha: true, antialias: true, premultipliedAlpha: true, depth: true, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false };
      const gl = S.gl = cv.getContext('webgl', at) || cv.getContext('experimental-webgl', at); if (!gl) throw new Error('no webgl');
      const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); if (!hp || !hp.precision) throw new Error('no highp');
      gl.getExtension('OES_element_index_uint'); S.aniso = gl.getExtension('EXT_texture_filter_anisotropic'); S.maxH = min(4096, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 4096, (gl.getParameter(gl.MAX_VIEWPORT_DIMS) || [4096, 4096])[1]);
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); S.lost = true; S.ok = false; S.models.clear(); });
      cv.addEventListener('webglcontextrestored', () => { S.lost = false; try { setup(); } catch (_) { S.failed = true; } });
      setup();
    } catch (e) { S.failed = true; S.ok = false; S.error = String(e && e.message || e); console.warn('[arena3d]', S.error); }
    return S.ok;
  }
  function setup() {
    const gl = S.gl; S.main = compile(gl, VERT, FRAG); S.depth = compile(gl, VERT, FRAG_DEPTH);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0);
    const blank = (r, g, b, a) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([r, g, b, a])); return t; };
    S.noCol = blank(0, 0, 0, 0); S.noRel = blank(128, 0, 128, 255); S.ok = true;
  }
  function texture(canvas) {
    const gl = S.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (S.aniso) gl.texParameterf(gl.TEXTURE_2D, S.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  }
  /* upload a finished model: {mesh, painter} */
  function upload(built) {
    const gl = S.gl, m = built.mesh, o = { parts: m.parts, tris: m.tris, verts: m.verts, type: m.index instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, bytes: m.index.BYTES_PER_ELEMENT };
    o.vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, o.vbo); gl.bufferData(gl.ARRAY_BUFFER, m.buf, gl.STATIC_DRAW);
    o.ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.index, gl.STATIC_DRAW);
    if (built.skin) { o.skin = built.skin; o.skin.n++; o.col = o.skin.col; o.rel = o.skin.rel; }                                      // shares the paint of its finer or lighter twin
    else if (built.painter) { o.col = texture(built.painter.colour); o.rel = texture(built.painter.relief); o.skin = { col: o.col, rel: o.rel, n: 1 }; }
    if (built.shade && m.map) { const t = o.hgt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, m.res, m.res, 0, gl.RGBA, gl.UNSIGNED_BYTE, m.map); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
    return o;
  }
  function release(o) { const gl = S.gl; if (!gl || S.lost) return; gl.deleteBuffer(o.vbo); gl.deleteBuffer(o.ibo); if (o.skin && --o.skin.n <= 0) { gl.deleteTexture(o.col); gl.deleteTexture(o.rel); } if (o.hgt) gl.deleteTexture(o.hgt); }

  const M4 = new Float32Array(16), M3 = new Float32Array(9), PAL = new Float32Array(36);
  function ensure(w, h) { const cv = S.canvas; if (cv.width < w || cv.height < h) { cv.width = max(cv.width, w); cv.height = max(cv.height, Math.ceil(h / 256) * 256); S.gen++; } }
  // after a big scene the canvas goes back to the size the fight really needs
  function relax() {
    if (++S.calm < 360) return; const h = max(512, Math.ceil((S.peak || 0) / 256) * 256), cv = S.canvas; S.calm = 0; S.peak = 0;
    if (h <= cv.height * .6) { cv.height = h; atlas.width = cv.width; atlas.height = h; S.gen++; }
  }
  /* One copy per batch into an ordinary canvas: every tile is then drawn from there, which costs next to
     nothing, instead of asking the 3D canvas for its picture again and again. */
  const atlas = document.createElement('canvas'); let ag = null;
  function commit(y0, y1, w) {
    const h = y1 - y0; if (!ag || atlas.width < S.canvas.width || atlas.height < S.canvas.height) { atlas.width = S.canvas.width; atlas.height = S.canvas.height; ag = atlas.getContext('2d'); if (y0 > 0) S.gen++; }
    ag.globalCompositeOperation = 'copy'; ag.save(); ag.beginPath(); ag.rect(0, y0, w, h); ag.clip(); ag.drawImage(S.canvas, 0, y0, w, h, 0, y0, w, h); ag.restore();
  }
  /* Draw jobs into tiles. job = {model, size, pal[8 css], angle(k 0…1 → radians), parts(name, k) → pose, lean, prec, mirror, view{inc, persp, zoom, ox, oy}, K, fx…} */
  function draw(jobs, base = 0) {
    if (!S.ok || S.lost || S.off || !jobs.length) return false;
    const gl = S.gl; let x = 0, y = base, row = 0; const maxW = max(1024, ...jobs.map(j => j.size));
    // biggest first, so the rows fill up well and the picture that is copied every frame stays small
    for (const j of jobs.length > 2 ? [...jobs].sort((p, q) => q.size - p.size) : jobs) { if (x + j.size > maxW) { x = 0; y += row; row = 0; } j.tx = x; j.ty = y; x += j.size + 2; row = max(row, j.size + 2); }
    if (!base) relax();
    S.peak = max(S.peak || 0, y + row);
    if (y + row > S.maxH) return false;                                       // never ask a phone for an enormous picture
    ensure(maxW, y + row); const CH = S.canvas.height; S.used = y + row;
    gl.colorMask(true, true, true, true); gl.scissor(0, CH - S.used, S.canvas.width, S.used - base); gl.clear(gl.COLOR_BUFFER_BIT);     // wipe the gaps between tiles too, or old pixels show as hairlines
    for (const j of jobs) drawOne(gl, j, CH);
    commit(base, S.used, Math.min(S.canvas.width, jobs.reduce((m, j) => max(m, j.tx + j.size), 0) + 2)); return true;     // + 2: the empty gap beside the last tile belongs to the copy as well
  }
  function drawOne(gl, j, CH) {
    const o = j.model, vy = CH - j.ty - j.size; gl.viewport(j.tx, vy, j.size, j.size); gl.scissor(j.tx, vy, j.size, j.size);
    gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, o.vbo); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.ibo);
    for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 24, 12); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 24, 20);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.col || S.noCol); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.rel || S.noRel); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, o.hgt || S.noCol);
    const v = j.view || {}, inc = v.inc ?? .38, K = max(1, j.K || 1), zoom = (v.zoom || 1) / (v.half || 1.42), fx = j.fx || {};
    for (let i = 0; i < 12; i++) PAL.set(toLin(j.pal[i] || '#8a94a8'), i * 3);
    const solid = K === 1 && (fx.alpha ?? 1) >= 1 && !(fx.holo > 0);
    const setup2 = P => { gl.useProgram(P.p); gl.uniform4f(P.u.uView, sin(inc), cos(inc), v.persp ?? .10, K > 2 ? 4 : STEPS); gl.uniform4f(P.u.uTile, v.ox || 0, v.oy || 0, zoom, 0); gl.uniform1f(P.u.uFloor, j.floor ?? -99); };
    setup2(S.depth); setup2(S.main); const U = S.main.u;
    gl.uniform3fv(U.uPal, PAL); gl.uniform1i(U.uCol, 0); gl.uniform1i(U.uRel, 1); gl.uniform1i(U.uHgt, 2); gl.uniform1f(U.uSh, o.hgt ? j.shade ?? 1 : 0); gl.uniform1f(U.uTime, j.time || 0); gl.uniform1f(U.uOut, 1 / K); gl.uniform1f(U.uPx, j.size * .5 * zoom); gl.uniform1f(U.uFill, j.fill || 0);
    const c4 = (loc, css, a) => { const q = css ? toLin(css) : [0, 0, 0]; gl.uniform4f(loc, q[0], q[1], q[2], css ? a : 0); };
    c4(U.uTint, fx.tint, fx.tintA || 0); c4(U.uRim, fx.rim, fx.rimA || 0);
    gl.uniform4f(U.uFx, fx.glow ?? 1, fx.crack || 0, fx.heat || 0, fx.flash || 0); gl.uniform4f(U.uFx2, fx.ice || 0, fx.alpha ?? 1, fx.holo || 0, fx.seed || 0);
    for (let k = 0; k < K; k++) {
      const f = K > 1 ? (k + .5) / K : 1; if (k) gl.clear(gl.DEPTH_BUFFER_BIT);
      if (!solid) { gl.useProgram(S.depth.p); gl.colorMask(false, false, false, false); gl.depthMask(true); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); parts(gl, j, o, f, S.depth.u); gl.useProgram(S.main.p); gl.colorMask(true, true, true, true); gl.depthMask(false); gl.depthFunc(gl.EQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }
      else { gl.useProgram(S.main.p); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); }
      parts(gl, j, o, f, U); if (!solid) gl.depthMask(true);
    }
  }
  const pose = { rot: 0, out: 0, x: 0, y: 0, z: 0, s: 1, sz: 1, pitch: 0, hide: false, own: null };
  /* apart: {n, at, gap: [n], rise: [n], glow} — a top that works loose: sectors a little away from each other, light between them. What turns on its own (the hub) stays whole */
  function parts(gl, j, o, f, U) { const A = j.apart; if (!A) return piece(gl, j, o, f, U, -1); for (let i = 0; i < A.n; i++) piece(gl, j, o, f, U, i); }
  function piece(gl, j, o, f, U, si) {
    const A = si < 0 ? null : j.apart, mid = A ? A.at + si * TAU / A.n : 0, gx = A ? cos(mid) * A.gap[si] : 0, gy = A ? sin(mid) * A.gap[si] : 0, gz = A ? A.rise[si] : 0;
    const ang = j.angle(f), ct = cos(j.lean || 0), st = sin(j.lean || 0), cp = cos(j.prec || 0), sp = sin(j.prec || 0), mir = j.mirror ? -1 : 1, K1 = 1 - ct;
    // lean: turn the body axis toward the precession direction, about the tip
    const cut = A ? [mid, TAU / 2 / A.n] : j.cut, l00 = ct + K1 * sp * sp, l01 = -K1 * sp * cp, l02 = st * cp, l10 = l01, l11 = ct + K1 * cp * cp, l12 = st * sp, l20 = -st * cp, l21 = -st * sp, l22 = ct;
    const pv = j.pivot || 0, qx = -l02 * pv, qy = -l12 * pv, qz = pv - l22 * pv;   // turn about a point up the axis instead of the tip
    for (const p of o.parts) {
      pose.rot = p.at || 0; pose.out = pose.x = pose.y = pose.z = pose.pitch = 0; pose.s = pose.sz = 1; pose.hide = false; pose.own = null;
      if (j.pose) j.pose(p, pose, f); if (pose.hide || pose.s <= .001) continue; const own = A && pose.own !== null; if (own && si) continue;
      const a = pose.own !== null ? pose.own : ang, ca = cos(a), sa = sin(a), cr = cos(pose.rot), sr = sin(pose.rot), s = pose.s, cq = cos(pose.pitch), sq = sin(pose.pitch);
      // part-local: move · rot(z) · pitch about its own y through the pivot · scale
      const px = p.px || 0, pz = p.pz || 0;
      let a00 = cr * cq * s, a01 = -sr * s, a02 = cr * sq * s * pose.sz, a10 = sr * cq * s, a11 = cr * s, a12 = sr * sq * s * pose.sz, a20 = -sq * s, a22 = cq * s * pose.sz;
      const tx = pose.x + (px + pose.out) * cr - (a00 * px + a02 * pz), ty = pose.y + (px + pose.out) * sr - (a10 * px + a12 * pz), tz = pose.z + pz - (a20 * px + a22 * pz);
      const shift = A && !own, m = (ax, ay, az) => { const yy = ay * mir, bx = ca * ax - sa * yy, by = sa * ax + ca * yy; return [l00 * bx + l01 * by + l02 * az, l10 * bx + l11 * by + l12 * az, l20 * bx + l21 * by + l22 * az]; };
      const c0 = m(a00, a10, a20), c1 = m(a01, a11, 0), c2 = m(a02, a12, a22), c3 = shift ? m(tx + gx, ty + gy, tz + gz) : m(tx, ty, tz), lift = j.lift || 0;
      M4[0] = c0[0]; M4[1] = c0[1]; M4[2] = c0[2]; M4[4] = c1[0]; M4[5] = c1[1]; M4[6] = c1[2]; M4[8] = c2[0]; M4[9] = c2[1]; M4[10] = c2[2]; M4[12] = c3[0] + qx; M4[13] = c3[1] + qy; M4[14] = c3[2] + lift + qz; M4[15] = 1;
      if (cut && !own) { const c = cos(cut[0] - pose.rot), s2 = sin(cut[0] - pose.rot); gl.uniform4f(U.uCut, c, s2, cos(cut[1]), A ? 1.002 + A.glow : 1); } else gl.uniform4f(U.uCut, 0, 0, 0, 0);
      gl.uniformMatrix4fv(U.uM, false, M4); if (U.uR) { const q = 1 / s; for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) M3[i * 3 + k] = M4[i * 4 + k] * q; gl.uniformMatrix3fv(U.uR, false, M3); }
      gl.drawElements(gl.TRIANGLES, p.count, o.type, p.start * o.bytes);
    }
  }
  window.Arena3D = { Forge, Painter, Mat, MODE, SLOT, DECAL, boot, draw, upload, release, earcut, state: S, get canvas() { return atlas; }, get ok() { return S.ok && !S.lost && !S.off; }, clamp, lerp, smooth, TAU };
})();
