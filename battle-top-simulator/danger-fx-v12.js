/* Danger FX V12 — the signs that a top is about to lose (danger-v12.js has the rules).
   Every way to lose has signs of its own: on the top, on the floor round it, over it and in the read-outs.
     轉速將盡  it reels in quickening circles and leans until its edge strikes sparks from the floor, its lights
               flicker out, and the ring round it runs empty
     即將解體  it has worked loose: three sectors rattle a finger's breadth apart, light and smoke leak out between
               them, screws fly off
     快出界了  it hangs on the wall and tips outward, and the wall under it burns
     時間快到  the last ten seconds are counted down
   The berserker, which blows itself apart when its spin is gone, overheats instead; the giant sags and crumbles.
   Everything is read off the battle anew in every frame, so online both sides see the same. Drawing only. */
(() => {
  const DG = window.ArenaDanger; if (!DG) return;
  const { sin, cos, abs, min, max, hypot, atan2, exp, PI, floor, ceil, pow } = Math, TAU = PI * 2, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const N = window.ArenaDet?.native || Math, rnd = (a = 1, b) => { const q = N.random(); return b === undefined ? q * a : a + (b - a) * q; }, q = s => document.querySelector(s);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer:coarse)').matches, stop = PHYS.stopOmega, [[LOW], [LAST]] = DG.TUNE.low, RIM = DG.TUNE.rim;
  const X = document.documentElement.dataset.skillStage === 'v7' ? window.ArenaKit : null, solid = () => !!(X && window.Arena3D?.ok);                       // without the stage the kit's sparks are not drawn either
  const T = () => (window.ArenaTime ? window.ArenaTime.now() : performance.now()) / 1000, teamOf = t => t?.teamIndex ?? (t?.index ? 1 : 0), alive = t => !!t && !t.out && !t.burst;
  const HOT = '#ff5a2a', AMBER = '#ffb13d', RED = '#ff3d3d';
  /* whose top is mine: 0 or 1, 2 for somebody who only watches, -1 when two people share this screen */
  const mine = () => { const r = window.ArenaOnline?.role?.() || 'off'; return r === 'host' ? 0 : r === 'guest' ? 1 : r === 'watch' ? 2 : window.ArenaCPU?.active ? 0 : -1; };

  /* ======================================== what a top in danger looks like ======================================== */
  const kept = new WeakMap(), seam = t => ((t.index || 0) * 1.9 + (t.relayOrder || 0) * .83 + .55) % TAU;             // where it will come apart
  const fresh = t => ({ at: -1, tire: 0, loose: 0, hang: 0, dry: 0, lean: 1, tip: 0, prec: 0, flick: 1, dim: 0, heat: 0, apart: null, parts: { n: 3, at: seam(t), gap: [0, 0, 0], rise: [0, 0, 0], glow: 0 }, kick: 0, smoke: 0, leak: 0, tag: null, tagAt: 0, tagK: 0, alarm: 0 });
  const tireOf = t => { const w = abs(t.omega || 0); return .42 * clamp((LOW - w) / (LOW - LAST), 0, 1) + .58 * clamp((LAST - w) / (LAST - stop), 0, 1); };
  function view(t) { if (!alive(t)) return null; let s = kept.get(t); if (!s) kept.set(t, s = fresh(t)); const now = T(); if (s.at !== now) { const dt = s.at < 0 ? 0 : clamp(now - s.at, 0, .1); s.at = now; advance(t, s, dt, now); } return s; }
  function advance(t, s, dt, now) {
    const hid = t.phaseInvisible || t.skyJumpGhost, dry = (t.energy || 0) <= 0 && !(t.dgRim > 0) && time > .5, giant = !!t.c?.juggernautEngine, go = (k, to, v) => { s[k] += (to - s[k]) * (1 - exp(-dt * v)); };
    go('tire', hid ? 0 : dry ? 1 : tireOf(t), 7); const d = t.burstMeter || 0, melt = t.c?.rageEngine && t.dgLast > 0 && !dry ? .55 + .45 * clamp((LAST - abs(t.omega || 0)) / (LAST - stop - .6), 0, 1) : 0, want = hid ? 0 : t.dgCrit > 0 ? 1 : max(melt, .40 * clamp((d - 56) / 30, 0, 1)); go('loose', want, want > s.loose ? 14 : 3); s.heat = melt; go('hang', t.dgRim > 0 ? 1 : 0, 12); s.kick *= exp(-dt * 7);
    // reeling: further over than its edge allows, so it rolls round on that edge; once dry it settles like a coin
    s.lean = 1 + (giant ? 0 : .58 * s.tire * s.tire); s.dry = dry ? s.dry + dt : 0; if (dry && !giant) { const p = clamp(s.dry / .85, 0, 1); s.lean = lerp(1.58, 1.0, smooth(p)); if (p < 1) s.prec += (t.omega < 0 ? -1 : 1) * (7 + 26 * p) * dt; } else if (!dry) s.prec = 0;
    s.tip = t.dgRim > 0 ? .10 + .70 * clamp(t.dgTip - RIM.start, 0, 1.25) + .035 * sin(now * 41) * (1 - .5 * clamp(t.dgTip, 0, 1)) : 0;
    const spark = sin(now * 23.1 + (t.index || 0)) * sin(now * 37.7 + 1.3), low = s.tire * s.tire; s.flick = dry ? .10 : 1 - low * (.45 + (spark > .15 ? 0 : .5)); s.dim = dry ? .46 : .34 * low;
    // coming apart: the gaps open with the damage and chatter once the ratchet has let go
    if (s.loose > .03) { const P = s.parts, L = s.loose, R = pow(L, 2.2) * (giant ? .6 : 1); for (let i = 0; i < 3; i++) { const c = sin(now * (47 + i * 5) + i * 2.1); P.gap[i] = .012 + .085 * pow(L, 1.5) + .050 * R * max(0, c) + .10 * s.kick; P.rise[i] = .040 * R * sin(now * (39 + i * 7) + i) + .05 * s.kick * (i - 1); } P.glow = (.35 + 1.15 * L) * (.75 + .25 * sin(now * 19)) + 1.4 * s.kick; s.apart = P; } else s.apart = null;
    if (running && !paused && dt > 0 && !hid) shed(t, s, dt, now);
  }
  /* the light in the middle of a loose top, seen through the gaps */
  function core(g, t, x, y, r) { const s = kept.get(t); if (!s?.apart) return; const k = s.loose, R = r * (.52 + .16 * k), a = min(1, .25 + .75 * k) * (.8 + .2 * sin(T() * 19)), c = g.createRadialGradient(x, y, r * .1, x, y, R); c.addColorStop(0, `rgba(255,236,190,${a})`); c.addColorStop(.6, `rgba(255,140,50,${a * .8})`); c.addColorStop(1, 'rgba(255,60,20,0)'); g.fillStyle = c; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); }

  /* what falls off it: sparks out of the gaps, smoke, screws */
  if (X && window.ArenaForgeKit) X.define('screw', .72, F => { const { Mat, round6 } = window.ArenaForgeKit, st = Mat.steel('metal', { rough: .16, decal: 0 }), dk = Mat.gunmetal('dark', { decal: 0 }); F.lathe([[.0004, .52, st], [.30, .50, st], [.36, .40, st], [.36, .22, st], [.16, .20, st], [.15, -.44, st], [.0004, -.56, st]], 10); F.plate([[-.30, -.045], [.30, -.045], [.30, .045], [-.30, .045]], .46, .535, dk, { bevel: .01 }); for (let i = 0; i < 4; i++) F.lathe([[.15, .10 - i * .13, st], [.205, .06 - i * .13, dk], [.15, .02 - i * .13, st]], 10); });
  function screws(t, n) { if (!solid() || still) return; for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(60, 150); X.actor({ prop: 'screw', pal: X.PALETTE({ metal: t.c.metal || '#d6e6f5', dark: '#1a2030' }), x: t.x + cos(a) * t.r * .7, y: t.y + sin(a) * t.r * .7, h: 12, s: t.r * rnd(.12, .17), vx: t.vx * .3 + cos(a) * v, vy: t.vy * .3 + sin(a) * v, vh: rnd(110, 220), g: 640, vr: rnd(-16, 16), vl: rnd(-14, 14), lean: rnd(3), prec: rnd(TAU), dur: rnd(1.1, 1.7), out: .4, floor: 'bounce', shadow: 1 }); } }
  const bits = (x, y, a, spread, n, v, css) => { if (X) return X.shower(x, y, 6, a, spread, n, v * .4, v, css, .5, 1.3, .8); const L = window.ArenaBattleFx?.sparks; if (L) for (let i = 0; i < min(n, 7) && L.length < 200; i++) { const b = a + (rnd() - .5) * spread, k = rnd(.4, 1) * v; L.push({ x, y, vx: cos(b) * k, vy: sin(b) * k, life: .3, max: .3, color: css[i % css.length], width: 1.5 }); } };
  function shed(t, s, dt, now) {
    const L = s.loose, r = t.r, sg = t.omega < 0 ? -1 : 1; if (L > .5) {
      s.leak += dt * (still ? 8 : 26); while (s.leak > 1) { s.leak--; const a = (t.angle || 0) + sg * (s.parts.at + (floor(rnd(3)) + .5) * TAU / 3), x = t.x + cos(a) * r * .75, y = t.y + sin(a) * r * .75; bits(x, y, a + sg * .9, .7, 1, 190, ['#fff0c0', '#ffb04a', '#ff6a2a']); }
      s.smoke += dt * (still ? 3 : 11); while (s.smoke > 1) { s.smoke--; X?.puff(t.x + rnd(-.4, .4) * r, t.y + rnd(-.4, .4) * r, 12, -t.vx * .15 + rnd(-10, 10), -t.vy * .15 - 16, rnd(5, 9), '#7c7480', rnd(.7, 1.1), .30, 2.6); }
      if (rnd() < dt * .8) screws(t, 1);
    }
    if (t.c.juggernautEngine && solid() && !still && rnd() < dt * (3 * s.tire + 7 * max(0, L - .5))) { const a = rnd(TAU), d = r * rnd(.3, .9); X.actor({ prop: 'rock', pal: X.PALETTE({ primary: '#4c4856', secondary: '#4c4856', dark: '#13111b', accent: '#ffd978' }), x: t.x + cos(a) * d, y: t.y + sin(a) * d, h: rnd(28, 60), s: rnd(3, 7.5), vx: cos(a) * rnd(20, 80), vy: sin(a) * rnd(20, 80), vh: rnd(0, 60), g: 640, vr: rnd(-8, 8), vl: rnd(-6, 6), lean: rnd(3), prec: rnd(TAU), dur: rnd(1.0, 1.6), out: .4, floor: 'bounce', shadow: 1 }); X.puff(t.x + cos(a) * d, t.y + sin(a) * d, 20, 0, 0, rnd(5, 9), '#a79fb4', .7, .22); }      // stones break off the giant
    if (t.dgRim > 0) { const a = t.dgArc, w = clamp(abs(t.omega) / 45, .25, 1); if (rnd() < dt * 60 * w) bits(W / 2 + cos(a) * outerR, H / 2 + sin(a) * outerR, a + PI + sg * 1.25, .9, 2, 90 + 210 * w, ['#fff3cf', '#ffc66a', '#ff8f3a']); }
  }

  /* ======================================== what happens ======================================== */
  const cam = () => window.ArenaCamera, slow = (...a) => window.ArenaTime?.slow(...a), buzz = p => { if (still || !navigator.vibrate || window.ArenaSound && !window.ArenaSound.on) return; try { navigator.vibrate(p); } catch (_) { } };
  const isMine = t => { const m = mine(); return m < 0 || m === teamOf(t); };
  function on(e) {
    const t = e.a, s = t && (view(t) || kept.get(t)); if (!s) return; const r = t.r, k = e.k; window.ArenaDangerSound?.event(e);
    if (k === 'knock') { bits(e.x, e.y, atan2(e.uy, e.ux), 1.1, 3 + floor(7 * e.power), 70 + 130 * e.power, ['#fff3cf', '#ffc66a', '#ff8f3a']); window.ArenaImpact?.dent?.(e.x, e.y, 1.4 + 1.8 * e.power, .30); X?.puff(e.x, e.y, 0, e.ux * 18, e.uy * 18, 5 + 3 * e.power, '#a9b6c9', .5, .20); if (e.power > .6) cam()?.kick?.(0, 1, 1.1 * e.power, 0, 0); }
    else if (k === 'last') { X?.front(t.x, t.y, r * .7, r * 2.8, AMBER, .5, .14, .8); if (isMine(t)) buzz(18); }
    else if (k === 'crit' || k === 'jam') {
      s.kick = 1; bits(t.x, t.y, rnd(TAU), TAU, k === 'jam' ? 26 : 14, 260, ['#ffffff', '#ffd27a', HOT]); X?.front(t.x, t.y, r * .6, r * (k === 'jam' ? 4.2 : 3.2), HOT, .5, .18, .9); screws(t, k === 'jam' ? 4 : 2);
      if (k === 'jam') { slow(90, .10, 260); cam()?.look?.(t, null, 700, 2.2); cam()?.kick?.(0, 1, 7, .008, .02); } if (isMine(t)) buzz([20, 30, 20]);
    } else if (k === 'hang') { slow(260, .30, 520); cam()?.look?.(t, null, 1500, 2.1); cam()?.kick?.(e.ux, e.uy, 11, .012, .03); bits(t.x, t.y, atan2(-e.uy, -e.ux), 1.8, 24, 280, ['#ffffff', '#ffe08a', '#ff8f3a']); buzz([26, 30, 26, 30, 26]); }
    else if (k === 'save') { X?.front(t.x, t.y, r * .5, r * 3.6, '#7dffc0', .55, .18, .9); s.tag = { k: 'save' }; s.tagAt = performance.now(); buzz(14); }
  }
  const I = window.ArenaImpact; if (I) { const prev = I.event; I.event = e => { prev(e); if (e.type === 'omen') on(e); }; }

  /* ======================================== on the floor and over the tops ======================================== */
  const arcOf = (x, y, r, a0, a1, w, css) => { ctx.strokeStyle = css; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.stroke(); }, rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${clamp(a, 0, 1)})`; };
  function floorSigns() {
    const now = T(), z = cam()?.z || 1, u = 1 / z; for (const t of tops) {
      if (!alive(t) || t.phaseInvisible || t.skyJumpGhost || (t.wtH || 0) > 60 || (t.mvSink || 0) > .6) continue; const s = view(t); if (!s) continue; const x = t.x, y = t.y; let R = t.r * (t.c.juggernautEngine ? 1.22 : 1.46); ctx.save(); ctx.lineCap = 'butt';
      if (s.tire > .02 && !(t.dgRim > 0) && !(s.dry > 0)) {                          // the ring that runs empty: how much spin is left before it falls
        const w = abs(t.omega || 0), k = clamp((w - stop) / (LOW - stop), 0, 1), late = t.dgLast > 0, on = late ? .62 + .38 * sin(now * 15) : .85, a = clamp(s.tire * 5, 0, 1), css = late ? RED : AMBER; if (late) { const g = ctx.createRadialGradient(x, y, t.r * .6, x, y, R * 1.35); g.addColorStop(0, rgba(RED, 0)); g.addColorStop(.72, rgba(RED, .30 * on * a)); g.addColorStop(1, rgba(RED, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 1.35, 0, TAU); ctx.fill(); }
        arcOf(x, y, R, 0, TAU, 7 * u, `rgba(3,6,16,${.62 * a})`); arcOf(x, y, R, -PI / 2, -PI / 2 + TAU * k, 4.6 * u, rgba(css, on * a)); R += 9 * u;
      }
      if (s.loose > .5) {                                                            // the ratchet: four clicks gone, the last one trembles
        const f = clamp((s.loose - .5) * 2, 0, 1), beat = .55 + .45 * sin(now * 21); ctx.save(); ctx.translate(x, y); for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * TAU / 5, whole = i === 0, o = whole ? s.kick * 3 * u : (2.5 + 1.2 * sin(now * 9 + i * 2)) * u; ctx.save(); ctx.translate(cos(a) * o, sin(a) * o); if (!whole) ctx.rotate(.05 * sin(i * 5.1)); arcOf(0, 0, R, a - .50, a + .50, (whole ? 7.6 : 4.6) * u, `rgba(3,6,16,${.6 * f})`); arcOf(0, 0, R, a - .47, a + .47, (whole ? 5.2 : 1.8) * u, whole ? rgba(HOT, f * beat) : rgba('#ffb9a0', .45 * f)); ctx.restore(); } ctx.restore();
      }
      ctx.restore();
      if (t.dgRim > 0) {                                                             // the wall burns where it hangs
        const k = clamp((t.dgTip - RIM.start) / (1 - RIM.start), 0, 1), on = .6 + .4 * sin(now * (14 + 16 * k)), a0 = t.dgArc, cx = W / 2, cy = H / 2, span = .34 + .10 * k; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        for (const [w, a] of [[26, .16], [13, .34], [4.5, .95]]) arcOf(cx, cy, outerR + 8, a0 - span, a0 + span, w, rgba(k > .55 ? RED : '#ff9a2a', a * on)); ctx.restore();
      }
    }
  }
  const arena0 = drawArenaBase; drawArenaBase = function () { arena0(); if (tops.length) try { floorSigns(); } catch (e) { console.error(e); } };
  /* arrows outside the wall: they show which way it is going, and how far it has tipped */
  function overSigns() {
    const now = T(); for (const t of tops) if (alive(t) && t.dgRim > 0) {
      const k = clamp((t.dgTip - RIM.start) / (1 - RIM.start), 0, 1), a = t.dgArc; ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(a); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (let i = 0; i < 3; i++) { const f = (now * 2.6 + 1 - i * .33) % 1, x = outerR - t.r * 2.1 - 26 + i * 9; ctx.strokeStyle = rgba(k > .55 ? RED : '#ffd23f', (.35 + .65 * f) * .95); ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(x, -8); ctx.lineTo(x + 6.5, 0); ctx.lineTo(x, 8); ctx.stroke(); } ctx.restore();
    }
  }
  const effects0 = drawEffects; drawEffects = function () { effects0.apply(this, arguments); try { overSigns(); } catch (e) { console.error(e); } };

  /* ======================================== over everything: words, edges, the countdown ======================================== */
  const GIANT = { last: '力量將盡', crit: '岩甲崩裂' }, WORDS = { last: ['轉速將盡', RED, 'spin'], melt: ['核心過載', RED, 'crack'], crit: ['即將解體', HOT, 'crack'], rim: ['快出界了', '#ffb300', 'edge'], save: ['驚險救回', '#35d08a', 'ok'] };
  const kindOf = t => !alive(t) || t.phaseInvisible || (t.energy || 0) <= 0 && !(t.dgRim > 0) ? '' : t.dgRim > 0 ? 'rim' : t.dgLast > 0 ? t.c.rageEngine ? 'melt' : 'last' : t.dgCrit > 0 ? 'crit' : '';
  function icon(kind, x, y, r, css) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = css; ctx.fillStyle = css; ctx.lineWidth = r * .30; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
    if (kind === 'spin') { ctx.arc(0, 0, r * .74, -PI * .35, PI * 1.05); ctx.stroke(); ctx.beginPath(); ctx.moveTo(r * .06, -r * 1.12); ctx.lineTo(r * .86, -r * .62); ctx.lineTo(-r * .02, -r * .16); ctx.fill(); }
    else if (kind === 'crack') { ctx.arc(0, 0, r * .86, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(r * .16, -r * .86); ctx.lineTo(-r * .24, -r * .18); ctx.lineTo(r * .22, r * .10); ctx.lineTo(-r * .10, r * .86); ctx.stroke(); }
    else if (kind === 'edge') { ctx.moveTo(-r * .92, r * .80); ctx.lineTo(r * .20, r * .80); ctx.lineTo(r * .20, -r * .10); ctx.stroke(); ctx.beginPath(); ctx.arc(r * .30, -r * .10, r * .80, -PI * .95, -PI * .15); ctx.stroke(); ctx.beginPath(); ctx.moveTo(r * .62, -r * .22); ctx.lineTo(r * 1.12, r * .42); ctx.lineTo(r * 1.36, -r * .40); ctx.fill(); }
    else { ctx.moveTo(-r * .7, 0); ctx.lineTo(-r * .15, r * .6); ctx.lineTo(r * .8, -r * .6); ctx.stroke(); } ctx.restore();
  }
  function plate(t, s, ms, k, shown) {                                              // k: canvas units per CSS pixel
    const kind = s.tag.k, [word, css, sign] = WORDS[kind], text = t.c.juggernautEngine && GIANT[kind] || word, age = (ms - s.tagAt) / 1000, C = cam(), rise = window.ArenaModels?.riseAt?.(t, t.wtH || 0) || 0, [sx, sy, z] = C ? C.toScreen(t.x, t.y - rise) : [t.x, t.y - rise, 1], pop = 1 + .5 * pow(1 - clamp(age / .16, 0, 1), 2), beat = kind === 'save' ? 1 : 1 + .035 * sin(age * 15), hint = kind === 'rim' && isMine(t);
    const fs = 14 * k * pop * beat, pad = fs * .62; ctx.save(); ctx.globalAlpha = s.tagK; ctx.font = `900 ${fs}px system-ui,"Noto Sans TC",sans-serif`; ctx.textBaseline = 'middle'; const more = hint ? '　往場內拖！' : '', tw = ctx.measureText(text + more).width, w = tw + fs * 1.35 + pad * 2, h = fs * 1.86, R = t.r * z * 1.45, beside = sy - R - h - 12 * k < 6 * k, east = sx < W / 2; let x = beside ? east ? sx + R + 9 * k : sx - R - 9 * k - w : sx - w / 2, y = beside ? sy - h / 2 : sy - R - h - 8 * k;      // over the top, or beside it where the picture ends
    x = clamp(x, 6 * k, W - w - 6 * k); y = clamp(y, 6 * k, H - h - 6 * k);
    for (const o of shown) if (x < o[0] + o[2] && x + w > o[0] && y < o[1] + o[3] && y + h > o[1]) y = clamp(o[1] + (y >= o[1] ? 1 : -1) * (h + 4 * k), 6 * k, H - h - 6 * k); shown.push([x, y, w, h]);
    const flash = clamp(1 - age / .30, 0, 1), px = clamp(sx, x + h * .6, x + w - h * .6); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, h * .30); else ctx.rect(x, y, w, h); ctx.fillStyle = flash > .5 ? '#ffffff' : 'rgba(18,6,14,.93)'; ctx.shadowColor = css; ctx.shadowBlur = 12 * k; ctx.fill(); ctx.shadowBlur = 0; ctx.lineWidth = 2 * k; ctx.strokeStyle = css; ctx.stroke();
    ctx.fillStyle = css; ctx.beginPath(); if (beside) { const qx = east ? x - k : x + w + k, d = east ? -6 * k : 6 * k, qy = clamp(sy, y + h * .3, y + h * .7); ctx.moveTo(qx, qy - 6 * k); ctx.lineTo(qx, qy + 6 * k); ctx.lineTo(qx + d, qy); } else { ctx.moveTo(px - 6 * k, y + h + k); ctx.lineTo(px + 6 * k, y + h + k); ctx.lineTo(px, y + h + 7 * k); } ctx.fill();
    icon(sign, x + pad + fs * .46, y + h / 2, fs * .46, flash > .5 ? '#1a0810' : css); ctx.fillStyle = flash > .5 ? '#1a0810' : '#ffffff'; ctx.textAlign = 'left'; ctx.fillText(text, x + pad + fs * 1.30, y + h * .53); if (more) { ctx.fillStyle = flash > .5 ? '#1a0810' : '#ffe08a'; ctx.fillText(more, x + pad + fs * 1.30 + ctx.measureText(text).width, y + h * .53); } ctx.restore();
  }
  function edges(team, k, now) {                                                     // the side of the picture that belongs to a top in danger glows red, like a pulse
    const p = k * (.40 + .60 * pow(.5 + .5 * sin(now * 9.4), 2)), w = W * .20, x0 = team ? W : 0, x1 = team ? W - w : w, g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, `rgba(255,30,40,${.46 * p})`); g.addColorStop(.35, `rgba(255,30,40,${.15 * p})`); g.addColorStop(1, 'rgba(255,30,40,0)'); ctx.fillStyle = g; ctx.fillRect(min(x0, x1), 0, w, H);
    for (const y0 of [0, H]) { const R = W * .40, v = ctx.createRadialGradient(x0, y0, 0, x0, y0, R); v.addColorStop(0, `rgba(255,30,40,${.30 * p})`); v.addColorStop(1, 'rgba(255,30,40,0)'); ctx.fillStyle = v; ctx.fillRect(team ? W - R : 0, y0 ? H - R : 0, R, R); }
  }
  const leftOf = () => { const B = window.ArenaBalance?.TUNE.timeLimit || 80, R = window.__relayBattleState; return B - (time - (R?.enabled ? R.legStartedAt || 0 : 0)); };
  function countdown(k) {
    if (!running) return; const left = leftOf(); if (left > 10 || left <= 0) return; const n = ceil(left), f = n - left, fs = 54 * k * (1 + .5 * pow(1 - clamp(f / .22, 0, 1), 2)), x = W / 2, y = 52 * k, hot = left <= 5; ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.globalAlpha = .55; ctx.fillStyle = 'rgba(8,4,14,.9)'; ctx.beginPath(); ctx.arc(x, y, 36 * k, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; arcOf(x, y, 36 * k, -PI / 2, -PI / 2 + TAU * (left / 10), 4 * k, hot ? RED : AMBER); ctx.font = `italic 900 ${fs * .72}px system-ui,"Noto Sans TC",sans-serif`; ctx.lineWidth = fs * .10; ctx.strokeStyle = 'rgba(8,4,14,.9)'; ctx.strokeText(n, x, y + 2 * k); ctx.fillStyle = hot ? '#ff8a80' : '#ffe2a8'; ctx.fillText(n, x, y + 2 * k);
    ctx.font = `800 ${11.5 * k}px system-ui,"Noto Sans TC",sans-serif`; ctx.fillStyle = '#fff'; ctx.lineWidth = 3 * k; ctx.strokeText('時間快到', x, y + 47 * k); ctx.fillText('時間快到', x, y + 47 * k); ctx.restore();
  }
  let wideAt = 0, wide = 600, readAt = 0;
  function screen(ms) {
    if (!tops.length) { glowing[0] = glowing[1] = 0; if (hudOn) readout(true); return; } if (ms - wideAt > 500) { wideAt = ms; wide = cv.getBoundingClientRect().width || W; } const k = W / wide * clamp(wide / 560, 1, 1.35), now = T(), m = mine(), shown = [], pulse = [0, 0];
    for (const t of tops) {
      const s = view(t) || kept.get(t); if (!s) continue; const kind = running ? kindOf(t) : '', calm = s.tag?.k === 'save' && ms - s.tagAt < 1100 && !kind; if (kind && kind !== s.tag?.k) { s.tag = { k: kind }; s.tagAt = ms; }
      s.tagK = clamp(s.tagK + ((kind && s.tag?.k === kind || calm) ? .25 : -.12), 0, 1); if (s.tag && s.tagK > 0 && alive(t)) plate(t, s, ms, k, shown); else if (s.tagK <= 0) s.tag = null;
      if (kind && (m < 0 || m === teamOf(t))) pulse[teamOf(t)] = max(pulse[teamOf(t)], kind === 'rim' ? 1 : kind === 'last' || kind === 'melt' ? .35 + .65 * s.tire : .75);
    }
    if (m < 0) for (const i of [0, 1]) pulse[i] *= pulse[1 - i] > 0 ? .40 : .65; for (const i of [0, 1]) { glowing[i] += (pulse[i] - glowing[i]) * .12; if (glowing[i] > .02 && !still) edges(i, glowing[i], now); }
    countdown(k); if (ms - readAt > 90) { readAt = ms; readout(); }
  }
  const glowing = [0, 0];

  /* ======================================== the read-outs above the arena ======================================== */
  const css = document.createElement('style'); css.textContent = `
