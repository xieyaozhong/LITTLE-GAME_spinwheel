/* Top shapes — one blade outline per top, shared by the 3D models and by the collision physics.
   What you see is what hits: the model is built from these outlines, and contact between two tops is
   decided by the same outlines at their current rotation angles.
   An outline is one sector (repeated n times) given as [u, radius] points. u runs 0→1 in the direction
   the top spins, radius 1 is the blade tip. A slow rise with a steep drop in front is an attack blade;
   an even bump is a round, forgiving rim.
   Everything here is plain + − × ÷ (no trigonometry), so every phone builds exactly the same tables. */
(() => {
  const TAU = Math.PI * 2;
  // line: straight facets (gears, rock, swords); otherwise a smooth monotone curve
  // mat: what it sounds and feels like in a collision. e = bounciness, mu = grip, h = blade height (tip ground = 0)
  const S = {
    balanced: { n: 6, mat: 'metal', pts: [[0, .80], [.35, .90], [.60, 1], [.70, .94], [.85, .80]] },
    shark: { n: 5, mat: 'metal', pts: [[0, .78], [.14, .80], [.30, .90], [.345, .85], [.50, .96], [.545, .905], [.70, 1], [.76, .93], [.87, .79]], line: true },
    rod: { n: 8, mat: 'heavy', pts: [[0, .955], [.5, 1]] },
    pegasus: { n: 4, mat: 'metal', pts: [[0, .74], [.20, .82], [.42, .93], [.62, 1], [.72, .985], [.84, .80]] },
    dran: { n: 3, mat: 'metal', pts: [[0, .70], [.30, .80], [.55, .94], [.68, 1], [.74, .97], [.84, .76]] },
    dragoon: { n: 2, mat: 'metal', pts: [[0, .76], [.14, .86], [.28, 1], [.34, .96], [.44, .77], [.56, .76], [.68, .86], [.78, .94], [.83, .90], [.92, .77]] },
    wolf: { n: 9, mat: 'heavy', pts: [[0, .945], [.35, .99], [.5, 1], [.65, .98]] },
    meteor: { n: 4, mat: 'metal', pts: [[0, .80], [.25, .88], [.50, .98], [.60, 1], [.75, .88], [.90, .80]] },
    phoenix: { n: 3, mat: 'metal', pts: [[0, .70], [.16, .81], [.20, .77], [.36, .91], [.41, .86], [.60, 1], [.66, .96], [.80, .76]], line: true },
    tyranno: { n: 3, mat: 'heavy', pts: [[0, .80], [.10, .90], [.35, .98], [.60, 1], [.66, .95], [.695, .90], [.74, .945], [.785, .86], [.83, .885], [.89, .80]], line: true },
    mail: { n: 6, mat: 'heavy', pts: [[0, .86], [.08, .90], [.16, .975], [.50, 1], [.84, .975], [.92, .90]] },
    whale: { n: 3, mat: 'metal', pts: [[0, .76], [.20, .80], [.45, .92], [.62, 1], [.72, .99], [.82, .90], [.92, .79]] },
    golem: { n: 6, mat: 'stone', pts: [[0, .85], [.05, .85], [.10, .96], [.30, 1], [.58, .975], [.86, .965], [.91, .86]], line: true },
    breaker: { n: 3, mat: 'metal', pts: [[0, .68], [.22, .78], [.38, .90], [.43, .80], [.58, .90], [.72, 1], [.76, .95], [.86, .72]], line: true },
    wooden: { n: 16, mat: 'wood', pts: [[0, .985], [.5, 1]] },
    twinNova: { n: 6, mat: 'crystal', pts: [[0, .79], [.54, 1]], line: true },
    twinNovaChild: { n: 3, mat: 'crystal', pts: [[0, .72], [.42, .88], [.58, 1], [.70, .86]], line: true },
    skyPouncer: { n: 3, mat: 'metal', pts: [[0, .66], [.18, .74], [.40, .88], [.60, .985], [.66, 1], [.72, .94], [.80, .72]] },
    mirageChameleon: { n: 6, mat: 'glass', pts: [[0, .87], [.56, 1]] },
    enchantressSiren: { n: 5, mat: 'glass', pts: [[0, .80], [.20, .92], [.50, 1], [.72, .97], [.90, .84]] },
    bloodrageBerserker: { n: 4, mat: 'heavy', pts: [[0, .70], [.12, .72], [.20, .95], [.32, 1], [.50, .965], [.68, 1], [.80, .95], [.88, .72]], line: true },
    omniObserver: { n: 6, mat: 'metal', pts: [[0, .88], [.10, .96], [.50, .985], [.90, .96]], line: true },
    'omniObserver:swift': { n: 3, mat: 'metal', pts: [[0, .66], [.30, .78], [.60, 1], [.68, .95], [.80, .70]] },
    'omniObserver:aegis': { n: 8, mat: 'heavy', pts: [[0, .92], [.10, .985], [.50, 1], [.90, .985]], line: true },
    'omniObserver:viper': { n: 5, mat: 'metal', pts: [[0, .72], [.35, .84], [.62, 1], [.70, .92], [.82, .74]] },
    'omniObserver:reaper': { n: 4, mat: 'metal', pts: [[0, .68], [.25, .76], [.55, .95], [.66, 1], [.70, .90], [.76, .70]] },
    taijiMysticWheel: { n: 2, mat: 'heavy', pts: [[0, .90], [.30, .94], [.70, 1], [.86, .985], [.95, .92]] },
    sevenfoldSword: { n: 7, mat: 'metal', pts: [[0, .66], [.36, .66], [.42, .84], [.50, 1], [.56, .86], [.62, .66]], line: true },
    chronoClock: { n: 12, mat: 'metal', pts: [[0, .88], [.22, .88], [.30, 1], [.66, 1], [.74, .88]], line: true },
    worldpressColossus: { n: 6, mat: 'heavy', pts: [[0, .84], [.08, .86], [.14, 1], [.50, .985], [.86, 1], [.92, .86]], line: true }
  };
  // how each material behaves when it is struck
  const MATERIAL = {
    metal: { e: .60, mu: .24, ring: 1 }, heavy: { e: .54, mu: .22, ring: .8 }, stone: { e: .40, mu: .30, ring: .3 },
    wood: { e: .44, mu: .27, ring: .15 }, crystal: { e: .62, mu: .19, ring: 1.2 }, glass: { e: .58, mu: .15, ring: 1.1 }
  };

  // closed monotone cubic (Fritsch–Carlson) through the sector's points; only + − × ÷ and sqrt-free
  function evaluator(def) {
    const p = def.pts, m = p.length, X = [], Y = [];
    for (let i = -1; i <= m + 1; i++) { const k = ((i % m) + m) % m, turn = i < 0 ? -1 : i >= m ? 1 : 0; X.push(p[k][0] + turn); Y.push(p[k][1]); }
    const count = X.length, d = [], t = new Array(count).fill(0);
    for (let i = 0; i < count - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
    for (let i = 1; i < count - 1; i++) t[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return u => {
      u -= Math.floor(u);
      let i = 1; while (i < count - 2 && u >= X[i + 1]) i++;
      if (u < X[i]) i--;
      const h = X[i + 1] - X[i], s = (u - X[i]) / h;
      if (def.line) return Y[i] + (Y[i + 1] - Y[i]) * s;
      const s2 = s * s, s3 = s2 * s;
      return Y[i] * (2 * s3 - 3 * s2 + 1) + h * t[i] * (s3 - 2 * s2 + s) + Y[i + 1] * (3 * s2 - 2 * s3) + h * t[i + 1] * (s3 - s2);
    };
  }

  const K = 96;                       // samples per sector
  const cache = new Map();
  function build(key) {
    const def = S[key] || S.balanced, rho = evaluator(def), n = def.n, step = TAU / (n * K);
    const raw = new Float64Array(K);
    for (let i = 0; i < K; i++) raw[i] = rho(i / K);
    // support(θ) = how far the blade reaches toward a round opponent in that direction: neighbouring
    // tips count too, less the distance the opponent curves away. This is what the physics touches.
    const support = new Float64Array(K), slope = new Float64Array(K), span = Math.min(K, Math.ceil(.55 / step));
    for (let i = 0; i < K; i++) {
      let best = -1;
      for (let j = -span; j <= span; j++) { const a = j * step, v = raw[(((i + j) % K) + K) % K] - a * a * .9; if (v > best) best = v; }
      support[i] = best;
    }
    let sum = 0;
    for (let i = 0; i < K; i++) { slope[i] = (support[(i + 1) % K] - support[(i + K - 1) % K]) / (2 * step) / support[i]; sum += support[i]; }
    const sh = { key, n, def, rho, support, slope, K, mean: sum / K, mat: MATERIAL[def.mat] || MATERIAL.metal, matName: def.mat };
    cache.set(key, sh);
    return sh;
  }
  const byKey = key => cache.get(key) || build(S[key] ? key : 'balanced');
  // the shape a top has right now (the observer changes its blades with its form)
  function of(t) {
    const c = t.c || t, s = c.shape;
    if (c.adaptiveMorph && t.morphMode && t.morphMode !== 'scan') return byKey('omniObserver:' + t.morphMode);
    return byKey(S[s] ? s : c.type === 'attack' ? 'pegasus' : c.type === 'defense' ? 'mail' : c.type === 'stamina' ? 'rod' : 'balanced');
  }
  /* reach and slope of a top's blades toward world direction phi. Left-spin tops are mirrored.
     returns via out: r = reach (1 = tip), s = d(reach)/d(phi) / reach */
  function probe(t, phi, out) {
    const sh = of(t), left = t.c.spin === 'L';
    let u = (left ? t.angle - phi : phi - t.angle) * sh.n / TAU; u -= Math.floor(u);
    const f = u * sh.K, i = Math.floor(f), k = f - i, i0 = i % sh.K, i1 = (i + 1) % sh.K;
    out.r = sh.support[i0] + (sh.support[i1] - sh.support[i0]) * k;
    const s = sh.slope[i0] + (sh.slope[i1] - sh.slope[i0]) * k;
    out.s = left ? -s : s;
    out.sh = sh;
    return out;
  }
  window.ArenaShapes = { defs: S, MATERIAL, byKey, of, probe, evaluator };
})();
