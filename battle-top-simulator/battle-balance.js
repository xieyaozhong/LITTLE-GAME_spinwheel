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
    guardTime: 26,       // s: how long the opening protection takes to wear off
    ringGuard: 2.1,      // escape speed multiplier for a brand new top
    spinGuard: .32,      // extra escape speed at full spin (gyroscopic stability)
    lateWall: 1.31,      // escape speed multiplier after the guard (blades reach further than the old circles did)
    burstEarly: .2,      // burst damage multiplier for a brand new top
    burstLate: .43,     // burst damage multiplier once the guard has worn off (longer fights, ratchets tire)
    parts: .026,         // share of all lost spin that is let off for every changed part in the battle
    duo: .965,          // two against two: joint moves hit hard, so all but the giant lose their spin a little more slowly
    burstHitCap: 36,     // most burst damage one contact can do
    hitDrain: .022,      // extra spin a clean hit takes (rad/s per unit of impact speed, scaled by attack)
    hitDrainCap: 3.8,    // at most this much spin per hit
    clashRefund: .68,    // share of the spin a collision costs that a young top keeps (fades to 40 % of this)
    attackRefund: .30,   // attack-type blades are built for contact: they keep this much more
    refundCap: .9,
    dashKeep: .94,       // spin kept by an X Dash (was .855)
    flywheel: .55,       // heavier flywheels: only this share of every change of spin counts, so battles last longer
    cloakLoss: .1,       // the same share while the chameleon is out of phase (it floats, nothing rubs)
    formStrike: .45,     // the observer's three attack forms are built for contact like attack blades (0 … 1)
    formGuard: .3,       // its armour form keeps this much more of the spin a contact costs
    timeLimit: 150,      // s: after this the spin that is left decides
    // how well each design's flywheel is balanced (its share of the lost spin), found by letting all tops play each other thousands of times
    trim: {
      whale: .785, wooden: .800, sevenfoldSword: .858, enchantressSiren: .876, mirageChameleon: .893,
      skyPouncer: .902, taijiMysticWheel: .919, bloodrageBerserker: .937, golem: .942, chronoClock: .942,
      mail: .956, omniObserver: .976, tyranno: .979, rod: .993, shark: 1.000, meteor: 1.000,
      dragoon: .996, dran: 1.027, wolf: 1.066, pegasus: 1.115, phoenix: 1.150, twinNova: 1.200,
      breaker: 1.230, twinNovaChild: 1.400,
      worldpressColossus: .785                                             // stands alone against two
    },
    plate: { worldpressColossus: .70 },                                    // share of the burst damage from hits that counts (two rivals wear at it, one after the other)
    fury: .66,                                                             // a furious giant (titan-v11.js) holds on to its spin
    siege: { spin: .70, burst: .75 }                                       // it comes to blows all the time, so in its battles every blow costs both sides a little less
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
  const striker = t => t.splitPart ? .3 : t.c?.type === 'attack' ? 1 : Math.max(clamp(((t.tip?.rail || 0) - .8) / .28, 0, 1) * .85, t.morphMode && t.morphMode !== 'scan' && t.morphMode !== 'aegis' ? TUNE.formStrike : 0);
  // the end of a step: all that rubbed, hit or drained the spin counts by the flywheel's share (gains too, so nothing is won for free)
  /* custom tops keep the level they always had: modest sliders get a better flywheel, maxed-out ones a plainer one */
  const trimOf = c => { const v = TUNE.trim[c?.shape]; if (v) return v; if (c?.shape !== 'balanced') return 1; const o = c.ptRaw || c, m = (o.a + o.d + o.s + o.w + o.b) / 5; return .845 + .045 * smooth((m - 72) / 8) + .13 * smooth((m - 80) / 10) + .05 * smooth((m - 90) / 10); };
  const siege = () => tops.some(o => o.c?.juggernautEngine);
  // changed parts bring more friction and harder blows into a battle: both sides lose their spin a little slower for every one of them, so it does not end sooner
  const eased = t => { let n = 0; for (const o of tops) n += o.ptN || 0; return t.c?.juggernautEngine ? 1 : (n ? 1 - TUNE.parts * Math.min(n, 8) : 1) * (window.ArenaBonds?.state.on ? TUNE.duo : 1); };       // the giant has nothing to change, and is not let off anything
  const settle = (t, w0) => {
    const w1 = t.omega || 0; if (w1 === w0 || !(w0 * w1 > 0)) return;
    const lost = Math.abs(w1) < Math.abs(w0);
    t.omega = w0 + (w1 - w0) * TUNE.flywheel * (t.phaseInvisible ? TUNE.cloakLoss : 1) * (lost ? trimOf(t.c) * (t.ptTrim || 1) * (t.gtRage ? TUNE.fury : 1) * (siege() ? TUNE.siege.spin : 1) * eased(t) : 1); t.spin = t.omega;
  };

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
    return Math.min(prevBurstGain(t, g) * k, TUNE.burstHitCap) * (TUNE.plate[t.c?.shape] || 1) * (t.ptBurst || 1) * (siege() ? TUNE.siege.burst : 1);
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
      const k = Math.min(TUNE.refundCap, TUNE.clashRefund * (.4 + .6 * youth(t)) * (t.splitPart ? .6 : 1) + TUNE.attackRefund * striker(t) + (t.morphMode === 'aegis' ? TUNE.formGuard : 0) + (t.ptHold || 0));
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

  window.ArenaBalance = { TUNE, youth, striker, settle };
  document.documentElement.dataset.arenaBalance = 'v1';
})();
