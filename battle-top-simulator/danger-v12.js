/* Danger V12 — nobody loses out of the blue.
   There are three ways to lose. Before each of them now comes a stretch of danger that can be seen and heard, and
   that a top can still come out of:
     停轉  spin that has run low cannot vanish at one blow: from the first reeling to the last turn the end takes its time
     爆裂  a ratchet that gives way jams once more. The top rattles along on its last click, and only a later blow
           breaks it apart
     出界  a top thrown over the wall catches on its edge and hangs there, tipping. A gentle throw rolls back in, a hard
           one goes over; a finger that pulls inward helps, another blow from the rival finishes it
   Physics only: at the end of every fixed step, deterministic maths (Math.* is looked up on every call) and plain events
   (type omen) for danger-fx-v12.js, which draws and sounds the signs. */
(() => {
  const TUNE = {
    low: [[12, 2.7], [7.4, 1.6]],      // rad/s and s: once spin is under this, the end is at least so far away (first the reeling, then the last turns)
    calm: 1.5,                         // rad/s above that before it counts as recovered
    reel: { turn: 5.2, swirl: 330, v: [250, 120], brake: 9 },     // the axis swings round faster and faster (rad/s on top), the foot walks in circles (px/s²), and there is no strength left for a charge (px/s, first and last)
    crit: { from: 86, off: 76, hold: 96, grace: 1.7 },     // burst damage: from here it rattles, below that it has settled; where a jammed ratchet holds; s before a blow may break it
    rim: {
      v: [.52, 1.55, 2.1],             // tipping speed at the edge: for a throw that only just made it, more per share of extra speed, the most
      start: -.25, back: -.44, k: 6.4, // where it catches (0 = balanced on the wall, 1 = over it), where it drops back in, how fast it tips
      steer: 1.7, blow: 1 / 210,       // what a finger and what a blow of 1 px/s do to that
      min: .60, max: 1.8,              // s: the shortest and the longest it can hang there
      climb: .13, h: 13, slide: 58, wear: [1.1, .022], keep: 4.2
    }
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, L = v => v < 0 ? -1 : 1;
  const fx = e => { const q = window.ArenaFXQueue; if (q) { e.type = e.type || 'omen'; e.time = time; q.push(e); if (q.length > 160) q.splice(0, q.length - 160); } };
  const spinTo = (t, w) => { t.omega = L(t.omega) * w; t.spin = t.omega; };

  /* ---------------------------------------- 停轉: the last turns take their time ---------------------------------------- */
  function last(t, dt, w0) {
    if (w0 * t.omega < 0) t.omega = t.spin = L(w0) * .001;                          // a blow may stop a top, it does not set it turning the other way
    const stop = PHYS.stopOmega, w = Math.abs(t.omega || 0); let keep = 0;
    TUNE.low.forEach(([from, sec], i) => {
      const k = i ? 'dgLast' : 'dgLow';
      if (w >= from) { if (w > from + TUNE.calm) t[k] = 0; return; }
      if (!(t[k] > 0)) { const q = Math.abs(t.angle * .618 + t.precession); t.dgMore = (1 + .16 * (q - Math.floor(q))) * (t.ptLate || 1); fx({ k: i ? 'last' : 'low', a: t }); if (i) addLog(`${t.c.name} 轉速將盡，軸心開始劇烈搖晃！`); } const q = t[k] / (sec * t.dgMore); if (q < 1) keep = Math.max(keep, from - (from - stop) * q); t[k] += dt;
    });
    if (keep > w) spinTo(t, keep);
    reel(t, dt, clamp((TUNE.low[0][0] - Math.abs(t.omega)) / (TUNE.low[0][0] - stop), 0, 1));
    if (Math.abs(t.omega) >= stop && !(t.energy > 0)) t.energy = .5;             // while it still turns it is still in the battle
  }

  /* a tired top reels: its low edge strikes the floor at every half turn of the axis, sooner and sooner */
  function reel(t, dt, k) {
    if (k <= 0 || t.dgRim > 0 || t.wtH > 4 || t.mvCtl || t.skyJumpGhost || t.phaseInvisible || t.c.juggernautEngine) return; const R = TUNE.reel, sg = L(t.omega), was = Math.floor(t.precession / Math.PI);
    const v = mag(t.vx, t.vy), top = R.v[0] + (R.v[1] - R.v[0]) * k; if (v > top && !(t.mvPh === 2)) { const q = 1 - (1 - top / v) * (1 - Math.exp(-R.brake * dt)); t.vx *= q; t.vy *= q; }
    t.precession += sg * R.turn * k * k * dt; const a = R.swirl * k * dt; t.vx += Math.cos(t.precession) * a; t.vy += Math.sin(t.precession) * a;
    if (k > .3 && Math.floor(t.precession / Math.PI) !== was) { const x = Math.cos(t.precession), y = Math.sin(t.precession); t.tiltVel += .10 * k; fx({ k: 'knock', a: t, x: t.x + x * t.r * .95, y: t.y + y * t.r * .95, ux: -y * sg, uy: x * sg, power: k }); }
  }

  /* ---------------------------------------- 爆裂: the ratchet jams on its last click ---------------------------------------- */
  function rattle(t, dt) {
    const C = TUNE.crit; if (t.burstMeter < C.off) { t.dgCrit = 0; return; }
    if (t.dgCrit > 0) t.dgCrit += dt; else if (t.burstMeter >= C.from) loosen(t);
  }
  function loosen(t) { t.dgCrit = 1e-6; fx({ k: 'crit', a: t }); addLog(`${t.c.name} 的棘輪鬆脫，零件開始晃動，再挨一記重擊就會解體！`); }
  /* asked by everything that is about to break a top apart: true = it may */
  function breaks(t) {
    const C = TUNE.crit; if (t.dgCrit >= C.grace) return true;
    if (!(t.dgCrit > 0)) loosen(t); t.burstMeter = C.hold; fx({ k: 'jam', a: t }); return false;
  }

  /* ---------------------------------------- 出界: hanging on the edge ---------------------------------------- */
  /* asked by the outer wall when a throw is strong enough to clear it (q: how many times the energy that takes) */
  function hang(t, nx, ny, q) {
    if (t.dgRim > 0) return true; const R = TUNE.rim;
    if (t.mvPh) window.ArenaMoves?.finish(t, 'cut'); if (t.phaseInvisible) { t.endPhase?.(); t.phaseInvisible = false; } if (t.skyJumpState === 'direct') { t.skyJumpState = 'idle'; t.skyDiveImpact = 0; }
    t.dgRim = 1e-6; t.dgArc = Math.atan2(ny, nx); t.dgFrom = mag(t.x - W / 2, t.y - H / 2); t.dgTip = R.start; t.dgTipV = Math.min(R.v[2], R.v[0] + R.v[1] * (Math.sqrt(Math.max(1, q)) - 1));
    t.dgSlide = clamp(t.vx * -ny + t.vy * nx, -170, 170); t.ctRide = 0; t.ixDuel = 0; t.wtV = 0; t.dgVx = t.vx = -ny * t.dgSlide; t.dgVy = t.vy = nx * t.dgSlide;
    shake = Math.max(shake, 9); fx({ k: 'hang', a: t, x: t.x, y: t.y, ux: nx, uy: ny, power: t.dgTipV }); addLog(`${t.c.name} 被撞上外牆，懸在邊緣搖搖欲墜！`);
    return true;
  }
  function cling(t, dt, ex, ey) {
    const R = TUNE.rim, sg = L(t.omega), cx = W / 2, cy = H / 2, w = Math.abs(t.omega), share = clamp(w / (t.omega0 || 50), 0, 1); let nx = Math.cos(t.dgArc), ny = Math.sin(t.dgArc);
    t.dgRim += dt; t.dgTipV += (ex * nx + ey * ny) * R.blow + (R.k * (1.2 - .45 * share) * t.dgTip + R.steer * ((t.ixSteerX || 0) * nx + (t.ixSteerY || 0) * ny)) * dt;
    if (w < R.keep) { spinTo(t, R.keep); t.dgTipV += 3 * dt; }                    // without spin nothing holds it up there
    t.dgTip += t.dgTipV * dt; if (t.dgTip > .94 && t.dgRim < R.min) { t.dgTip = .94; t.dgTipV = Math.max(.4, Math.min(t.dgTipV, 1)); }
    const go = t.dgTip >= 1 || t.dgRim > R.max && t.dgTip > 0, back = !go && (t.dgTip <= R.back && t.dgRim > .22 || t.dgRim > R.max);
    // the blades grip the edge and walk the top along it; that costs spin
    t.dgSlide += (-sg * R.slide * (.4 + .6 * share) - t.dgSlide) * (1 - Math.exp(-3.4 * dt)); if (w > R.keep) spinTo(t, Math.max(R.keep, Math.abs(t.omega) - (R.wear[0] + w * R.wear[1]) * dt));
    const up = smooth(t.dgRim / R.climb), d = t.dgFrom + (outerR + t.r * (.05 + .42 * t.dgTip) - t.dgFrom) * up; t.dgArc += t.dgSlide / d * dt; nx = Math.cos(t.dgArc); ny = Math.sin(t.dgArc);
    t.x = cx + nx * d; t.y = cy + ny * d; t.dgVx = t.vx = -ny * t.dgSlide; t.dgVy = t.vy = nx * t.dgSlide; t.zone = 'outer'; t.wtH = R.h * up; t.wtV = 0; t.lift = Math.min(t.lift, .3);
    t.precession = t.dgArc; t.tilt = clamp(.10 + .52 * Math.max(0, t.dgTip - R.start), .018, .84); t.tiltVel = 0; t.rimCooldown = Math.max(t.rimCooldown, .1); t.xDashCooldown = Math.max(t.xDashCooldown, .3); window.ArenaMoves?.kit?.hold?.(t);
    if (go) {
      t.out = true; shake = Math.max(shake, 13); flash = Math.max(flash, .6); fx({ type: 'out', a: t, fell: t.dgRim }); addLog(`${t.c.name} 沒能撐住，從外牆翻落，正式出局！`);
    } else if (back) {
      const v = 74 + 40 * Math.min(1.5, Math.abs(t.dgTipV)), D = outerR - t.r * 1.14 - 5; t.dgRim = 0; t.dgSaves = (t.dgSaves || 0) + 1; t.x = cx + nx * D; t.y = cy + ny * D; t.vx = -nx * v - ny * t.dgSlide * .6; t.vy = -ny * v + nx * t.dgSlide * .6;
      t.wtH = 9; t.wtV = 70; t.tilt = Math.min(t.tilt, .3); t.rimCooldown = .3; t.mvSafe = Math.max(t.mvSafe || 0, .9); fx({ k: 'save', a: t, x: t.x, y: t.y, ux: -nx, uy: -ny }); addLog(`${t.c.name} 在牆緣穩住軸心，驚險落回場內！`);
    }
  }

  const PreviousTop = Top;
  Top = class Top extends PreviousTop {
    constructor(index, data) {
      super(index, data);
      this.dgLow = this.dgLast = this.dgCrit = 0; this.dgMore = 1;                // s since spin ran low, since the last turns began, since the ratchet came loose; how much longer than the least its end takes (no two tops alike, so they never stop as one)
      this.dgRim = this.dgTip = this.dgTipV = this.dgArc = this.dgFrom = this.dgSlide = this.dgVx = this.dgVy = 0;      // s on the edge of the wall, how far it has tipped, where
    }
    update(dt, opponent) {
      if (!(this.dgRim > 0) || this.out || this.burst) return super.update(dt, opponent);
      const ex = this.vx - this.dgVx, ey = this.vy - this.dgVy; super.update(dt, opponent);         // what blows and moves did to it since the last step
      if (this.out || this.burst) return; if (this.timeFrozenBy) { this.dgVx = this.vx; this.dgVy = this.vy; return; } cling(this, dt, ex, ey);
    }
    handleRims() { if (!(this.dgRim > 0)) super.handleRims(); }
  };
  /* spin0: how the tops of `list` were turning when the step began */
  function step(dt, list, spin0) { list.forEach((t, i) => { if (!t.out && !t.burst && !t.timeFrozenBy) { last(t, dt, spin0[i] || 0); rattle(t, dt); } }); }

  window.ArenaDanger = { TUNE, step, breaks, hang };
  document.documentElement.dataset.arenaDanger = 'v12';
})();
