/* Online battle — deterministic core.
   During an online battle every phone runs the same fight. To get bit-identical results on
   iPhone (Safari) and Android (Chrome) the physics steps use:
   - one seeded random stream shared by all phones (visual effects use their own random),
   - sin/cos/exp/log/pow/atan2/hypot written with + - * / and sqrt only (fdlibm algorithms),
     because each browser's built-in versions can differ in the last bit.
   Outside an online battle nothing here is active and the game runs exactly as before. */
(() => {
  'use strict';
  const NATIVE = {
    random: Math.random, sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp, log: Math.log,
    pow: Math.pow, atan: Math.atan, atan2: Math.atan2, hypot: Math.hypot
  };

  /* ---------- bit helpers ---------- */
  const view = new DataView(new ArrayBuffer(8));
  const hiWord = x => { view.setFloat64(0, x); return view.getUint32(0); };
  const fromWords = (hi, lo) => { view.setUint32(0, hi >>> 0); view.setUint32(4, lo >>> 0); return view.getFloat64(0); };
  const pow2 = k => fromWords((k + 1023) << 20, 0);               // exact 2^k for -1022 <= k <= 1023
  function scalbn(x, k) {
    while (k > 1023) { x *= pow2(1023); k -= 1023; }
    while (k < -1022) { x *= pow2(-1022); k += 1022; }
    return x * pow2(k);
  }

  /* ---------- sin / cos (fdlibm k_sin, k_cos, rem_pio2) ---------- */
  const S1 = -1.66666666666666324348e-01, S2 = 8.33333333332248946124e-03, S3 = -1.98412698298579493134e-04,
    S4 = 2.75573137070700676789e-06, S5 = -2.50507602534068634195e-08, S6 = 1.58969099521155010221e-10;
  const C1 = 4.16666666666666019037e-02, C2 = -1.38888888888741095749e-03, C3 = 2.48015872894767294178e-05,
    C4 = -2.75573143513906633035e-07, C5 = 2.08757232129817482790e-09, C6 = -1.13596475577881948265e-11;
  function kSin(x, y, iy) {
    const z = x * x, v = z * x, r = S2 + z * (S3 + z * (S4 + z * (S5 + z * S6)));
    return iy === 0 ? x + v * (S1 + z * r) : x - ((z * (0.5 * y - v * r) - y) - v * S1);
  }
  function kCos(x, y) {
    const z = x * x, r = z * (C1 + z * (C2 + z * (C3 + z * (C4 + z * (C5 + z * C6)))));
    const ax = x < 0 ? -x : x;
    if (ax < 0.3) return 1 - (0.5 * z - (z * r - x * y));
    const qx = ax > 0.78125 ? 0.28125 : fromWords(hiWord(ax) - 0x00200000, 0);
    const hz = 0.5 * z - qx, a = 1 - qx;
    return a - (hz - (z * r - x * y));
  }
  const INV_PIO2 = 6.36619772367581382433e-01,
    PIO2_1 = 1.57079632673412561417e+00, PIO2_1T = 6.07710050650619224932e-11,
    PIO2_2 = 6.07710050630396597660e-11, PIO2_2T = 2.02226624879595063154e-21,
    PIO2_3 = 2.02226624871116645580e-21, PIO2_3T = 8.47842766036889956997e-32;
  const TWO_PI_HI = 6.28318530717958623200e+00, TWO_PI_LO = 2.44929359829470635445e-16;
  const red = [0, 0, 0];   // [n, y0, y1]
  function remPio2(x) {
    let t = x < 0 ? -x : x;
    if (t >= 4503599627370496) t = 0;      // beyond 2^52 no angle information is left
    else if (t > 1.5e6) {                  // huge angle: fold by 2*pi first (still deterministic)
      const k = Math.floor(t / TWO_PI_HI);
      t = (t - k * TWO_PI_HI) - k * TWO_PI_LO;
      if (t < 0) t += TWO_PI_HI;
    }
    const n = Math.floor(t * INV_PIO2 + 0.5), fn = n;
    let r = t - fn * PIO2_1, w = fn * PIO2_1T;
    let t2 = r; w = fn * PIO2_2; r = t2 - w; w = fn * PIO2_2T - ((t2 - r) - w);
    t2 = r; w = fn * PIO2_3; r = t2 - w; w = fn * PIO2_3T - ((t2 - r) - w);
    const y0 = r - w, y1 = (r - y0) - w;
    if (x < 0) { red[0] = -n; red[1] = -y0; red[2] = -y1; }
    else { red[0] = n; red[1] = y0; red[2] = y1; }
    return red;
  }
  const PIO4 = 7.85398163397448278999e-01;
  function sin(x) {
    x = +x;
    if (x !== x || x === Infinity || x === -Infinity) return NaN;
    if ((x < 0 ? -x : x) <= PIO4) return kSin(x, 0, 0);
    const [n, y0, y1] = remPio2(x);
    switch (n & 3) {
      case 0: return kSin(y0, y1, 1);
      case 1: return kCos(y0, y1);
      case 2: return -kSin(y0, y1, 1);
      default: return -kCos(y0, y1);
    }
  }
  function cos(x) {
    x = +x;
    if (x !== x || x === Infinity || x === -Infinity) return NaN;
    if ((x < 0 ? -x : x) <= PIO4) return kCos(x, 0);
    const [n, y0, y1] = remPio2(x);
    switch (n & 3) {
      case 0: return kCos(y0, y1);
      case 1: return -kSin(y0, y1, 1);
      case 2: return -kCos(y0, y1);
      default: return kSin(y0, y1, 1);
    }
  }
  function tan(x) { const c = cos(x); return sin(x) / c; }

  /* ---------- exp (fdlibm e_exp) ---------- */
  const LN2_HI = 6.93147180369123816490e-01, LN2_LO = 1.90821492927058770002e-10, INV_LN2 = 1.44269504088896338700e+00,
    P1 = 1.66666666666666019037e-01, P2 = -2.77777777770155933842e-03, P3 = 6.61375632143793436117e-05,
    P4 = -1.65339022054652515390e-06, P5 = 4.13813679705723846039e-08;
  function exp(x) {
    x = +x;
    if (x !== x) return NaN;
    if (x > 7.09782712893383973096e+02) return Infinity;
    if (x < -7.45133219101941108420e+02) return 0;
    const ax = x < 0 ? -x : x;
    if (ax < 3.725290298461914e-09) return 1 + x;
    let k = 0, hi = x, lo = 0;
    if (ax > 0.34657359027997264) {
      k = x < 0 ? Math.ceil(INV_LN2 * x - 0.5) : Math.floor(INV_LN2 * x + 0.5);   // C's (int) truncation
      hi = x - k * LN2_HI; lo = k * LN2_LO;
    }
    const r = hi - lo, t = r * r;
    const c = r - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
    if (k === 0) return 1 - ((r * c) / (c - 2) - r);
    const y = 1 - ((lo - (r * c) / (2 - c)) - hi);
    return scalbn(y, k);
  }

  /* ---------- log (fdlibm e_log) ---------- */
  const LG1 = 6.666666666666735130e-01, LG2 = 3.999999999940941908e-01, LG3 = 2.857142874366239149e-01,
    LG4 = 2.222219843214978396e-01, LG5 = 1.818357216161805012e-01, LG6 = 1.531383769920937332e-01, LG7 = 1.479819860511658591e-01;
  function log(x) {
    x = +x;
    if (x !== x || x < 0) return NaN;
    if (x === 0) return -Infinity;
    if (x === Infinity) return Infinity;
    let k = 0;
    if (x < 2.2250738585072014e-308) { x *= 18014398509481984; k = -54; }   // subnormal: scale by 2^54
    view.setFloat64(0, x);
    let hx = view.getUint32(0); const lx = view.getUint32(4);
    k += (hx >>> 20) - 1023;
    hx &= 0x000fffff;
    const i = (hx + 0x95f64) & 0x100000;                       // normalise mantissa into [sqrt(2)/2, sqrt(2))
    const m = fromWords(hx | (i ^ 0x3ff00000), lx);
    k += i >>> 20;
    const f = m - 1;
    const s = f / (2 + f), z = s * s, w = z * z;
    const t1 = w * (LG2 + w * (LG4 + w * LG6)), t2 = z * (LG1 + w * (LG3 + w * (LG5 + w * LG7)));
    const R = t2 + t1, hfsq = 0.5 * f * f;
    return k * LN2_HI - ((hfsq - (s * (hfsq + R) + k * LN2_LO)) - f);
  }

  /* ---------- pow (JS semantics, exp(y*log|x|) for the general case) ---------- */
  const isInt = y => Math.floor(y) === y;
  const isOddInt = y => isInt(y) && Math.abs(y) < 9007199254740992 && Math.abs(y % 2) === 1;
  function pow(x, y) {
    x = +x; y = +y;
    if (y !== y) return NaN;
    if (y === 0) return 1;
    if (x !== x) return NaN;
    if (y === 1) return x;
    if (y === 2) return x * x;
    if (y === -1) return 1 / x;
    const ax = x < 0 ? -x : x;
    if (y === Infinity) return ax === 1 ? NaN : ax > 1 ? Infinity : 0;
    if (y === -Infinity) return ax === 1 ? NaN : ax > 1 ? 0 : Infinity;
    if (x === Infinity) return y > 0 ? Infinity : 0;
    if (x === -Infinity) return y > 0 ? (isOddInt(y) ? -Infinity : Infinity) : (isOddInt(y) ? -0 : 0);
    if (x === 0) {
      const negZero = 1 / x < 0;
      if (y > 0) return negZero && isOddInt(y) ? -0 : 0;
      return negZero && isOddInt(y) ? -Infinity : Infinity;
    }
    if (x < 0 && !isInt(y)) return NaN;
    if (y === 0.5) return Math.sqrt(x);
    let r;
    if (isInt(y) && Math.abs(y) <= 16) {                       // small integer powers by repeated squaring
      let b = ax, e = Math.abs(y); r = 1;
      while (e > 0) { if (e & 1) r *= b; b *= b; e >>= 1; }
      if (y < 0) r = 1 / r;
    } else r = exp(y * log(ax));
    return x < 0 && isOddInt(y) ? -r : r;
  }

  /* ---------- atan / atan2 (fdlibm s_atan, e_atan2) ---------- */
  const ATANHI = [4.63647609000806093515e-01, 7.85398163397448278999e-01, 9.82793723247329054082e-01, 1.57079632679489655800e+00];
  const ATANLO = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17];
  const AT = [3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01,
    9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02,
    4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02];
  function atan(x) {
    x = +x;
    if (x !== x) return NaN;
    const neg = x < 0; let ax = neg ? -x : x, id;
    if (ax >= 7.378697629483821e19) return neg ? -(ATANHI[3] + ATANLO[3]) : ATANHI[3] + ATANLO[3];
    if (ax < 0.4375) {
      if (ax < 3.725290298461914e-09) return x;
      id = -1;
    } else if (ax < 1.1875) {
      if (ax < 0.6875) { id = 0; ax = (2 * ax - 1) / (2 + ax); }
      else { id = 1; ax = (ax - 1) / (ax + 1); }
    } else if (ax < 2.4375) { id = 2; ax = (ax - 1.5) / (1 + 1.5 * ax); }
    else { id = 3; ax = -1 / ax; }
    const v = id < 0 ? x : ax;
    const z = v * v, w = z * z;
    const s1 = z * (AT[0] + w * (AT[2] + w * (AT[4] + w * (AT[6] + w * (AT[8] + w * AT[10])))));
    const s2 = w * (AT[1] + w * (AT[3] + w * (AT[5] + w * (AT[7] + w * AT[9]))));
    if (id < 0) return v - v * (s1 + s2);
    const r = ATANHI[id] - ((v * (s1 + s2) - ATANLO[id]) - v);
    return neg ? -r : r;
  }
  const PI = 3.1415926535897931160e+00, PI_LO = 1.2246467991473531772e-16, PI_O_2 = 1.5707963267948965580e+00, PI_O_4 = 7.8539816339744827900e-01;
  function atan2(y, x) {
    y = +y; x = +x;
    if (x !== x || y !== y) return NaN;
    const yNeg = y < 0 || (y === 0 && 1 / y < 0), xNeg = x < 0 || (x === 0 && 1 / x < 0);
    if (y === 0) return xNeg ? (yNeg ? -PI : PI) : y;
    if (x === 0) return yNeg ? -PI_O_2 : PI_O_2;
    if (x === Infinity || x === -Infinity) {
      if (y === Infinity || y === -Infinity) {
        const r = x > 0 ? PI_O_4 : 3 * PI_O_4;
        return y < 0 ? -r : r;
      }
      return x > 0 ? (yNeg ? -0 : 0) : (yNeg ? -PI : PI);
    }
    if (y === Infinity || y === -Infinity) return y < 0 ? -PI_O_2 : PI_O_2;
    if (x === 1) return atan(y);
    const ay = y < 0 ? -y : y, ax = x < 0 ? -x : x;
    let z;
    if (ay / ax > 1.152921504606847e18) z = PI_O_2 + 0.5 * PI_LO;
    else if (x < 0 && ay / ax < 8.673617379884035e-19) z = 0;
    else z = atan(ay / ax);
    if (!xNeg) return yNeg ? -z : z;
    return yNeg ? (z - PI_LO) - PI : PI - (z - PI_LO);
  }

  /* ---------- hypot ---------- */
  function hypot() {
    let big = 0, nan = false;
    for (let i = 0; i < arguments.length; i++) {
      const v = Math.abs(+arguments[i]);
      if (v === Infinity) return Infinity;
      if (v !== v) nan = true; else if (v > big) big = v;
    }
    if (nan) return NaN;
    if (big === 0) return 0;
    let sum = 0;
    for (let i = 0; i < arguments.length; i++) { const q = Math.abs(+arguments[i]) / big; sum += q * q; }
    return big * Math.sqrt(sum);
  }

  const DMath = { sin, cos, tan, exp, log, pow, atan, atan2, hypot };

  /* ---------- seeded random (sfc32, seeded by splitmix32) ---------- */
  const rng = new Uint32Array(4);
  function seedRandom(seed) {
    let s = (seed >>> 0) || 0x9e3779b9;
    for (let i = 0; i < 4; i++) {
      s = (s + 0x9e3779b9) >>> 0;
      let z = s;
      z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
      z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
      rng[i] = (z ^ (z >>> 16)) >>> 0;
    }
    for (let i = 0; i < 12; i++) detRandom();
  }
  function detRandom() {
    const a = rng[0], b = rng[1], c = rng[2], d = rng[3];
    const t = (((a + b) >>> 0) + d) >>> 0;
    rng[3] = (d + 1) >>> 0;
    rng[0] = b ^ (b >>> 9);
    rng[1] = (c + (c << 3)) >>> 0;
    rng[2] = (((c << 21) | (c >>> 11)) + t) >>> 0;
    return t / 4294967296;
  }

  /* ---------- switching Math in and out ---------- */
  let depth = 0, fxDepth = 0;
  function install() {
    Math.random = detRandom;
    Math.sin = sin; Math.cos = cos; Math.tan = tan; Math.exp = exp; Math.log = log;
    Math.pow = pow; Math.atan = atan; Math.atan2 = atan2; Math.hypot = hypot;
  }
  function uninstall() { Object.assign(Math, NATIVE); }
  const Det = {
    get active() { return depth > 0; },
    seed: seedRandom,
    state: () => Array.from(rng),
    setState: s => { for (let i = 0; i < 4; i++) rng[i] = s[i] >>> 0; },
    enter() { if (depth++ === 0) install(); },
    exit() { if (depth > 0 && --depth === 0) uninstall(); },
    run(fn) { Det.enter(); try { return fn(); } finally { Det.exit(); } },
    /* visual effects inside a physics step: use the phone's own random so effect budgets
       (smaller on phones, reduced-motion) never shift the shared random stream */
    fx(fn) {
      if (depth === 0) return fn();
      const r = Math.random; Math.random = NATIVE.random; fxDepth++;
      try { return fn(); } finally { fxDepth--; Math.random = r; }
    },
    math: DMath, native: NATIVE, random: detRandom
  };
  window.ArenaDet = Det;
})();
