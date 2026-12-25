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
    field: { R: [132, 168], slow: .85, drain: [.34, .80] },        // 威壓: reach beyond the blades, share of speed and rad/s of spin it costs per second: calm, enraged
    leap: { crouch: .46, v: 7.5, chase: 200, until: .60, R: 1.32, dv: 118, hop: 215, drain: 1.5 },
    wave: { dv: 2.2, hop: [118, 140, 165] },
    palm: { lock: .66, fall: 1.0, chase: 230, r: 50, hold: .46, drain: 1.5, press: 1.1, dv: 96 },
    rage: { at: 62, hurt: 48, second: 5, dv: [26, 96], R: 230, hop: 190, drain: .7 },          // spin left, burst damage taken, or so many seconds into its second rival
    tough: 1.8
  };
  const isTitan = t => !!t?.c?.juggernautEngine, trait = (k, a, o = {}) => fx({ type: 'trait', k, a, x: a.x, y: a.y, ...o });
  const calm = t => (t.colossusSkillState || 'idle') === 'idle', rage = t => t.gtRage ? 1 : 0;

  /* ======================================== the body ======================================== */
  const PreviousTop = Top;
  Top = class Top extends PreviousTop {
    constructor(index, data) {
      super(index, data);
      this.gtPress = 0;                                            // how much a giant weighs on this top, 0 … 1
      if (!isTitan(this)) return;
      this.gtDrop = 1; this.gtT = TUNE.stride[0]; this.gtN = 0; this.gtRage = 0; this.gtRest = 0;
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
    beginColossusQuake() { const ok = super.beginColossusQuake(); if (ok) this.colossusSkillTimer = this.colossusQuakeWindup = TUNE.leap.crouch; return ok; }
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
  collide = function (a, b) { return inAir(a) || inAir(b) ? undefined : previousCollide(a, b); };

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
  function walk(t, f, dt) {
    const busy = !f || t.mvPh || !calm(t) || t.wtH > 2 || t.mvHeld > 0 || t.mvStun > 0 || t.gtRest > 0 || t.charmedBy || t.timeFrozenBy;
    if (busy) { t.gtT = Math.max(t.gtT, .42); if (!(t.mvHeld > 0)) brake(t, 1.6, dt); return; }
    brake(t, TUNE.grip, dt); t.gtT -= dt; if (t.gtT > 0) return;
    const k = rage(t), Q = TUNE.quake; t.gtT = TUNE.stride[k]; t.gtN++;
    const [ux, uy, d] = to(t, f.x + f.vx * .3, f.y + f.vy * .3), gap = d - t.r - f.r, v = clamp(54 + gap * 1.1, 58, TUNE.pace[k]); t.vx = t.vx * .3 + ux * v; t.vy = t.vy * .3 + uy * v;
    for (const o of tops) {
      if (teamOf(o) === teamOf(t) || !alive(o) || !open(o) || o.timeFrozenBy || (o.wtH || 0) > 4) continue; const [ox, oy, e] = to(t, o.x, o.y), q = 1 - clamp((e - t.r - o.r) / Q.R, 0, 1); if (q <= 0) continue;
      o.wtV = Math.max(o.wtV, (Q.hop[0] + (Q.hop[1] - Q.hop[0]) * q) * Math.pow(1.5 / (o.mass || 1.5), .4)); window.ArenaContact?.leanKick(o, ox, oy, Q.lean * q);
    }
    trait('titanStep', t, { n: t.gtN, ux, uy, near: 1 - clamp(gap / Q.R, 0, 1), rage: k });
  }

  SETS[KEY] = ['palm', 'steles']; if (M.steles) M.steles.tough = TUNE.tough;
  TRAITS[KEY] = {
    name: '威壓領域', text: '越靠近巨神越沉重：腳步變慢，轉速也一直被壓掉。巨神一步一步逼近，每踏一步，附近的陀螺都被震得跳起來；受創或遇上第二個對手時會震怒，步伐更快。',
    hold: t => !!(t.gtDrop || t.colossusJumpGhost),
    step(t, f, dt) {
      if (t.gtDrop) {                                                                                       // still on its way down
        t.vx = t.vy = 0; if (t.wtH > 0 && t.wtV < 0 || t.wtH > 60) return; const Q = TUNE.land; t.gtDrop = 0; t.wtH = t.wtV = 0; t.gtT = 1.25;
        shock(t, t.x, t.y, Q.R, Q.dv[0], Q.dv[1], { hop: Q.hop, drain: Q.drain, id: 'titan', k: 'descend' }); trait('titanLand', t); return;
      }
      if (t.mvBubble > .22) t.mvBubble = .22;                                                               // no bubble holds a giant for long
      if (t.gtRest > 0) t.gtRest -= dt; field(t, dt);
      if (!t.gtRage && (t.energy < TUNE.rage.at || t.burstMeter > TUNE.rage.hurt || f && f.relayOrder > 0 && f.bbAge > TUNE.rage.second) && calm(t) && !t.mvPh && t.wtH <= 0 && !(t.mvHeld > 0) && !t.timeFrozenBy) {
        const Q = TUNE.rage; t.gtRage = 1; t.gtRest = .95; shock(t, t.x, t.y, Q.R, Q.dv[0], Q.dv[1], { hop: Q.hop, drain: Q.drain, id: 'titan', k: 'roar' }); trait('titanRage', t);
      }
      walk(t, f, dt);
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

  window.ArenaTitan = { TUNE, isTitan, KEY, rage, calm };
  document.documentElement.dataset.arenaTitan = 'v11';
})();