.lock{display:flex;gap:3px;height:4px;margin-top:3px}.lock>i{flex:1;position:relative;border-radius:2px;overflow:hidden;background:#ffffff14}.lock>i>b{position:absolute;inset:0;border-radius:2px;background:#b9cbe6;transform-origin:0 50%;transition:transform .16s}
.hud>div:last-child .lock{flex-direction:row-reverse}.hud>div:last-child .lock>i>b{transform-origin:100% 50%}
.lock.weak>i>b{background:#ffb13d}.lock.bad>i>b{background:#ff5a2a}.lock.bad{animation:dgShake .22s linear infinite}.lock>i.gone{animation:dgGone .5s}
body.phase-select .lock{display:none}
.hud>div{position:relative}.dg-mark{position:absolute;top:1px;right:0;width:15px;height:15px;border-radius:50%;background:#ff3d3d;color:#fff;font:900 12px/15px var(--display,system-ui),sans-serif;text-align:center;letter-spacing:0;opacity:0;transform:scale(.4);transition:opacity .12s,transform .12s;pointer-events:none}.hud>div:last-child .dg-mark{right:auto;left:0}
.hud>.dg-bad .dg-mark{opacity:1;transform:none;animation:dgBeat .5s ease-in-out infinite alternate}.hud>.dg-bad>span{padding-right:17px;color:#ffd5d0}.hud>div:last-child.dg-bad>span{padding:0 0 0 17px}
.hud>.dg-low .fill{background:linear-gradient(90deg,#ff9a3d,#ffc25a)}.hud>.dg-last .fill{background:#ff4646;animation:dgBlink .34s steps(2,jump-none) infinite}.hud>.dg-last .bar{box-shadow:0 0 0 1px #ff6a6a88,0 0 10px #ff3d3d66}
.telemetry-side.dg-last .telemetry-value{color:#ff6a62!important}.telemetry-clock.dg-time{color:#ff8a80}
@keyframes dgBlink{from{opacity:1}to{opacity:.35}}@keyframes dgBeat{from{transform:scale(.92)}to{transform:scale(1.14)}}@keyframes dgShake{25%{transform:translateX(-1px)}75%{transform:translateX(1px)}}@keyframes dgGone{0%{background:#fff}100%{background:#ffffff14}}
@media(prefers-reduced-motion:reduce){.hud *{animation:none!important}}`; document.head.appendChild(css);
  const hud = ['#e1', '#e2'].map((id, i) => { const fill = q(id), bar = fill?.parentElement, side = bar?.parentElement; if (!side) return null; const lock = document.createElement('div'); lock.className = 'lock'; lock.title = '鎖扣：全部鬆脫就會解體'; lock.innerHTML = '<i><b></b></i>'.repeat(5); bar.insertAdjacentElement('afterend', lock); const mark = document.createElement('b'); mark.className = 'dg-mark'; mark.textContent = '!'; mark.setAttribute('aria-hidden', 'true'); side.appendChild(mark); return { fill, side, lock, segs: [...lock.children], was: {}, i }; });
  const put = (h, k, v, fn) => { if (h.was[k] !== v) { const o = h.was[k]; h.was[k] = v; fn(v, o); } }, rpm = ['#telemetryBlue', '#telemetryRed'].map(s => q(s)?.parentElement); let hudOn = false;
  // the spin bar runs out exactly when the top falls: the rules only call it over at a few turns a second, and until then the bar used to show a rest
  const left = t => { const w = abs(t.omega || 0), e = clamp(t.energy || 0, 0, 100); return w > 16 ? e : e * pow(clamp((w - stop) / (16 - stop), 0, 1), .75); };
  const bars0 = bars; bars = function () { bars0(); for (const h of hud) { if (!h) continue; let sum = 0, low = false; for (const t of tops) if (teamOf(t) === h.i) { sum += (t.hudWeight || 1) * left(t); if (abs(t.omega || 0) <= 16) low = true; } if (low) h.fill.style.width = clamp(sum, 0, 100) + '%'; } };
  function readout(off) {
    hudOn = !off; for (const h of hud) {
      if (!h) continue; if (!h.placed) { h.placed = 1; h.fill.parentElement.insertAdjacentElement('afterend', h.lock); } const own = off ? [] : tops.filter(t => teamOf(t) === h.i && alive(t)), kinds = own.map(kindOf), kind = !running ? '' : kinds.includes('rim') ? 'rim' : own.length && kinds.every(k => k === 'last' || k === 'melt') ? 'last' : kinds.includes('crit') ? 'crit' : kinds.find(Boolean) || '', low = running && own.length && own.every(t => t.dgLow > 0);
      put(h, 'bad', !!kind, v => h.side.classList.toggle('dg-bad', v)); put(h, 'low', !!low, v => h.side.classList.toggle('dg-low', v)); put(h, 'last', kind === 'last', v => { h.side.classList.toggle('dg-last', v); rpm[h.i]?.classList.toggle('dg-last', v); });
      const d = off || !own.length ? tops.some(t => teamOf(t) === h.i && t.burst) ? 100 : off ? 0 : h.was.d ?? 0 : max(...own.map(t => t.burstMeter || 0)), n = clamp((100 - d) / 20, 0, 5); h.was.d = d; h.segs.forEach((el, i) => put(h, 's' + i, Math.round(clamp(n - i, 0, 1) * 20), (v, o) => { el.firstChild.style.transform = `scaleX(${v / 20})`; if (v <= 0 && o > 0 && running) { el.classList.remove('gone'); void el.offsetWidth; el.classList.add('gone'); window.ArenaDangerSound?.click?.(h.i, i); } }));
      put(h, 'lk', d >= DG.TUNE.crit.from ? 'bad' : d >= 60 ? 'weak' : '', v => { h.lock.className = 'lock' + (v ? ' ' + v : ''); });
    }
    const l = running && !off ? leftOf() : 99; put(clock, 'l', l <= 10, v => q('#telemetryClock')?.classList.toggle('dg-time', v));
  }
  const clock = { was: {} };

  /* a top that has run dry and is cleared away for the next one does not simply vanish: it lies there and fades */
  let had = []; const scene0 = drawScene; drawScene = function () {
    if (running) { for (const t of had) if (!tops.includes(t) && alive(t) && (t.energy || 0) <= 0 && solid()) { const s = kept.get(t); window.ArenaStageFx?.ghost?.(t, { x: t.x, y: t.y, h: 0, lean: .42, prec: (t.precession || 0) + (s?.prec || 0), bodyAngle: t.angle, dur: 1.25, in: .001, out: .8, tint: '#070b16', tintA: .46, glow: .1 }); } had = tops.slice(); } else had = []; scene0();
  };

  Object.assign(DG, { view, core, seam, screen, kindOf, tireOf, leftOf, mine });
  document.documentElement.dataset.dangerFx = 'v12';
})();
