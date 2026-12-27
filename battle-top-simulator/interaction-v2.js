/* Interaction V2 — tops that actually fight each other.
   - Hunting: attack tops steer toward where the opponent is going and lunge when lined up;
     balance tops do it less, defence and stamina tops mostly hold the centre.
   - Opposite spins: blades roll past each other and the faster top's spin bleeds into the slower one.
   - Same spins: blades meet head-on, so they kick apart harder and both lose a little spin.
   - Charging: when nothing has happened for a while both tops seek each other harder, then lock on and charge.
   - Grinding: tops that stay pressed together scrape, spiral around each other and wear down.
   - Knockback: the first frame of a hit adds a push scaled by the hitter's attack and the target's defence.
   Everything here is physics that runs inside the fixed 120 Hz step, uses only deterministic maths, and
   reports what happened to the visual layer through ArenaFXQueue (data only). */
(() => {
  const TUNE = {
    hunt: { attack: 1, balance: .8, defense: .45, stamina: .4 },
    homing: 64,            // px/s² at full aggression
    lunge: 215,            // px/s added by a lunge at full aggression
    lungeCooldown: [1.4, 2.2],
    restless: { from: 2.4, over: 3, k: 2.2 },   // seconds without a clash until both tops start to seek each other harder, and how much harder
    duel: { after: 5, time: 1.1, speed: [105, 85], pull: 6, again: 2.5, room: 42, back: 420 },   // still nothing? Both lock on and charge: base speed + the share their spin gives; too close: back off for a run-up first
    stealRate: .010,       // share of the spin gap moved per contact step (opposite spins)
    stealImpact: .00009,
    sameSpinPush: .0085,   // extra separation per unit of combined rim speed (same spins)
    knock: .30,            // first-frame knockback per unit of closing speed
    attackKnock: 1.45,
    heft: 1.1,             // how strongly the weight ratio scales that push
    grindFrames: 4,
    grindDrain: .006,
    burstAttack: .6,
    burstOther: .9,
    burstCap: 62,
    steer: 92,             // px/s² at a full drag
    steerCost: .7          // rad/s of spin per second at a full drag
  };
  window.ArenaSteer = window.ArenaSteer || { v: [[0, 0], [0, 0]] };
  const SPECIAL_FLAGS = ['splitTop', 'skyPouncer', 'phaseCloak', 'charmAura', 'charmEngine', 'rageEngine', 'adaptiveMorph', 'taijiV2', 'taijiWheel',
    'taijiMystic', 'sevenSword', 'timeStopEngine', 'juggernautEngine', 'relayDoubleSlot', 'counterTarget'];
  const isSpecial = c => !!c && (c.tier === 'SPECIAL' || c.tier === 'SPLIT' || c.tier === 'COUNTER' || SPECIAL_FLAGS.some(f => !!c[f]));
  const teamOf = t => t?.teamIndex ?? (t?.index ? 1 : 0);
  const alive = t => !!t && !t.out && !t.burst && (t.energy || 0) > 0;
  const busy = t => !!(t.timeFrozenBy || t.charmedBy || t.skyJumpGhost || t.phaseInvisible || t.mvCtl || t.dgRim > 0 || (t.mvStun || 0) > 0
    || (t.skyJumpState && t.skyJumpState !== 'idle') || (t.swordState && t.swordState !== 'idle')
    || (t.rageSkillState && t.rageSkillState !== 'idle') || (t.chronoState && t.chronoState !== 'idle')
    || (t.colossusSkillState && t.colossusSkillState !== 'idle') || (t.skillClashStagger || 0) > 0);

  /* visual event queue: plain data, read by the effects layer, capped so a phone that never draws stays small */
  const queue = window.ArenaFXQueue = window.ArenaFXQueue || [];
  const fx = ev => { ev.time = time; queue.push(ev); if (queue.length > 160) queue.splice(0, queue.length - 160); };

  const PreviousTop = Top;
  Top = class Top extends PreviousTop {
    constructor(index, data) {
      super(index, data);
      this.ixLungeCd = .6 + rnd(0, .8);
      this.ixLunge = 0;
      this.ixContactWith = null; this.ixContactFrames = 0; this.ixQuiet = 0; this.ixDuel = 0;
      this.ixGrind = 0; this.ixSteal = 0; this.ixHitFlash = 0;
      // battle stats for the results screen (counted here so every phone shows the same numbers)
      this.ixStats = { clashes: 0, heavy: 0, maxImpact: 0, stolen: 0, lostSpin: 0, lunges: 0, grind: 0, peakBurst: 0, dealt: 0 };
    }
    ixAggression() {
      const c = this.c || {};
      let a = TUNE.hunt[c.type] ?? .4;
      a *= clamp((c.a || 60) / 100, .35, 1.15);
      a *= Math.sqrt(clamp((this.energy || 0) / 100, 0, 1));
      if (isSpecial(c)) a *= .38;              // specials already have their own hunting skills
      return a;
    }
    ixEngage(dt, foe) {
      this.ixQuiet += dt; const R = TUNE.restless, q = clamp((this.ixQuiet - R.from) / R.over, 0, 1), eager = 1 + R.k * q * q * (3 - 2 * q);
      this.ixLungeCd = Math.max(0, this.ixLungeCd - dt * eager);
      this.ixLunge = Math.max(0, this.ixLunge - dt * 2.6);
      this.ixHitFlash = Math.max(0, this.ixHitFlash - dt * 3.2);
      this.ixGrind = Math.max(0, this.ixGrind - dt * 2.2);
      this.ixSteal = Math.max(0, this.ixSteal - dt * 1.8);
      if (!alive(this) || !alive(foe) || busy(this) || foe.phaseInvisible || foe.skyJumpGhost) { this.ixDuel = 0; return; }
      if (teamOf(foe) === teamOf(this)) return;
      if (this.ixCharge(dt, foe)) return;
      const aggr = this.ixAggression(); if (aggr < .02) return;
      const speed = mag(this.vx, this.vy);
      const dx = foe.x - this.x, dy = foe.y - this.y, d = mag(dx, dy) || 1;
      const lead = clamp(d / (speed + 150), 0, .42);
      const tx = dx + (foe.vx || 0) * lead, ty = dy + (foe.vy || 0) * lead, td = mag(tx, ty) || 1;
      const ux = tx / td, uy = ty / td;
      // steady homing, strongest at middle distance so tops do not glue together
      const near = clamp((d - (this.r + foe.r)) / (this.r * 2.5), 0, 1);
      const agile = this.wtAgile || 1;                                       // a heavy top is slow to turn on its rival
      const pull = this.ptDrive || 1, homing = TUNE.homing * aggr * near * agile * eager * (1 - (this.ixSteering || 0) * .8) * pull;      // pull: a tip without grip cannot push a top along
      this.vx += ux * homing * dt; this.vy += uy * homing * dt;
      // lunge when lined up and in range
      if (this.ixLungeCd <= 0 && d > this.r + foe.r + 4 && d < innerR * 1.15) {
        const heading = speed > 1 ? (this.vx * ux + this.vy * uy) / speed : 0;
        if (heading > .25 || speed < 70) {
          const push = TUNE.lunge * aggr * agile * (.75 + .25 * clamp(d / innerR, 0, 1)) * pull;
          this.vx += ux * push; this.vy += uy * push;
          this.impactBoost = Math.max(this.impactBoost || 0, 34 * aggr);
          this.ixLunge = 1; this.ixStats.lunges++;
          this.ixLungeCd = TUNE.lungeCooldown[0] + (TUNE.lungeCooldown[1] - TUNE.lungeCooldown[0]) * Math.random() * (1.2 - aggr * .3);
          fx({ type: 'lunge', a: this, x: this.x, y: this.y, ux, uy, power: aggr });
        }
      }
    }
    /* Two tops can circle each other for a long time without ever meeting. After a while both lock on and charge. */
    ixCharge(dt, foe) {
      const U = TUNE.duel;
      if (!(this.ixDuel > 0)) {
        if (this.ixQuiet < U.after || (foe.ixQuiet || 0) < U.after - .5 || busy(foe) || this.ctRide > 0 || foe.ctRide > 0) return false;
        const gx = foe.x - this.x, gy = foe.y - this.y, g = mag(gx, gy) || 1;
        if (!(foe.ixDuel > 0) && g - this.r - foe.r < U.room) { this.vx -= gx / g * U.back * dt; this.vy -= gy / g * U.back * dt; return true; }
        if (!(foe.ixDuel > 0)) fx({ type: 'duel', a: this, b: foe, x: this.x + gx / 2, y: this.y + gy / 2, ux: gx / g, uy: gy / g });
        this.ixDuel = U.time; this.ixLunge = 1; fx({ type: 'lunge', a: this, x: this.x, y: this.y, ux: gx / g, uy: gy / g, power: 1 });
      }
      this.ixDuel -= dt;
      const dx = foe.x - this.x, dy = foe.y - this.y, d = mag(dx, dy) || 1, lead = clamp(d / 420, 0, .3), tx = dx + (foe.vx || 0) * lead, ty = dy + (foe.vy || 0) * lead, td = mag(tx, ty) || 1;
      const go = U.speed[0] + U.speed[1] * clamp((this.energy || 0) / 100, 0, 1), k = Math.min(1, U.pull * dt);
      this.vx += (tx / td * go - this.vx) * k; this.vy += (ty / td * go - this.vy) * k;
      if (this.ixDuel <= 0) this.ixQuiet = U.after - U.again;                 // missed: try again a little later
      return true;
    }
    ixSteerNow(dt) {
      // a finger drag (or the friend's, online) nudges the top; it costs a little spin
      const st = window.ArenaSteer, v = st && st.v[teamOf(this)];
      this.ixSteerX = 0; this.ixSteerY = 0;
      if (!v || this.timeFrozenBy || (this.energy || 0) <= 0) return 0;
      const sx = v[0] / 100, sy = v[1] / 100, m = Math.min(1, mag(sx, sy));
      if (m < .05) return 0;
      const ux = sx / (mag(sx, sy) || 1), uy = sy / (mag(sx, sy) || 1);
      const accel = TUNE.steer * m * (.55 + .45 * clamp((this.energy || 0) / 100, 0, 1)) * (this.skyJumpGhost ? .4 : 1) * (this.ptSteer || 1);
      this.vx += ux * accel * dt; this.vy += uy * accel * dt;
      const w = Math.abs(this.omega || 0);
      this.omega -= Math.sign(this.omega || 0) * Math.min(w, TUNE.steerCost * m * dt); this.spin = this.omega;
      this.ixSteerX = ux * m; this.ixSteerY = uy * m;
      return m;
    }
    update(dt, opponent) {
      const wasOut = !!this.out;
      if (!this.out && !this.burst) {
        const steering = this.ixSteerNow(dt);
        this.ixSteering = steering;
        this.ixEngage(dt, opponent);
      }
      super.update(dt, opponent);
      if (this.ixStats && (this.burstMeter || 0) > this.ixStats.peakBurst) this.ixStats.peakBurst = Math.min(100, this.burstMeter || 0);
      if (this.out && !wasOut) fx({ type: 'out', a: this });
    }
  };

  function spinSteal(a, b, impact, contactFrames) {
    const wa = Math.abs(a.omega || 0), wb = Math.abs(b.omega || 0);
    const sa = Math.sign(a.omega || 0), sb = Math.sign(b.omega || 0);
    if (!sa || !sb) return;
    if (sa !== sb) {
      // opposite spins roll past each other: spin flows from the faster top to the slower one
      const gap = wa - wb; if (Math.abs(gap) < .4) return;
      const rate = TUNE.stealRate * (contactFrames > 1 ? .7 : 1) + impact * TUNE.stealImpact;
      const flow = clamp(gap * rate, -4.5, 4.5);
      a.omega = sa * Math.max(0, wa - flow);
      b.omega = sb * Math.max(0, wb + flow * .72);
      a.spin = a.omega; b.spin = b.omega;
      const giver = flow > 0 ? a : b, taker = flow > 0 ? b : a;
      if (taker.ixStats) taker.ixStats.stolen += Math.abs(flow) * .72;
      if (giver.ixStats) giver.ixStats.lostSpin += Math.abs(flow);
      taker.ixSteal = Math.min(1, (taker.ixSteal || 0) + Math.abs(flow) * .18);
      if (Math.abs(flow) > .16) fx({ type: 'steal', a: giver, b: taker, amount: Math.abs(flow) });
    } else {
      // same spin: blades meet head-on and kick apart
      const nx = (b.x - a.x), ny = (b.y - a.y), d = mag(nx, ny) || 1, ux = nx / d, uy = ny / d;
      const rim = wa * a.r + wb * b.r;
      const push = rim * TUNE.sameSpinPush * (1 + impact / 170) * (contactFrames > 1 ? .45 : 1);
      const tm = a.mass + b.mass;
      a.vx -= ux * push * b.mass / tm * 2; a.vy -= uy * push * b.mass / tm * 2;
      b.vx += ux * push * a.mass / tm * 2; b.vy += uy * push * a.mass / tm * 2;
      const loss = Math.min(.9, push * .0035);
      a.omega = sa * Math.max(0, wa - loss); b.omega = sb * Math.max(0, wb - loss);
      a.spin = a.omega; b.spin = b.omega;
      if (contactFrames <= 1 && push > 8) fx({ type: 'repel', a, b, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, ux, uy, power: push });
    }
  }

  function knockback(a, b, ux, uy, impact) {
    // a hits b along +u; b hits a along -u
    const hit = (src, dst, sx, sy) => {
      const atk = (src.c.a || 60) / 100 * (src.c.type === 'attack' ? TUNE.attackKnock : src.c.type === 'balance' ? 1 : .72);
      const guard = clamp(1.16 - (dst.c.d || 60) / 170 - (dst.c.w || 70) / 520, .35, 1);
      const striking = src.ixLunge > .2, braced = dst.ixLunge > .2 && !striking;
      // the top that lunged leads with its blade: it hits harder and takes less back
      const heft = Math.pow((src.mass || 1) / (dst.mass || 1), TUNE.heft);       // the heavier one barely moves, the lighter one flies
      const dv = impact * TUNE.knock * atk * guard * heft * (striking ? 1.3 : 1) * (dst.ixLunge > .2 ? .6 : 1) * (src.ptKit ? window.ArenaParts.blow(src, sx, sy) : 1) * (dst.ptKnock || 1);
      dst.vx += sx * dv; dst.vy += sy * dv;
      dst.impactBoost = Math.max(dst.impactBoost || 0, dv * .62);
      dst.tiltVel = (dst.tiltVel || 0) + dv * .0021 / (dst.tip?.stability || 1);
      if (impact > 175 && !(dst.ixLunge > .2)) dst.burstMeter = (dst.burstMeter || 0) + (impact - 175) * .02 * atk * (112 - (dst.c.b || 70)) / 42;
      dst.ixHitFlash = Math.min(1, (dst.ixHitFlash || 0) + clamp(dv / 90, .15, 1));
      return dv;
    };
    const da = hit(a, b, ux, uy), db = hit(b, a, -ux, -uy);
    if (a.ixStats) a.ixStats.dealt += da;
    if (b.ixStats) b.ixStats.dealt += db;
    return Math.max(da, db);
  }

  const previousCollide = collide;
  collide = function (a, b) {
    if (!a || !b || a.out || b.out || a.burst || b.burst) return previousCollide(a, b);
    const dx = b.x - a.x, dy = b.y - a.y, d = mag(dx, dy), min = a.r + b.r;
    const touching = d > 0 && d < min + .5;
    const rivals = teamOf(a) !== teamOf(b);
    let vn0 = 0, ux = 0, uy = 0, into = null;
    if (touching) { ux = dx / d; uy = dy / d; vn0 = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy; if (vn0 < -40) into = [a.vx * ux + a.vy * uy, -b.vx * ux - b.vy * uy, a.ixLunge || 0, b.ixLunge || 0]; }   // who brought the speed: for the eyes only
    // a lunging top's blade takes the hit on its edge: part of the burst damage it would get is shed
    const wasBurstA = !!a.burst, wasBurstB = !!b.burst;
    previousCollide(a, b);
    // both bursting on the same contact looks like a glitch: only the more damaged one goes
    if (a.burst && b.burst && rivals) {
      const keep = (a.burstMeter || 0) >= (b.burstMeter || 0) ? b : a;
      keep.burst = false; keep.burstMeter = 93; keep.ixHitFlash = 1;
    }
    if (a.burst && !wasBurstA) fx({ type: 'burst', a });
    if (b.burst && !wasBurstB) fx({ type: 'burst', a: b });
    if (!rivals) return;
    if (!touching || a.out || b.out || a.burst || b.burst || a.phaseInvisible || b.phaseInvisible) {
      if (a.ixContactWith === b) { a.ixContactWith = null; a.ixContactFrames = 0; }
      if (b.ixContactWith === a) { b.ixContactWith = null; b.ixContactFrames = 0; }
      return;
    }
    const frames = a.ixContactWith === b ? a.ixContactFrames + 1 : 1;
    a.ixContactWith = b; b.ixContactWith = a; a.ixContactFrames = b.ixContactFrames = frames; a.ixQuiet = b.ixQuiet = a.ixDuel = b.ixDuel = 0;
    const impact = Math.max(0, -vn0);
    if (frames === 1 && impact > 40) {
      const dv = knockback(a, b, ux, uy, impact);
      const tier = impact > 230 ? 3 : impact > 140 ? 2 : 1;
      for (const t of [a, b]) if (t.ixStats) { t.ixStats.clashes++; if (impact > t.ixStats.maxImpact) t.ixStats.maxImpact = impact; }
      if (tier === 3) { const strong = (a.ixLunge || 0) >= (b.ixLunge || 0) ? a : b; if (strong.ixStats) strong.ixStats.heavy++; }
      fx({ type: 'hit', a, b, x: a.x + ux * a.r, y: a.y + uy * a.r, ux, uy, impact, tier, dv,
        rel: [(b.vx - a.vx), (b.vy - a.vy)], spinA: Math.sign(a.omega || 0), spinB: Math.sign(b.omega || 0), into });
    }
    spinSteal(a, b, impact, frames);
    if (frames >= TUNE.grindFrames) {
      // pressed together: scrape, spiral around each other, wear down
      const tx = -uy, ty = ux;
      const surf = ((a.omega || 0) * a.r + (b.omega || 0) * b.r) * .5;
      const g = clamp(surf * .018, -2.4, 2.4);
      a.vx += tx * g; a.vy += ty * g; b.vx -= tx * g; b.vy -= ty * g;
      const wear = TUNE.grindDrain * (1 + ((a.c.a || 60) + (b.c.a || 60)) / 240);
      a.omega -= Math.sign(a.omega || 0) * Math.min(Math.abs(a.omega || 0), wear * (1.15 - (a.c.s || 60) / 200) * 4);
      b.omega -= Math.sign(b.omega || 0) * Math.min(Math.abs(b.omega || 0), wear * (1.15 - (b.c.s || 60) / 200) * 4);
      a.spin = a.omega; b.spin = b.omega;
      a.burstMeter = (a.burstMeter || 0) + wear * 1.4 * (112 - (a.c.b || 70)) / 60;
      b.burstMeter = (b.burstMeter || 0) + wear * 1.4 * (112 - (b.c.b || 70)) / 60;
      a.ixGrind = b.ixGrind = 1;
      if (a.ixStats) a.ixStats.grind++; if (b.ixStats) b.ixStats.grind++;
      if (frames % 3 === 0) fx({ type: 'grind', a, b, x: a.x + ux * a.r, y: a.y + uy * a.r, tx, ty, power: Math.abs(surf) });
      // a long lock is pried apart
      if (frames > 42) { const sep = 26 + frames * .2; a.vx -= ux * sep; a.vy -= uy * sep; b.vx += ux * sep; b.vy += uy * sep; a.ixContactFrames = b.ixContactFrames = 0; }
    }
  };

  // burst damage per contact (used inside the core collision): with this many more contacts a single
  // head-on hit could otherwise burst a top in its first second. Each hit is capped, attack types take
  // less (their ratchets are built for collisions) and a lunging blade less again.
  window.arenaBurstGain = (t, g) => {
    if (!(g > 0)) return g;
    const k = (t.c?.type === 'attack' ? TUNE.burstAttack : TUNE.burstOther) * ((t.ixLunge || 0) > .2 ? .5 : 1);
    return Math.min(g * k, TUNE.burstCap);
  };
  window.ArenaInteraction = { TUNE, busy, isSpecial };
  document.documentElement.dataset.arenaInteraction = 'v2';
})();
