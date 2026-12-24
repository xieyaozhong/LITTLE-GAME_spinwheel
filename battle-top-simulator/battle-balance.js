/* Battle balance: no more one-second knockouts.
   A freshly launched top spins fast and sits upright, so it is hard to knock over the wall or apart.
   - Ring-outs: the outer wall's escape energy is raised while a top is young (it ramps back to normal
     over guardTime seconds) and while it still spins hard; early on the wall gaps count as closed.
     A top that would have flown out bounces off the wall instead and loses some spin.
   - Bursts: burst damage per hit is reduced while young and capped per hit, so a burst takes a few
     good hits.
   - Attackers win more by wearing the other top down: each clean hit costs the target a little spin.
   Everything here runs inside the battle steps and is deterministic (it only reads battle state).
   Tops in relay battles get their own guard when they enter. */
(() => {
  const TUNE = {
    guardTime: 13,       // s: how long the opening protection takes to wear off
    ringGuard: 1.8,      // escape speed multiplier for a brand new top
    spinGuard: .32,      // extra escape speed at full spin (gyroscopic stability)
    lateWall: 1.2,       // escape speed multiplier after the guard (blades reach further than the old circles did)
    burstEarly: .2,      // burst damage multiplier for a brand new top
    burstLate: 1.05,     // burst damage multiplier once the guard has worn off (longer fights, ratchets tire)
    burstHitCap: 36,     // most burst damage one contact can do
    hitDrain: .046,      // extra spin a clean hit takes (rad/s per unit of impact speed, scaled by attack)
    hitDrainCap: 3.8,    // at most this much spin per hit
    clashRefund: .62,    // share of the spin a collision costs that a young top keeps (fades to 40 % of this)
    attackRefund: .38,   // attack-type blades are built for contact: they keep this much more
    refundCap: .9,
    dashKeep: .94        // spin kept by an X Dash (was .855)
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const fx = e => { const q = window.ArenaFXQueue; if (q) { q.push(e); if (q.length > 160) q.shift(); } };

  // age of each top in battle seconds (deterministic: advanced inside update)
  const PreviousTop = Top;
  Top = class Top extends PreviousTop {
    update(dt, opponent) {
      if (!this.out && !this.burst) this.bbAge = (this.bbAge || 0) + dt;
      super.update(dt, opponent);
    }
  };
  const youth = t => 1 - smooth((t.bbAge || 0) / TUNE.guardTime);        // 1 at launch → 0 after guardTime
  const spinShare = t => clamp((t.energy || 0) / 100, 0, 1);
  // how much a top lives off its hits: attack blades, and other tops standing on an aggressive tip
  const striker = t => t.splitPart ? .3 : t.c?.type === 'attack' ? 1 : clamp(((t.tip?.rail || 0) - .8) / .28, 0, 1) * .85;

  window.arenaRingGuard = (t, barrier0, kinetic, opening) => {
    const y = youth(t);
    let k = 1 + (TUNE.ringGuard - 1) * y + TUNE.spinGuard * spinShare(t) * (.35 + .65 * y);
    k *= TUNE.lateWall + (1 - TUNE.lateWall) * y;
    if (opening) k *= 1 + (1 / .72 - 1) * y;                              // gaps closed while young
    const barrier = barrier0 * k * k;
    if (kinetic > barrier0 && kinetic <= barrier) fx({ type: 'rimSave', a: t, x: t.x, y: t.y, power: clamp(kinetic / barrier0 - 1, 0, 2) });
    return barrier;
  };

  const prevBurstGain = window.arenaBurstGain || ((t, g) => g);
  window.arenaBurstGain = (t, g) => {
    if (!(g > 0)) return g;
    const y = youth(t), k = TUNE.burstEarly + (TUNE.burstLate - TUNE.burstEarly) * (1 - y);
    return Math.min(prevBurstGain(t, g) * k, TUNE.burstHitCap);
  };

  // a clean hit wears the target's spin down a little (attack stat of the striker)
  const prevCollide = collide;
  collide = function (a, b) {
    if (!a || !b || a.out || b.out || a.burst || b.burst) return prevCollide(a, b);
    const va = [a.vx, a.vy], vb = [b.vx, b.vy], wa = a.omega || 0, wb = b.omega || 0;
    prevCollide(a, b);
    // keep part of the spin the contact cost (young tops and attack blades keep more)
    const refund = (t, w0) => {
      const w1 = t.omega || 0;
      if (!w0 || Math.sign(w1) !== Math.sign(w0) || Math.abs(w1) >= Math.abs(w0)) return;
      const k = Math.min(TUNE.refundCap, TUNE.clashRefund * (.4 + .6 * youth(t)) * (t.splitPart ? .6 : 1) + TUNE.attackRefund * striker(t));
      t.omega = w1 + Math.sign(w0) * (Math.abs(w0) - Math.abs(w1)) * k; t.spin = t.omega;
    };
    refund(a, wa); refund(b, wb);
    if (a.out || b.out || a.burst || b.burst) return;
    const dv = Math.hypot(a.vx - va[0], a.vy - va[1]) + Math.hypot(b.vx - vb[0], b.vy - vb[1]);
    if (dv < 60 || !TUNE.hitDrain) return;
    const hit = (t, s, share) => {
      const w = Math.abs(t.omega || 0); if (!w) return;
      const k = striker(s); if (k <= 0) return;                             // only striking blades bite this way
      const d = Math.min(TUNE.hitDrainCap, dv * share * TUNE.hitDrain * ((s.c?.a || 60) / 100)) * (.6 + .4 * spinShare(t)) * k;
      t.omega -= Math.sign(t.omega) * Math.min(w * .08, d); t.spin = t.omega;
    };
    const ia = a.invMass || 1, ib = b.invMass || 1;
    hit(a, b, ia / (ia + ib)); hit(b, a, ib / (ia + ib));
  };

  window.ArenaBalance = { TUNE, youth, striker };
  document.documentElement.dataset.arenaBalance = 'v1';
})();
