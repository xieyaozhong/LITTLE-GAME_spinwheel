/* Moves V9 — every top has moves of its own.
   戰技 (quick): comes back a few seconds after it was used, as soon as the situation suits it.
   絕招 (big): 氣 gathers with time and with every clash, faster for the top that is behind. When the gauge is
     full the top winds up and lets go. A heavy hit during the wind-up breaks it.
   All of it is physics inside the fixed 120 Hz step: dashes, leaps, tethers, shock fronts, solid pillars, slippery
   ice, things that are thrown. Only deterministic maths and the shared battle random stream are used (Math.sin …
   are looked up on every call, the battle core swaps them), so both phones of an online battle agree.
   What happens is reported to picture and sound through ArenaFXQueue, as plain data:
     mv {ph: wind | go | part | end, id}   a move and its stages
     mvHit {k}      something a move did reached the rival        mvShot / mvDrop / mvZone / mvWall   things it made
     mvBlock        a raised shield threw the blow back           mvBreak   a wind-up was broken
   window.ArenaMoves.setOf(cfg) tells which moves a top has; names and texts for the menus live here too. */
(() => {
  const TUNE = {
    gauge: { start: 25, base: 5, clash: 9, behind: 1.3, broken: 40 },   // 氣 per second, per hard clash, for the top that is behind, left after a broken wind-up
    quick: { first: [3.4, 5.4], again: [7.2, 9.6] },                    // s until a quick move is ready
    from: 2.6,          // s: both tops land and meet first
    rest: .9,           // s a top rests after a move
    apart: 1.3,         // s between two big moves, whoever does them
    breakAt: 150,       // closing speed of a plain hit that breaks a wind-up …
    breakBy: 18,        // … and how hard a push by a move has to be
    dare: 4.5,          // s: a small move this close to ready is used at once against a wind-up
    power: 1, drain: 1, // strength of everything moves do
    burst: [.3, .7],    // share of the burst damage in a contact while a move runs: for the one that strikes, for the one that is struck
    wall: [1.3, 2.2],   // how much better the outer wall holds a top that a move has thrown: always, and extra for a young one
    armour: .62,        // share of the spin a contact costs that a top keeps while it strikes with a move
    follow: .38         // how much of its own speed it keeps through that contact
  };
  const TAU = Math.PI * 2, L = v => v < 0 ? -1 : 1;
  const teamOf = t => t?.teamIndex ?? (t?.index ? 1 : 0), alive = t => !!t && !t.out && !t.burst && (t.energy || 0) > 0;
  const lerp = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const fx = e => { const q = window.ArenaFXQueue; if (q) { e.time = time; q.push(e); if (q.length > 160) q.splice(0, q.length - 160); } };
  const turn = a => Math.atan2(Math.sin(a), Math.cos(a));                       // the same angle between −π and π
  const dist = (a, b) => mag(b.x - a.x, b.y - a.y);
  const to = (t, x, y) => { const dx = x - t.x, dy = y - t.y, d = mag(dx, dy) || 1; return [dx / d, dy / d, d]; };
  const ahead = (t, f, v) => { const s = clamp(dist(t, f) / (v + 40), 0, .45); return to(t, f.x + f.vx * s, f.y + f.vy * s); };    // where the rival will be
  const open = f => !f.phaseInvisible && !f.skyJumpGhost && !f.colossusJumpGhost && !f.mvGhost;                                  // can it be touched at all?
  const free = f => open(f) && !(f.mvBubble > 0) && !(f.mvHeld > 0) && (f.wtH || 0) < 26;
  function rival(t) { let b = null, q = Infinity; for (const o of tops) { if (o === t || teamOf(o) === teamOf(t) || !alive(o)) continue; const d = dist(t, o) + (open(o) ? 0 : 400); if (d < q) { q = d; b = o; } } return b; }
  const partner = t => tops.find(o => o !== t && teamOf(o) === teamOf(t) && alive(o));
  const side = (t, f) => { const c = (t.x - f.x) * t.vy - (t.y - f.y) * t.vx; return Math.abs(c) > 400 ? L(c) : Math.random() < .5 ? -1 : 1; };   // the way round it is already going

  /* ---------------------------------------- what a move can do ---------------------------------------- */
  const boost = (t, v) => { t.impactBoost = Math.max(t.impactBoost, v - 218 - t.c.a * .95); t.mvSafe = Math.max(t.mvSafe, .5); };
  /* drive along (ux, uy): `grip` = how quickly it gets up to speed. It never drives itself over the wall */
  function go(t, ux, uy, v, grip, dt) {
    const k = 1 - Math.exp(-grip * dt), cx = t.x - W / 2, cy = t.y - H / 2, d = mag(cx, cy) || 1, room = outerR - 30 - d; let tx = ux * v, ty = uy * v;
    const out = (tx * cx + ty * cy) / d; if (out > 0 && room < 60) { const cut = out * (1 - clamp(room / 60, 0, 1)); tx -= cx / d * cut; ty -= cy / d * cut; }
    t.vx += (tx - t.vx) * k; t.vy += (ty - t.vy) * k; boost(t, v);
  }
  const brake = (t, k, dt) => { const q = Math.exp(-k * dt); t.vx *= q; t.vy *= q; };
  /* steer a top to a place (used when it is held, carried or walks a figure) */
  function carry(t, x, y, k, top, dt) { const [ux, uy, d] = to(t, x, y), v = Math.min(top, d * k), q = 1 - Math.exp(-26 * dt); t.vx += (ux * v - t.vx) * q; t.vy += (uy * v - t.vy) * q; boost(t, v); }
  const spinUp = (t, dw) => { const w = Math.abs(t.omega || 0); if (w >= t.omega0) return; t.omega = L(t.omega) * Math.min(t.omega0, w + dw); t.spin = t.omega; };
  const take = (f, dw) => { const w = Math.abs(f.omega || 0); f.omega = L(f.omega) * (w - Math.min(w * .08, dw * TUNE.drain)); f.spin = f.omega; };
  function setMass(t, k) { const q = k / (t.mvMass || 1); if (q === 1) return; t.mass *= q; t.invMass = 1 / t.mass; t.inertia *= q; t.invInertia = 1 / t.inertia; t.mvMass = k; }
  /* push the rival: dv px/s along (ux, uy) for a top of ordinary weight; o: hop (thrown up), drain (rad/s of spin), high (also reaches it in the air), k (what did it, for the picture) */
  function shove(t, f, ux, uy, dv, o = {}) {
    if (!f || f.out || f.burst || f.timeFrozenBy || !open(f) || (!o.high && (f.wtH || 0) > 40)) return false;
    const weak = t.mvCopy ? .9 : 1, x = o.x ?? f.x - ux * f.r, y = o.y ?? f.y - uy * f.r;
    if (f.mvGuard > 0 && !o.high) { f.mvGuard = Math.min(f.mvGuard, .22); fx({ type: 'mvBlock', a: f, b: t, x, y, ux: -ux, uy: -uy, power: dv }); return false; }
    dv *= Math.pow(1.5 / (f.mass || 1.5), .8) * clamp(1.2 - (f.c.d || 70) / 330, .84, 1.1) * TUNE.power * weak;
    f.vx += ux * dv; f.vy += uy * dv; f.impactBoost = Math.max(f.impactBoost, dv * .55); f.wtSkid = Math.max(f.wtSkid, .2); if (dv > 40) f.mvTossed = 1.3;
    if (o.hop) f.wtV = Math.max(f.wtV, o.hop * Math.pow(1.5 / (f.mass || 1.5), .4));
    window.ArenaContact?.leanKick(f, ux, uy, dv * .8);
    if (o.drain) take(f, o.drain * weak);
    if (dv > 60) f.burstMeter += (window.arenaBurstGain || ((_, g) => g))(f, dv * .030 * (112 - (f.c.b || 70)) / 42);
    f.ixHitFlash = Math.min(1, (f.ixHitFlash || 0) + clamp(dv / 130, .12, 1)); f.ixQuiet = t.ixQuiet = 0; if (t.ixStats) t.ixStats.dealt += dv; if (f.burstMeter >= 100 && !f.burst && window.ArenaDanger?.breaks(f) !== false) burst(f);
    if (!o.mute) fx({ type: 'mvHit', a: t, b: f, id: o.id || t.mvId, k: o.k || '', n: o.n || 0, x, y, ux, uy, dv });
    if (dv >= TUNE.breakBy * (M[f.mvId]?.tough || 1) && gathering(f) && f.mvT > .06) snap(f, t, ux, uy);
    return true;
  }
  /* 破招: a big move is being wound up and something strong enough lands. The gathered 氣 scatters, the top staggers, the breaker gains some */
  const gathering = t => t.mvPh === 1 && !!M[t.mvId]?.big;
  function snap(t, f, ux, uy) {
    finish(t, 'cut'); t.mvGauge = TUNE.gauge.broken; t.mvStun = .45; t.mvRest = 1.3; if (f.ixStats) f.ixStats.breaks++; if (f.mvSet?.big) f.mvGauge = Math.min(100, f.mvGauge + 14);
    fx({ type: 'mvBreak', a: t, b: f, x: t.x, y: t.y, ux, uy }); addLog(`${f.c.name} 抓準時機，打斷了 ${t.c.name} 的絕招！`);
  }
  function burst(f) { f.burst = true; shake = Math.max(shake, 14); flash = Math.max(flash, .7); fx({ type: 'burst', a: f }); addLog(`${f.c.name} 被招式擊碎，當場爆裂！`); }
  /* a shock front around (x, y): full strength in the middle, gone at R */
  function shock(t, x, y, R, dv0, dv1, o = {}) {
    let any = false;
    for (const f of tops) {
      if (teamOf(f) === teamOf(t) || f.out || f.burst) continue; let [ux, uy, d] = to({ x, y }, f.x, f.y); if (d > R + f.r * .5 || (f.wtH || 0) > 26) continue;
      if (d < 2) { const a = Math.random() * TAU; ux = Math.cos(a); uy = Math.sin(a); } const q = 1 - clamp((d - f.r) / R, 0, 1);
      any = shove(t, f, ux, uy, lerp(dv0, dv1, q), { ...o, hop: (o.hop || 0) * q, drain: (o.drain || 0) * (.35 + .65 * q) }) || any;
    }
    return any;
  }
  const shot = (t, s) => { s.no = t.mvNo++; s.id = t.mvId; s.age = 0; t.mvShots.push(s); if (t.mvShots.length > 14) t.mvShots.shift(); fx({ type: s.fall ? 'mvDrop' : 'mvShot', a: t, s, k: s.k, x: s.x, y: s.y }); return s; };
  const zone = (t, z) => { z.no = t.mvNo++; z.id = t.mvId; z.age = 0; t.mvZones.push(z); if (t.mvZones.length > 14) t.mvZones.shift(); fx({ type: 'mvZone', a: t, z, k: z.k, x: z.x, y: z.y }); return z; };
  const wall = (t, w) => { const d = mag(w.x - W / 2, w.y - H / 2) || 1, m = outerR - 14 - w.r; if (d > m) { w.x = W / 2 + (w.x - W / 2) / d * m; w.y = H / 2 + (w.y - H / 2) / d * m; } w.no = t.mvNo++; w.id = t.mvId; w.age = 0; t.mvWalls.push(w); if (t.mvWalls.length > 12) t.mvWalls.shift(); fx({ type: 'mvWall', a: t, w, k: w.k, x: w.x, y: w.y }); return w; };
  const part = (t, f, n = 0) => fx({ type: 'mv', ph: 'part', a: t, b: f, id: t.mvId, n });

  /* several dashes in a row, each from another angle. mvN = dashes done, mvA = 0 swinging round / 1 dashing, mvK = when this part began, mvY = which way round */
  function dashes(t, f, dt, T, n, { v = 350, swing = .30, first = .05, R = 64, last = .50 } = {}) {
    const q = T - t.mvK;
    if (!t.mvA) {
      const a = Math.atan2(t.y - f.y, t.x - f.x) + (t.mvY || 1) * .95, d = t.r + f.r + R, [ux, uy] = to(t, f.x + Math.cos(a) * d, f.y + Math.sin(a) * d); go(t, ux, uy, 285, 13, dt);
      if (q > (t.mvN ? swing : first)) { t.mvA = 1; t.mvK = T; part(t, f, t.mvN + 1); }
    } else { const [ux, uy] = ahead(t, f, v); go(t, ux, uy, v, 17, dt); if (q > last) dashDone(t, T); }
    return t.mvN >= n;
  }
  function dashDone(t, T) { t.mvN++; t.mvA = 0; t.mvK = T; }

  /* ---------------------------------------- the moves ----------------------------------------
     big        needs the full gauge            wind   s of wind-up         max   s it may last
     ctl: 0     the top keeps playing on its own while the move runs
     tough: n   so much more than for others is needed to break its wind-up
     self: 1    needs no rival within reach     reach  gap to the rival that suits it [from, to]
     can        (t, f, g) further conditions; g = {gap, closing (px/s), ux, uy, fv (rival's speed)}
     start / step (return true when done) / hit (first touch of a contact; true = done) / end                       */
  const M = {
    /* ---------- 鯊魚鱗 ---------- */
    fin: {
      name: '貼地鰭切', text: '貼著地面滑到側面，再猛然切進去咬一口。', wind: .14, max: 1.05, reach: [24, 190],
      start(t, f) { t.mvA = Math.atan2(t.y - f.y, t.x - f.x); t.mvK = side(t, f); t.mvX = dist(t, f); },
      step(t, f, dt, T) {
        if (T < .42) { const a = t.mvA + t.mvK * T * 4.2, R = lerp(t.mvX, t.r + f.r + 18, smooth(T / .42)), [ux, uy] = to(t, f.x + Math.cos(a) * R, f.y + Math.sin(a) * R); go(t, ux, uy, 300, 14, dt); }
        else { if (!t.mvN) { t.mvN = 1; part(t, f, 1); } const [ux, uy] = ahead(t, f, 335); go(t, ux, uy, 335, 16, dt); }
      },
      hit(t, f, nx, ny) { shove(t, f, nx, ny, 48, { drain: .5, k: 'bite' }); return true; }
    },
    hunt: {
      name: '血潮圍獵', big: 1, text: '潮水淹過場地，連續三次從不同角度突襲。', wind: .5, max: 2.6,
      start(t, f) { t.mvY = side(t, f); }, step(t, f, dt, T) { return dashes(t, f, dt, T, 3); },
      hit(t, f, nx, ny) { if (!t.mvA) return false; shove(t, f, nx, ny, 34, { drain: .6, k: 'bite', n: t.mvN + 1 }); dashDone(t, t.mvT); return t.mvN >= 3; }
    },
    /* ---------- 神杖 ---------- */
    halo: {
      name: '聖環定軸', text: '光環扶正軸心，幾乎不掉轉速；撞上來的會被推開。', wind: .12, max: 2.5, ctl: 0, self: 1,
      can: (t, f, g) => t.tilt > t.baseTilt + .06 || (g.gap < 46 && g.closing > 60) || t.energy < f.energy - 5,
      step(t, f, dt) { t.tilt += (t.baseTilt * .7 - t.tilt) * Math.min(1, 5 * dt); t.tiltVel *= Math.exp(-4 * dt); brake(t, .9, dt); spinUp(t, .36 * dt); },
      hit(t, f, nx, ny, v) { shove(t, f, nx, ny, 40 + v * .22, { drain: .4, k: 'ring' }); }
    },
    stars: {
      name: '星輪審判', big: 1, text: '腳下展開星輪，五道光矛追著對手的去路落下。', wind: .5, max: 2.3, ctl: 0,
      step(t, f, dt, T) {
        t.mvX = t.mvN ? t.mvX : f.x; t.mvY = t.mvN ? t.mvY : f.y; const k = 1 - Math.exp(-4 * dt); t.mvX += (f.x - t.mvX) * k; t.mvY += (f.y - t.mvY) * k;
        if (t.mvN < 5 && T > .34 + t.mvN * .27) { t.mvN++; const q = .24; shot(t, { k: 'spear', x: f.x + f.vx * q + rnd(-8, 8), y: f.y + f.vy * q + rnd(-8, 8), fall: q, r: 27, dv: 86, drain: .8, hop: 80 }); }
        return t.mvN >= 5 && T > 1.75;
      }
    },
    /* ---------- 藍空力 ---------- */
    gust: {
      name: '側風閃身', text: '看準對手衝來的瞬間側移閃開，再從側面回擊。', wind: 0, max: .95,
      can: (t, f, g) => g.closing > 115 && g.gap > 12 && g.gap < 110,
      start(t, f) { const [ux, uy] = to(f, t.x, t.y), s = L((W / 2 - t.x) * -uy + (H / 2 - t.y) * ux); t.mvX = -uy * s; t.mvY = ux * s; },
      step(t, f, dt, T) { if (T < .17) go(t, t.mvX, t.mvY, 370, 30, dt); else { if (!t.mvN) { t.mvN = 1; part(t, f, 1); } const [ux, uy] = ahead(t, f, 325); go(t, ux, uy, 325, 13, dt); } },
      hit(t, f, nx, ny) { if (!t.mvN) return false; shove(t, f, nx, ny, 46, { drain: .75, k: 'wind' }); return true; }
    },
    lap: {
      name: '天環疾馳', big: 1, text: '衝上外圈軌道越跑越快，繞開之後俯衝貫穿。', wind: .4, max: 3.4,
      start(t) { t.mvK = L(t.omega); t.mvA = 0; },
      step(t, f, dt, T) {
        const cx = t.x - W / 2, cy = t.y - H / 2, d = mag(cx, cy) || 1, nx = cx / d, ny = cy / d, tx = -ny * t.mvK, ty = nx * t.mvK, R = outerR * .845;
        if (t.mvA === 0) { const o = clamp((R - d) / 60, 0, 1), m = mag(1 - o * .55, o); go(t, (tx * (1 - o * .55) + nx * o) / m, (ty * (1 - o * .55) + ny * o) / m, 340, 10, dt); if (d > R - 15 || T > 1.1) { t.mvA = 1; t.mvY = T; part(t, f, 1); } }
        else if (t.mvA === 1) { const q = (T - t.mvY) / 1.15, v = 350 + 130 * Math.min(1, q), pull = clamp((R - d) * 14, -160, 160); t.vx = tx * v + nx * pull; t.vy = ty * v + ny * pull; boost(t, v + 20); if (q >= 1) { t.mvA = 2; t.mvY = T; part(t, f, 2); } }
        else { const [ux, uy] = ahead(t, f, 440); go(t, ux, uy, 440, 15, dt); return T - t.mvY > .85; }
      },
      hit(t, f, nx, ny) { if (t.mvA !== 2) return false; shove(t, f, nx, ny, 90, { drain: 1.6, hop: 95, k: 'pierce' }); return true; }
    },
    /* ---------- 龍擊 ---------- */
    claws: {
      name: '裂爪三連', text: '貼身時連揮三爪，每一爪都刮掉轉速。', wind: .08, max: .66, reach: [-8, 20],
      step(t, f, dt, T) {
        const [ux, uy, d] = to(t, f.x, f.y); go(t, ux, uy, Math.max(60, mag(f.vx, f.vy)) + 70, 12, dt);
        if (t.mvN < 3 && T > t.mvN * .15) { t.mvN++; const q = (t.mvN - 2) * .55, c = Math.cos(q), s = Math.sin(q), hx = ux * c - uy * s, hy = ux * s + uy * c; if (d - t.r - f.r < 27) shove(t, f, hx, hy, 44, { drain: .26, n: t.mvN, k: 'claw' }); else part(t, f, t.mvN); }
        return t.mvN >= 3 && T > .5;
      }
    },
    rise: {
      name: '龍騰破空', big: 1, text: '突進把對手頂上半空，再追上去重重砸回地面。', wind: .42, max: 1.7,
      start(t) { t.mvA = 0; },
      step(t, f, dt, T) {
        if (!t.mvA) { const [ux, uy] = ahead(t, f, 355); go(t, ux, uy, 355, 16, dt); return T > .9; }
        const q = T - t.mvY, [ux, uy, d] = to(t, f.x, f.y); f.mvStun = Math.max(f.mvStun, .2); f.mvHeld = .05; brake(f, 4, dt); go(t, ux, uy, Math.min(220, d * 6), 14, dt);
        if (q > .10 && !t.mvN) { t.mvN = 1; t.wtV = 335; part(t, f, 2); }
        if (q > .33) { f.wtV = -470; shove(t, f, t.mvX, t.mvK, 165, { drain: 1.5, high: 1, k: 'slam' }); f.mvHeld = 0; return true; }
      },
      hit(t, f, nx, ny) { if (t.mvA) return false; t.mvA = 1; t.mvY = t.mvT; t.mvX = nx; t.mvK = ny; f.vx *= .3; f.vy *= .3; shove(t, f, nx, ny, 12, { hop: 350, drain: .3, k: 'lift' }); return false; }
    },
    /* ---------- 蒼鈷龍騎 ---------- */
    leash: {
      name: '雷索牽引', text: '甩出雷索把對手拉近，繞著自己甩出去。', wind: .14, max: 1.05, reach: [26, 175],
      start(t, f) { t.mvX = dist(t, f); t.mvK = side(f, t); },
      step(t, f, dt, T) {
        const [ux, uy, d] = to(t, f.x, f.y), want = lerp(t.mvX, t.r + f.r + 32, smooth(T / .5)), pull = clamp((d - want) * 26, -160, 950) * dt * 2, m = t.mass + f.mass, s = t.mvK, sw = 640 * dt * 2;
        if (f.timeFrozenBy || !open(f) || d > 270) return true; f.mvStun = Math.max(f.mvStun, .1);
        f.vx += (-ux * pull - uy * s * sw) * t.mass / m; f.vy += (-uy * pull + ux * s * sw) * t.mass / m; t.vx += (ux * pull + uy * s * sw * .5) * f.mass / m; t.vy += (uy * pull - ux * s * sw * .5) * f.mass / m; boost(f, 300);
        if (T > .85) { shove(t, f, -uy * s * .88 + ux * .47, ux * s * .88 + uy * .47, 105, { drain: 1.7, k: 'bolt' }); return true; }
      }
    },
    storm: {
      name: '蒼雷奪旋', big: 1, text: '張開雷域，範圍內不斷吸走對手的轉速。', wind: .45, max: 2.5, ctl: 0,
      start(t) { zone(t, { k: 'storm', x: t.x, y: t.y, r: 112, life: 2.4 }); },
      step(t, f, dt) {
        const z = t.mvZones.find(q => q.k === 'storm'); if (z) { z.x = t.x; z.y = t.y; } const [ux, uy, d] = to(t, f.x, f.y); if (d > 112 + f.r || !open(f) || f.timeFrozenBy || f.wtH > 40) return false;
        const q = 1 - clamp((d - f.r - t.r) / 112, 0, 1), w = (L(t.omega) === L(f.omega) ? 1.15 : 1.5) * (.55 + .45 * q) * dt; take(f, w); spinUp(t, w * .55); f.vx -= ux * 270 * dt; f.vy -= uy * 270 * dt; f.ixQuiet = 0;
        if ((t.mvA += dt) > .15) { t.mvA = 0; fx({ type: 'mvArc', a: t, b: f, power: q }); }
      },
      hit(t, f, nx, ny) { shove(t, f, nx, ny, 38, { drain: .5, k: 'bolt' }); }
    },
    /* ---------- 銀狼 ---------- */
    stalk: {
      name: '月影繞襲', text: '繞到對手行進的背後，從死角撲擊。', wind: .12, max: 1.2, reach: [8, 175], can: (t, f, g) => g.fv > 45,
      step(t, f, dt, T) {
        if (!t.mvA) {
          const back = Math.atan2(-f.vy, -f.vx), a = Math.atan2(t.y - f.y, t.x - f.x), left = turn(back - a); if (!t.mvK) t.mvK = L(left);
          const R = t.r + f.r + 20, b = a + t.mvK * Math.min(.75, Math.abs(left)), [ux, uy] = to(t, f.x + f.vx * .06 + Math.cos(b) * R, f.y + f.vy * .06 + Math.sin(b) * R); go(t, ux, uy, 340, 15, dt);
          if (Math.abs(left) < .42 || T > .64) { t.mvA = 1; t.mvY = T; part(t, f, 1); }
        } else { const [ux, uy] = ahead(t, f, 310); go(t, ux, uy, 310, 16, dt); return T - t.mvY > .5; }
      },
      hit(t, f, nx, ny) { if (!t.mvA) return false; shove(t, f, nx, ny, 44, { drain: .2, k: 'claw' }); return true; }
    },
    frost: {
      name: '霜牙領域', big: 1, text: '長嚎讓地面結冰，對手抓不住地；銀狼趁機撲擊兩次。', wind: .55, max: 3,
      start(t, f) { zone(t, { k: 'ice', x: f.x + f.vx * .15, y: f.y + f.vy * .15, r: 122, life: 3.1 }); t.mvY = side(t, f); },
      step(t, f, dt, T) { return dashes(t, f, dt, T, 2, { v: 335, swing: .75, first: .40, R: 78 }); },
      hit(t, f, nx, ny) { if (!t.mvA) return false; shove(t, f, nx, ny, 46, { drain: .9, k: 'claw', n: t.mvN + 1 }); dashDone(t, t.mvT); return t.mvN >= 2; }
    },
    /* ---------- 流星龍騎 ---------- */
    embers: {
      name: '星火尾跡', text: '加速奔馳，身後留下會炸開的星火。', wind: .1, max: 1.8, ctl: 0, self: 1, can: (t, f, g) => mag(t.vx, t.vy) > 60 && g.gap < 230,
      step(t, f, dt, T) {
        const v = mag(t.vx, t.vy) || 1, ux = t.vx / v, uy = t.vy / v; if (v < 285) { t.vx += ux * 230 * dt; t.vy += uy * 230 * dt; t.mvSafe = Math.max(t.mvSafe, .3); }
        if (T > t.mvN * .19) { t.mvN++; zone(t, { k: 'ember', x: t.x - ux * t.r * .8, y: t.y - uy * t.r * .8, r: 19, life: 3.8, arm: .12 }); } return t.mvN >= 8;
      },
      hit(t, f, nx, ny) { shove(t, f, nx, ny, 28, { drain: .8, k: 'ember' }); }
    },
    fall: {
      name: '隕星墜擊', big: 1, text: '沖上高空化成隕石，瞄準對手的落點砸下。', wind: .45, max: 1.7,
      start(t) { t.wtV = 645; t.wtH = .7; },
      step(t, f, dt, T) {
        if (T < .12 || t.wtH > 0) { const left = Math.max(.05, .99 - T), s = Math.min(left, .34), [ux, uy, d] = to(t, f.x + f.vx * s, f.y + f.vy * s); go(t, ux, uy, Math.min(430, d / left), 12, dt); return false; }
        shock(t, t.x, t.y, 136, 85, 290, { drain: 2.9, hop: 235, k: 'crater' }); part(t, f, 1); t.vx *= .3; t.vy *= .3; return true;
      }
    },
    /* ---------- 鳳凰翼 ---------- */
    plumes: {
      name: '火羽扇擊', text: '展翅射出五片火羽，扇形掃過對手。', wind: .2, max: .5, reach: [36, 235],
      start(t, f) { const [ux, uy] = ahead(t, f, 420), a = Math.atan2(uy, ux); for (let i = -2; i <= 2; i++) { const b = a + i * .17; shot(t, { k: 'plume', x: t.x + Math.cos(b) * t.r, y: t.y + Math.sin(b) * t.r, vx: Math.cos(b) * 410, vy: Math.sin(b) * 410, r: 8, life: .8, dv: 42, drain: .75 }); } },
      step(t, f, dt, T) { brake(t, 2, dt); return T > .3; }
    },
    rebirth: {
      name: '浴火重燃', big: 1, text: '落後時化為火繭，重新點燃轉速並炸開火環。', wind: .6, max: 2.3, ctl: 0, self: 1, keep: 1,
      can: (t, f) => t.energy < 46 || (t.energy < 68 && t.energy < f.energy + 6),
      start(t) { spinUp(t, t.omega0 * .105 / (1 + t.mvUses * .6)); t.mvUses++; t.tilt = Math.min(t.tilt, t.baseTilt); t.tiltVel = 0; t.burstMeter = Math.max(0, t.burstMeter - 30); shock(t, t.x, t.y, 132, 60, 175, { drain: .9, hop: 90, k: 'fire' }); },
      hit(t, f, nx, ny) { shove(t, f, nx, ny, 44, { drain: .75, k: 'fire' }); }
    },
    /* ---------- 暴龍擊 ---------- */
    stomp: {
      name: '踏地震', text: '跳起重踏，震波把附近的對手震得站不穩。', wind: .1, max: .8, reach: [-10, 98],
      start(t) { t.wtV = 290; t.wtH = .7; },
      step(t, f, dt, T) { if (T < .12 || t.wtH > 0) { const [ux, uy] = to(t, f.x, f.y); go(t, ux, uy, 120, 6, dt); return false; } shock(t, t.x, t.y, 116, 42, 142, { drain: 1.4, hop: 110, k: 'quake' }); f.mvStun = Math.max(f.mvStun, .25); part(t, f, 1); brake(t, 30, dt); return true; }
    },
    maul: {
      name: '巨顎撕甩', big: 1, text: '咬住對手原地甩圈，再朝場邊拋出去。', wind: .45, max: 2,
      start(t, f) { t.mvA = 0; t.mvK = side(f, t); },
      step(t, f, dt, T) {
        if (!t.mvA) { const [ux, uy] = ahead(t, f, 335); go(t, ux, uy, 335, 15, dt); return T > .9; }
        if (f.timeFrozenBy || !open(f)) return true;
        const q = (T - t.mvY) / .78, w = lerp(5, 13.5, q); t.mvX += t.mvK * w * dt; const D = (t.r + f.r) * 1.04, c = Math.cos(t.mvX), s = Math.sin(t.mvX), cx = t.x - W / 2, cy = t.y - H / 2, d = mag(cx, cy) || 1;
        brake(t, 5, dt); if (d > 165) { t.vx -= cx / d * 620 * dt; t.vy -= cy / d * 620 * dt; } f.mvHeld = .05; f.mvStun = Math.max(f.mvStun, .1); f.x = t.x + c * D; f.y = t.y + s * D; f.vx = -s * t.mvK * w * D * .3; f.vy = c * t.mvK * w * D * .3; take(f, 1.3 * dt); f.ixQuiet = 0;
        const e = mag(f.x - W / 2, f.y - H / 2), m = outerR - f.r * 1.2; if (e > m) { f.x = W / 2 + (f.x - W / 2) / e * m; f.y = H / 2 + (f.y - H / 2) / e * m; }
        if (q >= 1) { f.mvHeld = 0; f.vx = f.vy = 0; shove(t, f, -s * t.mvK, c * t.mvK, 330, { drain: 1, hop: 60, k: 'throw' }); return true; }
      },
      hit(t, f, nx, ny) { if (t.mvA) return false; t.mvA = 1; t.mvY = t.mvT; t.mvX = Math.atan2(ny, nx); shove(t, f, nx, ny, 5, { drain: .6, k: 'bite' }); part(t, f, 1); return false; }
    },
    /* ---------- 騎士鎧甲 ---------- */
    shield: {
      name: '舉盾反震', text: '對手衝來時舉盾，把整股衝力彈回去。', wind: 0, max: .95, can: (t, f, g) => g.closing > 92 && g.gap > 2 && g.gap < 130,
      start(t) { t.mvGuard = .95; }, step(t, f, dt) { brake(t, 2.4, dt); return !(t.mvGuard > 0); }, end(t) { t.mvGuard = 0; }
    },
    lance: {
      name: '鐵騎貫陣', big: 1, text: '架起長槍筆直衝鋒，沿路推著對手貫穿全場。', wind: .55, max: 1.15,
      start(t, f) { const [ux, uy] = ahead(t, f, 360); t.mvX = ux; t.mvY = uy; setMass(t, 1.8); },
      step(t, f, dt, T) {
        go(t, t.mvX, t.mvY, 360, 11, dt); const cx = t.x - W / 2, cy = t.y - H / 2, d = mag(cx, cy) || 1; if (t.mvK && T - t.mvK > .22) return true;
        return T > .2 && d > outerR - 52 && (t.mvX * cx + t.mvY * cy) > 0;
      },
      hit(t, f, nx, ny) { if (t.mvN >= 2) return false; t.mvN++; t.mvK = t.mvT; shove(t, f, t.mvX * .8 + nx * .2, t.mvY * .8 + ny * .2, 92, { drain: 1.15, n: t.mvN, k: 'pierce' }); return false; }
    },
    /* ---------- 鯨浪 ---------- */
    surge: {
      name: '潮湧推進', text: '掀起一道浪牆，把對手整個往後推。', wind: .16, max: .4, reach: [16, 215],
      start(t, f) { const [ux, uy] = ahead(t, f, 300); zone(t, { k: 'wave', x: t.x, y: t.y, ux, uy, s: 14, v: 290, r: 90, life: .95 }); }, step(t, f, dt, T) { brake(t, 1.5, dt); return T > .22; }
    },
    fluke: {
      name: '巨尾拍浪', big: 1, text: '場地化為深海，巨大的尾鰭從水面升起，重重拍下。', wind: .5, max: 1.7, ctl: 0,
      start(t, f) { t.mvX = f.x; t.mvY = f.y; t.mvA = Math.atan2(f.y - t.y, f.x - t.x); zone(t, { k: 'pool', x: f.x, y: f.y, r: 96, life: 1.5 }); },
      step(t, f, dt, T) {
        const z = t.mvZones.find(q => q.k === 'pool'); if (T < .44) { const k = 1 - Math.exp(-13 * dt); t.mvX += (f.x + f.vx * .12 - t.mvX) * k; t.mvY += (f.y + f.vy * .12 - t.mvY) * k; if (z) { z.x = t.mvX; z.y = t.mvY; } }
        if (T > .74 && !t.mvN) { t.mvN = 1; part(t, f, 1); shock(t, t.mvX, t.mvY, 80, 130, 265, { drain: 5.2, hop: 215, k: 'slap' }); zone(t, { k: 'ring', x: t.mvX, y: t.mvY, r: 50, v: 290, life: .62 }); }
        return T > 1.4;
      }
    },
    /* ---------- 魔像岩 ---------- */
    pillars: {
      name: '岩柱突起', text: '在對手去路升起三根岩柱，撞上就被彈回。', wind: .18, max: .5, reach: [28, 230],
      start(t, f) { const v = mag(f.vx, f.vy), h = v > 40 ? Math.atan2(f.vy, f.vx) : Math.atan2(f.y - t.y, f.x - t.x); for (let i = -1; i <= 1; i++) { const a = h + i * .64; wall(t, { k: 'pillar', x: f.x + f.vx * .12 + Math.cos(a) * 64, y: f.y + f.vy * .12 + Math.sin(a) * 64, r: 15, arm: .14, life: 3.2, hp: 2, dv: 40, drain: 1.15 }); } },
      step(t, f, dt, T) { brake(t, 2, dt); return T > .25; }
    },
    titan: {
      name: '萬鈞鎮壓', big: 1, text: '變得萬鈞之重，地面下陷，對手滑過來就被震開。', wind: .5, max: 2.9,
      start(t) { setMass(t, 2.2); zone(t, { k: 'pit', x: t.x, y: t.y, r: 190, life: 2.85 }); },
      step(t, f, dt) {
        const z = t.mvZones.find(q => q.k === 'pit'); if (z) { z.x = t.x; z.y = t.y; } brake(t, 2.6, dt); t.tilt += (t.baseTilt - t.tilt) * Math.min(1, 3 * dt); t.mvK = Math.max(0, t.mvK - dt);
        const [ux, uy, d] = to(t, f.x, f.y); if (d < 235 && free(f) && !f.timeFrozenBy) { const a = 430 * (1 - d / 260) * dt; f.vx -= ux * a; f.vy -= uy * a; }
      },
      hit(t, f, nx, ny) { if (t.mvK > 0) return false; t.mvK = .3; t.mvN++; shove(t, f, nx, ny, 150, { hop: 135, drain: .9, n: t.mvN, k: 'quake' }); return t.mvN >= 3; }
    },
    /* ---------- 弒杖獠牙 ---------- */
    chain: {
      name: '鎖喉獠鏈', big: 1, text: '射出獠牙鎖鏈，勾住對手拖回來再狠咬。', wind: .4, max: 1.7,
      start(t, f) { const [ux, uy] = ahead(t, f, 560); shot(t, { k: 'fang', x: t.x + ux * t.r, y: t.y + uy * t.r, vx: ux * 560, vy: uy * 560, r: 13, life: .52 }); },
      shot(t, f) { t.mvA = 1; t.mvY = t.mvT; shove(t, f, 0, 0, 0, { drain: .7, k: 'hook' }); part(t, f, 1); },
      step(t, f, dt, T) {
        brake(t, 1.6, dt); if (!t.mvA) return !t.mvShots.some(s => s.k === 'fang') && T > .06;
        if (f.timeFrozenBy || !open(f)) return true; const [ux, uy, d] = to(t, f.x, f.y), q = T - t.mvY; f.mvStun = Math.max(f.mvStun, .1); go(f, -ux, -uy, 300, 11, dt); f.ixQuiet = 0;
        if (d - t.r - f.r < 5 || q > .85) { shove(t, f, ux, uy, 185, { drain: 3.8, hop: 70, k: 'fang' }); return true; }
      }
    },
    /* ---------- 傳統木陀螺 ---------- */
    whip: {
      name: '抽鞭續轉', big: 1, text: '古法抽鞭！三記鞭響把轉速抽回來，順勢撞出去。', wind: .35, max: 1.5, self: 1, can: t => t.energy < 82,
      step(t, f, dt, T) {
        if (t.mvN < 3 && T > .04 + t.mvN * .36) { t.mvN++; spinUp(t, t.omega0 * .028); t.tiltVel -= .5; const [ux, uy, d] = to(t, f.x, f.y); t.vx += ux * 100; t.vy += uy * 100; part(t, f, t.mvN); if (t.mvN === 3 && d < 165) shove(t, f, ux, uy, 98, { drain: .9, hop: 60, k: 'whip' }); }
        return t.mvN >= 3 && T > 1;
      }
    },
    /* ---------- 雙生星核 ---------- */
    orbit: {
      name: '星軌連珠', big: 1, text: '三顆星核繞身護衛，再接連射向對手。', wind: .3, max: 2, ctl: 0,
      start(t) { for (let i = 0; i < 3; i++) shot(t, { k: 'star', orb: i * TAU / 3, at: .95 + i * .17, x: t.x, y: t.y, vx: 0, vy: 0, r: 10, life: 2.6, dv: 62, drain: .75, hop: 40 }); },
      step(t, f, dt, T) { return !t.mvShots.some(s => s.k === 'star') || T > 1.9; }
    },
    pincer: {
      name: '雙星夾擊', big: 1, text: '分裂後 α 與 β 繞到兩側，同時夾擊。', wind: .3, max: 1.7,
      start(t, f) { t.mvA = Math.atan2(t.y - f.y, t.x - f.x); t.mvK = side(t, f); },
      step(t, f, dt, T) {
        const p = partner(t); if (!p) return true; p.mvLead = t; p.mvStun = Math.max(p.mvStun, .05); const a = t.mvA + t.mvK * T * 1.6;
        for (const [o, s] of [[t, 1], [p, -1]]) { if (T < .62) { const [ux, uy, d] = to(o, f.x + Math.cos(a) * 96 * s, f.y + Math.sin(a) * 96 * s); go(o, ux, uy, Math.min(380, d * 9), 18, dt); } else { const [ux, uy] = ahead(o, f, 365); go(o, ux, uy, 365, 18, dt); } }
        if (T >= .62 && !t.mvN) { t.mvN = 1; part(t, f, 1); } return T > 1.2 || t.mvN >= 3;
      },
      hit(t, f, nx, ny, v, by) { if (!t.mvN) return false; shove(by, f, nx, ny, 58, { drain: .95, k: 'star', id: 'pincer' }); t.mvN++; return false; }
    },
    /* ---------- 天墜獵鷹 ---------- */
    twister: {
      name: '旋風眼', big: 1, text: '放出旋風追上對手，捲到半空再甩出去。', wind: .38, max: 3.6, ctl: 0,
      start(t, f) { const [ux, uy] = to(t, f.x, f.y); zone(t, { k: 'twister', x: t.x + ux * t.r * 1.4, y: t.y + uy * t.r * 1.4, vx: ux * 130, vy: uy * 130, r: 44, life: 3.3 }); }, step(t) { return !t.mvZones.some(z => z.k === 'twister'); }
    },
    /* ---------- 幻霧變色龍 ---------- */
    mirage: {
      name: '千影換身', big: 1, text: '化出數道分身繞住對手，真身從死角突襲。', wind: .32, max: 1.75,
      start(t, f) { t.mvGhost = 1; t.mvA = Math.atan2(t.y - f.y, t.x - f.x); t.mvK = side(t, f); t.mvN = Math.floor(Math.random() * 5); },
      step(t, f, dt, T) {
        if (T < 1) { const a = t.mvA + t.mvK * T * 3.6; carry(t, f.x + Math.cos(a) * 98, f.y + Math.sin(a) * 98, 14, 480, dt); f.mvStun = Math.max(f.mvStun, .1); const w = t.mvK * 2 * dt, c = Math.cos(w), s = Math.sin(w), vx = f.vx; f.vx = vx * c - f.vy * s; f.vy = vx * s + f.vy * c; return false; }
        if (t.mvGhost) { t.mvGhost = 0; part(t, f, 1); } const [ux, uy] = ahead(t, f, 410); go(t, ux, uy, 410, 20, dt); return T > 1.6;
      },
      hit(t, f, nx, ny) { shove(t, f, nx, ny, 88, { drain: 2.6, hop: 60, k: 'prism' }); return true; }, end(t) { t.mvGhost = 0; }
    },
    /* ---------- 魅月海妖 ---------- */
    bubble: {
      name: '泡影牢籠', big: 1, text: '吹出追蹤的泡泡，把對手關在裡面浮起來，再摔下地。', wind: .4, max: 2.9, ctl: 0,
      start(t, f) { const [ux, uy] = to(t, f.x, f.y); shot(t, { k: 'bubble', x: t.x + ux * t.r, y: t.y + uy * t.r, vx: ux * 190, vy: uy * 190, r: 22, life: 2.5, home: 5.5, v: 215 }); },
      shot(t, f, s) { f.mvBubble = 1.4; f.mvBubbleBy = t; f.vx *= .35; f.vy *= .35; shove(t, f, s.vx / s.v, s.vy / s.v, 20, { drain: .5, k: 'catch' }); part(t, f, 1); }, step(t) { return !t.mvShots.some(s => s.k === 'bubble'); }
    },
    /* ---------- 血怒狂戰士 ---------- */
    axe: {
      name: '迴旋戰斧', big: 1, text: '擲出戰斧畫出大弧，飛出去、飛回來都會劈中。', wind: .36, max: 1.6, ctl: 0,
      start(t, f) { const [ux, uy, d] = ahead(t, f, 420); shot(t, { k: 'axe', x: t.x, y: t.y, ux, uy, D: clamp(d + 46, 130, 245), s: side(t, f), r: 21, life: 1.3, dv: 84, drain: 2, hop: 80, many: 3, cd: 0 }); }, step(t) { return !t.mvShots.some(s => s.k === 'axe'); }
    },
    /* ---------- 萬相觀測者 ---------- */
    copy: { name: '萬相複寫', big: 1, text: '複寫對手的絕招還給他；對手也是觀測者時改放稜光砲。', wind: .5, max: 1 },
    prism: {
      name: '稜光貫射', big: 1, text: '稜鏡聚光，射出貫穿全場的光束。', wind: .55, max: .75,
      aim(t, f, dt) { const [ux, uy] = ahead(t, f, 900); if (t.mvT < .42) { t.mvX = ux; t.mvY = uy; } },
      step(t, f, dt, T) {
        brake(t, 4, dt); if (T > t.mvN * .11 && t.mvN < 4) { t.mvN++; const dx = f.x - t.x, dy = f.y - t.y, al = dx * t.mvX + dy * t.mvY, ac = Math.abs(dx * -t.mvY + dy * t.mvX); if (al > 0 && ac < f.r + 9) shove(t, f, t.mvX, t.mvY, 54, { drain: .95, n: t.mvN, k: 'beam' }); } return T > .5;
      }
    },
    /* ---------- 太極玄輪 ---------- */
    push: {
      name: '兩儀推手', big: 1, text: '與對手化為陰陽魚同轉，越轉越快再順勢送出。', wind: .36, max: 1.6, reach: [-10, 165],
      start(t, f) { t.mvX = (t.x + f.x) / 2; t.mvY = (t.y + f.y) / 2; t.mvA = Math.atan2(t.y - t.mvY, t.x - t.mvX); t.mvK = L(t.omega); t.mvN = dist(t, f) / 2; },
      step(t, f, dt, T) {
        if (f.timeFrozenBy || !open(f)) return true; const q = T / 1.32, k = 1 - Math.exp(-1.1 * dt); t.mvX += (W / 2 - t.mvX) * k; t.mvY += (H / 2 - t.mvY) * k; t.mvA += t.mvK * lerp(3.2, 11, q * q) * dt;
        const R = lerp(t.mvN, 40, smooth(T / .45)), c = Math.cos(t.mvA), s = Math.sin(t.mvA); carry(t, t.mvX + c * R, t.mvY + s * R, 17, 470, dt); carry(f, t.mvX - c * R, t.mvY - s * R, 17, 470, dt); f.mvHeld = .05; f.mvStun = Math.max(f.mvStun, .1); take(f, .5 * dt); f.ixQuiet = 0;
        if (q >= 1) { f.mvHeld = 0; f.vx *= .2; f.vy *= .2; shove(t, f, s * t.mvK, -c * t.mvK, 265, { drain: 1.1, hop: 70, k: 'flow' }); t.vx *= .2; t.vy *= .2; return true; }
      }
    },
    /* ---------- 七曜劍皇 ---------- */
    seven: {
      name: '七曜歸一', big: 1, text: '七劍依序落下圍成劍陣，最後同時貫入中心。', wind: .42, max: 1.75, ctl: 0,
      start(t, f) { t.mvX = f.x + f.vx * .22; t.mvY = f.y + f.vy * .22; const d = mag(t.mvX - W / 2, t.mvY - H / 2), m = outerR - 84; if (d > m) { t.mvX = W / 2 + (t.mvX - W / 2) / d * m; t.mvY = H / 2 + (t.mvY - H / 2) / d * m; } t.mvA = Math.random() * TAU; for (let i = 0; i < 7; i++) { const a = t.mvA + i * TAU / 7; wall(t, { k: 'sword', n: i, x: t.mvX + Math.cos(a) * 63, y: t.mvY + Math.sin(a) * 63, r: 9, arm: .10 + i * .075, life: 1.62, hp: 99, dv: 12, drain: .22 }); } },
      step(t, f, dt, T) { if (T < 1.45) return false; part(t, f, 1); t.mvWalls = t.mvWalls.filter(w => w.k !== 'sword'); shock(t, t.mvX, t.mvY, 66, 105, 165, { drain: 3.4, hop: 190, k: 'cross' }); return true; }
    },
    /* ---------- 克羅納斯 ---------- */
    rewind: {
      name: '時光倒流', big: 1, text: '沿原路倒轉回兩秒多前的自己，取回失去的轉速。', wind: .28, max: .8, self: 1, keep: 1,
      can: t => t.mvHist.length > 40 && t.mvHist[0][2] - Math.abs(t.omega) > .9,
      start(t) { t.mvGhost = 1; t.mvN = t.mvHist.length; },
      step(t, f, dt, T) {
        const h = t.mvHist, q = clamp(T / .62, 0, 1), i = (h.length - 1) * (1 - smooth(q)), j = Math.floor(i), k = i - j, a = h[j], b = h[Math.min(h.length - 1, j + 1)]; if (!a) return true; t.x = lerp(a[0], b[0], k); t.y = lerp(a[1], b[1], k); t.vx = t.vy = 0; t.zone = mag(t.x - W / 2, t.y - H / 2) > innerR ? 'outer' : 'inner'; t.rimCooldown = Math.max(t.rimCooldown, .1);
        if (q < 1) return false; t.mvGhost = 0; spinUp(t, Math.min((h[0][2] - Math.abs(t.omega)) * 1.8, t.omega0 * .24)); t.tilt = Math.min(t.tilt, t.baseTilt * 1.2); h.length = 0; shock(t, t.x, t.y, 104, 55, 150, { drain: .8, hop: 60, k: 'time' }); part(t, f, 1); if (f) { const [ux, uy] = to(t, f.x, f.y); t.vx = ux * 120; t.vy = uy * 120; } return true;
      },
      end(t) { t.mvGhost = 0; }
    },
    /* ---------- 鎮界巨神 ---------- */
    steles: {
      name: '界碑封場', big: 1, text: '四座界碑圍住對手，接著一齊向內倒下，巨神的重拳同時砸落。', wind: .5, max: 2.7, ctl: 0,
      start(t, f) { t.mvX = f.x + f.vx * .18; t.mvY = f.y + f.vy * .18; const d = mag(t.mvX - W / 2, t.mvY - H / 2), m = outerR - 112; if (d > m) { t.mvX = W / 2 + (t.mvX - W / 2) / d * m; t.mvY = H / 2 + (t.mvY - H / 2) / d * m; } for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * TAU / 4; wall(t, { k: 'stele', n: i, x: t.mvX + Math.cos(a) * 88, y: t.mvY + Math.sin(a) * 88, r: 18, arm: .18 + i * .06, life: 2.5, hp: 99, dv: 46, drain: .5 }); } },
      step(t, f, dt, T) { if (T < 2.25) return false; part(t, f, 1); t.mvWalls = t.mvWalls.filter(w => w.k !== 'stele'); shock(t, t.mvX, t.mvY, 100, 90, 250, { drain: 4, hop: 220, k: 'topple' }); return true; }
    },
    /* ---------- 自訂陀螺: borrowed programmes under their own names ---------- */
    thrust: { name: '破風突刺', text: '瞄準後筆直突進，一擊即離。（攻擊最高）', wind: .16, max: .62, reach: [26, 185], step(t, f, dt) { const [ux, uy] = ahead(t, f, 350); go(t, ux, uy, 350, 17, dt); }, hit(t, f, nx, ny) { shove(t, f, nx, ny, 52, { drain: .9, k: 'pierce' }); return true; } },
    brace: { like: 'shield', name: '鋼壁格擋', text: '對手衝來時架起鋼壁，把衝力彈回去。（防禦最高）' },
    breathe: { like: 'halo', name: '回氣定轉', text: '穩住軸心調息，幾乎不掉轉速。（耐力最高）' },
    tramp: { like: 'stomp', name: '重踏震地', text: '跳起重踏，震波把附近的對手震開。（重量最高）' },
    veer: { like: 'gust', name: '急轉側閃', text: '側移閃開衝撞，再從側面回擊。（爆裂抗性最高）' },
    triple: { like: 'hunt', name: '三連破陣', text: '連續三次從不同角度突進。（攻擊第二高）' },
    pulse: {
      name: '連環反震', big: 1, text: '接連放出三道震波，一道比一道強。（防禦第二高）', wind: .45, max: 1.5, reach: [-10, 125],
      step(t, f, dt, T) { brake(t, 2.4, dt); if (t.mvN < 3 && T > t.mvN * .42) { t.mvN++; part(t, f, t.mvN); shock(t, t.x, t.y, 132, 34 + 14 * t.mvN, 105 + 34 * t.mvN, { drain: .9 + .4 * t.mvN, hop: 60, n: t.mvN, k: 'pulse' }); } return t.mvN >= 3 && T > 1.1; }
    },
    rekindle: { like: 'rebirth', name: '迴轉重燃', text: '落後時重新點燃轉速，並震開周圍。（耐力第二高）' },
    drop: { like: 'fall', name: '重錘天降', text: '躍上高空，朝對手的落點砸下。（重量第二高）' },
    drive: { like: 'lance', name: '長驅直入', text: '筆直衝鋒，推著對手一路向前。（爆裂抗性第二高）' }
  };
  for (const k of Object.keys(M)) if (M[k].like) { const { like, ...own } = M[k]; M[k] = { ...M[like], ...own, like }; }

  /* ---------- which top has which moves ---------- */
  const SETS = {
    shark: ['fin', 'hunt'], rod: ['halo', 'stars'], pegasus: ['gust', 'lap'], dran: ['claws', 'rise'], dragoon: ['leash', 'storm'], wolf: ['stalk', 'frost'], meteor: ['embers', 'fall'], phoenix: ['plumes', 'rebirth'],
    tyranno: ['stomp', 'maul'], mail: ['shield', 'lance'], whale: ['surge', 'fluke'], golem: ['pillars', 'titan'],
    breaker: ['', 'chain'], wooden: ['', 'whip'], twinNova: ['', 'orbit'], skyPouncer: ['', 'twister'], mirageChameleon: ['', 'mirage'], enchantressSiren: ['', 'bubble'], bloodrageBerserker: ['', 'axe'], omniObserver: ['', 'copy'],
    taijiMysticWheel: ['', 'push'], sevenfoldSword: ['', 'seven'], chronoClock: ['', 'rewind'], worldpressColossus: ['', 'steles'], twinNovaChild: ['', '']
  };
  const FREE = { a: ['thrust', 'triple'], d: ['brace', 'pulse'], s: ['breathe', 'rekindle'], w: ['tramp', 'drop'], b: ['veer', 'drive'] };
  function setOf(c) {
    if (!c || c.splitPart === 'β') return { quick: '', big: '' }; const s = SETS[c.shape]; if (s) return { quick: s[0], big: s[1] };
    const o = c.ptRaw || c, rank = ['a', 'd', 's', 'w', 'b'].sort((p, q) => (+o[q] || 0) - (+o[p] || 0) || 'adswb'.indexOf(p) - 'adswb'.indexOf(q)); return { quick: FREE[rank[0]][0], big: FREE[rank[1]][1] };
  }

  /* ---------------------------------------- traits ----------------------------------------
     what a design does all the time, without being asked (tops-v10.js fills this in): shape → {
       name, text      for the menus
       init (t)        when the top enters
       step (t, f, dt) every step while it spins; f is the rival it would go for, or null
       touch (t, f, nx, ny, v, was)   first moment of a contact: direction to the rival, closing speed, [vx, vy, omega] before it
       hold (t)        true: this top may not be thrown over the wall just now
       wall (t, nx, ny, out, vx, vy)  it met the outer wall with speed `out`; vx, vy = before it bounced }                       */
  const TRAITS = {}, traitOf = t => t && TRAITS[t.c?.shape];

  /* ---------------------------------------- the state of a top ---------------------------------------- */
  const PreviousTop = Top;
  Top = class Top extends PreviousTop {
    constructor(index, data) {
      super(index, data);
      this.mvSet = setOf(data); this.mvGauge = this.mvSet.big ? TUNE.gauge.start : 0; this.mvCd = this.mvSet.quick ? rnd(...TUNE.quick.first) : 99; this.mvRest = 0; this.mvBigEnd = -9; this.mvFull = 0;
      this.mvId = ''; this.mvPh = 0; this.mvT = 0; this.mvN = 0; this.mvA = 0; this.mvK = 0; this.mvX = 0; this.mvY = 0; this.mvCtl = 0; this.mvCopy = 0; this.mvUses = 0; this.mvFoe = null; this.mvLead = null;   // the move that is running and its numbers
      this.mvGuard = 0; this.mvGhost = 0; this.mvStun = 0; this.mvBubble = 0; this.mvBubbleBy = null; this.mvHeld = 0; this.mvSafe = 0; this.mvMass = 1; this.mvSlip = 0; this.mvTossed = 0;
      this.mvShots = []; this.mvZones = []; this.mvWalls = []; this.mvHist = []; this.mvNo = 0; this.mvSum = 0; this.mvSink = 0;                         // mvSink: 0 on the floor … 1 all the way under it
      this.trN = 0; this.trT = 0; this.trA = 0; this.trB = 0; this.trC = 0; this.trFoe = null; TRAITS[data.shape]?.init?.(this);                          // what its trait counts
      if (this.ixStats) { this.ixStats.moves = 0; this.ixStats.breaks = 0; }
    }
  };
  const bigNow = () => tops.some(t => (t.mvPh && M[t.mvId]?.big) || time - t.mvBigEnd < TUNE.apart);

  /* a top's older skills wait while a move of these runs */
  function hold(t) {
    const q = (k, v) => { if (typeof t[k] === 'number' && t[k] < v) t[k] = v; }, c = t.c; q('xDashCooldown', .25);
    if (c.phaseCloak) { q('phaseCooldown', .6); q('phaseReactiveCooldown', .6); } if (c.sevenSword) q('swordCooldown', .5); if (c.rageEngine) q('rageSkillCooldown', .5); if (c.timeStopEngine) q('chronoCooldown', .6);
    if (c.skyPouncer) q('skyJumpCooldown', .6); if (c.charmAura || c.charmEngine) q('charmCooldown', .6); if (c.counterTarget === 'wizardRod') q('breakerLungeCooldown', .3); if (c.juggernautEngine) { q('colossusVortexCooldown', .6); q('colossusQuakeTimer', .7); }
  }
  function begin(t, id, f, copy = 0) {
    if (id === 'copy') { const theirs = f && f.mvSet?.big; id = theirs && theirs !== 'copy' && theirs !== 'steles' ? theirs : 'prism'; if (id === 'pincer') id = 'orbit'; copy = id === 'prism' ? 0 : 1; }
    if (id === 'orbit' && t.splitPart && partner(t)) id = 'pincer';
    const m = M[id]; if (!m) return false;
    t.mvId = id; t.mvPh = 1; t.mvT = 0; t.mvN = t.mvA = t.mvK = t.mvX = t.mvY = 0; t.mvFoe = f || null; t.mvCopy = copy; t.mvCtl = 1; t.mvFull = 0; if (m.big) t.mvGauge = 0; if (t.ixStats) t.ixStats.moves++;
    t.ctRide = 0; t.ixDuel = 0; fx({ type: 'mv', ph: 'wind', a: t, b: f, id, big: m.big || 0, copy, x: t.x, y: t.y }); addLog(`${t.c.name} ${m.big ? '施展絕招' : '使出戰技'}「${copy ? '複寫・' : ''}${m.name}」！`);
    return true;
  }
  function finish(t, how = 'end') {
    const m = M[t.mvId], id = t.mvId; if (!t.mvPh) return; m?.end?.(t, t.mvFoe); setMass(t, 1); t.mvGhost = 0; t.mvSink = 0; t.mvPh = 0; t.mvCtl = 0; t.mvCopy = 0; t.mvRest = TUNE.rest; t.mvSafe = Math.max(t.mvSafe, 1.1); if (m?.big) t.mvBigEnd = time; if (!m?.big) t.mvCd = rnd(...TUNE.quick.again);
    if (how !== 'end') { for (const k of ['mvShots', 'mvZones', 'mvWalls']) t[k] = t[k].filter(q => q.id !== id); } fx({ type: 'mv', ph: how, a: t, b: t.mvFoe, id });
  }

  /* ---------------------------------------- things that moves leave in the arena ---------------------------------------- */
  const touching = (f, x, y, r) => alive(f) && open(f) && (f.wtH || 0) < 34 && mag(f.x - x, f.y - y) < r + f.r * .92;
  function flying(t, dt) {
    if (!t.mvShots.length) return; const keep = [];
    for (const s of t.mvShots) {
      s.age += dt; const m = M[s.id] || KIN[s.id], f = rival(t); let dead = false;
      if (m?.fly) { if (m.fly(t, s, f, dt)) s.dead = 1; else keep.push(s); continue; }
      if (s.fall) { if (s.age >= s.fall) { fx({ type: 'mvLand', a: t, s, k: s.k, x: s.x, y: s.y }); if (f && open(f) && (f.wtH || 0) < 30) { const [ux, uy, d] = to(s, f.x, f.y); if (d < s.r + f.r * .5) shove(t, f, ux, uy, s.dv, { drain: s.drain, hop: s.hop, id: s.id, k: s.k, x: s.x, y: s.y }); } dead = true; } }
      else if (s.k === 'axe') {
        const q = s.age / s.life, out = Math.sin(Math.min(1, q) * Math.PI), sw = Math.sin(q * TAU) * 34 * s.s; s.x = t.x + s.ux * s.D * out - s.uy * sw; s.y = t.y + s.uy * s.D * out + s.ux * sw; s.cd -= dt;
        if (f && s.many > 0 && s.cd <= 0 && touching(f, s.x, s.y, s.r)) { s.many--; s.cd = .3; const [ux, uy] = to(s, f.x, f.y); shove(t, f, ux, uy, s.dv, { drain: s.drain, hop: s.hop, id: s.id, k: s.k, n: 3 - s.many }); } dead = q >= 1;
      } else {
        if (s.orb !== undefined && s.age < s.at) { s.orb += L(t.omega) * 6.4 * dt; const R = lerp(24, 58, smooth(s.age / .4)); s.x = t.x + Math.cos(s.orb) * R; s.y = t.y + Math.sin(s.orb) * R; }
        else {
          if (s.orb !== undefined && !s.vx && !s.vy && f) { const [ux, uy] = to(s, f.x + f.vx * .2, f.y + f.vy * .2); s.vx = ux * 440; s.vy = uy * 440; fx({ type: 'mvThrow', a: t, s, k: s.k, x: s.x, y: s.y }); }
          if (s.home && f && free(f)) { const [ux, uy] = to(s, f.x, f.y), k = 1 - Math.exp(-s.home * dt); s.vx += (ux * s.v - s.vx) * k; s.vy += (uy * s.v - s.vy) * k; } s.x += s.vx * dt; s.y += s.vy * dt;
        }
        const d = mag(s.x - W / 2, s.y - H / 2); if (f && touching(f, s.x, s.y, s.r) && (s.k !== 'bubble' || free(f))) {
          dead = true; const v = mag(s.vx, s.vy) || 1, [cx, cy] = to(s, f.x, f.y), ux = s.vx ? s.vx / v : cx, uy = s.vx ? s.vy / v : cy; if (f.mvGuard > 0) fx({ type: 'mvBlock', a: f, b: t, x: s.x, y: s.y, ux: -ux, uy: -uy, power: 60 }); else if (m?.shot) m.shot(t, f, s); else shove(t, f, ux, uy, s.dv, { drain: s.drain, hop: s.hop, id: s.id, k: s.k, x: s.x, y: s.y });
        } else if (s.age > s.life || d > outerR - 5) { dead = true; fx({ type: 'mvGone', a: t, s, k: s.k, x: s.x, y: s.y }); }
      }
      if (dead) s.dead = 1; else keep.push(s);
    }
    t.mvShots = keep;
  }
  const KIN = {};                                                                  // things a trait throws: like moves, but nobody has to begin them
  const ZONES = {
    ice(t, z, f, dt) { if (mag(f.x - z.x, f.y - z.y) > z.r || f.wtH > 3) return; f.mvStun = Math.max(f.mvStun, .06); f.mvSlip = .12; f.mvTossed = Math.max(f.mvTossed, .8); const v = mag(f.vx, f.vy), w = L(f.omega) * 1.15 * dt, c = Math.cos(w), s = Math.sin(w), g = v < 235 ? 1 + .7 * dt : 1, vx = f.vx; f.vx = (vx * c - f.vy * s) * g; f.vy = (vx * s + f.vy * c) * g; f.tiltVel += .3 * dt; },
    ember(t, z, f) { if (z.age < z.arm || !touching(f, z.x, z.y, z.r * .7) || f.wtH > 8) return; const [ux, uy] = to(z, f.x, f.y); shove(t, f, ux, uy, 42, { drain: 1, hop: 45, id: z.id, k: 'ember', x: z.x, y: z.y }); z.life = 0; },
    wave(t, z, f, dt) { const dx = f.x - z.x, dy = f.y - z.y, al = dx * z.ux + dy * z.uy - z.s, ac = Math.abs(dx * -z.uy + dy * z.ux); if (Math.abs(al) > 24 || ac > z.r + f.r * .4 || f.wtH > 14 || !open(f) || f.timeFrozenBy) return; if (f.mvGuard > 0) return; const a = 780 * Math.pow(1.5 / f.mass, .8) * dt * TUNE.power; f.vx += z.ux * a; f.vy += z.uy * a; f.impactBoost = Math.max(f.impactBoost, 30); f.mvTossed = 1.3; f.ixQuiet = 0; if (!z.hit) { z.hit = 1; shove(t, f, z.ux, z.uy, 22, { drain: 1.6, hop: 45, id: z.id, k: 'wave' }); } },
    pool(t, z, f, dt) { if (mag(f.x - z.x, f.y - z.y) < z.r && f.wtH < 3) brake(f, 1.8, dt); },
    ring(t, z, f) { if (z.hit || f.wtH > 14) return; const [ux, uy, d] = to(z, f.x, f.y); if (Math.abs(d - z.r) > 16) return; z.hit = 1; shove(t, f, ux, uy, 72, { drain: .4, hop: 50, id: z.id, k: 'wave' }); },
    twister(t, z, f, dt) {
      const [ux, uy, d] = to(z, f.x, f.y); if (!z.got) { const v = 130 + z.age * 34, k = 1 - Math.exp(-3.2 * dt); z.vx += (ux * v - z.vx) * k; z.vy += (uy * v - z.vy) * k; if (d < z.r + f.r * .3 && free(f) && !f.timeFrozenBy) { z.got = .0001; z.life = Math.max(z.life, z.age + 1.2); shove(t, f, 0, 0, 0, { drain: .5, id: z.id, k: 'lift' }); } return; }
      if (f.timeFrozenBy || !open(f)) { z.life = 0; return; } z.got += dt; z.vx *= Math.exp(-2 * dt); z.vy *= Math.exp(-2 * dt); const s = L(t.omega), k = 1 - Math.exp(-9 * dt), wx = -uy * s * 235 - ux * (d - 20) * 6, wy = ux * s * 235 - uy * (d - 20) * 6; f.vx += (wx + z.vx - f.vx) * k; f.vy += (wy + z.vy - f.vy) * k; f.wtV = (38 - f.wtH) * 7; f.mvStun = Math.max(f.mvStun, .1); take(f, .95 * dt); f.ixQuiet = 0;
      if (z.got > 1.05) { f.wtV = 70; shove(t, f, -uy * s, ux * s, 205, { drain: .9, high: 1, id: z.id, k: 'fling' }); z.life = 0; }
    }
  };
  function areas(t, dt) {
    if (!t.mvZones.length) return; const f = rival(t);
    for (const z of t.mvZones) { z.age += dt; if (z.k === 'wave') z.s += z.v * dt; if (z.k === 'ring') z.r += z.v * dt; if (z.k === 'twister') { z.x += z.vx * dt; z.y += z.vy * dt; const d = mag(z.x - W / 2, z.y - H / 2), m = outerR - 34; if (d > m) { z.x = W / 2 + (z.x - W / 2) / d * m; z.y = H / 2 + (z.y - H / 2) / d * m; } } if (f && z.age < z.life) ZONES[z.k]?.(t, z, f, dt); }
    if (t.mvZones.some(z => z.age >= z.life)) { for (const z of t.mvZones) if (z.age >= z.life) { z.dead = 1; fx({ type: 'mvGone', a: t, z, k: z.k, x: z.x, y: z.y }); } t.mvZones = t.mvZones.filter(z => z.age < z.life); }
  }
  /* pillars, swords and steles are solid for the rival, and break */
  function solids(t, dt) {
    if (!t.mvWalls.length) return; let gone = false;
    for (const w of t.mvWalls) {
      const up = w.age >= w.arm; w.age += dt; if (w.age < w.arm) continue; w.cd = Math.max(0, (w.cd || 0) - dt);
      for (const f of tops) {
        if (teamOf(f) === teamOf(t) || !alive(f) || !open(f) || (f.wtH || 0) > 30 || f.mvHeld > 0) continue; const [ux, uy, d] = to(w, f.x, f.y), m = w.r + f.r * .9; if (d >= m) continue;
        if (!up && w.k !== 'sword') { shove(t, f, ux, uy, 62, { drain: w.drain, hop: 150, id: w.id, k: 'erupt', x: w.x, y: w.y }); w.cd = .2; }                          // it came up right under the rival
        f.x += ux * (m - d); f.y += uy * (m - d); const vn = f.vx * ux + f.vy * uy; if (vn >= 0) continue; f.vx -= ux * vn * 1.82; f.vy -= uy * vn * 1.82; const side = L(f.omega) * Math.min(26, -vn * .2); f.vx += -uy * side; f.vy += ux * side;
        if (w.cd <= 0 && vn < -30) { w.cd = .16; w.hp--; shove(t, f, ux, uy, w.dv, { drain: w.drain, id: w.id, k: w.k, n: w.hp, x: w.x + ux * w.r, y: w.y + uy * w.r }); fx({ type: 'mvBump', a: t, b: f, w, k: w.k, x: w.x + ux * w.r, y: w.y + uy * w.r, power: -vn }); }
      }
      if (w.age >= w.life || w.hp <= 0) { w.dead = 1; gone = true; fx({ type: 'mvGone', a: t, w, k: w.k, x: w.x, y: w.y, broke: w.hp <= 0 }); }
    }
    if (gone) t.mvWalls = t.mvWalls.filter(w => !w.dead);
  }
  function floating(f, dt) {                                                       // shut in a bubble: it drifts, can do nothing, and comes down hard
    if (!(f.mvBubble > 0)) return; f.mvBubble -= dt; f.mvStun = Math.max(f.mvStun, .1); f.ixQuiet = 0; f.wtV = (34 + Math.sin(f.mvBubble * 9) * 3 - f.wtH) * 6; brake(f, 1.7, dt);
    if (f.mvBubble > 0) return; f.mvBubble = 0; f.wtV = -330; const by = f.mvBubbleBy, a = Math.random() * TAU; f.mvBubbleBy = null; if (by) shove(by, f, Math.cos(a), Math.sin(a), 74, { drain: 2.7, high: 1, id: 'bubble', k: 'pop' });
  }

  /* ---------------------------------------- every step, after the tops have moved and collided ---------------------------------------- */
  function step(dt) {
    const list = [...tops];
    for (const t of list) {
      if (t.mvId === undefined) continue;
      if (t.out || t.burst) { if (t.mvPh) finish(t, 'cut'); t.mvShots = []; t.mvZones = []; t.mvWalls = []; t.mvGuard = t.mvBubble = t.mvHeld = 0; continue; }
      if (t.timeFrozenBy) continue;                                                // all it made hangs in the air with it
      for (const k of ['mvStun', 'mvRest', 'mvSafe', 'mvHeld', 'mvGuard', 'mvSlip', 'mvTossed']) if (t[k] > 0) t[k] = Math.max(0, t[k] - dt);
      if (t.mvSink > 0 && !(t.mvHeld > 0) && !t.mvGhost) t.mvSink = 0;             // whoever let it down is gone: up again
      floating(t, dt); flying(t, dt); areas(t, dt); solids(t, dt); const own = traitOf(t); if (own?.step && Math.abs(t.omega || 0) > 5) own.step(t, rival(t), dt);
      if (!(t.mvPh && t.mvId === 'rewind') && Math.round(time * 120) % 6 === 0) { t.mvHist.push([t.x, t.y, Math.abs(t.omega || 0)]); if (t.mvHist.length > 48) t.mvHist.shift(); }
    }
    for (const t of list) { if (t.mvId === undefined || t.out || t.burst || t.timeFrozenBy) continue; if (t.mvPh) run(t, dt); else think(t, dt); let q = 0; for (const s of t.mvShots) q += s.x + s.y * 3; for (const z of t.mvZones) q += z.x + z.y * 3 + z.age; for (const w of t.mvWalls) q += w.x + w.y * 3 + w.hp; t.mvSum = q; }
  }
  function run(t, dt) {
    const m = M[t.mvId]; let f = t.mvFoe; if (!f || !alive(f) || !tops.includes(f)) f = t.mvFoe = rival(t); t.mvT += dt; hold(t);
    if (!m || !f || Math.abs(t.omega) < 5 || t.charmedBy || t.mvBubble > 0 || t.mvHeld > 0) return finish(t, 'cut');
    if (t.ixQuiet > 3) t.ixQuiet = 3; if (f.ixQuiet > 3) f.ixQuiet = 3;                                                      // nobody calls a duel in the middle of a move
    if (t.mvPh === 1) {
      brake(t, m.big ? 3 : 1.2, dt); m.aim?.(t, f, dt); if (t.mvT < m.wind) return;
      t.mvPh = 2; t.mvT = 0; t.mvCtl = m.ctl === 0 ? 0 : 1; m.start?.(t, f); fx({ type: 'mv', ph: 'go', a: t, b: f, id: t.mvId, big: m.big || 0, copy: t.mvCopy, x: t.x, y: t.y }); return;
    }
    if (m.step?.(t, f, dt, t.mvT) || t.mvT > m.max) finish(t);
  }
  function think(t, dt) {
    const f = rival(t), set = t.mvSet; if (!f || (!set.big && !set.quick)) return; const G = TUNE.gauge;
    if (set.big) t.mvGauge = Math.min(100, t.mvGauge + G.base * (t.energy < f.energy - 7 ? G.behind : 1) * dt); t.mvCd = Math.max(0, t.mvCd - dt);
    if (time < TUNE.from || t.mvRest > 0 || t.mvStun > 0 || t.wtH > 3 || Math.abs(t.omega) < 8.5 || t.ixDuel > 0 || t.ctRide > 0 || (t.taijiStrikeWindow || 0) > .15 || (t.breakerLungeWindow || 0) > 0 || t.zone === 'outer' && t.mvGauge < 100 || window.ArenaInteraction?.busy(t)) return;
    const [ux, uy, d] = to(t, f.x, f.y), g = { ux, uy, gap: d - t.r - f.r, closing: (t.vx - f.vx) * ux + (t.vy - f.vy) * uy, fv: mag(f.vx, f.vy) };
    const suits = m => (m.self || (free(f) && !f.timeFrozenBy)) && (!m.reach || (g.gap > m.reach[0] && g.gap < m.reach[1])) && (!m.can || m.can(t, f, g));
    if (set.big && t.mvGauge >= 100) {
      t.mvFull += dt; const m = M[set.big]; if (!bigNow() && (suits(m) || (t.mvFull > 5 && !m.keep && free(f) && !f.timeFrozenBy))) return void begin(t, set.big, f);
    }
    // the rival gathers for a big one: a small move that is nearly ready comes at once, to break it
    if (set.quick && t.mvCd <= (gathering(f) ? TUNE.dare : 0) && !(f.mvPh && M[f.mvId]?.big && f.mvPh === 2) && suits(M[set.quick])) begin(t, set.quick, f);
  }

  /* ---------------------------------------- contact while a move runs ---------------------------------------- */
  const previousCollide = collide;
  collide = function (a, b) {
    if (!a || !b || a.out || b.out || a.burst || b.burst || teamOf(a) === teamOf(b)) return previousCollide(a, b);
    if (a.mvGhost || b.mvGhost || a.mvHeld > 0 || b.mvHeld > 0) return;
    const dx = b.x - a.x, dy = b.y - a.y, d = mag(dx, dy) || 1, nx = dx / d, ny = dy / d, closing = -((b.vx - a.vx) * nx + (b.vy - a.vy) * ny), S = [a, b].map(t => [t.vx, t.vy, t.omega]), fresh = !(a.ixContactWith === b && a.ixContactFrames > 0);
    const r = previousCollide(a, b); if (!fresh || a.ixContactWith !== b || a.ixContactFrames !== 1 || a.out || b.out || a.burst || b.burst) return r;
    if (closing > 30) { const g = TUNE.gauge.clash * clamp(closing / 330, 0, 1.2); for (const t of [a, b]) if (t.mvSet?.big && !(t.mvPh && M[t.mvId].big)) t.mvGauge = Math.min(100, t.mvGauge + g); }
    for (const [t, f] of [[a, b], [b, a]]) if (t.mvPh === 2 || t.mvRest > .4 || (t.mvLead && t.mvLead.mvPh === 2)) f.mvTossed = 1.3;            // a blow with a move behind it
    touch(a, b, nx, ny, closing, S[0], S[1]); touch(b, a, -nx, -ny, closing, S[1], S[0]);
    traitOf(a)?.touch?.(a, b, nx, ny, closing, S[0]); traitOf(b)?.touch?.(b, a, -nx, -ny, closing, S[1]); return r;
  };
  function touch(t, f, nx, ny, v, [vx, vy, w], fv) {
    const keepSpin = k => { if (Math.abs(t.omega) < Math.abs(w)) { t.omega += (w - t.omega) * k; t.spin = t.omega; } };
    if (t.mvGuard > 0 && v > 40) {                                                 // the shield takes it, the blow goes back
      t.mvGuard = 0; t.vx = lerp(t.vx, vx, .7); t.vy = lerp(t.vy, vy, .7); keepSpin(.75); fx({ type: 'mvBlock', a: t, b: f, x: t.x + nx * t.r, y: t.y + ny * t.r, ux: nx, uy: ny, power: v }); shove(t, f, nx, ny, 62 + v * .42, { drain: 1, hop: 60, k: 'shield' }); return;
    }
    const lead = t.mvLead && t.mvLead.mvPh === 2 && t.mvLead.mvId === 'pincer' && t.mvLead !== t ? t.mvLead : t, m = M[lead.mvId]; if (!lead.mvPh || !m) return;
    if (lead.mvPh === 1) {
      if (m.big && v >= TUNE.breakAt * (m.tough || 1) && lead === t && t.mvT > .1 && -(fv[0] * nx + fv[1] * ny) > v * .55) snap(t, f, -nx, -ny);
      return;
    }
    if (!m.hit) return; if (lead.mvCtl || t !== lead) { t.vx = lerp(t.vx, vx, TUNE.follow); t.vy = lerp(t.vy, vy, TUNE.follow); } keepSpin(TUNE.armour); if (m.hit(lead, f, nx, ny, v, t)) finish(lead);
  }

  // a top never throws itself out with its own move, and nobody is thrown out by the first good one: that wall holds until the battle is well under way
  const ringGuard = window.arenaRingGuard; if (ringGuard) window.arenaRingGuard = (t, b0, k, o) => ringGuard(t, b0, k, o) * (t.mvSafe > 0 ? 7 : t.mvTossed > 0 ? 1 + TUNE.wall[0] + TUNE.wall[1] * (window.ArenaBalance?.youth(t) || 0) : 1);

  { const guard = window.arenaRingGuard || ((t, b) => b); window.arenaRingGuard = (t, b0, k, o) => traitOf(t)?.hold?.(t) ? 1e12 : guard(t, b0, k, o); }
  window.arenaWallMet = (t, nx, ny, out, vx, vy) => { traitOf(t)?.wall?.(t, nx, ny, out, vx, vy); };
  window.arenaRidgeMet = (t, nx, ny, out, vx, vy) => { traitOf(t)?.ridge?.(t, nx, ny, out, vx, vy); };              // … or was turned back by the low ridge inside

  // the top that strikes with a move leads with its strong side: its own ratchet suffers little, and the rival's not as much as from a wild crash
  const burstGain = window.arenaBurstGain; if (burstGain) window.arenaBurstGain = (t, g) => burstGain(t, g) * (t.mvPh === 2 && M[t.mvId]?.hit ? TUNE.burst[0] : rival(t)?.mvPh === 2 ? TUNE.burst[1] : 1);

  window.ArenaMoves = { M, TUNE, SETS, setOf, step, begin, finish, rival, TRAITS, KIN, ZONES, traitOf,
    kit: { TAU, L, lerp, smooth, turn, fx, dist, to, ahead, open, free, partner, side, boost, go, brake, carry, spinUp, take, setMass, shove, shock, shot, zone, wall, part, dashes, dashDone, touching, teamOf, alive, burst, hold } };
  document.documentElement.dataset.arenaMoves = 'v9';
})();
