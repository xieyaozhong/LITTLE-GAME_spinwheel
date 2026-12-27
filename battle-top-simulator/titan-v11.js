/* Titan V11 — 鎮界巨神 weighs on the whole arena.
   It used to be a larger wheel that slid about like the others. Now it is a giant:
     降臨      it is the last to arrive: the rival stands in a growing shadow before it comes down
     步步進逼  it does not slide, it walks, one heavy stride after the other, always towards the rival, and every
               footfall throws whatever stands near it into the air. The low ridge does not stop it
     威壓領域  the nearer a rival, the heavier it gets: slower, and its spin is pressed out of it
     不動如山  more than twice the mass of the heaviest top: blows hardly move it, and only a very hard one breaks its wind-up
     巨掌鎮壓  (戰技) the shadow of a hand hunts the rival, then the hand comes down and holds it on the floor
     天墜三震  it leaps at the rival now, not on the spot, and its three shock waves really lift a top off the floor
     震怒      wounded, or facing its second rival, it roars, and strides faster
     揮拳      whatever comes within arm's reach is hit: the shoulder turns back (the floor shows where it will strike),
               then the fist sends the top flying across the arena. Out of the arc in time it hits air, and a hard
               blow while it draws back throws it off its aim
     零件      it wears parts like the others (parts-v13.js). A ring and a ratchet make it heavier or lighter, and with
               that slower or faster on its feet; the tip is the way it walks (TUNE.gait)
   All of it can be dodged, nothing of it finishes a top at one blow.
   Physics only, in the way of moves-v9.js: inside the fixed step, deterministic maths (Math.* is looked up on every
   call), the shared battle random stream, and plain events for picture and sound (trait titan…). */
