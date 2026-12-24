/* Physics FX v6 — skills and hits you can read from the arena itself.
   The bowl is covered in fine dust that obeys the same idea as the tops: it slides toward the centre,
   hops when the floor is struck and settles with friction. Everything that pushes, pulls, spins or
   stops in the battle moves that dust:
     - a spinning top stirs a small vortex around it (faster spin, wider swirl) and ploughs a wake;
     - hits kick dust up and knock the tops' bodies (squash, recoil on a spring);
     - skills become force fields: shockwaves, pulls, spirals, slashes, a frozen zone, a quake;
     - any sudden push on a top that no hit explains (a dash, a dive, a charge) blows dust behind it;
     - bursts and ring-outs throw real debris that tumbles, bounces and slides back into the bowl;
     - the guarded outer wall flashes and sprays dust where it stops a top.
   Visual only: it reads the battle and never writes to it. Randomness is the browser's own (never the
   battle's seeded one), and event listeners only queue data, so online battles stay in step. */
(() => {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const N = window.ArenaDet?.native || Math;
  const R = () => N.random();
  const rr = (a, b) => a + (b - a) * R();
  const teamOf = t => t?.teamIndex ?? (t?.index ? 1 : 0);
  const live = t => t && !t.out && !t.burst;
  const reduce = matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const hexA = (hex, a) => {
    const h = String(hex || '#ffffff').replace('#', ''); const n = h.length === 3 ? h.split('').map(c => c + c).join('') : h.padEnd(6, 'f');
    return `rgba(${parseInt(n.slice(0, 2), 16) || 255},${parseInt(n.slice(2, 4), 16) || 255},${parseInt(n.slice(4, 6), 16) || 255},${a})`;
  };

  /* ---------- inputs: battle events (queued only, read when drawing) ---------- */
  const inbox = [], skills = [];
  const Q = window.ArenaFXQueue = window.ArenaFXQueue || [];
  const qPush = Q.push;
  Q.push = function (...items) { for (const it of items) { inbox.push(it); if (inbox.length > 240) inbox.shift(); } return qPush.apply(this, items); };
  window.addEventListener('arena-skill-physics', e => { if (e.detail) { skills.push(e.detail); if (skills.length > 24) skills.shift(); } });

  /* ---------- state ---------- */
  const grains = [], chips = [], fields = [], cracks = [], flashes = [], puffs = [];
  const bodies = new WeakMap();           // per top: spring offsets, last velocity and spin
  let lastTime = -1, lastNow = 0, punch = 0, punchHold = 0, frozenTint = 0;
  const GRAINS = reduce ? 90 : 230;

  function seed() {
    grains.length = 0;
    for (let i = 0; i < GRAINS; i++) grains.push(spawnGrain(true));
  }
  function spawnGrain(anywhere) {
    const cx = W / 2, cy = H / 2, a = rr(0, TAU), d = Math.sqrt(R()) * (innerR || 150) * (anywhere ? 1.25 : 1.05);
    return { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, z: 0, vx: 0, vy: 0, vz: 0, s: rr(1.6, 3.3), tone: R(), a: anywhere ? 1 : 0, frozen: 0 };
  }
  function bodyOf(t) {
    let b = bodies.get(t);
    if (!b) { b = { ox: 0, oy: 0, vx: 0, vy: 0, sq: 0, sqv: 0, nx: 1, ny: 0, pvx: t.vx || 0, pvy: t.vy || 0, pw: Math.abs(t.omega || 0), hitAt: -9, sky: t.skyJumpState || 'idle', wasFrozen: false }; bodies.set(t, b); }
    return b;
  }

  /* ---------- force fields ---------- */
  // kind: radial (+ push out / − pull in), swirl, slash (thin band), cone (forward blast), calm, freeze
  function field(f) { f.t = 0; f.dur = f.dur || .35; fields.push(f); if (fields.length > 40) fields.shift(); }
  function shock(x, y, r, power, hop = 0, dur = .3) {
    field({ kind: 'radial', x, y, r, power, hop, dur });
    // a hard knock on the floor throws up a ring of dust that rolls outward and settles
    if (hop >= 100 && !reduce) {
      const n = Math.min(14, 4 + Math.floor(hop / 40));
      for (let i = 0; i < n && puffs.length < 60; i++) {
        const a = i / n * TAU + rr(-.2, .2), v = rr(.5, 1) * Math.min(260, power * .45);
        puffs.push({ x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rr(6, 11) * Math.min(1.6, .7 + hop / 300), life: rr(.6, 1.1), max: 1.1 });
      }
    }
  }
  function debris(x, y, n, colors, speed = 220, up = 260, size = 1) {
    for (let i = 0; i < n && chips.length < 90; i++) {
      const a = rr(0, TAU), v = rr(.35, 1) * speed;
      chips.push({ x, y, z: rr(2, 8), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rr(.4, 1) * up, rot: rr(0, TAU), vr: rr(-14, 14),
        s: rr(1.5, 3.4) * size, col: colors[i % colors.length], life: rr(1.0, 2.0), sides: R() < .5 ? 3 : 4, bounce: 0 });
    }
  }
  function crack(x, y, r, col) {
    const arms = [];
    const n = 5 + Math.floor(R() * 4);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + rr(-.3, .3), pts = [[0, 0]]; let px = 0, py = 0;
      const len = r * rr(.5, 1), steps = 4;
      for (let k = 1; k <= steps; k++) { const d = len * k / steps; px = Math.cos(a) * d + rr(-4, 4); py = Math.sin(a) * d + rr(-4, 4); pts.push([px, py]); }
      arms.push(pts);
    }
    cracks.push({ x, y, arms, col: col || '#ffd9a0', life: 2.1, max: 2.1 });
    if (cracks.length > 8) cracks.shift();
  }

  /* ---------- reading the battle ---------- */
  function readEvents() {
    let n = 0;
    while (inbox.length && n++ < 60) {
      const e = inbox.shift(); if (!e) continue;
      const a = e.a, b = e.b;
      if (e.type === 'hit') {
        const p = clamp((e.impact || 0) / 320, 0, 1.6), r = 34 + (e.impact || 0) * .14;
        shock(e.x, e.y, r, 160 + (e.impact || 0) * 1.5, (e.tier || 1) >= 2 ? 90 + (e.impact || 0) * .5 : 20);
        for (const [t, s] of [[a, -1], [b, 1]]) {
          if (!t) continue; const bd = bodyOf(t), k = p * (t.r || 16) * .9;
          bd.vx += (e.ux || 0) * s * k * 9; bd.vy += (e.uy || 0) * s * k * 9;
          bd.sqv += p * 2.6; bd.nx = e.ux || 1; bd.ny = e.uy || 0; bd.hitAt = time;
        }
        if ((e.tier || 1) >= 3) {
          debris(e.x, e.y, 3 + Math.floor(R() * 3), [a?.c?.metal || '#dfe7f1', b?.c?.metal || '#dfe7f1', '#fff3c4'], 160 + (e.impact || 0) * .3, 200);
          kick(.018 + p * .012);
        }
      } else if (e.type === 'repel') {
        shock(e.x, e.y, 46, 220, 30);
      } else if (e.type === 'grind') {
        for (const s of [-1, 1]) field({ kind: 'jet', x: e.x, y: e.y, ux: (e.tx || 0) * s, uy: (e.ty || 0) * s, r: 44, power: 260 + (e.power || 0) * .4, dur: .16 });
      } else if (e.type === 'steal' && a && b) {
        field({ kind: 'stream', x: a.x, y: a.y, tx: b.x, ty: b.y, r: 70, power: 260 + Math.min(300, (e.amount || 0) * 40), dur: .45, from: a, to: b });
      } else if (e.type === 'lunge' && a) {
        field({ kind: 'cone', x: a.x, y: a.y, ux: -(e.ux || 0), uy: -(e.uy || 0), r: 70, power: 300, dur: .2 });
        const bd = bodyOf(a); bd.sqv -= 1.4; bd.nx = e.ux || 1; bd.ny = e.uy || 0;
      } else if (e.type === 'burst' && a) {
        shock(a.x, a.y, 150, 620, 320, .45);
        debris(a.x, a.y, 16, [a.c?.primary || '#7df', a.c?.secondary || '#fff', a.c?.metal || '#dfe7f1', a.c?.accent || '#fff'], 300, 340, 1.25);
        crack(a.x, a.y, 70, a.c?.accent);
        kick(.045);
      } else if (e.type === 'out' && a) {
        const cx = W / 2, cy = H / 2, d = Math.hypot(a.x - cx, a.y - cy) || 1;
        shock(a.x, a.y, 90, 420, 200, .35);
        debris(a.x, a.y, 7, [a.c?.metal || '#dfe7f1', a.c?.primary || '#7df'], 180, 240);
        flashes.push({ ang: Math.atan2(a.y - cy, a.x - cx), life: .9, max: .9, col: a.c?.primary || '#ffd38b', big: 1 });
        kick(.03);
        void d;
      } else if (e.type === 'rimSave' && a) {
        const cx = W / 2, cy = H / 2, ang = Math.atan2(a.y - cy, a.x - cx);
        flashes.push({ ang, life: .7, max: .7, col: '#9fe7ff', big: 0, power: e.power || .4 });
        shock(a.x, a.y, 60, 300 + (e.power || 0) * 200, 120, .22);
        const bd = bodyOf(a); bd.sqv += 1.6 + (e.power || 0); bd.nx = Math.cos(ang); bd.ny = Math.sin(ang);
        kick(.012 + (e.power || 0) * .01);
      }
    }
  }
  function kick(z) { if (reduce) return; punch = Math.max(punch, z); punchHold = .05; }

  // skills: how each one pushes the world
  function readSkills() {
    while (skills.length) {
      const d = skills.shift(); if (!d) continue;
      const x = +d.x || W / 2, y = +d.y || H / 2, ang = +d.angle || 0, ux = Math.cos(ang), uy = Math.sin(ang), st = clamp(+d.strength || 1, .4, 2);
      const owner = tops.find(t => t.c?.name === d.owner) || null, col = owner?.c?.primary || '#9fe7ff';
      switch (d.kind) {
        case 'rage':
          shock(x, y, 150 * st, 520 * st, 260, .4); crack(x, y, 80, '#ff8a6b');
          debris(x, y, 6, ['#ff5d5d', '#ffb38a', owner?.c?.metal || '#ddd'], 220, 260); kick(.035); break;
        case 'breaker':
          field({ kind: 'cone', x, y, ux, uy, r: 170, power: 560 * st, dur: .32 }); debris(x + ux * 14, y + uy * 14, 4, ['#fff3c4', col], 200, 160); kick(.025); break;
        case 'sky':
          if (d.state === 'climb' || d.state === 'direct') shock(x, y, 110, 420, 60, .45);       // downdraft as it lifts off
          else shock(x, y, 80, 240, 40, .3);
          break;
        case 'phase':
          field({ kind: 'swirl', x, y, r: 95, power: 220, dur: 1.1, spin: Math.sign(d.omega || 1) }); break;
        case 'charm':
          field({ kind: 'radial', x, y, r: 230, power: -260, hop: 0, dur: 1.1 }); field({ kind: 'swirl', x, y, r: 160, power: 120, dur: 1.1, spin: Math.sign(d.omega || 1) }); break;
        case 'morph':
          shock(x, y, 100, 380, 120, .3); debris(x, y, 6, [col, owner?.c?.secondary || '#fff', '#e8f4ff'], 200, 200, .9); break;
        case 'taiji':
          if (d.state === 'yang') { field({ kind: 'swirl', x, y, r: 180, power: 340, dur: .8, spin: Math.sign(d.omega || 1) }); shock(x, y, 180, 460, 90, .5); kick(.02); }
          else { field({ kind: 'radial', x, y, r: 170, power: -300, hop: 0, dur: 1.3 }); field({ kind: 'swirl', x, y, r: 170, power: 300, dur: 1.3, spin: Math.sign(d.omega || 1) }); }
          break;
        case 'sword':
          for (const k of [-1, 0, 1]) field({ kind: 'slash', x, y, ux: Math.cos(ang + k * .9), uy: Math.sin(ang + k * .9), r: 190, w: 16, power: 520, dur: .26 + Math.abs(k) * .06 });
          kick(.02); break;
        case 'chrono':
          shock(x, y, 120, 260, 60, .3); break;
        case 'colossus':
          if (/quake|wave/i.test(d.state || '') || d.phase === 'release') {
            for (const g of grains) { const dd = Math.hypot(g.x - x, g.y - y); g.vz += 260 * clamp(1.2 - dd / (outerR * 1.4), .3, 1); }
            shock(x, y, outerR * 1.1, 380, 120, .6); crack(x, y, 110, '#ffd9a0'); kick(.05);
          } else field({ kind: 'swirl', x, y, r: outerR * .9, power: 180, dur: 1, spin: 1 });
          break;
        case 'wooden':
          field({ kind: 'calm', x, y, r: 170, power: 4, dur: 1.4 }); shock(x, y, 170, 140, 40, .6); break;
        case 'twin':
          shock(x, y, 120, 400, 140, .35); debris(x, y, 6, [col, owner?.c?.accent || '#fff'], 220, 220); kick(.02); break;
        default:
          shock(x, y, 100, 300, 80, .3);
      }
    }
  }

  // what each top does to the dust every frame, and pushes that no hit explains
  function readTops(dt) {
    let freeze = 0;
    for (const t of tops) {
      if (!t) continue;
      const bd = bodyOf(t);
      if (!live(t)) continue;
      const vx = t.vx || 0, vy = t.vy || 0, w = Math.abs(t.omega || 0);
      // sudden push with no contact: dash, dive, charge, pull
      if (dt > 0) {
        const ax = (vx - bd.pvx) / dt, ay = (vy - bd.pvy) / dt, a = Math.hypot(ax, ay);
        if (a > 1500 && time - bd.hitAt > .05 && !t.timeFrozenBy) {
          const k = clamp(a / 5000, .2, 1);
          field({ kind: 'cone', x: t.x, y: t.y, ux: -ax / a, uy: -ay / a, r: 56 + k * 40, power: 220 + 360 * k, dur: .12 });
          bd.sqv -= k * 1.2; bd.nx = ax / a; bd.ny = ay / a;
        }
        const dw = (w - bd.pw) / dt;
        if (dw > 22 && time - bd.hitAt > .05) field({ kind: 'radial', x: t.x, y: t.y, r: 90, power: -Math.min(320, dw * 6), hop: 0, dur: .1 });   // spin surge draws dust in
      }
      bd.pvx = vx; bd.pvy = vy; bd.pw = w;
      // sky pouncer: lift-off and landing
      const sky = t.skyJumpState || 'idle';
      if (bd.sky !== sky) {
        if ((bd.sky === 'air' || bd.sky === 'direct') && sky === 'idle') {
          shock(t.x, t.y, 150, 560, 300, .4); crack(t.x, t.y, 75, t.c?.accent); debris(t.x, t.y, 6, [t.c?.metal || '#ddd', t.c?.primary || '#7df'], 220, 260); kick(.04);
        }
        bd.sky = sky;
      }
      if (t.timeFrozenBy) freeze = Math.max(freeze, 1);
      if (t.chronoState === 'stop') freeze = Math.max(freeze, .6);
      if (t.colossusVortexActive) field({ kind: 'swirl', x: t.x, y: t.y, r: outerR * .8, power: 60, dur: dt * 1.5, spin: 1 });
      if (t.charmedBy && live(t.charmedBy)) field({ kind: 'stream', x: t.x, y: t.y, tx: t.charmedBy.x, ty: t.charmedBy.y, r: 40, power: 90, dur: dt * 1.5 });
    }
    frozenTint += ((freeze ? 1 : 0) - frozenTint) * clamp(dt * 6, 0, 1);
    return freeze;
  }

  /* ---------- integration ---------- */
  function applyFields(g, dt) {
    for (const f of fields) {
      const k = 1 - f.t / f.dur; if (k <= 0) continue;
      const dx = g.x - f.x, dy = g.y - f.y, d = Math.hypot(dx, dy) || 1;
      if (f.kind === 'radial') {
        if (d > f.r) continue;
        const fall = 1 - d / f.r, push = f.power * fall * k;
        g.vx += dx / d * push * dt * 6; g.vy += dy / d * push * dt * 6;
        if (f.hop && f.t < dt * 1.5) g.vz += f.hop * fall * rr(.6, 1.1);
      } else if (f.kind === 'swirl') {
        if (d > f.r) continue;
        const fall = 1 - d / f.r, s = f.spin || 1;
        g.vx += -dy / d * s * f.power * fall * k * dt * 4; g.vy += dx / d * s * f.power * fall * k * dt * 4;
        g.vx -= dx / d * f.power * .25 * fall * k * dt; g.vy -= dy / d * f.power * .25 * fall * k * dt;
      } else if (f.kind === 'cone' || f.kind === 'jet') {
        if (d > f.r) continue;
        const along = (dx * f.ux + dy * f.uy) / d; if (along < .35) continue;
        const fall = (1 - d / f.r) * along, push = f.power * fall * k;
        g.vx += f.ux * push * dt * 7; g.vy += f.uy * push * dt * 7; if (f.kind === 'cone') g.vz += push * dt * .8;
      } else if (f.kind === 'slash') {
        const along = dx * f.ux + dy * f.uy, side = -dx * f.uy + dy * f.ux;
        if (along < -8 || along > f.r || Math.abs(side) > f.w) continue;
        const s = Math.sign(side) || 1, push = f.power * k * (1 - Math.abs(side) / f.w);
        g.vx += -f.uy * s * push * dt * 8; g.vy += f.ux * s * push * dt * 8; g.vz += push * dt * .6;
      } else if (f.kind === 'stream') {
        const lx = f.tx - f.x, ly = f.ty - f.y, ll = Math.hypot(lx, ly) || 1, ux = lx / ll, uy = ly / ll;
        const along = dx * ux + dy * uy, side = -dx * uy + dy * ux;
        if (along < -f.r * .5 || along > ll || Math.abs(side) > f.r) continue;
        const push = f.power * k * (1 - Math.abs(side) / f.r);
        g.vx += (ux * push - (-uy) * side * 2) * dt * 3; g.vy += (uy * push - ux * side * 2) * dt * 3;
      } else if (f.kind === 'calm') {
        if (d > f.r) continue;
        const damp = Math.exp(-f.power * (1 - d / f.r) * dt); g.vx *= damp; g.vy *= damp; g.vz *= damp;
      }
    }
  }
  function stepGrains(dt, freeze) {
    const cx = W / 2, cy = H / 2;
    const frozeAt = tops.filter(t => live(t) && (t.timeFrozenBy || t.chronoState === 'stop'));
    for (let i = 0; i < grains.length; i++) {
      const g = grains[i];
      g.a = Math.min(1, g.a + dt * 1.5);
      // time stop: dust near a frozen top (or a whole stopped field) hangs in place
      let hold = false;
      if (freeze) for (const t of frozeAt) if (Math.hypot(g.x - t.x, g.y - t.y) < (t.chronoState === 'stop' ? outerR * .9 : 150)) { hold = true; break; }
      g.frozen += ((hold ? 1 : 0) - g.frozen) * clamp(dt * 8, 0, 1);
      if (hold) continue;
      const dx = g.x - cx, dy = g.y - cy, d = Math.hypot(dx, dy) || 1, q = clamp(d / (innerR || 150), 0, 2);
      // the bowl pulls toward the centre; the floor drags
      const slope = q <= 1 ? .06 * q + .46 * q * q * q : .42 + .62 * (q - 1) * (q - 1);
      if (g.z <= 0) { g.vx -= dx / d * 120 * slope * dt; g.vy -= dy / d * 120 * slope * dt; const fr = Math.exp(-3.4 * dt); g.vx *= fr; g.vy *= fr; }
      else { g.vz -= 900 * dt; const air = Math.exp(-.8 * dt); g.vx *= air; g.vy *= air; }
      // tops: ploughed aside and swirled by the spin
      for (const t of tops) {
        if (!live(t) || t.phaseInvisible || (t.skyJumpState && t.skyJumpState !== 'idle')) continue;
        const ex = g.x - t.x, ey = g.y - t.y, e = Math.hypot(ex, ey) || 1, reach = (t.r || 16) * 2.7;
        if (e > reach || g.z > 14) continue;
        const fall = 1 - e / reach, sp = Math.hypot(t.vx || 0, t.vy || 0), w = Math.abs(t.omega || 0), s = Math.sign(t.omega || 1);
        g.vx += (ex / e * (60 + sp * .9) * fall + -ey / e * s * w * 5.2 * fall) * dt * 4;
        g.vy += (ey / e * (60 + sp * .9) * fall + ex / e * s * w * 5.2 * fall) * dt * 4;
        if (fall > .55 && sp > 180) g.vz += sp * .25 * fall * dt * 4;
      }
      applyFields(g, dt);
      const v = Math.hypot(g.vx, g.vy); if (v > 520) { g.vx *= 520 / v; g.vy *= 520 / v; }
      g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt;
      if (g.z < 0) { g.z = 0; g.vz = g.vz < -60 ? -g.vz * .32 : 0; }
      if (Math.hypot(g.x - cx, g.y - cy) > outerR * 1.02) grains[i] = spawnGrain(false);
    }
  }
  function stepChips(dt) {
    const cx = W / 2, cy = H / 2;
    for (let i = chips.length - 1; i >= 0; i--) {
      const c = chips[i];
      c.life -= dt; if (c.life <= 0) { chips.splice(i, 1); continue; }
      c.vz -= 980 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.rot += c.vr * dt;
      if (c.z <= 0) {
        c.z = 0;
        if (c.vz < -70 && c.bounce < 3) { c.vz = -c.vz * .38; c.vr *= .6; c.bounce++; shock(c.x, c.y, 18, 120, 30, .08); }
        else c.vz = 0;
        const fr = Math.exp(-2.6 * dt); c.vx *= fr; c.vy *= fr; c.vr *= Math.exp(-3 * dt);
        const dx = c.x - cx, dy = c.y - cy, d = Math.hypot(dx, dy) || 1; c.vx -= dx / d * 70 * dt; c.vy -= dy / d * 70 * dt;   // slides back into the bowl
      }
      const d = Math.hypot(c.x - cx, c.y - cy); if (d > outerR * 1.12 && c.z < 4) c.life = Math.min(c.life, .25);
    }
  }
  function stepBodies(dt) {
    for (const t of tops) {
      const b = bodies.get(t); if (!b) continue;
      // spring-damper: knocked bodies wobble back into shape
      const k = 260, c = 15;
      b.vx += (-k * b.ox - c * b.vx) * dt; b.vy += (-k * b.oy - c * b.vy) * dt; b.ox += b.vx * dt; b.oy += b.vy * dt;
      b.sqv += (-320 * b.sq - 18 * b.sqv) * dt; b.sq += b.sqv * dt;
      const lim = (t.r || 16) * .45; b.ox = clamp(b.ox, -lim, lim); b.oy = clamp(b.oy, -lim, lim); b.sq = clamp(b.sq, -.22, .22);
    }
  }
  function step(dt) {
    if (time < lastTime - .05 || (!grains.length && W > 0)) { seed(); chips.length = fields.length = cracks.length = flashes.length = puffs.length = 0; inbox.length = 0; }
    lastTime = time;
    readEvents(); readSkills();
    const freeze = readTops(dt);
    for (let i = fields.length - 1; i >= 0; i--) { fields[i].t += dt; if (fields[i].t >= fields[i].dur) fields.splice(i, 1); }
    stepGrains(dt, freeze); stepChips(dt); stepBodies(dt);
    for (let i = cracks.length - 1; i >= 0; i--) if ((cracks[i].life -= dt) <= 0) cracks.splice(i, 1);
    for (let i = flashes.length - 1; i >= 0; i--) if ((flashes[i].life -= dt) <= 0) flashes.splice(i, 1);
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]; p.life -= dt; if (p.life <= 0) { puffs.splice(i, 1); continue; }
      const fr = Math.exp(-4.2 * dt); p.vx *= fr; p.vy *= fr; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 22;
    }
    if (punchHold > 0) punchHold -= dt; else punch *= Math.exp(-11 * dt);
  }

  /* ---------- drawing ---------- */
  function drawFloor() {
    if (!grains.length) return;
    ctx.save();
    // cracks in the floor
    for (const k of cracks) {
      const p = k.life / k.max;
      ctx.strokeStyle = hexA(k.col, .42 * p * p); ctx.lineWidth = 1.4; ctx.lineCap = 'round';
      ctx.shadowColor = hexA(k.col, .6 * p); ctx.shadowBlur = 8 * p;
      for (const arm of k.arms) { ctx.beginPath(); arm.forEach(([x, y], i) => i ? ctx.lineTo(k.x + x, k.y + y) : ctx.moveTo(k.x + x, k.y + y)); ctx.stroke(); }
    }
    ctx.shadowBlur = 0;
    // dust clouds rolling over the floor
    for (const p of puffs) {
      const k = clamp(p.life / p.max, 0, 1), g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(214,224,240,${.2 * k})`); g.addColorStop(1, 'rgba(214,224,240,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
    }
    // grains on the floor, and the shadows of those in the air
    for (const g of grains) {
      if (g.z > .5) {
        const sh = clamp(1 - g.z / 60, .15, 1);
        ctx.fillStyle = `rgba(0,0,0,${.28 * sh * g.a})`; ctx.beginPath(); ctx.ellipse(g.x + g.z * .2, g.y + g.z * .35, g.s * 1.1, g.s * .6, 0, 0, TAU); ctx.fill();
        continue;
      }
      const ice = g.frozen, sp = Math.hypot(g.vx, g.vy), base = .2 + g.tone * .16 + Math.min(.22, sp / 1100);
      const col = ice > .05 ? `rgba(${170 - 60 * ice},215,255,${(base + .25 * ice) * g.a})` : `rgba(${200 + g.tone * 30},${210 + g.tone * 20},228,${base * g.a})`;
      const gs = g.s / Math.sqrt(window.ArenaCamera?.z || 1);                      // dust stays fine when the camera is close
      if (sp > 45 && ice < .5) {                       // moving dust streaks along its path
        const k = Math.min(.05, 9 / sp);
        ctx.strokeStyle = col; ctx.lineWidth = gs * .75; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(g.x - g.vx * k, g.y - g.vy * k); ctx.lineTo(g.x, g.y); ctx.stroke();
      } else { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(g.x, g.y, gs * .5, 0, TAU); ctx.fill(); }
    }
    // chip shadows
    for (const c of chips) { const sh = clamp(1 - c.z / 80, .1, 1); ctx.fillStyle = `rgba(0,0,0,${.32 * sh * Math.min(1, c.life * 2)})`; ctx.beginPath(); ctx.ellipse(c.x + c.z * .25, c.y + c.z * .4, c.s, c.s * .55, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  function drawAir() {
    ctx.save();
    const cx = W / 2, cy = H / 2;
    // dust in the air (above the tops)
    for (const g of grains) {
      if (g.z <= .5) continue;
      const lift = clamp(g.z / 40, 0, 1), ice = g.frozen;
      ctx.fillStyle = ice > .05 ? `rgba(180,230,255,${(.55 + .3 * lift) * g.a})` : `rgba(236,241,250,${(.45 + .4 * lift) * g.a})`;
      const s = g.s / Math.sqrt(window.ArenaCamera?.z || 1) * (1 + lift * .5); ctx.beginPath(); ctx.arc(g.x, g.y - g.z * .45, s * .5, 0, TAU); ctx.fill();
    }
    // debris: tumbling chips lit as they turn
    for (const c of chips) {
      const fade = Math.min(1, c.life * 1.6), shade = .55 + .45 * Math.abs(Math.cos(c.rot * 1.3));
      ctx.save(); ctx.globalAlpha = fade; ctx.translate(c.x, c.y - c.z * .45); ctx.rotate(c.rot);
      ctx.scale(1, .55 + .45 * Math.abs(Math.sin(c.rot * .7 + 1)));
      ctx.fillStyle = c.col; ctx.beginPath();
      for (let i = 0; i < c.sides; i++) { const a = i / c.sides * TAU, r = c.s * (i % 2 ? .7 : 1); i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(4,8,18,${.62 - .5 * shade})`; ctx.fill();                                              // a flake of metal: dark, with one lit facet
      ctx.beginPath(); ctx.moveTo(c.s, 0); ctx.lineTo(0, c.s * .75); ctx.lineTo(-c.s * .2, 0); ctx.closePath(); ctx.fillStyle = `rgba(255,255,255,${.85 * shade - .25})`; ctx.fill();
      ctx.restore();
    }
    // the outer wall lights up where it stops (or loses) a top
    for (const f of flashes) {
      const p = f.life / f.max, span = f.big ? .6 : .4 + (f.power || 0) * .14;
      ctx.strokeStyle = hexA(f.col, .25 * p); ctx.lineWidth = 22 * p; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy, outerR * .985, f.ang - span, f.ang + span); ctx.stroke();
      ctx.strokeStyle = hexA(f.col, .9 * p); ctx.lineWidth = (f.big ? 9 : 6) * (.6 + .4 * p); ctx.lineCap = 'round';
      ctx.shadowColor = hexA(f.col, p); ctx.shadowBlur = 16 * p;
      ctx.beginPath(); ctx.arc(cx, cy, outerR * .99, f.ang - span * (1.2 - p * .4), f.ang + span * (1.2 - p * .4)); ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = hexA('#ffffff', .6 * p);
      ctx.beginPath(); ctx.arc(cx, cy, outerR * .99, f.ang - span * .45, f.ang + span * .45); ctx.stroke();
    }
    ctx.shadowBlur = 0;
    // a stopped-time field tints the bowl
    if (frozenTint > .02) {
      const g = ctx.createRadialGradient(cx, cy, outerR * .2, cx, cy, outerR);
      g.addColorStop(0, `rgba(120,190,255,${.05 * frozenTint})`); g.addColorStop(1, `rgba(120,190,255,${.16 * frozenTint})`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, outerR, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- hooks ---------- */
  const prevArena = drawArenaBase;
  drawArenaBase = function () { prevArena(); try { if (tops.length) drawFloor(); } catch (e) { console.error(e); } };
  const prevDraw = drawScene;
  drawScene = function () {
    const now = (window.ArenaTime ? window.ArenaTime.now() : performance.now()), dt = clamp((now - (lastNow || now)) / 1000, 0, .05); lastNow = now;
    try { if (tops.length && !(paused && running)) step(dt); } catch (e) { console.error(e); }
    // camera punch: the whole picture briefly pushes in on big moments (a transform, no extra copy)
    const z = !reduce && tops.length && !window.ArenaCamera ? punch : 0;      // the director's camera takes over when present
    ctx.save();
    if (z > .003) { ctx.translate(W / 2, H / 2); ctx.scale(1 + z, 1 + z); ctx.translate(-W / 2, -H / 2); }
    try {
      prevDraw();
      try { if (tops.length) drawAir(); } catch (e) { console.error(e); }
    } finally { ctx.restore(); }
  };
  // bodies: squash along the last hit and wobble back (drawing only)
  const PrevTop = Top;
  Top = class Top extends PrevTop {
    draw() {
      const b = bodies.get(this);
      if (!b || (Math.abs(b.ox) + Math.abs(b.oy) < .05 && Math.abs(b.sq) < .004) || this.out) return super.draw();
      const a = Math.atan2(b.ny, b.nx);
      ctx.save();
      ctx.translate(this.x + b.ox, this.y + b.oy); ctx.rotate(a); ctx.scale(1 - b.sq, 1 + b.sq * .6); ctx.rotate(-a); ctx.translate(-this.x, -this.y);
      try { super.draw(); } finally { ctx.restore(); }
    }
  };
  window.addEventListener('click', e => { if (e.target?.closest?.('#start,#reset,#localBtn')) { chips.length = fields.length = cracks.length = flashes.length = puffs.length = 0; inbox.length = 0; skills.length = 0; grains.length = 0; } }, true);

  window.ArenaPhysicsFx = { grains, chips, fields, flashes, puffs, cracks, get punch() { return punch; }, shock, debris };
  document.documentElement.dataset.physicsFx = 'v6';
})();
