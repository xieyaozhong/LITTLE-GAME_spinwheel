/* Arena director V7 — time and camera for the battle picture.
   - ArenaTime: heavy hits, knockouts and signature skills briefly slow the battle down. The cue comes from the
     battle's own events, so both phones of an online match slow down at the same moment; the physics itself
     still runs in fixed steps and gives the same result.
   - ArenaCamera: follows the tops, closer when they fight, wide when they part, and leans in on skills. The
     button in the corner switches to the full view. A blow knocks it in the direction of the push; it swings
     back on a stiff spring, in real time, so the picture moves while the battle holds.
   Drawing and pacing only. */
(() => {
  const { min, max, abs, exp, hypot, round, sqrt, sin } = Math, clamp = (v, a, b) => max(a, min(b, v)), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const teamOf = t => t?.teamIndex ?? (t?.index ? 1 : 0), alive = t => !!t && !t.out && !t.burst;

  /* ---------- time ---------- */
  const cues = []; let real = performance.now(), virtual = real, scale = 1, lastBig = -1e9;
  const T = window.ArenaTime = {
    now: () => virtual, get scale() { return scale; },
    /* hold: ms of real time at `s` speed, then `out` ms easing back to normal */
    slow(ms, s, out = 160) { if (reduced.matches) return; cues.push({ t: performance.now(), ms, s, out }); if (cues.length > 6) cues.shift(); },
    tick() {
      const now = performance.now(), dt = clamp(now - real, 0, 100); real = now; let k = 1;
      for (let i = cues.length - 1; i >= 0; i--) { const c = cues[i], a = now - c.t; if (a > c.ms + c.out || a < 0) { cues.splice(i, 1); continue; } const e = a <= c.ms ? 0 : (a - c.ms) / c.out; k = min(k, c.s + (1 - c.s) * e * e); }
      scale = running && !paused ? k : 1; virtual += dt * scale; return dt;
    },
    clear() { cues.length = 0; scale = 1; }
  };

  /* ---------- camera ---------- */
  const KEY = 'spinarena.camera'; let mode = 'follow'; try { mode = localStorage.getItem(KEY) || (reduced.matches ? 'full' : 'follow'); } catch (_) { }
  const C = { x: 300, y: 300, z: 1, vx: 0, vy: 0, vz: 0, over: 0, dip: 0 }, focus = { until: 0, a: null, b: null, z: 2.3, from: 0 }, exit = { until: 0, x: 0, y: 0 };
  const NEAR = 2, CLOSE = 2.25, EXIT = 1.8;                                 // the same framing on a phone, a tablet and a computer: two players side by side see one picture
  const spring = (k, target, w, dt) => { const v = 'v' + k, d = C[k] - target, f = C[v] + w * d; C[k] = target + (d + f * dt) * exp(-w * dt); C[v] = (C[v] - w * f * dt) * exp(-w * dt); };   // critically damped
  // knocked about by blows: position, roll and a small push in, each an underdamped spring
  const J = { x: 0, y: 0, r: 0, z: 0, vx: 0, vy: 0, vr: 0, vz: 0, t: 0 }, still = () => { J.x = J.y = J.r = J.z = J.vx = J.vy = J.vr = J.vz = 0; };
  function jolt(dt) { const n = Math.ceil(dt / .004) || 0, h = dt / max(1, n); J.t += dt; for (let i = 0; i < n; i++) for (const [k, w, d] of [['x', 46, .30], ['y', 46, .30], ['r', 38, .26], ['z', 27, .5]]) { const v = 'v' + k; J[v] += (-w * w * J[k] - 2 * d * w * J[v]) * h; J[k] += J[v] * h; } }
  let endAt = 0, wasRunning = false;
  function aim(dt, now) {
    let tx = W / 2, ty = H / 2, tz = 1; const half = W / 2, guest = window.ArenaBonds?.state.run, live = guest && guest.ph !== 'out' ? [...tops.filter(alive), guest.g] : tops.filter(alive);      // a partner that has jumped in belongs in the picture
    if (running && !wasRunning) { C.x = tx; C.y = ty; C.z = 1; C.vx = C.vy = C.vz = C.dip = 0; focus.until = exit.until = 0; endAt = 0; } if (!running && wasRunning) endAt = now; wasRunning = running;
    if (mode === 'follow' && live.length && (running || now - endAt < 1700)) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const seen = now < focus.until ? live.filter(t => t === focus.a || t === focus.b || t.bdGuest) : live;
      for (const t of seen.length ? seen : live) { const m = t.r * 1.9 + 10, lx = clamp((t.vx || 0) * .14, -40, 40), ly = clamp((t.vy || 0) * .14, -40, 40); x0 = min(x0, t.x - m, t.x + lx - m); x1 = max(x1, t.x + m, t.x + lx + m); y0 = min(y0, t.y - m - (t.skyJumpHeight || 0) * 26, t.y + ly - m); y1 = max(y1, t.y + m, t.y + ly + m); }
      const need = max(x1 - x0, y1 - y0) / 2, top = now < focus.until ? focus.z : NEAR; tz = clamp(half * .97 / max(need, 1), 1, !running ? min(top, 1.8) : top); tx = (x0 + x1) / 2; ty = (y0 + y1) / 2;
      if (time < .4) tz = 1 + (tz - 1) * clamp((time - .02) / .15, 0, 1);                    // open wide and come down together with the tops
    }
    const hung = mode === 'follow' && running ? live.find(t => t.dgRim > 0) : null; if (hung) { const d = hypot(hung.x - W / 2, hung.y - H / 2) || 1; tx = hung.x + (hung.x - W / 2) / d * 6; ty = hung.y + (hung.y - H / 2) / d * 6; tz = 2.05; }      // one hangs on the wall: look a little beyond it
    if (mode === 'follow' && now < exit.until) { tx = exit.x; ty = exit.y; tz = EXIT; }                          // watch the loser fly over the wall
    // a cut-in covers a quarter of the picture: slide the fight into the part that stays free
    const cut = mode === 'follow' ? window.ArenaOverlay?.cuts?.[0] : null, on = cut && now - cut.at < cut.dur * .8; if (on) tz = max(1, tz * .88); C.dip += ((on ? (cut.team ? -1 : 1) * .125 * H / max(1, C.z) : 0) - C.dip) * (1 - exp(-dt * (on ? 10 : 5)));
    const leaving = !!hung || mode === 'follow' && now < exit.until; C.over += ((leaving ? 64 : 0) - C.over) * (1 - exp(-dt * (leaving ? 9 : 5))); const wide = half / tz - (leaving ? 64 : 0); tx = clamp(tx, wide, W - wide); ty = clamp(ty, wide, H - wide);
    const quick = now < exit.until ? 10 : time < .9 ? 16 : now < focus.until ? 7.5 : 4.2; spring('z', tz, tz < C.z ? 7 : quick * .72, dt); C.z = clamp(C.z, 1, 2.6); spring('x', tx, quick, dt); spring('y', ty, quick, dt);
    const h = half / C.z - C.over; C.x = clamp(C.x, h, W - h); C.y = clamp(C.y, h, H - h); if (C.z < 1.002 && C.over < .5) { C.z = 1; C.x = W / 2; C.y = H / 2; }
  }
  window.ArenaCamera = {
    get x() { return C.x; }, get y() { return C.y + C.dip; }, get z() { return C.z; }, get mode() { return mode; },
    toScreen: (x, y) => [(x - C.x) * C.z + W / 2, (y - C.y - C.dip) * C.z + H / 2, C.z], toWorld: (x, y) => [(x - W / 2) / C.z + C.x, (y - H / 2) / C.z + C.y + C.dip, C.z],
    /* a push of `amp` arena units along (ux, uy), `roll` radians, `push` more zoom at the peak */
    kick(ux, uy, amp, roll = 0, push = 0) { if (reduced.matches || !running) return; const k = 1 / sqrt(C.z); J.vx += ux * amp * k * 66; J.vy += uy * amp * k * 66; J.vr += roll * 54; J.vz += push * 48; const m = hypot(J.vx, J.vy); if (m > 1300) { J.vx *= 1300 / m; J.vy *= 1300 / m; } J.vr = clamp(J.vr, -1.6, 1.6); J.vz = min(J.vz, 3.2); }, get jolt() { return J; },
    look(a, b, ms = 900, z = 2.4) { const now = performance.now(); if (mode !== 'follow' || reduced.matches) return; focus.a = a; focus.b = b; focus.z = min(z, CLOSE); focus.until = max(now + ms, focus.a === a ? focus.until : 0); },
    /* at once the whole arena, for a top that is suddenly somewhere else */
    wide(a, b, ms = 900) { if (mode !== 'follow') return; this.look(a, b, ms, 1); if (reduced.matches) return; C.x = W / 2; C.y = H / 2; C.z = 1; C.vx = C.vy = C.vz = 0; },
    set(m) { mode = m === 'full' ? 'full' : 'follow'; try { localStorage.setItem(KEY, mode); } catch (_) { } paint(); }
  };

  /* ---------- cues from the battle ---------- */
  let cursor = null, fresh = [];
  function listen(now) {
    const q = window.ArenaFXQueue; if (!q) return; const seen = cursor; let i = q.length - 1; while (i >= 0 && q[i] !== seen) i--; fresh = q.slice(i + 1);
    for (const e of fresh) {
      try { window.ArenaImpact?.event(e); } catch (err) { console.error(err); }           // hit-stop, camera, marks, vibration
      if (e.type === 'duel') window.ArenaCamera.look(e.a, e.b, 1000, 2.3);
      else if (e.type === 'burst') { lastBig = now; T.slow(170, .06, 620); C.vz += 1.2; }
      else if (e.type === 'out') { lastBig = now; T.slow(120, .16, 520); if (e.a) { const d = hypot(e.a.x - W / 2, e.a.y - H / 2) || 1; exit.x = e.a.x + (e.a.x - W / 2) / d * 30; exit.y = e.a.y + (e.a.y - H / 2) / d * 30; exit.until = now + 1050; } }
    }
    cursor = q.length ? q[q.length - 1] : null;
  }

  /* ---------- the button ---------- */
  const host = document.querySelector('.arena'); let btn = null, cutIn = false;
  function paint() { if (!btn) return; const f = mode === 'follow'; btn.setAttribute('aria-pressed', String(f)); btn.title = f ? '鏡頭跟隨中，點一下看全場' : '全場畫面，點一下讓鏡頭跟隨'; btn.setAttribute('aria-label', btn.title); btn.innerHTML = f ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4"/></svg><span>跟隨</span>' : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/></svg><span>全場</span>'; }
  if (host) {
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'camera-btn'; host.appendChild(btn); paint();
    for (const n of ['pointerdown', 'touchstart', 'mousedown']) btn.addEventListener(n, e => e.stopPropagation()); btn.addEventListener('click', e => { e.stopPropagation(); window.ArenaCamera.set(mode === 'follow' ? 'full' : 'follow'); });
    const css = document.createElement('style'); css.textContent = 'body.phase-battle .card,body.phase-battle .btns{-webkit-backdrop-filter:none;backdrop-filter:none}.camera-btn{position:absolute;right:8px;top:8px;z-index:6;display:flex;align-items:center;gap:5px;min-height:34px;padding:0 10px 0 8px;border:1px solid #ffffff2e;border-radius:999px;background:#0a1322cc;color:#dcebff;font:700 12px/1 system-ui,sans-serif;cursor:pointer;touch-action:manipulation;transition:opacity .14s}.arena .battle-telemetry{transition:opacity .14s}.arena.cut-in .battle-telemetry,.arena.cut-in .camera-btn{opacity:0}.camera-btn svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.camera-btn[aria-pressed=true]{border-color:#5fd0ff77;color:#a9e6ff}.camera-btn:focus-visible{outline:2px solid #ffd277;outline-offset:2px}'; document.head.appendChild(css);
  }

  /* ---------- the outermost layer of every frame ---------- */
  // an effect that fails halfway must never leave the picture turned or zoomed for the frames after it
  let depth = 0; const save0 = ctx.save.bind(ctx), restore0 = ctx.restore.bind(ctx), level = () => { while (depth > 0) ctx.restore(); }; ctx.save = () => { depth++; save0(); }; ctx.restore = () => { if (depth > 0) { depth--; restore0(); } };
  const prev = drawScene;
  const away = () => !running && /\bphase-(select|result)\b/.test(document.body.className);     // the arena is hidden while picking and on the result page
  drawScene = function () {
    if (away()) { T.tick(); window.ArenaStage?.prepare?.(); return; }
    const dt = T.tick() / 1000, now = performance.now(), white = flash, rough = shake; listen(now); try { window.ArenaSound?.frame(fresh, scale); } catch (e) { console.error(e); } fresh = [];
    if (running && !wasRunning) still(); aim(min(dt, .25), now); jolt(min(dt, .12)); flash = shake = 0;                 // the white flash belongs to the screen, not to the arena; the camera does the shaking
    // rumble left by skills and finishes: a smooth tremble instead of random jumps
    const m = reduced.matches ? 0 : min(8, rough * .40) / sqrt(C.z), q = J.t * 6.28, jx = J.x + m * (sin(q * 17.3) * .6 + sin(q * 27.1 + 1) * .4), jy = J.y + m * (sin(q * 19.7 + 2) * .6 + sin(q * 24.3) * .4), jr = J.r + m * .0016 * sin(q * 15.1 + .7), moved = abs(jx) + abs(jy) > .05 || abs(jr) > .0004 || J.z > .001;
    const cover = 1 + max(0, J.z) + (moved ? ((abs(jx) + abs(jy)) * .9 + abs(jr) * 300) / 300 : 0), z = C.z * cover;                                   // zoom in just enough to hide the edges
    if (C.over > .3 || abs(C.dip) > .3) { ctx.fillStyle = '#060a14'; ctx.fillRect(0, 0, W, H); }
    level(); ctx.save();
    try { if (z > 1.001 || moved || C.over > .3 || abs(C.dip) > .3) { ctx.translate(W / 2, H / 2); if (moved) ctx.rotate(jr); ctx.scale(z, z); ctx.translate(jx - C.x, jy - C.y - C.dip); } prev(); window.ArenaImpact?.overPass(); } finally { flash = white; shake = rough; level(); }
    if (white > 0) { ctx.fillStyle = `rgba(255,255,255,${white * .22})`; ctx.fillRect(0, 0, W, H); }
    window.ArenaOverlay?.draw?.(now);                                          // screen-space layer (cut-ins), above the camera
    window.ArenaDanger?.screen?.(now);                                         // and the signs that a top is about to lose
    const cut = !!window.ArenaOverlay?.cuts?.length; if (cut !== cutIn) { cutIn = cut; host?.classList.toggle('cut-in', cut); }      // read-outs step aside for a cut-in
  };
  document.documentElement.dataset.arenaDirector = 'v7';
})();