(() => {
  const MV = window.ArenaMoves; if (!MV) return;
  const { M, SETS, TRAITS } = MV, { L, fx, to, open, brake, take, shove, shock, shot, teamOf, alive } = MV.kit;
  const KEY = 'worldpressColossus';
  const TUNE = {
    size: 1.22,                                                    // on top of the 1.52 it always had: twice as wide as the others
    mass: 5,                                                       // the heaviest ordinary top has 2.2
    drop: 800, land: { R: 250, dv: [34, 120], hop: 230, drain: .5 },
    stride: [1.08, .80], pace: [104, 138], grip: 2.5,              // s between footfalls and speed of a stride: calm, enraged
    quake: { R: 205, hop: [54, 150], lean: 15 },                   // what a footfall does to the tops around it
    field: { R: [132, 168], slow: .85, drain: [.29, .65] },        // 威壓: reach beyond the blades, share of speed and rad/s of spin it costs per second: calm, enraged
    leap: { crouch: .46, v: 7.5, chase: 200, until: .60, R: 1.32, dv: 118, hop: 215, drain: 1.5 },
    wave: { dv: 2.2, hop: [118, 140, 165] },
    palm: { lock: .66, fall: 1.0, chase: 230, r: 50, hold: .46, drain: 1.5, press: 1.1, dv: 96 },
    fist: {
      from: 46, meet: [150, 118], wind: [.54, .42], quick: .32,     // px between the rims at which it draws back, or how fast and from where a rival comes running into it; s it takes: calm, enraged, against a runner
      turn: 2.6, lock: .13, swing: .10, arc: .82, reach: 66,        // rad/s it can still follow its aim, but not in the last moment; s of the blow, half its arc, how far beyond its rim it lands
      dv: [356, 392], hop: 222, drain: .85, stun: .34, lunge: 96, press: .16,      // how hard: calm, enraged; how high; how much the giant itself throws into it
      after: .46, miss: .72, rest: [7.0, 5.4], broken: 232, waver: 2.4             // s until it has its balance back, until the next one; the blow that spoils its aim
    },
    /* the way it walks on each tip. pace, every: speed of a stride and time between two; hop, R: what a footfall does and how far it is felt;
       grip: how quickly a stride ends; ramp: each stride faster than the last; arc: comes round in a curve; zig: left, right, left; leap: jumps */
    gait: {
      flat: { pace: 1.24, every: .90, hop: .95 }, rubber: { pace: 1.08, grip: 1.35, hop: 1.14 }, gear: { ramp: .13, pace: .96 }, hexa: { pace: .86, hop: 1.26, R: 1.14 }, ball: { arc: .78, every: .94 },
      needle: { pace: .92, every: .93, hop: .72 }, bearing: { pace: .92, grip: .40 }, dish: { pace: .90, every: 1.12, hop: 1.12, R: 1.38 }, spring: { leap: 1, every: 1.12 }, cup: { hop: 1.16, peel: 1 },
      cam: { zig: .74, every: .90 }, flint: { pace: 1.06, grip: 1.1 }, shift: { morph: ['needle', 'flat'] }
    },
    weight: { pace: .55, hop: .70, fist: .50 },                    // how much its own mass counts for all that
    rage: { at: 62, hurt: 48, second: 5, dv: [26, 96], R: 230, hop: 190, drain: .7 },          // spin left, burst damage taken, or so many seconds into its second rival
    tough: 1.8
  };
  const isTitan = t => !!t?.c?.juggernautEngine, trait = (k, a, o = {}) => fx({ type: 'trait', k, a, x: a.x, y: a.y, ...o });
  const calm = t => (t.colossusSkillState || 'idle') === 'idle', rage = t => t.gtRage ? 1 : 0;
  /* the way it walks just now, from its parts and its weight. Without parts everything is 1 */
  const PLAIN = { pace: 1, every: 1, hop: 1, R: 1, grip: 1, ramp: 0, arc: 0, zig: 0, leap: 0, peel: 0, fist: 1 };
  function gait(t) {
    const K = t.ptKit; if (!K) return PLAIN; const W0 = TUNE.weight, G = { ...PLAIN, ...(TUNE.gait[K.tip] || {}) }, m = t.mass / (t.mvMass || 1) / TUNE.mass;
    if (G.morph) { const A = { ...PLAIN, ...TUNE.gait[G.morph[0]] }, B = { ...PLAIN, ...TUNE.gait[G.morph[1]] }, u = t.ptC; for (const k in PLAIN) G[k] = A[k] + (B[k] - A[k]) * u; }
    G.pace *= Math.pow(m, -W0.pace); G.hop *= Math.pow(m, W0.hop); G.fist = Math.pow(m, W0.fist) * Math.sqrt(t.ptHit || 1); if (K.wind && t.ptBt > 0) { G.pace *= 1.32; G.every *= .72; }      // the clockwork runs in its legs, too
    return G;
  }

  /* ======================================== the body ======================================== */
  const PreviousTop = Top;
  Top = class Top extends PreviousTop {
    constructor(index, data) {
      super(index, data);
      this.gtPress = 0; this.gtFlung = 0;                          // how much a giant weighs on this top, 0 … 1; until when it flies from its fist
      if (!isTitan(this)) return;
      this.gtDrop = 1; this.gtT = TUNE.stride[0]; this.gtN = 0; this.gtRage = 0; this.gtRest = 0; this.gtRun = 0;
      this.gtF = 0; this.gtFt = this.gtFw = this.gtFa = this.gtFx = 0; this.gtFs = index ? -1 : 1; this.gtFc = 1.6;      // 揮拳: 0 no, 1 drawing back, 2 the blow, 3 getting its balance back; how long it has, takes; where to; blows to follow; which hand; rest
      const k = TUNE.mass / this.mass; this.mass = TUNE.mass; this.invMass = 1 / this.mass; this.r *= TUNE.size; this.inertia *= k * TUNE.size * TUNE.size; this.invInertia = 1 / this.inertia; this.wtAgile = .3;
      this.x = W / 2 + (index ? 1 : -1) * innerR * .34; this.y = H / 2; this.vx = this.vy = 0; this.zone = 'inner'; this.wtH = TUNE.drop; this.wtV = 0;
    }
    update(dt, opponent) { this.gtPress *= Math.exp(-3.2 * dt); super.update(dt, opponent); }
    /* a giant does not dart about: walking (below) is all it does */
    ixEngage(dt, foe) {
      if (!isTitan(this)) return super.ixEngage(dt, foe);
      this.ixQuiet += dt; this.ixDuel = 0; for (const [k, v] of [['ixLunge', 2.6], ['ixHitFlash', 3.2], ['ixGrind', 2.2], ['ixSteal', 1.8]]) this[k] = Math.max(0, this[k] - dt * v);
    }
    tryXDash() { if (!isTitan(this)) super.tryXDash(); }
    handleRims() {
      if (isTitan(this)) { const d = mag(this.x - W / 2, this.y - H / 2); if (this.gtDrop || this.colossusJumpGhost) return; if (Math.abs(d - innerR) < 24) { this.zone = d > innerR ? 'outer' : 'inner'; return; } }      // it steps over the low ridge
      super.handleRims();
    }

    /* ---------- 天墜三震: the leap follows the rival until shortly before it lands ---------- */
    beginColossusVortex() { return this.gtF ? false : super.beginColossusVortex(); }
    beginColossusQuake() { const ok = !this.gtF && super.beginColossusQuake(); if (ok) this.colossusSkillTimer = this.colossusQuakeWindup = TUNE.leap.crouch; return ok; }
    launchColossusQuake() { super.launchColossusQuake(); this.quakeVerticalVelocity = TUNE.leap.v; this.gtLeap = 0; trait('titanLeap', this); }
    lockToJumpAnchor(dt, rate) {
      if (this.colossusSkillState === 'quakeLeap') {
        this.gtLeap += dt; const f = MV.rival(this), Q = TUNE.leap, all = 2 * Q.v / 13.2;
        if (f && this.gtLeap < all * Q.until) { const [ux, uy, d] = to({ x: this.quakeAnchorX, y: this.quakeAnchorY }, f.x + f.vx * .2, f.y + f.vy * .2), v = Math.min(Q.chase, d * 6) * dt; this.quakeAnchorX += ux * v; this.quakeAnchorY += uy * v; }
        const dx = this.quakeAnchorX - W / 2, dy = this.quakeAnchorY - H / 2, d = mag(dx, dy) || 1, m = outerR - this.r - 12; if (d > m) { this.quakeAnchorX = W / 2 + dx / d * m; this.quakeAnchorY = H / 2 + dy / d * m; }
      }
      super.lockToJumpAnchor(dt, rate);
    }
    triggerColossusQuake() {
      const ok = super.triggerColossusQuake(); if (!ok) return ok; const Q = TUNE.leap; this.zone = mag(this.x - W / 2, this.y - H / 2) > innerR ? 'outer' : 'inner'; this.vx = this.vy = 0;
      let n = 0; for (const f of [...tops]) { if (teamOf(f) === teamOf(this) || !alive(f)) continue; const [ux, uy, d] = to(this, f.x, f.y); if (d < this.r * Q.R + f.r * .6 && shove(this, f, ux, uy, Q.dv, { drain: Q.drain, hop: Q.hop, id: 'titan', k: 'crush' })) { f.mvStun = Math.max(f.mvStun, .35); n++; } }
      this.gtT = 1.2; trait('titanCrash', this, { n }); return ok;
    }
    applyShockwaveHit(f, wave) {
      super.applyShockwaveHit(f, wave); if (!isTitan(this)) return; const [ux, uy] = to(wave, f.x, f.y), v = [7.5, 9, 10.5][wave.index] * TUNE.wave.dv; f.vx += ux * v; f.vy += uy * v;
      f.colossusQuakeHop = 0; f.colossusBounceVelocity = 0; f.wtV = Math.max(f.wtV, TUNE.wave.hop[wave.index] * Math.pow(1.5 / (f.mass || 1.5), .4)); f.ixQuiet = 0;                                     // thrown up for real
    }
  };

  // nothing on the floor touches it while it is up there
  const inAir = t => !!t?.colossusJumpGhost && t.colossusJumpHeight > .10, previousCollide = collide;
  collide = function (a, b) {
    if (inAir(a) || inAir(b)) return undefined; const g = isTitan(a) ? a : isTitan(b) ? b : null; if (!g || g.gtF !== 1 || teamOf(a) === teamOf(b)) return previousCollide(a, b);
    const f = g === a ? b : a, [ux, uy] = to(g, f.x, f.y), v = (g.vx - f.vx) * ux + (g.vy - f.vy) * uy, r = previousCollide(a, b);                                        // a hard blow while it draws back spoils its aim
    if (g.gtF === 1 && v > TUNE.fist.broken && a.ixContactWith === b && a.ixContactFrames === 1 && !g.out && !g.burst) { g.gtF = 0; g.gtFx = 0; g.gtFc = TUNE.fist.waver; g.mvStun = Math.max(g.mvStun, .40); trait('titanWaver', g, { b: f, ux: -ux, uy: -uy }); addLog(`${f.c.name} 撞歪了巨神的架勢，這一拳沒能揮出來！`); }
    return r;
  };

  /* ======================================== what it does all the time ======================================== */
  /* 威壓: everything near it gets heavy. Seen by the picture as gtPress */
  function field(t, dt) {
    const F = TUNE.field, R = F.R[rage(t)], up = !t.gtDrop && !t.colossusJumpGhost;
    for (const f of tops) {
      if (teamOf(f) === teamOf(t) || !alive(f)) continue; const [, , d] = to(t, f.x, f.y), q = clamp(1 - (d - t.r - f.r) / R, 0, 1), want = up && (open(f) || f.phaseInvisible) && !f.timeFrozenBy && !(f.mvBubble > 0) && (f.wtH || 0) < 40 ? q * q * (3 - 2 * q) * (f.splitPart ? .55 : 1) : 0;         // being out of sight does not make it any lighter; half a top is, though
      if (want > f.gtPress) f.gtPress += (want - f.gtPress) * (1 - Math.exp(-7 * dt)); if (f.gtPress < .02) continue;
      if (!(f.mvPh === 2 && f.mvCtl)) brake(f, F.slow * f.gtPress, dt); take(f, F.drain[rage(t)] * f.gtPress * dt);
      if (f.gtPress > .55 && !(f.gtFelt > time)) { f.gtFelt = time + 5; trait('titanPress', t, { b: f }); }
    }
  }
  /* one stride: it leans into the rival, the foot comes down, the floor jumps */
  function footfall(t, G, k, o = {}) {
    const Q = TUNE.quake, far = Q.R * G.R;
    for (const f of tops) {
      if (teamOf(f) === teamOf(t) || !alive(f) || !open(f) || f.timeFrozenBy || (f.wtH || 0) > 4) continue; const [ox, oy, e] = to(t, f.x, f.y), q = 1 - clamp((e - t.r - f.r) / far, 0, 1); if (q <= 0) continue;
      f.wtV = Math.max(f.wtV, (Q.hop[0] + (Q.hop[1] - Q.hop[0]) * q) * G.hop * Math.pow(1.5 / (f.mass || 1.5), .4)); window.ArenaContact?.leanKick(f, ox, oy, Q.lean * q);
    }
    trait('titanStep', t, { n: t.gtN, rage: k, R: G.R, ...o });
  }
  function walk(t, f, dt) {
    const busy = !f || t.mvPh || t.gtF || !calm(t) || t.wtH > 2 || t.mvHeld > 0 || t.mvStun > 0 || t.gtRest > 0 || t.charmedBy || t.timeFrozenBy;
    if (busy) { t.gtT = Math.max(t.gtT, .42); if (!(t.mvHeld > 0) && !(t.wtH > 2) && t.gtF !== 2 && !(t.ixLunge > .2)) brake(t, 1.6, dt); return; }
    const G = gait(t); brake(t, TUNE.grip * G.grip, dt); t.gtT -= dt; if (t.gtT > 0) return;
    const k = rage(t), Q = TUNE.quake; t.gtT = TUNE.stride[k] * G.every; t.gtN++; t.gtRun = t.wtSkid > .1 ? 0 : Math.min(4, t.gtRun + 1);
    let [ux, uy, d] = to(t, f.x + f.vx * .3, f.y + f.vy * .3); const gap = d - t.r - f.r, near = 1 - clamp(gap / (Q.R * G.R), 0, 1), v = clamp((54 + gap * 1.1) * G.pace, 58 * G.pace, TUNE.pace[k] * G.pace) * (1 + G.ramp * (t.gtRun - 1));
    const side = G.zig ? (t.gtN & 1 ? 1 : -1) * G.zig * clamp(gap / 60, .3, 1) : G.arc ? L(t.omega) * G.arc * clamp(gap / 90, .25, 1) : 0; if (side) { const c = Math.cos(side), q = Math.sin(side), x = ux; ux = ux * c - uy * q; uy = x * q + uy * c; }
    if (G.peel && t.ptC) { t.ptC = 0; t.ptCt = -.12; fx({ type: 'parts', k: 'peel', a: t, x: t.x, y: t.y }); }      // the foot comes off the floor with a smack
    t.vx = t.vx * .3 + ux * v; t.vy = t.vy * .3 + uy * v;
    if (G.leap) { const m = Math.pow(1.5 / t.mass, .35); t.wtV = Math.max(t.wtV, (150 + 46 * near) * m * 1.5); t.wtH = Math.max(t.wtH, .6); t.vx *= .86; t.vy *= .86; fx({ type: 'parts', k: 'leap', a: t, x: t.x, y: t.y }); return; }      // both feet at once: what the floor feels comes with the landing
    footfall(t, G, k, { ux, uy, near });
  }
  /* parts-v13.js: its spring has brought it down again */
  function landed(t, q) { const f = MV.rival(t), G = gait(t), [, , d] = f ? to(t, f.x, f.y) : [0, 0, 999], near = f ? 1 - clamp((d - t.r - f.r) / (TUNE.quake.R * G.R), 0, 1) : 0; footfall(t, { ...G, hop: G.hop * (1 + .55 * q), R: G.R * 1.2 }, rage(t), { near, both: 1 }); }

  /* ======================================== 揮拳 ======================================== */
  const turnTo = (a, b, m) => { let q = b - a; q -= Math.PI * 2 * Math.round(q / (Math.PI * 2)); return a + clamp(q, -m, m); }, off = (a, ux, uy) => { const c = Math.cos(a) * ux + Math.sin(a) * uy, s = Math.cos(a) * uy - Math.sin(a) * ux; return Math.abs(Math.atan2(s, c)); };
  const ready = t => calm(t) && !t.mvPh && !(t.wtH > 2) && !(t.mvHeld > 0) && !(t.mvStun > 0) && !(t.gtRest > 0) && !(t.mvBubble > 0) && !t.charmedBy && !t.timeFrozenBy && !(t.dgRim > 0), there = f => f && alive(f) && open(f) && !f.timeFrozenBy && (f.wtH || 0) < 42;
  function draw(t, f, s, wait) { const [ux, uy] = to(t, f.x, f.y); t.gtF = 1; t.gtFt = 0; t.gtFw = wait; t.gtFa = Math.atan2(uy, ux); t.gtFs = s; trait('titanWind', t, { b: f, s, dur: wait }); }
  function box(t, f, dt) {
    const Q = TUNE.fist, k = rage(t); t.gtFc = Math.max(0, t.gtFc - dt);
    if (!t.gtF) {
      if (t.gtFc > 0 || !ready(t) || !there(f) || Math.abs(t.omega) < 9) return; const [ux, uy, d] = to(t, f.x, f.y), gap = d - t.r - f.r, v = (t.vx - f.vx) * ux + (t.vy - f.vy) * uy, runs = v > Q.meet[0] && gap < Q.meet[1]; if (gap > Q.from && !runs) return;
      t.gtFx = t.ptKit?.piston ? 1 : 0; draw(t, f, -t.gtFs, runs ? Q.quick : Q.wind[k]); return;                         // the pistons drive the other fist after the first
    }
    t.gtFt += dt; t.mvRest = Math.max(t.mvRest, .2);
    if (t.gtF === 1) {
      if (!ready(t)) { t.gtF = 0; t.gtFx = 0; t.gtFc = 1.4; return; } brake(t, 3.4, dt);
      if (f && alive(f) && !f.phaseInvisible && t.gtFw - t.gtFt > Q.lock) { const [ux, uy] = to(t, f.x + f.vx * .12, f.y + f.vy * .12); t.gtFa = turnTo(t.gtFa, Math.atan2(uy, ux), Q.turn * dt); }
      if (t.gtFt >= t.gtFw) { t.gtF = 2; t.gtFt = 0; t.vx += Math.cos(t.gtFa) * Q.lunge; t.vy += Math.sin(t.gtFa) * Q.lunge; trait('titanSwing', t, { s: t.gtFs, ang: t.gtFa }); }
      return;
    }
    if (t.gtF === 2) {
      if (t.gtFt < Q.swing) return; const G = gait(t), dv = Q.dv[k] * G.fist, c = Math.cos(t.gtFa), s = Math.sin(t.gtFa); let n = 0; t.gtF = 3; t.gtFt = 0;
      for (const o of [...tops]) {
        if (teamOf(o) === teamOf(t) || !there(o)) continue; const [ux, uy, d] = to(t, o.x, o.y); if (d - t.r - o.r > Q.reach || off(t.gtFa, ux, uy) > Q.arc) continue;
        let x = ux * .45 + c * .55 - s * t.gtFs * .10, y = uy * .45 + s * .55 + c * t.gtFs * .10; const m = mag(x, y) || 1; x /= m; y /= m; const px = o.x - ux * o.r * .7, py = o.y - uy * o.r * .7;
        const part = o.splitPart ? .8 : 1; if (!(o.mvGuard > 0)) { if (o.mvPh) MV.finish(o, 'cut'); const w = o.vx * x + o.vy * y, u = Math.min(0, w), tx = o.vx - x * w, ty = o.vy - y * w; o.vx -= x * u + tx * .6; o.vy -= y * u + ty * .6; }       // whatever way it was going, now it goes this one
        if (!shove(t, o, x, y, dv * part, { drain: Q.drain, hop: Q.hop, id: 'titan', k: 'fist', x: px, y: py, n: 1 })) { trait('titanBlocked', t, { b: o, x: px, y: py }); n++; continue; }
        o.mvStun = Math.max(o.mvStun, Q.stun); o.ixLunge = 0; o.ctRide = 0; o.wtSkid = Math.min(o.wtSkid, .05); o.gtFlung = time + 1.1; o.ixQuiet = 0; n++; trait('titanFist', t, { b: o, x: px, y: py, ux: x, uy: y, dv, s: t.gtFs });
      }
      if (n) { t.vx *= .4; t.vy *= .4; } else { t.mvStun = Math.max(t.mvStun, .12); trait('titanWhiff', t, { s: t.gtFs, ang: t.gtFa }); } t.gtFn = n; return;
    }
    brake(t, 2.4, dt); if (t.gtFt < (t.gtFn ? Q.after : Q.miss) * (t.gtFx > 0 ? .30 : 1)) return;
    if (t.gtFx > 0 && f && there(f) && ready(t)) { const [, , d] = to(t, f.x, f.y); if (d - t.r - f.r < Q.meet[1]) { t.gtFx--; draw(t, f, -t.gtFs, Q.quick * .8); return; } }
    t.gtF = 0; t.gtFx = 0; t.gtFc = Q.rest[k]; t.gtT = Math.max(t.gtT, .34);
  }

  SETS[KEY] = ['palm', 'steles']; if (M.steles) M.steles.tough = TUNE.tough;
  TRAITS[KEY] = {
    name: '威壓領域', text: '越靠近巨神越沉重：腳步變慢，轉速也一直被壓掉。巨神一步一步逼近，每踏一步，附近的陀螺都被震得跳起來；靠得太近，牠會收拳蓄力，一拳把陀螺打飛。受創或遇上第二個對手時會震怒，步伐和拳頭都更快。',
    hold: t => !!(t.gtDrop || t.colossusJumpGhost),
    step(t, f, dt) {
      if (t.gtDrop) {                                                                                       // still on its way down
        t.vx = t.vy = 0; if (t.wtH > 0 && t.wtV < 0 || t.wtH > 60) return; const Q = TUNE.land; t.gtDrop = 0; t.wtH = t.wtV = 0; t.gtT = 1.25;
        shock(t, t.x, t.y, Q.R, Q.dv[0], Q.dv[1], { hop: Q.hop, drain: Q.drain, id: 'titan', k: 'descend' }); trait('titanLand', t); return;
      }
      if (t.mvBubble > .22) t.mvBubble = .22;                                                               // no bubble holds a giant for long
      if (t.gtRest > 0) t.gtRest -= dt; field(t, dt);
      if (!t.gtRage && (t.energy < TUNE.rage.at || t.burstMeter > TUNE.rage.hurt || f && f.relayOrder > 0 && f.bbAge > TUNE.rage.second) && calm(t) && !t.mvPh && !t.gtF && t.wtH <= 0 && !(t.mvHeld > 0) && !t.timeFrozenBy) {
        const Q = TUNE.rage; t.gtRage = 1; t.gtRest = .95; shock(t, t.x, t.y, Q.R, Q.dv[0], Q.dv[1], { hop: Q.hop, drain: Q.drain, id: 'titan', k: 'roar' }); trait('titanRage', t);
      }
      box(t, f, dt); walk(t, f, dt);
    }
  };

  /* ======================================== 巨掌鎮壓 ======================================== */
  M.palm = {
    name: '巨掌鎮壓', text: '巨掌的影子追著對手越壓越大，接著整隻手從天而降，把沒躲開的陀螺按在地上。', wind: .34, max: 2.4, reach: [-20, 420], ctl: 0,
    start(t, f) { shot(t, { k: 'palm', x: f.x, y: f.y, vx: 0, vy: 0, r: TUNE.palm.r, lock: TUNE.palm.lock, down: TUNE.palm.fall, end: TUNE.palm.fall + TUNE.palm.hold }); },
    step(t, f, dt) { brake(t, 3, dt); return !t.mvShots.some(s => s.k === 'palm'); },
    fly(t, s, f, dt) {
      const Q = TUNE.palm;
      if (s.age < s.lock && f) { const [ux, uy, d] = to(s, f.x + f.vx * .18, f.y + f.vy * .18), v = Math.min(Q.chase, d * 9) * dt; s.x += ux * v; s.y += uy * v; }
      if (!s.hit && s.age >= s.down) {
        s.hit = 1; s.got = null; const ok = f && alive(f) && open(f) && !f.timeFrozenBy && (f.wtH || 0) < 34, [ux, uy, d] = f ? to(s, f.x, f.y) : [0, 0, 999];
        if (ok && d < s.r + f.r * .25 && shove(t, f, ux, uy, 8, { drain: Q.drain, id: 'palm', k: 'palm', x: s.x, y: s.y })) s.got = f;
        else if (ok) shock(t, s.x, s.y, 118, 20, 74, { hop: 130, drain: .4, id: 'palm', k: 'gust' });                         // a near miss still knocks it off its feet
        fx({ type: 'mvLand', a: t, s, k: 'palm', x: s.x, y: s.y, n: s.got ? 1 : 0 });
      }
      if (s.got) {
        const g = s.got; if (!alive(g) || !tops.includes(g) || !open(g) || g.timeFrozenBy) s.got = null;
        else if (s.age < s.end) { g.mvHeld = .05; g.mvStun = Math.max(g.mvStun, .12); g.mvSink = .20; g.vx = g.vy = 0; g.wtH = g.wtV = 0; take(g, Q.press * dt); g.ixQuiet = 0; }
        else { g.mvHeld = 0; g.mvSink = 0; s.got = null; const [ux, uy, d] = to(t, g.x, g.y); shove(t, g, d > 2 ? ux : 1, d > 2 ? uy : 0, Q.dv, { hop: 165, drain: .3, id: 'palm', k: 'free', x: g.x, y: g.y }); }
      }
      return s.age >= s.end + .12;
    }
  };

  window.ArenaTitan = { TUNE, isTitan, KEY, rage, calm, gait, landed };
  document.documentElement.dataset.arenaTitan = 'v11';
})();
