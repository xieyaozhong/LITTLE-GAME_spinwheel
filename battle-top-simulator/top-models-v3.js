/* Top models V3 — layered battle tops with real spin.
   Each top is painted once into a cached sprite (metal blade, coloured insert, ratchet, lock chip),
   then every frame it is spun with motion blur, lit by one fixed light (so the metal flashes as it
   turns), tilted with its real wobble, cracked as burst damage builds and flashed when hit.
   Visual only: nothing here touches the physics. */
(() => {
  const TAU = Math.PI * 2;
  const u = v => clamp(Number(v) || 0, 0, 1);
  // style: claw (attack blades), lobe (round stamina rims), plate (armoured blocks), gear, star, wave
  const FAMILY = {
    balanced: { style: 'claw', n: 6, tip: 1.02, notch: .74, sweep: .18 },
    shark: { style: 'claw', n: 5, tip: 1.08, notch: .70, sweep: .55 },
    rod: { style: 'lobe', n: 6, amp: .065 },
    pegasus: { style: 'claw', n: 4, tip: 1.08, notch: .71, sweep: .42 },
    dran: { style: 'claw', n: 3, tip: 1.10, notch: .68, sweep: .62 },
    dragoon: { style: 'claw', n: 4, tip: 1.06, notch: .72, sweep: .38, upper: true },
    meteor: { style: 'claw', n: 4, tip: 1.05, notch: .73, sweep: .30, upper: true },
    wolf: { style: 'lobe', n: 7, amp: .05 },
    phoenix: { style: 'claw', n: 3, tip: 1.09, notch: .66, sweep: .82 },
    tyranno: { style: 'claw', n: 3, tip: 1.07, notch: .78, sweep: .34, heavy: true },
    mail: { style: 'plate', n: 5, depth: .80 },
    whale: { style: 'wave', n: 3, tip: 1.05, notch: .76, sweep: .48 },
    golem: { style: 'plate', n: 6, depth: .78, heavy: true },
    breaker: { style: 'claw', n: 3, tip: 1.09, notch: .67, sweep: .66 },
    wooden: { style: 'wood', n: 12 },
    twinNova: { style: 'star', n: 6, tip: 1.03, notch: .72 },
    twinNovaChild: { style: 'claw', n: 3, tip: 1.05, notch: .70, sweep: .40 },
    skyPouncer: { style: 'claw', n: 3, tip: 1.08, notch: .64, sweep: .92 },
    mirageChameleon: { style: 'lobe', n: 6, amp: .09 },
    enchantressSiren: { style: 'wave', n: 5, tip: 1.03, notch: .76, sweep: .40 },
    bloodrageBerserker: { style: 'plate', n: 4, depth: .74, heavy: true, axe: true },
    omniObserver: { style: 'plate', n: 6, depth: .80 },
    taijiMysticWheel: { style: 'lobe', n: 8, amp: .04 },
    sevenfoldSword: { style: 'claw', n: 7, tip: 1.08, notch: .78, sweep: .26, thin: true },
    chronoClock: { style: 'gear', n: 12 },
    worldpressColossus: { style: 'plate', n: 6, depth: .76, heavy: true }
  };
  const familyOf = c => FAMILY[c.shape] || (c.type === 'attack' ? FAMILY.pegasus : c.type === 'defense' ? FAMILY.mail : c.type === 'stamina' ? FAMILY.rod : FAMILY.balanced);
  const pol = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  const hex = (h, a = 1) => { const s = String(h || '#888').replace('#', ''); const n = parseInt(s.length === 3 ? s.split('').map(x => x + x).join('') : s.slice(0, 6), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
  const mix = (h, k, target = 255) => { const s = String(h || '#888').replace('#', ''); const n = parseInt(s.length === 3 ? s.split('').map(x => x + x).join('') : s.slice(0, 6), 16) || 0; const f = c => Math.round(c + (target - c) * k); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; };

  /* ---------- outlines (sprite space, radius R, blades leading counter-clockwise) ---------- */
  function outline(g, f, R, s = 1) {
    const n = f.n, sec = TAU / n, k = sec / (TAU / 3);
    g.beginPath();
    if (f.style === 'claw' || f.style === 'wave') {
      const inner = (f.notch - .08) * R * s, notch = f.notch * R * s, tipR = f.tip * R * s;
      const w = f.thin ? .55 : 1;
      for (let i = 0; i < n; i++) {
        const a = i * sec;
        const st = pol(a - .62 * k * w, inner), c1 = pol(a - .16 * k, R * (f.heavy ? 1.03 : .99) * s);
        const tip = pol(a + (.18 + f.sweep * .22) * k, tipR), c2 = pol(a + .50 * k, R * (f.style === 'wave' ? 1.0 : .95) * s), nt = pol(a + .72 * k * w, notch);
        if (i === 0) g.moveTo(...st); else g.lineTo(...st);
        if (f.style === 'wave') { g.quadraticCurveTo(...c1, ...tip); g.quadraticCurveTo(...c2, ...nt); }
        else { g.bezierCurveTo(...c1, ...tip, ...tip); g.bezierCurveTo(...c2, ...nt, ...nt); }
        g.arc(0, 0, notch, a + .72 * k * w, a + sec - .62 * k * w);
      }
    } else if (f.style === 'lobe') {
      const steps = 120;
      for (let i = 0; i <= steps; i++) {
        const a = i / steps * TAU, r = R * s * (.95 + f.amp * Math.cos(n * a) - f.amp * .35 * Math.cos(2 * n * a));
        const p = pol(a, r); i ? g.lineTo(...p) : g.moveTo(...p);
      }
    } else if (f.style === 'plate') {
      const sec2 = TAU / n, gap = f.axe ? .16 : .09;
      for (let i = 0; i < n; i++) {
        const a = i * sec2, h = sec2 / 2 - gap, out = R * s * (f.heavy ? 1.0 : .98), inn = R * s * f.depth;
        const pts = f.axe
          ? [pol(a - h, inn), pol(a - h * .9, out * .92), pol(a - h * .35, out * 1.04), pol(a + h * .55, out * 1.02), pol(a + h, out * .84), pol(a + h, inn)]
          : [pol(a - h, inn), pol(a - h * .82, out), pol(a + h * .82, out), pol(a + h, inn)];
        pts.forEach((p, j) => (i === 0 && j === 0) ? g.moveTo(...p) : g.lineTo(...p));
        g.arc(0, 0, inn, a + h, a + sec2 - h);
      }
    } else if (f.style === 'gear' || f.style === 'wood') {
      const sec2 = TAU / n, out = R * s * .99, inn = R * s * (f.style === 'wood' ? .95 : .88);
      for (let i = 0; i < n; i++) {
        const a = i * sec2, pts = [pol(a - sec2 * .26, inn), pol(a - sec2 * .16, out), pol(a + sec2 * .16, out), pol(a + sec2 * .26, inn)];
        pts.forEach((p, j) => (i === 0 && j === 0) ? g.moveTo(...p) : g.lineTo(...p));
        g.arc(0, 0, inn, a + sec2 * .26, a + sec2 * .74);
      }
    } else if (f.style === 'star') {
      const sec2 = TAU / n;
      for (let i = 0; i < n; i++) {
        const a = i * sec2, tip = pol(a, R * s * f.tip), v1 = pol(a + sec2 * .5, R * s * f.notch), c = pol(a + sec2 * .2, R * s * .93);
        if (i === 0) g.moveTo(...tip); else g.lineTo(...tip);
        g.quadraticCurveTo(...c, ...v1);
        g.lineTo(...pol(a + sec2, R * s * f.tip));
      }
    }
    g.closePath();
  }
  function ratchetCount(c) { const m = String(c.combo || '').match(/^\s*(\d+)/); return m ? clamp(+m[1], 1, 9) : 5; }
  function initials(name) { return String(name || 'X').split(/\s+/).map(s => s[0]).join('').slice(0, 2).toUpperCase() || 'X'; }

  /* ---------- the cached body sprite ---------- */
  const cache = new Map();
  function sprite(t, R, px) {
    const c = t.c || {}, f = familyOf(c), mode = c.adaptiveMorph ? (t.morphMode || 'scan') : '';
    const key = [c.shape, c.name, c.primary, c.secondary, c.accent, c.metal, c.spin, c.combo, R, px, mode, t.splitPart || ''].join('|');
    let hit = cache.get(key);
    if (hit) return hit;
    const size = Math.ceil(R * 2.5 * px), cv2 = document.createElement('canvas');
    cv2.width = cv2.height = size;
    const g = cv2.getContext('2d');
    g.translate(size / 2, size / 2); g.scale(px, px);
    if (c.spin === 'L') g.scale(1, -1);          // left-spin tops are mirror images so their blades still lead
    const primary = c.primary || '#4fcfff', secondary = c.secondary || '#2a3d7a', accent = c.accent || '#eef8ff', metal = c.metal || '#cfdbe6';
    const wood = f.style === 'wood';
    // metal blade
    outline(g, f, R);
    const m = g.createLinearGradient(-R, -R, R, R);
    if (wood) { m.addColorStop(0, '#f2cf94'); m.addColorStop(.5, '#b9773c'); m.addColorStop(1, '#5a3419'); }
    else { m.addColorStop(0, mix(metal, .55)); m.addColorStop(.35, metal); m.addColorStop(.62, mix(metal, .55, 40)); m.addColorStop(.85, mix(metal, .2)); m.addColorStop(1, mix(metal, .7, 20)); }
    g.fillStyle = m; g.fill();
    g.lineWidth = R * .045; g.strokeStyle = wood ? '#3b200e' : '#0a1019'; g.stroke();
    // bevel: bright inner edge
    g.save(); g.scale(.94, .94); outline(g, f, R); g.restore();
    g.lineWidth = R * .025; g.strokeStyle = wood ? 'rgba(255,230,180,.35)' : 'rgba(255,255,255,.45)'; g.stroke();
    if (wood) {
      for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(R * .02 * Math.sin(i), 0, R * (.28 + i * .11), R * (.27 + i * .108), .2, 0, TAU); g.strokeStyle = i % 2 ? 'rgba(255,225,170,.28)' : 'rgba(70,35,12,.35)'; g.lineWidth = R * .018; g.stroke(); }
      g.beginPath(); g.arc(0, 0, R * .80, 0, TAU); g.strokeStyle = '#9a2a26'; g.lineWidth = R * .07; g.stroke();
    } else {
      // coloured insert following the blade shape
      g.save(); outline(g, f, R, f.style === 'lobe' || f.style === 'gear' ? .84 : .80);
      const p = g.createLinearGradient(-R, -R * .4, R, R * .4);
      p.addColorStop(0, mix(primary, .18)); p.addColorStop(.5, primary); p.addColorStop(1, secondary);
      g.fillStyle = p; g.fill(); g.lineWidth = R * .03; g.strokeStyle = 'rgba(4,8,18,.75)'; g.stroke();
      g.clip();
      const gl = g.createLinearGradient(-R, -R, R * .3, R * .3); gl.addColorStop(0, 'rgba(255,255,255,.38)'); gl.addColorStop(.55, 'rgba(255,255,255,0)');
      g.fillStyle = gl; g.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4);
      // a dark slit down each blade gives it a forged, two-tone look
      for (let i = 0; i < f.n; i++) {
        g.save(); g.rotate(i * TAU / f.n + (f.style === 'claw' ? .12 * (TAU / f.n) : 0));
        g.fillStyle = hex(secondary, .55); g.beginPath(); g.moveTo(R * .56, -R * .035); g.lineTo(R * .86, -R * .06); g.lineTo(R * .86, R * .02); g.lineTo(R * .56, R * .03); g.closePath(); g.fill();
        g.restore();
      }
      g.restore();
    }
    // ratchet
    const rc = ratchetCount(c), rr = R * .52;
    g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.fillStyle = '#0a111d'; g.fill();
    for (let i = 0; i < rc; i++) {
      g.save(); g.rotate(i * TAU / rc); g.fillStyle = mix(secondary, .25); g.fillRect(rr * .70, -rr * .13, rr * .30, rr * .26); g.restore();
    }
    g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = R * .02; g.stroke();
    // lock chip
    const cr = R * .36, ch = g.createRadialGradient(-cr * .3, -cr * .35, cr * .05, 0, 0, cr);
    ch.addColorStop(0, '#ffffff'); ch.addColorStop(.22, mix(accent, .2)); ch.addColorStop(.6, primary); ch.addColorStop(1, mix(secondary, .6, 0));
    g.beginPath(); g.arc(0, 0, cr, 0, TAU); g.fillStyle = wood ? '#7a4a28' : ch; g.fill();
    g.lineWidth = R * .035; g.strokeStyle = 'rgba(255,255,255,.8)'; g.stroke();
    if (!SPECIAL_CHIP[c.shape]) {
      g.save(); if (c.spin === 'L') g.scale(1, -1);
      g.fillStyle = 'rgba(255,255,255,.95)'; g.font = `900 ${R * .30}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(initials(c.name), 0, R * .01); g.restore();
    }
    // shadowed side (thickness) sprite
    const side = document.createElement('canvas'); side.width = side.height = size;
    const sg = side.getContext('2d'); sg.drawImage(cv2, 0, 0); sg.globalCompositeOperation = 'source-atop'; sg.fillStyle = 'rgba(6,9,16,.9)'; sg.fillRect(0, 0, size, size);
    hit = { body: cv2, side, size, R, px };
    cache.set(key, hit);
    if (cache.size > 48) cache.delete(cache.keys().next().value);
    return hit;
  }

  /* ---------- animated chip faces for the special tops (drawn in the spinning frame) ---------- */
  const SPECIAL_CHIP = {
    chronoClock(g, t, R, angle) {
      const cr = R * .34, stopped = t.chronoState === 'stop' || t.timeFrozenBy;
      g.fillStyle = '#071425'; g.beginPath(); g.arc(0, 0, cr, 0, TAU); g.fill();
      for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * TAU / 12); g.fillStyle = i % 3 ? '#7be6ff' : '#ffffff'; g.fillRect(-R * .012, -cr * .92, R * .024, cr * (i % 3 ? .14 : .26)); g.restore(); }
      const hand = stopped ? -Math.PI / 2 : time * 2.4;
      g.save(); g.rotate(hand - angle); g.fillStyle = '#ffffff'; g.fillRect(-R * .018, -cr * .82, R * .036, cr * .86); g.restore();
      g.save(); g.rotate(time * .2 - angle); g.fillStyle = '#7be6ff'; g.fillRect(-R * .025, -cr * .52, R * .05, cr * .55); g.restore();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, R * .05, 0, TAU); g.fill();
    },
    taijiMysticWheel(g, t, R, angle) {
      const rr = R * .33; g.save(); g.rotate(-angle - time * .9);
      g.fillStyle = '#e8f1ee'; g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.fill();
      g.fillStyle = '#121c20'; g.beginPath(); g.arc(0, 0, rr, Math.PI / 2, Math.PI * 1.5); g.arc(0, -rr / 2, rr / 2, -Math.PI / 2, Math.PI / 2); g.arc(0, rr / 2, rr / 2, -Math.PI / 2, Math.PI / 2, true); g.fill();
      g.fillStyle = '#e8f1ee'; g.beginPath(); g.arc(0, -rr / 2, rr * .14, 0, TAU); g.fill();
      g.fillStyle = t.c.primary || '#68e4c1'; g.beginPath(); g.arc(0, rr / 2, rr * .14, 0, TAU); g.fill();
      g.restore();
    },
    omniObserver(g, t, R, angle) {
      // an eye that keeps looking at the nearest rival
      const cr = R * .33, foe = nearestFoe(t);
      g.save(); g.rotate(-angle);
      g.fillStyle = '#f4fbff'; g.beginPath(); g.ellipse(0, 0, cr, cr * .62, 0, 0, TAU); g.fill();
      let lx = 0, ly = 0;
      if (foe) { const a = Math.atan2(foe.y - t.y, foe.x - t.x); lx = Math.cos(a) * cr * .35; ly = Math.sin(a) * cr * .2; }
      const iris = g.createRadialGradient(lx, ly, 0, lx, ly, cr * .48); iris.addColorStop(0, '#0b1b14'); iris.addColorStop(.35, t.c.primary || '#55ff9a'); iris.addColorStop(1, '#0b2a1d');
      g.fillStyle = iris; g.beginPath(); g.arc(lx, ly, cr * .46, 0, TAU); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(lx - cr * .12, ly - cr * .14, cr * .1, 0, TAU); g.fill();
      g.lineWidth = R * .03; g.strokeStyle = '#0b1b14'; g.beginPath(); g.ellipse(0, 0, cr, cr * .62, 0, 0, TAU); g.stroke();
      g.restore();
    },
    twinNova(g, t, R, angle) {
      const cr = R * .34; g.save(); g.rotate(time * 3);
      for (const [s, col] of [[-1, t.c.primary], [1, t.c.secondary]]) { const gr = g.createRadialGradient(s * cr * .45, 0, 0, s * cr * .45, 0, cr * .5); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, col || '#8af'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(s * cr * .45, 0, cr * .5, 0, TAU); g.fill(); }
      g.restore();
    },
    bloodrageBerserker(g, t, R, angle) {
      const heat = u((t.rageStageSeen || 0) / 3), cr = R * .33;
      g.save(); g.rotate(-angle);
      g.fillStyle = '#1a0d10'; g.beginPath(); g.moveTo(-cr * .9, -cr * .6); g.lineTo(cr * .9, -cr * .6); g.lineTo(cr * .55, cr * .7); g.lineTo(0, cr * .95); g.lineTo(-cr * .55, cr * .7); g.closePath(); g.fill();
      for (const s of [-1, 1]) { g.fillStyle = heat > .5 ? '#fff0a8' : '#ff3b3b'; g.beginPath(); g.moveTo(s * cr * .12, -cr * .1); g.lineTo(s * cr * .7, -cr * .38); g.lineTo(s * cr * .5, cr * .1); g.closePath(); g.fill(); }
      g.restore();
    },
    enchantressSiren(g, t, R) { const cr = R * .32; g.fillStyle = '#fff2fb'; g.beginPath(); g.arc(0, 0, cr, -1.2, 1.2); g.arc(cr * .45, 0, cr * .78, 1.3, -1.3, true); g.closePath(); g.fill(); g.fillStyle = t.c.primary || '#ff72cf'; g.beginPath(); g.arc(-cr * .35, 0, cr * .22, 0, TAU); g.fill(); },
    mirageChameleon(g, t, R) { const cr = R * .3; g.fillStyle = hex(t.c.accent || '#dff', .95); g.beginPath(); g.moveTo(0, -cr); g.lineTo(cr * .85, 0); g.lineTo(0, cr); g.lineTo(-cr * .85, 0); g.closePath(); g.fill(); g.fillStyle = t.c.primary || '#6ff'; g.beginPath(); g.moveTo(0, -cr * .55); g.lineTo(cr * .45, 0); g.lineTo(0, cr * .55); g.lineTo(-cr * .45, 0); g.closePath(); g.fill(); },
    sevenfoldSword(g, t, R) { const cr = R * .32; g.fillStyle = '#ffffff'; g.beginPath(); for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7, r = i % 2 ? cr * .38 : cr; const p = pol(a, r); i ? g.lineTo(...p) : g.moveTo(...p); } g.closePath(); g.fill(); g.fillStyle = t.c.primary || '#8cf'; g.beginPath(); g.arc(0, 0, cr * .26, 0, TAU); g.fill(); },
    skyPouncer(g, t, R) { const cr = R * .3; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(cr, 0); g.lineTo(-cr * .6, -cr * .75); g.lineTo(-cr * .25, 0); g.lineTo(-cr * .6, cr * .75); g.closePath(); g.fill(); },
    breaker(g, t, R) { const cr = R * .3; g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-cr * .7, s * cr * .55); g.lineTo(cr * .85, s * cr * .12); g.lineTo(-cr * .2, s * cr * .05); g.closePath(); g.fill(); } },
    worldpressColossus(g, t, R) { const cr = R * .32; g.fillStyle = hex(t.c.accent || '#fff', .95); g.beginPath(); for (let i = 0; i < 6; i++) { const p = pol(i * TAU / 6 + Math.PI / 6, cr); i ? g.lineTo(...p) : g.moveTo(...p); } g.closePath(); g.fill(); g.fillStyle = t.c.primary || '#a8f'; g.beginPath(); g.arc(0, 0, cr * .45, 0, TAU); g.fill(); },
    wooden(g, t, R) { g.fillStyle = '#5a3318'; g.beginPath(); g.arc(0, 0, R * .12, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,220,160,.4)'; g.lineWidth = R * .02; g.beginPath(); g.arc(0, 0, R * .22, 0, TAU); g.stroke(); }
  };
  SPECIAL_CHIP.twinNovaChild = SPECIAL_CHIP.twinNova;
  function nearestFoe(t) {
    let best = null, bd = Infinity; const team = t.teamIndex ?? (t.index ? 1 : 0);
    for (const o of tops) { if (o === t || o.out || o.burst || (o.teamIndex ?? (o.index ? 1 : 0)) === team) continue; const d = Math.hypot(o.x - t.x, o.y - t.y); if (d < bd) { bd = d; best = o; } }
    return best;
  }

  /* ---------- per-frame drawing ---------- */
  let scratch = null, sg = null;
  function scratchFor(size) {
    if (!scratch || scratch.width < size) { scratch = document.createElement('canvas'); scratch.width = scratch.height = Math.max(size, 64); sg = scratch.getContext('2d'); }
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.globalAlpha = 1;
    sg.clearRect(0, 0, size + 2, size + 2);
    return sg;
  }
  function render(g, t, opts = {}) {
    if (!t || !t.c || t.out || t.burst) return;
    const c = t.c, f = familyOf(c), r = Math.max(4, +t.r || 16), R = Math.round(r * 2) / 2;
    const tf = g.getTransform ? g.getTransform() : { a: 1 };
    const px = opts.px || clamp(Math.round(Math.hypot(tf.a, tf.b) * 4) / 4, 1, 3.5);
    const sp = sprite(t, R, px), size = sp.size, half = size / 2;
    const scale = r / R, angle = +t.angle || 0, dir = c.spin === 'L' ? -1 : 1;
    const spinRatio = u(Math.abs(t.omega ?? t.spin ?? 0) / Math.max(20, Math.abs(t.omega0 || 50)));
    const D = opts.preview ? null : window.ArenaDanger?.view?.(t) || null, tilt = clamp(D && D.tip > 0 ? D.tip : (+t.tilt || 0) * (D ? D.lean : 1), 0, 1.2), prec = (+t.precession || 0) + (D ? D.prec : 0);
    const stopped = (t.energy || 0) <= 0;
    // entry: the tops drop into the bowl during the first moments of a battle
    const entry = opts.preview ? 1 : clamp((time || 0) / .55, 0, 1), drop = 1 - entry * entry * (3 - 2 * entry);
    const wob = clamp((32 - (t.energy || 0)) / 32, 0, 1) * r * .08;
    const x = (+t.x || 0) + Math.sin(angle * .41) * wob, y = (+t.y || 0) + Math.cos(angle * .37) * wob - drop * r * 3.2;

    g.save();
    try {
      // ground shadow: MUST be the first fill (jumping tops skip exactly this one)
      g.save(); g.translate((+t.x || 0) + r * .12, (+t.y || 0) + r * .26); g.scale(1, .5);
      const shR = r * (1.25 + tilt * .35) * (1 - drop * .4), sh = g.createRadialGradient(0, 0, r * .15, 0, 0, shR);
      sh.addColorStop(0, `rgba(0,0,0,${.55 * (1 - drop * .6)})`); sh.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = sh; g.beginPath(); g.arc(0, 0, shR, 0, TAU); g.fill(); g.restore();
      // team ring on the floor
      if (t.team && !opts.preview) {
        g.save(); g.translate(+t.x || 0, (+t.y || 0) + r * .18); g.scale(1, .42);
        g.strokeStyle = hex(t.team, .26 * entry); g.lineWidth = r * .07; g.beginPath(); g.arc(0, 0, r * 1.1, .2, Math.PI - .2); g.stroke(); g.restore();
      }
      // compose the spinning top on the scratch canvas
      const s = scratchFor(size);
      s.translate(half, half);
      s.save(); s.translate(0, R * px * (.10 + tilt * .05)); s.rotate(angle); s.drawImage(sp.side, -half, -half); s.restore();
      const blur = stopped || opts.preview ? 0 : spinRatio * (TAU / f.n) * .55;
      if (blur > .02) {
        for (let i = 3; i >= 1; i--) { s.save(); s.globalAlpha = .16 + (3 - i) * .08; s.rotate(angle - dir * blur * i / 3); s.drawImage(sp.body, -half, -half); s.restore(); }
      }
      s.save(); s.globalAlpha = 1; s.rotate(angle); s.drawImage(sp.body, -half, -half);
      // animated chip faces and moving parts live in the spinning frame
      const chip = SPECIAL_CHIP[c.shape];
      if (chip) { s.save(); s.scale(px, px); if (c.spin === 'L') s.scale(1, -1); chip(s, t, R, angle); s.restore(); }
      mechanisms(s, t, R, px);
      s.restore();
      // fixed key light from the upper left: the metal flashes as the blades turn through it
      s.globalCompositeOperation = 'source-atop';
      const L = R * px * 1.2;
      const shade = s.createLinearGradient(-L, -L, L, L);
      shade.addColorStop(0, 'rgba(255,255,255,.30)'); shade.addColorStop(.42, 'rgba(255,255,255,0)'); shade.addColorStop(.62, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,4,12,.42)');
      s.fillStyle = shade; s.fillRect(-half, -half, size, size);
      const band = s.createLinearGradient(-L, -L * .2, L * .2, L);
      band.addColorStop(0, 'rgba(255,255,255,0)'); band.addColorStop(.44, 'rgba(255,255,255,0)'); band.addColorStop(.5, `rgba(255,255,255,${.22 + spinRatio * .18})`); band.addColorStop(.56, 'rgba(255,255,255,0)');
      s.fillStyle = band; s.fillRect(-half, -half, size, size);
      // burst damage: cracks that glow red near the end
      const dmg = u(((t.burstMeter || 0) - 40) / 60);
      if (dmg > 0) {
        s.save(); s.rotate(angle); s.scale(px, px);
        s.strokeStyle = `rgba(10,6,8,${.45 + dmg * .4})`; s.lineWidth = R * .03;
        const seed = (t.index || 0) * 7 + 3;
        for (let k = 0; k < 2 + Math.round(dmg * 4); k++) {
          const a = (seed * 1.37 + k * 2.39) % TAU;
          s.beginPath(); s.moveTo(...pol(a, R * .55));
          s.lineTo(...pol(a + .12, R * .72)); s.lineTo(...pol(a - .05, R * .86)); s.lineTo(...pol(a + .09, R * .98)); s.stroke();
        }
        if (dmg > .6) { s.globalCompositeOperation = 'source-atop'; s.fillStyle = `rgba(255,60,40,${(dmg - .6) * .5 * (.6 + .4 * Math.sin(time * 18))})`; s.fillRect(-R * 1.3, -R * 1.3, R * 2.6, R * 2.6); }
        s.restore();
      }
      // a hit flashes the whole top white for an instant
      const flashHit = u(t.ixHitFlash || 0) * .8 + u(t.skillClashPulse || 0) * .25;
      if (flashHit > .03) { s.globalCompositeOperation = 'source-atop'; s.fillStyle = `rgba(255,255,255,${flashHit * .55})`; s.fillRect(-half, -half, size, size); }
      if (D && D.dim > .01) { s.globalCompositeOperation = 'source-atop'; s.fillStyle = `rgba(5,8,18,${D.dim * .8})`; s.fillRect(-half, -half, size, size); }
      // place it: tilt squashes the disc along the direction it leans
      g.translate(x, y);
      g.rotate(prec); g.scale(1, 1 - tilt * .34); g.rotate(-prec);
      const k = scale * (1 + drop * 1.1) / px, whole = () => g.drawImage(scratch, 0, 0, size, size, -half * k, -half * k, size * k, size * k), loose = D?.apart;
      g.globalAlpha *= .25 + .75 * entry;
      if (!loose) whole(); else {                                                     // it works loose: three wedges a little apart, the light inside between them, the hub on top
        window.ArenaDanger.core(g, t, 0, 0, r); for (let i = 0; i < loose.n; i++) { const a = angle + dir * (loose.at + i * TAU / loose.n), q = loose.gap[i] * r; g.save(); g.translate(Math.cos(a) * q, Math.sin(a) * q); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * 1.7, a - Math.PI / loose.n, a + Math.PI / loose.n); g.closePath(); g.clip(); whole(); g.restore(); }
        g.save(); g.beginPath(); g.arc(0, 0, r * .36, 0, TAU); g.clip(); whole(); g.restore();
      }
      // thin rim light on the lit side (screen space)
      if (f.style === 'lobe' || f.style === 'gear' || f.style === 'wood') { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = r * .04; g.beginPath(); g.arc(0, 0, r * .93, 3.6, 4.7); g.stroke(); }
    } finally { g.restore(); }
  }
  // moving parts that depend on live skill state
  function mechanisms(s, t, R, px) {
    const c = t.c, shape = c.shape;
    s.save(); s.scale(px, px); if (c.spin === 'L') s.scale(1, -1);
    if (shape === 'skyPouncer') {
      const lift = u((t.skyJumpHeight || 0) / 1.35);
      if (lift > .02) for (const side of [-1, 1]) {
        s.save(); s.rotate(side * (.5 + lift * .5));
        const g2 = s.createLinearGradient(0, 0, -R * 1.3, 0); g2.addColorStop(0, hex(c.accent || '#fff', .95)); g2.addColorStop(1, hex(c.primary || '#6df', .2));
        s.fillStyle = g2; s.beginPath(); s.moveTo(R * .2, side * R * .2); s.quadraticCurveTo(-R * .4, side * R * (1 + lift * .5), -R * (1.1 + lift * .4), side * R * (.6 + lift * .3)); s.lineTo(-R * .5, side * R * .3); s.closePath(); s.fill(); s.restore();
      }
    } else if (shape === 'sevenfoldSword') {
      const arts = ['flash', 'moon', 'pierce', 'swallow', 'shadow', 'draw', 'guard'], sel = arts.indexOf(t.swordArt), engaged = t.swordState && t.swordState !== 'idle';
      if (engaged && sel >= 0) { s.save(); s.rotate(sel * TAU / 7); const g2 = s.createLinearGradient(R * .7, 0, R * 1.35, 0); g2.addColorStop(0, '#ffffff'); g2.addColorStop(1, hex(c.primary || '#8cf', .1)); s.fillStyle = g2; s.beginPath(); s.moveTo(R * .7, -R * .07); s.lineTo(R * 1.32, 0); s.lineTo(R * .7, R * .07); s.closePath(); s.fill(); s.restore(); }
    } else if (shape === 'bloodrageBerserker') {
      const charge = t.rageSkillState === 'smashCharge', rush = t.rageSkillState === 'smashRush';
      if (charge || rush) { s.globalCompositeOperation = 'lighter'; s.strokeStyle = hex('#ff3b2f', rush ? .9 : .5); s.lineWidth = R * .07; s.beginPath(); s.arc(0, 0, R * (rush ? 1.02 : .9), 0, TAU); s.stroke(); }
    } else if (shape === 'worldpressColossus') {
      const v = u(t.colossusVortexStrength); if (v > .05) { s.globalCompositeOperation = 'lighter'; s.strokeStyle = hex(c.primary || '#a8f', v * .7); s.lineWidth = R * .05; for (let i = 0; i < 3; i++) { s.beginPath(); s.arc(0, 0, R * (.6 + i * .15), i * 2.1, i * 2.1 + 1.6); s.stroke(); } }
    }
    if (t.relayCoreBondData) { const p = u(Math.max(t.relayBondSkillPulse || 0, t.relayBondLocalFx || 0)); if (p > .05) { s.globalCompositeOperation = 'lighter'; s.fillStyle = hex(t.relayBondColor || c.primary, p * .5); s.beginPath(); s.arc(0, 0, R * .5, 0, TAU); s.fill(); } }
    s.restore();
  }

  // install: the base top class draws through this renderer; jump/raise wrappers keep working
  VisualTop.prototype.drawModel = function () { render(ctx, this); };
  window.ArenaModels = Object.freeze({
    render: (g, t, opts) => render(g, t, opts), profiles: FAMILY, version: 'v3',
    // the cached body of a top, for effects that need its picture (burst pieces, ring-outs)
    spriteOf: (t, px = 2) => { const R = Math.round(Math.max(4, +t.r || 16) * 2) / 2; return sprite(t, R, px); }
  });
  // the old speed spokes and halo arcs fight the new spin blur: keep only a faint aura
  const PreviousTop = Top;
  Top = class Top extends PreviousTop {
    drawSpeedCrown() { }
    drawAura() {
      if (this.out || this.burst) return;
      const p = u(Math.abs(this.omega || 0) / 55);
      if (p < .05) return;
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      const halo = ctx.createRadialGradient(this.x, this.y, this.r * .4, this.x, this.y, this.r * 2);
      halo.addColorStop(0, hex(this.c.primary || '#7df', .10 * p)); halo.addColorStop(1, hex(this.c.primary || '#7df', 0));
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(this.x, this.y, this.r * 2, 0, TAU); ctx.fill(); ctx.restore();
    }
  };

  // panel previews
  function refreshPreview(id) {
    if (document.documentElement.dataset.arenaModels === 'v7') return;       // the solid models draw the previews themselves
    const host = document.querySelector('#' + id + ' .model-preview'), c = cfg[id]; if (!host || !c) return;
    const canvas = host.querySelector('canvas'); if (!canvas) return;
    const g2 = canvas.getContext('2d'); if (!g2) return;
    g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, canvas.width, canvas.height);
    const glow = g2.createRadialGradient(260, 120, 10, 260, 120, 150); glow.addColorStop(0, hex(c.primary || '#7df', .22)); glow.addColorStop(1, hex(c.primary || '#7df', 0));
    g2.fillStyle = glow; g2.fillRect(0, 0, canvas.width, canvas.height);
    render(g2, { c, x: 260, y: 112, r: 84, angle: -.5, energy: 100, omega: 0, omega0: 50, tilt: .14, precession: 1.2, index: id === 'p1' ? 0 : 1 }, { preview: true, px: 1.5 });
  }
  const previous = renderPanel;
  renderPanel = function (id) { previous(id); refreshPreview(id); };
  for (const id of ['p1', 'p2']) { refreshPreview(id); document.querySelector('#' + id)?.addEventListener('input', () => setTimeout(() => refreshPreview(id), 0)); }
  document.documentElement.dataset.arenaModels = 'v3';
})();
