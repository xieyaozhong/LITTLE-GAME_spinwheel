/* Contact V3 — blades that really meet.
   Until now two tops collided as smooth circles. Here every contact is decided by the blade outlines
   (top-shapes.js) at their current angles:
   - no contact until a blade actually reaches the other top: valleys let tops interlock, tips clatter;
   - the push follows the blade's face. A steep leading face turns spin into a smash; a round rim just
     rolls. Same-spin tops therefore crash apart, opposite-spin tops grip and share their spin;
   - every push also tips the tops: the lean follows the gyroscope (sideways to the push, and further
     the slower the top spins), and a blade that gets under the other one lifts it;
   - bounciness and grip come from what the blades are made of (metal, heavy metal, stone, wood, glass);
   - weight is real: a heavy top shoves a light one away and hardly moves itself, gets going more slowly,
     and a hard blow lifts a top off the floor; it drops back with a thud that brakes and shakes it;
   - the outer wall grips the spinning blades and throws them along it; a leaning top scrapes the floor
     with its low edge; on the X line the tip meshes with the rail, rides it and is shot at the rival.
   Everything runs inside the fixed 120 Hz step with deterministic maths only. */
(() => {
  const Shapes = window.ArenaShapes; if (!Shapes) return;
  const TUNE = {
    size: 1.46,            // tops are drawn and collide this much larger than before (closer to a real stadium)
    bite: { attack: .34, balance: .25, defense: .17, stamina: .13 },   // share of the blade's rim speed that drives a smash
    maxDv: 300,            // most speed one contact can add
    grip: 1,               // friction scale between tops
    wear: .0001,           // spin lost to the blow itself, per unit of closing speed
    lean: .24,             // how high above the balance point blades meet (share of the radius)
    leanPush: .4,          // immediate lean along the push, next to the gyroscopic one
    under: .55,            // lift from getting a blade under the other top
    wallGrip: .11, wallSpin: .4, wallKick: .10, rimWear: .99,
    scrapeDrag: 4.5, scrapeKick: 95, scrapeBounce: 14,
    fatigue: { from: 36, per: .055, max: 2.6 },   // tips wear smooth: long stand-offs run down faster
    weight: { mid: 84, spread: .024, min: .8, max: 2.2, agile: .55 },            // mass doubles over about 29 points of weight
    hop: { per: .86, from: 48, max: 236, under: .5, g: 1300, bounce: .30, brake: .0010, brakeMax: .20, shake: .0040, wall: .30, over: .42, clear: 7, pass: 30, bounceMax: 92 },
    drop: { h: 150, v: 500, soft: .35 },                                           // every top is launched from above and slams into the bowl
    skid: { time: .34, from: 120, k: .95 },                                       // a struck top digs in and slides to a halt
    ride: { base: .24, perRail: .13, grip: .15, guide: 15, speed: 205, perGear: 92, perSpin: 1.15, cost: .04 }
  };
  const PI = Math.PI;
  const teamOf = t => t?.teamIndex ?? (t?.index ? 1 : 0);
  const fx = e => { const q = window.ArenaFXQueue; if (q) { e.time = time; q.push(e); if (q.length > 160) q.splice(0, q.length - 160); } };
  const busy = t => window.ArenaInteraction ? window.ArenaInteraction.busy(t) : false;
  const PA = { r: 1, s: 0, sh: null }, PB = { r: 1, s: 0, sh: null }, PW = { r: 1, s: 0, sh: null };
  const biteOf = t => (TUNE.bite[t.c.type] ?? .24) + (t.ptBite || 0);                                  // pt…: what changed parts do (parts-v13.js), neutral for a top on its own

  // ratchet height from the combo ("3-60 …"): tall tops can lean further before the blade scrapes
  function clearanceOf(c) {
    const m = String(c.combo || '').match(/(\d+)\s*-\s*(\d+)/), h = m ? clamp(+m[2], 40, 90) : 60;
    return .33 + (h - 60) * .0045;
  }

  /* thrown up by speed v; it falls back under gravity (see update) */
  function hop(t, v) { const H = TUNE.hop; if (v > H.from) t.wtV = Math.min(H.max, Math.max(t.wtV, 0) * .4 + (v - H.from) * H.per * (t.ptHop || 1) + 14); }
  /* what a whole blow (impulse, knockback and all) changed: the harder a top was thrown, the higher it hops */
  function blow(t, vx0, vy0, lifted) {
    if (t.out || t.burst || t.timeFrozenBy || t.wtV === undefined) return;
    const dv = mag(t.vx - vx0, t.vy - vy0); if (dv < 40) return;
    hop(t, dv * (1 + TUNE.hop.under * Math.max(0, lifted))); if (dv > 60) t.wtSkid = Math.max(t.wtSkid, TUNE.skid.time);
  }

  /* a push of speed dv in direction (nx, ny), taken at blade height */
  function leanKick(t, nx, ny, dv, scale = 1) {
    if (!(dv > 0)) return;
    const w = Math.max(9, Math.abs(t.omega || 0)), sg = (t.omega || 0) < 0 ? -1 : 1;
    const k = TUNE.lean * dv * scale / (.52 * t.r * w) / (t.tip?.stability || 1) * (t.ptLean || 1);
    const kk = Math.min(k, .34);
    const lx = t.tilt * Math.cos(t.precession) + (-ny * sg + nx * TUNE.leanPush) * kk;
    const ly = t.tilt * Math.sin(t.precession) + (nx * sg + ny * TUNE.leanPush) * kk;
    const m = Math.sqrt(lx * lx + ly * ly);
    if (m > .004) { t.precession = Math.atan2(ly, lx); t.tilt = clamp(m, .018, .86); }
    t.tiltVel += kk * .9;
  }

  /* where the blades meet for a pair whose centre line is (nx, ny) */
  function reach(a, b, nx, ny) {
    const phi = Math.atan2(ny, nx);
    Shapes.probe(a, phi, PA); Shapes.probe(b, phi + PI, PB);
    return a.r * PA.r + b.r * PB.r;
  }

  const last = { jn: 0, jt: 0, nx: 0, ny: 0, smash: 0, closing: 0, under: 0 };
  function solve(a, b) {
    if (a.out || b.out || a.burst || b.burst) return;
    const dx = b.x - a.x, dy = b.y - a.y, d = mag(dx, dy); if (!d) return;
    const nx = dx / d, ny = dy / d, min = reach(a, b, nx, ny);
    if (d >= min) return;
    const ra = a.r * PA.r, rb = b.r * PB.r, totalInv = a.invMass + b.invMass;
    // ease the overlap out instead of snapping: blades sweep in fast and the velocities do the parting
    const push = Math.min(min - d, .7 + (min - d) * .22);
    a.x -= nx * push * a.invMass / totalInv; a.y -= ny * push * a.invMass / totalInv;
    b.x += nx * push * b.invMass / totalInv; b.y += ny * push * b.invMass / totalInv;

    // contact direction: the centre line, turned toward the faces of the blades that meet
    const tx = -ny, ty = nx;
    const turn = clamp(-(PA.s + PB.s) * .5, -.62, .62), nl = Math.sqrt(1 + turn * turn);
    const Nx = (nx + tx * turn) / nl, Ny = (ny + ty * turn) / nl, Tx = -Ny, Ty = Nx;
    const rax = nx * ra, ray = ny * ra, rbx = -nx * rb, rby = -ny * rb;
    const lvx = b.vx - a.vx, lvy = b.vy - a.vy;                                   // centres
    const svx = -b.omega * rby + a.omega * ray, svy = b.omega * rbx - a.omega * rax;   // rims
    const vLin = lvx * Nx + lvy * Ny, vRim = svx * Nx + svy * Ny;
    const bite = (biteOf(a) + biteOf(b)) * .5;
    const vn = vLin + Math.min(0, vRim) * bite;
    last.jn = last.jt = last.smash = 0; last.closing = Math.max(0, -vLin); last.nx = Nx; last.ny = Ny;
    if (vn >= 0) return;
    const A = PA.sh.mat, B = PB.sh.mat, impact = -vn;
    const e = clamp((A.e + B.e) * .5 - impact * .00055 + (a.c.d + b.c.d) * .0003 + ((a.ptE || 0) + (b.ptE || 0)) * .5, a.ptE || b.ptE ? .15 : .22, .68), slip = (a.ptMu || 0) + (b.ptMu || 0);
    const aN = cross2(rax, ray, Nx, Ny), bN = cross2(rbx, rby, Nx, Ny);
    const Kn = totalInv + aN * aN * a.invInertia + bN * bN * b.invInertia;
    let jn = -(1 + e) * vn / Kn;
    jn = Math.min(jn, TUNE.maxDv / Math.max(a.invMass, b.invMass));
    const aT = cross2(rax, ray, Tx, Ty), bT = cross2(rbx, rby, Tx, Ty);
    const Kt = totalInv + aT * aT * a.invInertia + bT * bT * b.invInertia;
    const vt = (lvx + svx) * Tx + (lvy + svy) * Ty;
    const mu = clamp(((A.mu + B.mu) * .5 + (a.tip.mu + b.tip.mu) * .08 + (a.c.a + b.c.a) * .0003 + slip * .5) * TUNE.grip, slip < 0 ? .03 : .1, .42);
    const jt = clamp(-vt / Kt, -mu * jn, mu * jn);
    const ix = Nx * jn + Tx * jt, iy = Ny * jn + Ty * jt;
    a.vx -= ix * a.invMass; a.vy -= iy * a.invMass; b.vx += ix * b.invMass; b.vy += iy * b.invMass;
    a.omega += cross2(rax, ray, -ix, -iy) * a.invInertia; b.omega += cross2(rbx, rby, ix, iy) * b.invInertia;

    const loss = clamp(impact * TUNE.wear, 0, .05);
    a.omega *= 1 - loss * (1.08 - b.c.d / 260); b.omega *= 1 - loss * (1.08 - a.c.d / 260);
    a.spin = a.omega; b.spin = b.omega;
    a.impactBoost = Math.max(a.impactBoost, impact * .44 * b.c.a / 100); b.impactBoost = Math.max(b.impactBoost, impact * .44 * a.c.a / 100);

    // which blade is lower where they meet? the lower one gets under and lifts the other
    const cosA = Math.cos(a.precession) * nx + Math.sin(a.precession) * ny, cosB = Math.cos(b.precession) * nx + Math.sin(b.precession) * ny;
    const under = clamp((b.tilt * cosB + a.tilt * cosA) * 1.7 + (b.lift - a.lift) * .6 + ((b.ptHigh || 0) - (a.ptHigh || 0)) * .34, -1, 1);     // > 0: a is under b
    const pop = clamp(impact / 430, 0, .72);
    a.lift = clamp(a.lift + pop * (.30 + b.c.a / 260) * (1 + TUNE.under * Math.max(0, -under) * 2), 0, 1);
    b.lift = clamp(b.lift + pop * (.30 + a.c.a / 260) * (1 + TUNE.under * Math.max(0, under) * 2), 0, 1);
    last.under = under;
    leanKick(a, -Nx, -Ny, jn * a.invMass, 1 + Math.max(0, -under) * .8);
    leanKick(b, Nx, Ny, jn * b.invMass, 1 + Math.max(0, under) * .8);

    const reduced = 1 / totalInv, shock = .5 * reduced * impact * impact + Math.abs(jt * vt) * .4;
    const sharp = .62 + .7 * Math.min(.55, Math.abs(PA.s) + Math.abs(PB.s));
    const gain = window.arenaBurstGain || ((t, g) => g);
    a.burstMeter += gain(a, shock * sharp * (112 - a.c.b) / 56000); b.burstMeter += gain(b, shock * sharp * (112 - b.c.b) / 56000);
    shake = Math.max(shake, clamp(impact * .022, 0, 8));

    last.jn = jn; last.jt = jt; last.smash = clamp(-Math.min(0, vRim) * bite / Math.max(1, impact), 0, 1); last.impact = impact;
    const ringing = a.ctTouch === b ? a.ctHits + 1 : 1;
    a.ctTouch = b; b.ctTouch = a; a.ctHits = b.ctHits = ringing; a.ctGap = b.ctGap = 0;
    if (ringing > 1 && impact > 26) fx({ type: 'tick', a, b, x: a.x + nx * ra, y: a.y + ny * ra, ux: Nx, uy: Ny, power: impact, matA: PA.sh.matName, matB: PB.sh.matName });
    for (const t of [a, b]) if (t.burstMeter >= 100 && !t.burst && window.ArenaDanger?.breaks(t) !== false) { t.burst = true; shake = 14; flash = Math.max(flash, .7); addLog(`${t.c.name} 的棘輪承受累積衝擊後爆裂！`); }
  }
  window.ArenaContact = { TUNE, solve, reach, last, leanKick, clearanceOf };

  const PreviousTop = Top;
  Top = class Top extends PreviousTop {
    constructor(index, data) {
      super(index, data);
      const M = TUNE.weight, m0 = this.mass; this.mass = clamp(1.5 * Math.exp(((+data.w || 0) - M.mid) * M.spread), M.min, M.max); this.invMass = 1 / this.mass; this.inertia *= this.mass / m0;
      this.wtAgile = Math.pow(1.5 / this.mass, M.agile); this.wtH = data.splitPart ? 0 : TUNE.drop.h; this.wtV = data.splitPart ? 0 : -TUNE.drop.v; this.wtSkid = 0;      // height above the floor, vertical speed, sliding after a blow
      this.r *= TUNE.size; this.inertia *= TUNE.size * TUNE.size; this.invInertia = 1 / this.inertia;
      this.ctClear = clearanceOf(data);
      this.ctRide = 0; this.ctRideDir = 1; this.ctRideSpeed = 0; this.ctRides = 0;
      this.ctTouch = null; this.ctHits = 0; this.ctGap = 0; this.ctScrape = 0;
    }
    update(dt, opponent) {
      if (!this.out && !this.burst) { this.ctGap++; if (this.ctGap > 14) { this.ctTouch = null; this.ctHits = 0; } }
      const air = this.wtH > .6, lift0 = this.lift;
      if (air) this.lift = Math.max(lift0, .74);                                     // nothing to grip while it is off the floor
      this.wtLift = lift0; super.update(dt, opponent);
      if (air) this.lift = Math.min(this.lift, Math.max(0, lift0 - dt * 1.65));
      if (!this.timeFrozenBy) this.fall(dt);
      if (this.out || this.burst || this.timeFrozenBy || this.skyJumpGhost || this.colossusJumpGhost) return;
      const late = (this.bbAge || 0) - TUNE.fatigue.from;
      if (late > 0) { const w = Math.abs(this.omega); this.omega -= (this.omega < 0 ? -1 : 1) * Math.min(w, Math.min(TUNE.fatigue.max, late * TUNE.fatigue.per) * dt); this.spin = this.omega; }
      this.scrapeFloor(dt);
    }
    // up, down, and what the landing does; then the slide after a blow
    fall(dt) {
      const H = TUNE.hop;
      if (this.wtV !== 0 || this.wtH > 0) {
        this.wtV -= H.g * dt; this.wtH += this.wtV * dt;
        if (this.wtH <= 0) {
          const v = -this.wtV, first = v > 420, soft = first ? TUNE.drop.soft : 1; this.wtH = 0; this.wtV = v > 62 ? Math.min(H.bounceMax, v * H.bounce) : 0;
          if (v > 30 && !this.out && !this.burst) {
            const k = 1 - Math.min(H.brakeMax, v * H.brake) * soft; this.vx *= k; this.vy *= k; if (!first) { this.omega *= 1 - Math.min(.012, v * .00006); this.spin = this.omega; }
            this.tiltVel += Math.min(v, 300) * H.shake * soft; fx({ type: 'land', a: this, x: this.x, y: this.y, power: Math.min(v, 420), mass: this.mass, first });
          }
        }
      }
      if (this.wtSkid > 0) {
        this.wtSkid -= dt; const S = TUNE.skid, v = mag(this.vx, this.vy);
        if (this.wtH <= 0 && v > S.from && !(this.ctRide > 0) && !busy(this)) { const k = Math.exp(-S.k * (v - S.from) / 100 * dt); this.vx *= k; this.vy *= k; }
      }
    }
    // the low edge of a leaning top drags on the floor: it brakes, walks sideways and rattles
    scrapeFloor(dt) {
      const w = Math.abs(this.omega || 0), deep = this.tilt - this.ctClear;
      if (deep <= 0 || w < PHYS.stopOmega) { this.ctScrape = 0; return; }
      const sg = this.omega < 0 ? -1 : 1, s = Math.min(deep, .3), cx = Math.cos(this.precession), cy = Math.sin(this.precession);
      this.omega -= sg * Math.min(w, s * TUNE.scrapeDrag * dt); this.spin = this.omega;
      const k = s * TUNE.scrapeKick * (.35 + .65 * Math.min(1, w / 40)) * dt * 60 / 60;
      this.vx += cy * sg * k; this.vy -= cx * sg * k;
      this.tiltVel -= s * TUNE.scrapeBounce * dt;
      if (++this.ctScrape % 7 === 1) fx({ type: 'scrape', a: this, x: this.x + cx * this.r * .92, y: this.y + cy * this.r * .92, ux: cy * sg, uy: -cx * sg, power: s * w });
    }
    // X line: the tip meshes with the rail, rides it and is released toward the rival
    tryXDash() {
      const cx = W / 2, cy = H / 2, dx = this.x - cx, dy = this.y - cy, d = mag(dx, dy) || 1, nx = dx / d, ny = dy / d;
      const railR = outerR * .845, R = TUNE.ride;
      if (this.ctRide > 0) {
        if (busy(this) || Math.abs(this.omega) < 12) { this.ctRide = 0; return; }
        this.ctRide -= PHYS_DT;
        const tx = -ny * this.ctRideDir, ty = nx * this.ctRideDir, along = this.vx * tx + this.vy * ty;
        const go = along + (this.ctRideSpeed - along) * R.grip, guide = clamp((railR - d) * R.guide, -150, 150);
        this.vx = tx * go + nx * guide; this.vy = ty * go + ny * guide;
        this.impactBoost = Math.max(this.impactBoost, this.ctRideSpeed - 210 - this.c.a * .95 + 30);
        this.omega *= 1 - R.cost * PHYS_DT; this.spin = this.omega;
        if (this.ctRide <= 0) this.leaveRail(nx, ny, tx, ty, go);
        return;
      }
      if (this.xDashCooldown > 0 || this.out || this.burst || this.tip.rail < .42 || busy(this)) return;
      const gear = this.ptRail ? window.ArenaParts.TUNE.dash : null; if (Math.abs(d - railR) > 8 + this.r * .16 + (gear ? gear.reach : 0) || Math.abs(this.omega) < 19) return;
      const sign = this.omega < 0 ? -1 : 1, tx = -ny * sign, ty = nx * sign, along = this.vx * tx + this.vy * ty;
      if (along < -38) return;
      this.ctRideDir = sign; this.ctRide = R.base + R.perRail * this.tip.rail;
      this.ctRideSpeed = clamp(R.speed + R.perGear * this.tip.rail + Math.abs(this.omega) * R.perSpin, 200, 372 + (gear ? gear.v : 0));
      this.xDashCooldown = 1.35 + this.ctRide; this.ctRides++;
      this.omega *= window.ArenaBalance ? .5 + window.ArenaBalance.TUNE.dashKeep * .5 : .93; this.spin = this.omega;
      this.tiltVel += .10 + .10 * this.tip.rail;
      shake = Math.max(shake, 3.5);
      fx({ type: 'dash', a: this, x: this.x, y: this.y, ux: tx, uy: ty, time0: time, dur: this.ctRide });
      if (time - (this.ctDashLog ?? -9) > .8) { this.ctDashLog = time; addLog(`${this.c.name} 咬合 Xtreme Line，沿軌道加速，準備 X Dash！`); }
    }
    leaveRail(nx, ny, tx, ty, speed) {
      let foe = null, best = Infinity;
      for (const o of tops) { if (o === this || o.out || o.burst || o.phaseInvisible || teamOf(o) === teamOf(this)) continue; const q = mag(o.x - this.x, o.y - this.y); if (q < best) { best = q; foe = o; } }
      let along = .72, inward = .69;
      if (foe) {
        const lead = clamp(best / (speed + 60), 0, .5), fx0 = foe.x + foe.vx * lead - this.x, fy0 = foe.y + foe.vy * lead - this.y;
        along = fx0 * tx + fy0 * ty; inward = -(fx0 * nx + fy0 * ny);
        const m = mag(along, inward) || 1; along = clamp(along / m, .30, .90); inward = Math.max(.42, inward / m);
        const q = mag(along, inward); along /= q; inward /= q;
      }
      this.vx = (tx * along - nx * inward) * speed; this.vy = (ty * along - ny * inward) * speed;
      this.lift = clamp(this.lift + .08, 0, 1); this.rimCooldown = Math.max(this.rimCooldown, .06);
      this.ixLunge = Math.max(this.ixLunge || 0, .8);
      fx({ type: 'dashEnd', a: this, x: this.x, y: this.y, ux: tx * along - nx * inward, uy: ty * along - ny * inward, power: speed });
    }
    handleRims() {
      const cx = W / 2, cy = H / 2, dx = this.x - cx, dy = this.y - cy, d = mag(dx, dy) || 1, nx = dx / d, ny = dy / d;
      const radial = this.vx * nx + this.vy * ny, tx = -ny, ty = nx;
      if (this.zone === 'inner' && d > innerR - 7 && this.rimCooldown <= 0) {
        // the ridge is low: it is the tip that meets it
        const outward = Math.max(0, radial), kinetic = .5 * this.mass * outward * outward + (this.wtLift ?? this.lift) * PHYS.liftEnergy + this.impactBoost * 55;
        const barrier = .5 * this.mass * PHYS.innerBarrierSpeed * PHYS.innerBarrierSpeed * (this.ptRidge || 1);
        if (kinetic > barrier || (this.wtH > TUNE.hop.clear && outward > 30)) {          // it can also fly over
          this.zone = 'outer'; this.rimCooldown = .18; this.x = cx + nx * (innerR + 3); this.y = cy + ny * (innerR + 3);
          this.vx *= .93; this.vy *= .93; this.omega *= TUNE.rimWear; this.spin = this.omega; this.lift = clamp(this.lift + .12, 0, 1);
          leanKick(this, -nx, -ny, 34);
          fx({ type: 'ridge', a: this, x: this.x, y: this.y, ux: nx, uy: ny, power: outward, over: 1 });
        } else {
          this.x = cx + nx * (innerR - 9); this.y = cy + ny * (innerR - 9);
          const e = clamp(this.tip.bounce + .08 * this.c.d / 100, .48, .72), back = -Math.max(42, outward * e), vx0 = this.vx, vy0 = this.vy;
          const vt = (this.vx * tx + this.vy * ty) * .93 - (this.omega < 0 ? -1 : 1) * Math.min(16, outward * .08);
          this.vx = tx * vt + nx * back; this.vy = ty * vt + ny * back;
          this.omega *= TUNE.rimWear; this.spin = this.omega; this.rimCooldown = .085;
          leanKick(this, nx, ny, (outward - back) * .35);
          fx({ type: 'ridge', a: this, x: this.x, y: this.y, ux: nx, uy: ny, power: outward, over: 0 });
          window.arenaRidgeMet?.(this, nx, ny, outward, vx0, vy0);
        }
      }
      if (this.zone === 'outer') {
        if (d < innerR - 6 && radial < 0) { this.zone = 'inner'; this.rimCooldown = .10; }
        if (this.rimCooldown > 0) return;
        const phi = Math.atan2(dy, dx); Shapes.probe(this, phi, PW);
        const rw = this.r * PW.r;
        if (d + rw <= outerR - 1) return;
        const outward = Math.max(0, radial), kinetic = .5 * this.mass * outward * outward + (this.wtLift ?? this.lift) * PHYS.liftEnergy + this.impactBoost * 70;
        const opening = Math.abs(Math.sin(phi)) < .22, escape = PHYS.outerBarrierSpeed * (opening ? .72 : 1), barrier0 = .5 * this.mass * escape * escape;
        const barrier = (window.arenaRingGuard ? window.arenaRingGuard(this, barrier0, kinetic, opening) : barrier0) * (1 - TUNE.hop.over * clamp(this.wtH / 14, 0, 1) * (1 - (window.ArenaBalance ? window.ArenaBalance.youth(this) : 0) * .9)) * (this.ptWall || 1);
        if (kinetic > barrier && outward > 40) {
          if (window.ArenaDanger?.hang(this, nx, ny, kinetic / barrier)) return;         // it catches on the edge first (danger-v12)
          this.out = true; shake = Math.max(shake, 13); flash = Math.max(flash, .6);
          addLog(`${this.c.name} 的動能與離地量足以${opening ? '穿過外層缺口' : '越過外牆'}，正式出局！`);
          return;
        }
        this.x = cx + nx * (outerR - rw - 1.5); this.y = cy + ny * (outerR - rw - 1.5);
        const w = this.omega, sg = w < 0 ? -1 : 1, mat = PW.sh.mat, vx0 = this.vx, vy0 = this.vy;
        // a blade face sweeping into the wall pushes the top off it; the wall's grip throws it along
        const kick = Math.min(80, Math.max(0, -PW.s * sg) * Math.abs(w) * rw * TUNE.wallKick);
        const e = clamp(.40 + mat.e * .32, .46, .64), back = -Math.max(60, outward * e + kick);
        const vt0 = this.vx * tx + this.vy * ty, slip = vt0 + w * rw;
        const jt = clamp(-slip * .34, -TUNE.wallGrip * (outward - back), TUNE.wallGrip * (outward - back));
        const vt = vt0 * .94 + jt;
        this.vx = tx * vt + nx * back; this.vy = ty * vt + ny * back;
        this.omega += jt / (.52 * rw) * TUNE.wallSpin; this.omega *= TUNE.rimWear; this.spin = this.omega;
        this.lift *= .55; this.rimCooldown = .10; this.ctRide = 0; hop(this, (outward - back) * TUNE.hop.wall + 30);
        leanKick(this, -nx, -ny, outward - back);
        fx({ type: 'wall', a: this, x: cx + nx * outerR, y: cy + ny * outerR, ux: nx, uy: ny, power: outward + kick, spin: sg, mat: PW.sh.matName });
        window.arenaWallMet?.(this, nx, ny, outward, vx0, vy0);
      }
    }
  };

  // outermost gate: circles may overlap while the blades still pass through each other's gaps
  const previousCollide = collide;
  collide = function (a, b) {
    if (!a || !b || a.out || b.out || a.burst || b.burst || teamOf(a) === teamOf(b)) return previousCollide(a, b);
    if (Math.abs((a.wtH || 0) - (b.wtH || 0)) > TUNE.hop.pass) return;           // one flies over the other
    if (!(a.phaseInvisible || b.phaseInvisible || a.skyJumpGhost || b.skyJumpGhost)) {
      const dx = b.x - a.x, dy = b.y - a.y, d = mag(dx, dy);
      if (d > 0 && d < a.r + b.r) {
        if (d >= reach(a, b, dx / d, dy / d)) return;
        a.ctRide = b.ctRide = 0;                                  // a collision knocks a top off the rail
      }
    }
    const ax = a.vx, ay = a.vy, bx = b.vx, by = b.vy; last.under = 0;
    const r = previousCollide(a, b);
    blow(a, ax, ay, -last.under); blow(b, bx, by, last.under);
    return r;
  };

  // the hand-made same-spin push and knockback stood in for blade faces: now they only add flavour
  const I = window.ArenaInteraction?.TUNE;
  if (I) Object.assign(I, { sameSpinPush: .0022, knock: .19, stealRate: .007 });
  document.documentElement.dataset.arenaContact = 'v3';
})();
