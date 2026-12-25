/* Battle FX V5 — what contact and finishes look like.
   Reads the plain-data events that interaction-v2 records during physics (ArenaFXQueue) and draws:
   - hits: a contact flash, sparks thrown along the blades' tangent, a shock ring and speed lines on
     heavy hits, metal chips on the hardest ones, and a short call-out (重擊！);
   - same-spin repels (彈開), opposite-spin spin stealing (a stream from the faster top to the slower,
     搶轉), grinding (a fountain of sparks while pressed together), lunges (a dash streak);
   - finishes: a burst throws the top apart in pieces, a ring-out flies off over the wall growing as it
     leaves the bowl, a top that runs out of spin topples with a puff of dust.
   Everything runs on the screen's own clock and its own random numbers. */
(() => {
  const TAU = Math.PI * 2;
  const hx = (h, a = 1) => { const s = String(h || '#fff').replace('#', ''); const n = parseInt(s.length === 3 ? s.split('').map(x => x + x).join('') : s.slice(0, 6), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${clamp(a, 0, 1)})`; };
  let seed = 9871;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const queue = window.ArenaFXQueue = window.ArenaFXQueue || [];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sparks = [], rings = [], lines = [], chips = [], texts = [], streams = [], pieces = [], dashes = [], locks = [];
  const CAP = reduce ? 80 : 240;
  const lastCall = new Map();
  const throttle = (key, gap) => { const t = performance.now(); if ((lastCall.get(key) || 0) + gap > t) return false; lastCall.set(key, t); return true; };

  function spark(x, y, dx, dy, speed, color, life = .35, width = 1.4) {
    if (sparks.length > CAP) sparks.shift();
    sparks.push({ x, y, vx: dx * speed, vy: dy * speed, life, max: life, color, width });
  }
  function fan(x, y, ax, ay, spread, n, speedMin, speedMax, colors, life, width) {
    const base = Math.atan2(ay, ax);
    for (let i = 0; i < n; i++) {
      const a = base + (rand() - .5) * spread, sp = speedMin + rand() * (speedMax - speedMin);
      spark(x, y, Math.cos(a), Math.sin(a), sp, colors[i % colors.length], life * (.6 + rand() * .6), width);
    }
  }
  function call(text, x, y, color, size = 1) { if (texts.length > 6) texts.shift(); texts.push({ text, x, y, color, size, life: .9, max: .9 }); }

  function consume() {
    while (queue.length) {
      const e = queue.shift(), a = e.a, b = e.b;
      if (window.ArenaStageFx && window.ArenaStageFx.event(e, call, throttle)) { if (e.type === 'burst' || e.type === 'out') done.add(a); continue; }   // the 3D stage shows it
      if (e.type === 'trait' || (e.type[0] === 'm' && e.type[1] === 'v')) { window.ArenaMovesFx?.simple?.(e, call, throttle); continue; }                                // without it a move still says its name
      if (e.type === 'hit') {
        const tx = -e.uy, ty = e.ux, rel = e.rel || [0, 0], along = rel[0] * tx + rel[1] * ty, side = along >= 0 ? 1 : -1;
        const n = e.tier === 3 ? 26 : e.tier === 2 ? 16 : 8, speed = 90 + e.impact * .9;
        const ca = a?.c?.primary || '#fff', cb = b?.c?.primary || '#fff';
        fan(e.x, e.y, tx * side, ty * side, 1.1, n, speed * .5, speed * 1.3, ['#fff8dc', '#ffd27a', ca, cb], .38, 1.6);
        fan(e.x, e.y, -tx * side, -ty * side, .9, Math.round(n * .5), speed * .3, speed * .8, ['#fff8dc', '#ff9b4a'], .3, 1.2);
        const rr = (a?.r || 16);
        if (e.tier >= 2) rings.push({ x: e.x, y: e.y, r: rr * .3, max: rr * (.9 + e.tier * .55), life: .26 + e.tier * .06, t: 0, color: e.tier === 3 ? '#ffffff' : '#ffe2a8', w: .8 + e.tier * .7 });
        if (e.tier >= 2) lines.push({ x: e.x, y: e.y, life: .14 + e.tier * .04, max: .14 + e.tier * .04, n: e.tier === 3 ? 12 : 8, r0: rr * .7, r1: rr * (1.5 + e.tier * .55), seed: rand() * TAU });
        if (e.tier === 3) {
          for (let i = 0; i < (reduce ? 3 : 8); i++) {
            const src = rand() < .5 ? a : b, ang = rand() * TAU, sp = 60 + rand() * 160;
            chips.push({ x: e.x, y: e.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, rot: rand() * TAU, vr: (rand() - .5) * 18, s: 1.5 + rand() * 2.5, life: .7, max: .7, color: src?.c?.metal || '#cfd9e3' });
          }
          if (throttle('heavy', 1200)) call('重擊！', e.x, e.y - (a?.r || 16) * 2.4, '#ffe08a', 1.05);
        }
      } else if (e.type === 'repel') {
        const tx = -e.uy, ty = e.ux;
        fan(e.x, e.y, tx, ty, .7, 7, 80, 190, ['#e9f6ff', '#9fd8ff'], .3, 1.3);
        fan(e.x, e.y, -tx, -ty, .7, 7, 80, 190, ['#e9f6ff', '#9fd8ff'], .3, 1.3);
        if (e.power > 18 && throttle('repel', 1400)) call('彈開', e.x, e.y - 14, '#bfe9ff', .9);
      } else if (e.type === 'steal' && a && b) {
        if (streams.length < 40) for (let i = 0; i < Math.min(4, 1 + Math.round(e.amount * 2)); i++) streams.push({ from: a, to: b, q: rand() * .2, speed: 1.6 + rand() * .8, off: (rand() - .5) * 2, color: a.c?.primary || '#9df', life: 1 });
        if (e.amount > .6 && throttle('steal' + (b.index || 0), 1600)) call('搶轉', b.x, b.y - b.r * 2, b.c?.accent || '#fff', .85);
      } else if (e.type === 'grind') {
        fan(e.x, e.y, e.tx, e.ty, .5, 4, 70, 170, ['#fff3c4', '#ffb347', '#ff7a2b'], .28, 1.2);
        fan(e.x, e.y, -e.tx, -e.ty, .5, 3, 60, 140, ['#fff3c4', '#ffb347'], .24, 1.1);
        if (throttle('grind', 2600)) call('摩擦', e.x, e.y - 14, '#ffcf88', .8);
      } else if (e.type === 'burst' && a) { if (!done.has(a)) { done.add(a); burstApart(a); }
      } else if (e.type === 'out' && a) { if (!done.has(a)) { done.add(a); ringOut(a); }
      } else if (e.type === 'lunge' && a) {
        dashes.push({ t: a, x: e.x, y: e.y, ux: e.ux, uy: e.uy, life: .35, max: .35, color: a.c?.accent || '#fff', r: a.r });
      } else if (e.type === 'duel' && a && b) {                        // both lock on and charge
        locks.length = 0; locks.push({ a, b, age: 0, out: 0 });
        const off = (44 + 40 * Math.abs(e.uy || 0)) * (e.ux > 0 ? 1 : -1);                             // beside the line, so it never covers the impact
        if (throttle('duel', 1500)) call('對衝！', e.x + (e.uy || 0) * off, e.y - (e.ux || 0) * off, '#a9ecff', 1.05);
      }
    }
  }

  /* finishes: watch every top for the moment it bursts, flies out or stops */
  const seen = new WeakMap(), done = new WeakSet();
  function watch() {
    for (const t of tops) {
      let s = seen.get(t);
      if (!s) { s = { burst: !!t.burst, out: !!t.out, stop: (t.energy || 0) <= 0 }; seen.set(t, s); continue; }
      if (t.burst && !s.burst && !done.has(t)) { done.add(t); window.ArenaStageFx?.event({ type: 'burst', a: t }, call, throttle) || burstApart(t); }
      if (t.out && !s.out && !done.has(t)) { done.add(t); window.ArenaStageFx?.event({ type: 'out', a: t }, call, throttle) || ringOut(t); }
      const stop = (t.energy || 0) <= 0;
      if (stop && !s.stop && !t.burst && !t.out) { fan(t.x, t.y + t.r * .3, 1, 0, TAU, 14, 20, 70, ['rgba(220,210,190,.9)', 'rgba(160,150,140,.9)'], .7, 2.2); call('停轉', t.x, t.y - t.r * 2, '#d9e3f0', .8); }
      s.burst = !!t.burst; s.out = !!t.out; s.stop = stop;
    }
  }
  function snapshotOf(t) { try { return window.ArenaModels?.spriteOf ? window.ArenaModels.spriteOf(t, 2) : null; } catch (_) { return null; } }
  function burstApart(t) {
    const sp = snapshotOf(t); if (!sp) return;
    const n = 3, base = (window.ArenaDanger?.seam?.(t) ?? rand() * TAU) - Math.PI / n, v = [t.vx || 0, t.vy || 0];
    for (let i = 0; i < n; i++) {
      const a = base + i * TAU / n + TAU / n / 2, speed = 120 + rand() * 90;
      pieces.push({ sp, x: t.x, y: t.y, vx: v[0] * .3 + Math.cos(a) * speed, vy: v[1] * .3 + Math.sin(a) * speed, rot: t.angle || 0, vr: (rand() - .5) * 26, a0: base + i * TAU / n, a1: base + (i + 1) * TAU / n, r: t.r, life: 1.4, max: 1.4, part: 'blade', mirror: t.c.spin === 'L' });
    }
    pieces.push({ sp, x: t.x, y: t.y, vx: v[0] * .2, vy: v[1] * .2 - 40, rot: 0, vr: 14, r: t.r, life: 1.2, max: 1.2, part: 'core', color: t.c.primary });
    for (let i = 0; i < 14; i++) { const a = rand() * TAU; chips.push({ x: t.x, y: t.y, vx: Math.cos(a) * (80 + rand() * 200), vy: Math.sin(a) * (80 + rand() * 200), rot: rand() * TAU, vr: (rand() - .5) * 20, s: 1.5 + rand() * 3, life: .9, max: .9, color: rand() < .5 ? (t.c.metal || '#dde') : t.c.primary }); }
    rings.push({ x: t.x, y: t.y, r: t.r, max: t.r * 5, life: .6, t: 0, color: t.c.primary || '#fff', w: 5 });
    call('爆裂！', t.x, t.y - t.r * 2.2, '#ff8a7a', 1.3);
  }
  function ringOut(t) {
    const sp = snapshotOf(t); if (!sp) return;
    const sx = t.vx || 0, sy = t.vy || 0, m = Math.hypot(sx, sy) || 1, cx = W / 2, cy = H / 2;
    const ox = (t.x - cx) / (Math.hypot(t.x - cx, t.y - cy) || 1), oy = (t.y - cy) / (Math.hypot(t.x - cx, t.y - cy) || 1);
    const speed = Math.max(220, m);
    pieces.push({ sp, x: t.x, y: t.y, vx: (sx / m * .5 + ox * .5) * speed, vy: (sy / m * .5 + oy * .5) * speed, rot: t.angle || 0, vr: (t.omega || 30) * .6, r: t.r, life: 1.1, max: 1.1, part: 'whole', grow: 1, mirror: t.c.spin === 'L' });
    fan(t.x, t.y, ox, oy, 1.4, 18, 120, 320, ['#ffffff', '#ffe08a', t.c.primary || '#fff'], .45, 2);
    call('出界！', t.x - ox * 30, t.y - oy * 30, '#ffd36e', 1.2);
  }

  /* drawing */
  let lastT = (window.ArenaTime ? window.ArenaTime.now() : performance.now()), lastBattleTime = 0;
  function clearAll() { sparks.length = locks.length = rings.length = lines.length = chips.length = texts.length = streams.length = pieces.length = dashes.length = 0; }
  function draw() {
    const nowT = (window.ArenaTime ? window.ArenaTime.now() : performance.now()), dt = clamp((nowT - lastT) / 1000, 0, .05); lastT = nowT;
    // a new battle (the clock went back to zero) starts clean
    if (typeof time === 'number' && time + .02 < lastBattleTime) clearAll();
    lastBattleTime = typeof time === 'number' ? time : 0;
    consume(); watch();
    ctx.save();
    try {
      ctx.lineCap = 'round';
      // spin-steal streams: drops of light sliding from the faster top into the slower one
      ctx.globalCompositeOperation = 'lighter';
      for (let i = streams.length - 1; i >= 0; i--) {
        const s = streams[i]; s.q += dt * s.speed; if (s.q >= 1 || !s.from || !s.to) { streams.splice(i, 1); continue; }
        const mx = (s.from.x + s.to.x) / 2 - (s.to.y - s.from.y) * .35 * s.off, my = (s.from.y + s.to.y) / 2 + (s.to.x - s.from.x) * .35 * s.off, q = s.q;
        const x = (1 - q) * (1 - q) * s.from.x + 2 * (1 - q) * q * mx + q * q * s.to.x, y = (1 - q) * (1 - q) * s.from.y + 2 * (1 - q) * q * my + q * q * s.to.y;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 5); g.addColorStop(0, hx('#ffffff', .9 * Math.sin(q * Math.PI))); g.addColorStop(1, hx(s.color, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill();
      }
      // two tops locked on each other: a taut line of light with arrows running inward, and a closing reticle on each
      for (let i = locks.length - 1; i >= 0; i--) {
        const l = locks[i], { a, b } = l, dead = t => !t || t.out || t.burst || !tops.includes(t); l.age += dt; if (dead(a) || dead(b) || !(a.ixDuel > 0 || b.ixDuel > 0) && l.age > .12 || l.age > 1.3) l.out += dt * 7;
        if (l.out >= 1 || dead(a) || dead(b)) { locks.splice(i, 1); continue; }
        const f = Math.min(1, l.age / .10) * (1 - l.out), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        for (const [t, s] of [[a, 1], [b, -1]]) {
          const c = t.c?.primary || '#9fe8ff', gap = t.r * 1.25, x0 = t.x + ux * s * gap, y0 = t.y + uy * s * gap, half = d / 2 - gap;
          if (half > 4) {
            const g = ctx.createLinearGradient(x0, y0, mx, my); g.addColorStop(0, hx(c, .05 * f)); g.addColorStop(.7, hx(c, .55 * f)); g.addColorStop(1, hx('#ffffff', .8 * f));
            ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(mx, my); ctx.stroke();
            for (let k = 0; k < 3; k++) { const q = (l.age * 2.4 + k / 3) % 1, x = x0 + ux * s * half * q, y = y0 + uy * s * half * q, w = 5; ctx.strokeStyle = hx('#ffffff', .75 * f * Math.sin(q * Math.PI)); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x - ux * s * w - uy * w, y - uy * s * w + ux * w); ctx.lineTo(x, y); ctx.lineTo(x - ux * s * w + uy * w, y - uy * s * w - ux * w); ctx.stroke(); }
          }
          const rr = t.r * (1.36 + 1.1 * Math.pow(1 - Math.min(1, l.age / .32), 2)), turn = l.age * 1.8 * s;
          ctx.strokeStyle = hx(c, .85 * f); ctx.lineWidth = 2.2; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(t.x, t.y, rr, turn + k * TAU / 4 + .32, turn + k * TAU / 4 + TAU / 4 - .32); ctx.stroke(); }
        }
      }
      // lunge streaks
      for (let i = dashes.length - 1; i >= 0; i--) {
        const d = dashes[i]; d.life -= dt; if (d.life <= 0) { dashes.splice(i, 1); continue; }
        const p = d.life / d.max, t = d.t, x = t ? t.x : d.x, y = t ? t.y : d.y;
        for (const off of [-.5, 0, .5]) {
          const ox = -d.uy * off * d.r, oy = d.ux * off * d.r, len = d.r * (2.5 + (1 - p) * 2);
          const g = ctx.createLinearGradient(x + ox, y + oy, x + ox - d.ux * len, y + oy - d.uy * len); g.addColorStop(0, hx(d.color, .55 * p)); g.addColorStop(1, hx(d.color, 0));
          ctx.strokeStyle = g; ctx.lineWidth = d.r * (off ? .12 : .22); ctx.beginPath(); ctx.moveTo(x + ox - d.ux * d.r * .8, y + oy - d.uy * d.r * .8); ctx.lineTo(x + ox - d.ux * len, y + oy - d.uy * len); ctx.stroke();
        }
      }
      // sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]; s.life -= dt; if (s.life <= 0) { sparks.splice(i, 1); continue; }
        const k = Math.exp(-dt * 5); s.vx *= k; s.vy *= k; s.x += s.vx * dt; s.y += s.vy * dt;
        const p = s.life / s.max, len = .045;
        ctx.strokeStyle = s.color.startsWith('rgba') ? s.color : hx(s.color, p); ctx.globalAlpha = s.color.startsWith('rgba') ? p : 1;
        ctx.lineWidth = s.width * (.5 + p * .7); ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * len, s.y - s.vy * len); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // shock rings
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i]; r.t += dt; const p = r.t / r.life; if (p >= 1) { rings.splice(i, 1); continue; }
        const rr = r.r + (r.max - r.r) * (1 - Math.pow(1 - p, 3));
        ctx.strokeStyle = hx(r.color, (1 - p) * .85); ctx.lineWidth = r.w * (1 - p) + .5; ctx.beginPath(); ctx.arc(r.x, r.y, rr, 0, TAU); ctx.stroke();
      }
      // speed lines on heavy hits
      for (let i = lines.length - 1; i >= 0; i--) {
        const l = lines[i]; l.life -= dt; if (l.life <= 0) { lines.splice(i, 1); continue; }
        const p = l.life / l.max;
        ctx.strokeStyle = `rgba(255,255,255,${p * .55})`; ctx.lineWidth = 1;
        for (let j = 0; j < l.n; j++) { const a = l.seed + j * TAU / l.n + (j % 2) * .12, r0 = l.r0 + (1 - p) * 10, r1 = l.r1 * (j % 3 ? .8 : 1.1); ctx.beginPath(); ctx.moveTo(l.x + Math.cos(a) * r0, l.y + Math.sin(a) * r0); ctx.lineTo(l.x + Math.cos(a) * r1, l.y + Math.sin(a) * r1); ctx.stroke(); }
      }
      ctx.globalCompositeOperation = 'source-over';
      // metal chips
      for (let i = chips.length - 1; i >= 0; i--) {
        const c = chips[i]; c.life -= dt; if (c.life <= 0) { chips.splice(i, 1); continue; }
        const k = Math.exp(-dt * 3); c.vx *= k; c.vy *= k; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
        const p = c.life / c.max; ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.globalAlpha = p; ctx.fillStyle = c.color;
        ctx.beginPath(); ctx.moveTo(-c.s, -c.s * .5); ctx.lineTo(c.s, -c.s * .3); ctx.lineTo(c.s * .4, c.s * .6); ctx.closePath(); ctx.fill(); ctx.restore();
      }
      // burst pieces and ring-outs
      for (let i = pieces.length - 1; i >= 0; i--) {
        const pc = pieces[i]; pc.life -= dt; if (pc.life <= 0) { pieces.splice(i, 1); continue; }
        const k = Math.exp(-dt * (pc.part === 'whole' ? .6 : 1.6)); pc.vx *= k; pc.vy *= k; pc.x += pc.vx * dt; pc.y += pc.vy * dt; pc.rot += pc.vr * dt;
        const p = pc.life / pc.max, sp = pc.sp, size = sp.size, sc = pc.r / sp.R / sp.px;
        ctx.save(); ctx.translate(pc.x, pc.y);
        if (pc.part === 'whole') {
          const grow = 1 + (1 - p) * 1.1;
          ctx.globalAlpha = Math.min(1, p * 1.6); ctx.rotate(pc.rot); ctx.scale(grow * sc, grow * sc);
          ctx.drawImage(sp.body, -size / 2, -size / 2);
        } else if (pc.part === 'core') {
          ctx.globalAlpha = p; ctx.rotate(pc.rot);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, pc.r * .45); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, hx(pc.color, 1)); g.addColorStop(1, hx(pc.color, 0));
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, pc.r * .45, 0, TAU); ctx.fill();
        } else {
          ctx.globalAlpha = Math.min(1, p * 1.5); ctx.rotate(pc.rot);
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, pc.r * 1.3, pc.a0, pc.a1); ctx.closePath(); ctx.clip();
          ctx.scale(sc, sc); ctx.drawImage(sp.body, -size / 2, -size / 2);
        }
        ctx.restore();
      }
      // call-outs
      for (let i = texts.length - 1; i >= 0; i--) {
        const t = texts[i]; t.life -= dt; if (t.life <= 0) { texts.splice(i, 1); continue; }
        const p = clamp(t.life / t.max, 0, 1), pop = p > .8 ? 1 + (p - .8) * 2.5 : 1, fs = Math.max(11, W * .036) * t.size * pop / (window.ArenaCamera?.z || 1);   // same size on screen at any zoom
        ctx.save(); ctx.globalAlpha = Math.min(1, p * 2); ctx.translate(t.x, t.y - (1 - p) * 16);
        ctx.font = `italic 900 ${fs}px system-ui,"Noto Sans TC",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = fs * .18; ctx.strokeStyle = 'rgba(10,8,20,.85)'; ctx.strokeText(t.text, 0, 0);
        ctx.fillStyle = t.color; ctx.fillText(t.text, 0, 0); ctx.restore();
      }
    } finally { ctx.restore(); }
  }
  const prevDraw = drawScene;
  drawScene = function () {
    prevDraw();
    try { draw(); } catch (e) { console.error(e); }
  };
  // a new battle clears leftovers
  const startBtn = document.querySelector('#start');
  window.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('#start,#reset')) { sparks.length = locks.length = rings.length = lines.length = chips.length = texts.length = streams.length = pieces.length = dashes.length = 0; queue.length = 0; } }, true);
  window.ArenaBattleFx = { queue, sparks, pieces, texts, clear: () => { sparks.length = locks.length = rings.length = lines.length = chips.length = texts.length = streams.length = pieces.length = dashes.length = 0; queue.length = 0; } };
  document.documentElement.dataset.battleFx = 'v5';
})();
