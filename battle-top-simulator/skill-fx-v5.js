/* Skill FX V5 — a distinct, readable animation for every special skill.
   Three layers:
   - floor: fields and marks painted on the bowl under the tops (taiji field, clock dial, quake cracks,
     landing reticle, mist ripples, wood rings);
   - live: effects that follow a top while a state lasts (charm ribbon, rage flames, orbiting swords,
     frozen clock, morph plates, twin tether, fang marks, guard shields);
   - activation: a one-off animation plus a slanted name cut-in when a skill fires.
   Pure drawing. Randomness comes from a hash of the effect's own seed, never from Math.random,
   so nothing here can touch the shared battle random stream. */
(() => {
  const TAU = Math.PI * 2;
  const u = v => clamp(Number(v) || 0, 0, 1);
  const ease = p => 1 - Math.pow(1 - u(p), 3);
  const hx = (h, a = 1) => { const s = String(h || '#9df').replace('#', ''); const n = parseInt(s.length === 3 ? s.split('').map(x => x + x).join('') : s.slice(0, 6), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${clamp(a, 0, 1)})`; };
  const hash = (s, i) => { let x = Math.sin((s + 1) * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); };
  const alive = t => t && !t.out && !t.burst;
  const teamOf = t => t?.teamIndex ?? (t?.index ? 1 : 0);
  const liftOf = t => (t.c?.skyPouncer ? (t.skyJumpHeight || 0) * 24 : 0) + (t.colossusJumpHeight ? t.colossusJumpHeight * t.r * 1.6 : 0);
  const now = () => (typeof time === 'number' ? time : 0);
  const old = window.ArenaSkillModels || {};
  function kindOf(t) {
    const c = t?.c || {};
    if (c.splitTop || t?.splitPart || c.shape === 'twinNova' || c.shape === 'twinNovaChild') return 'twin';
    if (c.skyPouncer) return 'sky'; if (c.phaseCloak) return 'phase'; if (c.charmAura || c.charmEngine) return 'charm';
    if (c.rageEngine) return 'rage'; if (c.adaptiveMorph) return 'morph'; if (c.taijiV2 || c.taijiWheel || c.taijiMystic) return 'taiji';
    if (c.sevenSword) return 'sword'; if (c.timeStopEngine) return 'chrono'; if (c.juggernautEngine || c.relayDoubleSlot) return 'colossus';
    if (c.counterTarget === 'wizardRod') return 'breaker'; if (c.counterTarget === 'customTop' || c.shape === 'wooden') return 'wooden';
    return '';
  }
  function glowDisc(x, y, r, col, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, hx(col, a)); g.addColorStop(1, hx(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function crescent(r, w, col, a) { ctx.fillStyle = hx(col, a); ctx.beginPath(); ctx.arc(0, 0, r, -1.15, 1.15); ctx.arc(-w, 0, r * .92, 1.05, -1.05, true); ctx.closePath(); ctx.fill(); }

  /* =================== floor layer (under the tops) =================== */
  function floor() {
    for (const t of tops) {
      if (!alive(t)) continue;
      const k = kindOf(t), r = t.r, col = t.c.primary || '#8df', acc = t.c.accent || '#fff';
      ctx.save();
      if (k === 'taiji' && (t.taijiMode || t.c.taijiMystic)) {
        // a slow taiji field on the floor; yin pulls in (cool), yang pushes out (warm)
        const yang = t.taijiMode === 'yang', R = r * (3 + u((t.taijiChi || 0) / 120) * 1.2), rot = now() * (yang ? -1.1 : .8);
        ctx.translate(t.x, t.y); ctx.rotate(rot); ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = .55;
        ctx.fillStyle = hx(yang ? '#ffb15a' : '#8fe6ff', .10); ctx.beginPath(); ctx.arc(0, 0, R, Math.PI / 2, Math.PI * 1.5); ctx.arc(0, -R / 2, R / 2, -Math.PI / 2, Math.PI / 2); ctx.arc(0, R / 2, R / 2, -Math.PI / 2, Math.PI / 2, true); ctx.fill();
        ctx.strokeStyle = hx(yang ? '#ffcf8a' : '#bff4ff', .35); ctx.lineWidth = r * .07; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
        for (const s of [-1, 1]) glowDisc(0, s * R / 2, R * .16, s < 0 ? '#ffffff' : (yang ? '#ff9a3c' : '#3fd8ff'), .55);
        ctx.globalAlpha = .4; ctx.lineWidth = r * .04;
        for (let i = 0; i < 6; i++) { ctx.beginPath(); const a = i * TAU / 6; ctx.arc(0, 0, R * (yang ? .7 + .3 * ((now() * .8 + i / 6) % 1) : 1 - .7 * ((now() * .6 + i / 6) % 1)), a, a + .5); ctx.stroke(); }
      } else if (k === 'chrono' && (t.chronoState === 'charge' || t.chronoState === 'stop' || t.chronoState === 'releaseCharge')) {
        // a clock dial spreads across the floor; during the stop it covers the field
        const stop = t.chronoState === 'stop', p = stop ? 1 : u((t.chronoChargeTimer ?? .5) / 1) * .6 + .3;
        const R = stop ? Math.min(W, H) * .48 : r * (2.4 + p * 1.6), cx = stop ? W / 2 : t.x, cy = stop ? H / 2 : t.y;
        ctx.translate(cx, cy); ctx.globalCompositeOperation = 'screen';
        ctx.strokeStyle = hx(col, stop ? .55 : .45); ctx.lineWidth = r * (stop ? .12 : .08); ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
        for (let i = 0; i < 60; i++) { const a = i * TAU / 60, big = i % 5 === 0; ctx.strokeStyle = hx(big ? '#ffffff' : col, big ? .6 : .3); ctx.lineWidth = big ? r * .08 : r * .03; ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * (big ? .88 : .93), Math.sin(a) * R * (big ? .88 : .93)); ctx.lineTo(Math.cos(a) * R * .98, Math.sin(a) * R * .98); ctx.stroke(); }
        const hand = stop ? -Math.PI / 2 : now() * 5;
        ctx.strokeStyle = hx('#ffffff', .75); ctx.lineWidth = r * .1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(hand) * R * .85, Math.sin(hand) * R * .85); ctx.stroke();
        ctx.strokeStyle = hx(col, .7); ctx.lineWidth = r * .16; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(hand * .08) * R * .5, Math.sin(hand * .08) * R * .5); ctx.stroke();
        if (stop) { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(40,90,140,.10)'; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill(); }
      } else if (k === 'colossus') {
        const st = t.colossusSkillState || 'idle', quake = u(t.colossusQuakePulse || 0), vortex = u(t.colossusVortexStrength || 0);
        if (st === 'quakeCrouch' || st === 'quakeLeap' || quake > .05) {
          // radial cracks and shock rings in the floor
          ctx.translate(t.x, t.y); const s = (t.index || 0) * 13 + 5, reach = r * (2.2 + quake * 3.2);
          ctx.strokeStyle = `rgba(255,210,140,${.25 + quake * .5})`; ctx.lineWidth = r * .07; ctx.lineCap = 'round';
          for (let i = 0; i < 9; i++) {
            let a = i * TAU / 9 + hash(s, i) * .5, x = Math.cos(a) * r * .9, y = Math.sin(a) * r * .9; ctx.beginPath(); ctx.moveTo(x, y);
            for (let j = 1; j <= 4; j++) { a += (hash(s, i * 7 + j) - .5) * .6; const d = r * .9 + reach * j / 4; x = Math.cos(a) * d; y = Math.sin(a) * d; ctx.lineTo(x, y); }
            ctx.stroke();
          }
          ctx.globalCompositeOperation = 'screen';
          for (let i = 0; i < 3; i++) { const q = (now() * 1.6 + i / 3) % 1; ctx.strokeStyle = hx(acc, (1 - q) * .45 * (quake + .2)); ctx.lineWidth = r * .12 * (1 - q); ctx.beginPath(); ctx.ellipse(0, r * .1, r * (1.2 + q * 4.5), r * (1.2 + q * 4.5) * .9, 0, 0, TAU); ctx.stroke(); }
        }
        if (vortex > .05 || st === 'vortexWindup' || st === 'vortexActive') {
          ctx.translate(t.x, t.y); ctx.globalCompositeOperation = 'screen'; ctx.rotate(-now() * 4);
          const R = r * (3 + vortex * 2.5);
          for (let i = 0; i < 4; i++) { ctx.rotate(TAU / 4); ctx.strokeStyle = hx(col, .2 + vortex * .45); ctx.lineWidth = r * .1; ctx.beginPath(); for (let j = 0; j <= 30; j++) { const q = j / 30, a = q * 2.6, d = R * (1 - q * .82); const x = Math.cos(a) * d, y = Math.sin(a) * d; j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
        }
      } else if (k === 'sky' && t.skyJumpState && t.skyJumpState !== 'idle') {
        // landing reticle under the falcon while it is in the air
        const tgt = t.skyTarget && alive(t.skyTarget) ? t.skyTarget : null, x = tgt ? tgt.x : t.x, y = tgt ? tgt.y : t.y, h = u((t.skyJumpHeight || 0) / 1.35);
        ctx.translate(x, y); ctx.rotate(now() * 2); ctx.strokeStyle = hx(col, .35 + h * .45); ctx.lineWidth = r * .07;
        const R = r * (1.5 + (1 - h) * .6);
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 0, R, i * TAU / 4 + .25, i * TAU / 4 + 1.25); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(-R * .35, 0); ctx.lineTo(R * .35, 0); ctx.moveTo(0, -R * .35); ctx.lineTo(0, R * .35); ctx.stroke();
      } else if (k === 'phase' && t.phaseInvisible) {
        // mist: rippling rings on the floor where the chameleon hides
        ctx.translate(t.x, t.y); ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < 3; i++) { const q = (now() * .7 + i / 3) % 1; ctx.strokeStyle = hx(acc, (1 - q) * .22); ctx.lineWidth = r * .05; ctx.beginPath(); for (let j = 0; j <= 48; j++) { const a = j / 48 * TAU, d = r * (1 + q * 2.4) * (1 + .06 * Math.sin(a * 6 + now() * 5)); const x = Math.cos(a) * d, y = Math.sin(a) * d; j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
      } else if (k === 'wooden' && (t.woodAuraCooldown || 0) > .3) {
        // growth rings of wood spread over the floor
        const p = u(((t.woodAuraCooldown || 0) - .3) / .3); ctx.translate(t.x, t.y); ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < 4; i++) { ctx.strokeStyle = `rgba(240,190,110,${(.12 + p * .3) * (1 - i * .2)})`; ctx.lineWidth = r * (.1 - i * .015); ctx.beginPath(); ctx.ellipse(0, 0, r * (1.4 + i * .55 + (1 - p) * .6), r * (1.3 + i * .5 + (1 - p) * .55), .3, 0, TAU); ctx.stroke(); }
      }
      ctx.restore();
    }
  }
  const baseArena = drawArenaBase;
  drawArenaBase = function () { baseArena(); try { if (tops.length) window.ArenaSkillFx5.floor(); } catch (e) { console.error(e); } };

  /* =================== live layer (over the top while a state lasts) =================== */
  function live(t, kind) {
    if (!alive(t)) return;
    const r = t.r, col = t.c.primary || '#8df', acc = t.c.accent || '#fff', lift = liftOf(t), x = t.x, y = t.y - lift;
    ctx.save();
    try {
      // charm: a pink ribbon from the siren to the charmed top, with notes sliding along it
      if (t.charmedBy && alive(t.charmedBy) && !t.phaseInvisible) {
        const s = t.charmedBy, sc = s.c.primary || '#ff72cf', dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy) || 1;
        const nx = -dy / d, ny = dx / d, wave = Math.sin(now() * 7) * r * .8;
        const mx = (s.x + x) / 2 + nx * wave, my = (s.y + y) / 2 + ny * wave;
        ctx.globalCompositeOperation = 'screen'; ctx.lineCap = 'round';
        for (const [w, a] of [[r * .32, .16], [r * .12, .55]]) { ctx.strokeStyle = hx(sc, a); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.quadraticCurveTo(mx, my, x, y); ctx.stroke(); }
        for (let i = 0; i < 3; i++) { const q = (now() * .9 + i / 3) % 1, px = (1 - q) * (1 - q) * s.x + 2 * (1 - q) * q * mx + q * q * x, py = (1 - q) * (1 - q) * s.y + 2 * (1 - q) * q * my + q * q * y; heart(px, py, r * .28, sc, .8 * Math.sin(q * Math.PI)); }
        ctx.save(); ctx.translate(x, y); ctx.rotate(now() * 3); ctx.strokeStyle = hx(sc, .55); ctx.lineWidth = r * .08; ctx.beginPath(); for (let j = 0; j <= 40; j++) { const a = j / 40 * TAU * 1.5, d = r * (1.15 + j / 40 * .3); const px = Math.cos(a) * d, py = Math.sin(a) * d; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); ctx.restore();
      }
      // frozen by the clock emperor: an icy clock face pinned on the top
      if (t.timeFrozenBy && !t.phaseInvisible) {
        const fc = t.timeFrozenBy.c?.primary || '#9be8ff';
        ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(170,225,255,.22)'; ctx.beginPath(); ctx.arc(0, 0, r * 1.3, 0, TAU); ctx.fill();
        ctx.strokeStyle = hx(fc, .9); ctx.lineWidth = r * .09; ctx.beginPath(); ctx.arc(0, 0, r * 1.3, 0, TAU); ctx.stroke();
        for (let i = 0; i < 12; i++) { const a = i * TAU / 12; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12); ctx.lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3); ctx.lineWidth = r * .05; ctx.stroke(); }
        ctx.fillStyle = '#ffffff'; ctx.font = `900 ${r * .7}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('停', 0, -r * 1.75);
        ctx.restore();
      }
      if (kind === 'rage' && !t.phaseInvisible) {
        const stage = clamp(t.rageStageSeen || 0, 0, 3), st = t.rageSkillState || 'idle', heat = Math.max(stage / 3, st !== 'idle' ? .6 : 0);
        if (heat > .05) {
          // flames lick backwards against the direction of travel
          const sp = Math.hypot(t.vx || 0, t.vy || 0), ang = sp > 10 ? Math.atan2(t.vy, t.vx) : now();
          ctx.translate(x, y); ctx.rotate(ang + Math.PI); ctx.globalCompositeOperation = 'lighter';
          const n = 7;
          for (let i = 0; i < n; i++) {
            const a = (i - (n - 1) / 2) * .32, flick = .7 + .3 * Math.sin(now() * 17 + i * 2.1), len = r * (1.2 + heat * 1.4 + clamp(sp / 260, 0, 1) * 1.2) * flick;
            const g = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
            g.addColorStop(0, `rgba(255,230,150,${.55 * heat})`); g.addColorStop(.4, `rgba(255,70,30,${.45 * heat})`); g.addColorStop(1, 'rgba(120,0,0,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(Math.cos(a - .35) * r * .8, Math.sin(a - .35) * r * .8);
            ctx.quadraticCurveTo(Math.cos(a) * len * .6, Math.sin(a) * len * .6 + Math.sin(now() * 13 + i) * r * .2, Math.cos(a) * len, Math.sin(a) * len);
            ctx.quadraticCurveTo(Math.cos(a) * len * .5, Math.sin(a) * len * .5, Math.cos(a + .35) * r * .8, Math.sin(a + .35) * r * .8); ctx.closePath(); ctx.fill();
          }
          ctx.rotate(-(ang + Math.PI)); ctx.translate(-x, -y);
          if (st === 'hunt' && t.rageSkillTarget && alive(t.rageSkillTarget)) dashLine(x, y, t.rageSkillTarget.x, t.rageSkillTarget.y, '#ff3b30', .55, r);
          if (st === 'smashCharge') { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) { const q = (now() * 2.2 + i / 10) % 1, a = hash(t.index, i) * TAU, d = r * (3 - q * 2.2); glowDisc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * .16, '#ff4a2a', .8 * q); } }
        }
      }
      if (kind === 'sword' && !t.phaseInvisible) {
        // seven ghost swords circle the sovereign; the chosen art's sword glows and points at the target
        const st = t.swordState || 'idle', arts = ['flash', 'moon', 'pierce', 'swallow', 'shadow', 'draw', 'guard'], sel = arts.indexOf(t.swordArt);
        const tgt = t.swordTarget && alive(t.swordTarget) ? t.swordTarget : null, aim = tgt ? Math.atan2(tgt.y - y, tgt.x - x) : 0;
        ctx.translate(x, y); ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < 7; i++) {
          const engaged = st !== 'idle' && i === sel, a = engaged ? aim : now() * .9 + i * TAU / 7, d = r * (engaged ? 1.55 : 1.75);
          ctx.save(); ctx.rotate(a); ctx.translate(d, 0); ctx.rotate(engaged ? 0 : Math.PI / 2);
          sword(r * (engaged ? .95 : .55), engaged ? '#ffffff' : col, engaged ? .95 : .32); ctx.restore();
        }
        if (st === 'guard') { ctx.rotate(aim); ctx.strokeStyle = 'rgba(220,245,255,.8)'; ctx.lineWidth = r * .12; ctx.beginPath(); ctx.arc(0, 0, r * 1.45, -.9, .9); ctx.stroke(); ctx.fillStyle = 'rgba(180,230,255,.18)'; ctx.beginPath(); ctx.arc(0, 0, r * 1.45, -.9, .9); ctx.arc(0, 0, r * 1.1, .9, -.9, true); ctx.fill(); ctx.rotate(-aim); }
        ctx.translate(-x, -y);
      }
      if (kind === 'morph' && !t.phaseInvisible) {
        // armour plates reconfigure into the current form's shape
        const mode = t.morphMode || 'scan', p = u(t.morphHitWindow ? 1 : (t.morphCharge || 0));
        const n = mode === 'aegis' ? 6 : mode === 'reaper' ? 3 : mode === 'viper' ? 4 : mode === 'swift' ? 2 : 0;
        if (n) {
          ctx.translate(x, y); ctx.rotate(t.angle * .2); ctx.globalCompositeOperation = 'screen';
          for (let i = 0; i < n; i++) {
            ctx.save(); ctx.rotate(i * TAU / n); ctx.translate(r * (mode === 'aegis' ? 1.35 : 1.25), 0);
            ctx.fillStyle = hx(col, .28 + p * .35); ctx.strokeStyle = hx(acc, .7); ctx.lineWidth = r * .04;
            ctx.beginPath(); if (mode === 'aegis') { for (let j = 0; j < 6; j++) { const a = j * TAU / 6; ctx.lineTo(Math.cos(a) * r * .28, Math.sin(a) * r * .28); } } else { ctx.moveTo(-r * .2, -r * .22); ctx.lineTo(r * .42, 0); ctx.lineTo(-r * .2, r * .22); }
            ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
          }
          ctx.rotate(-t.angle * .2); ctx.translate(-x, -y);
        }
      }
      if (kind === 'twin' && t.splitPart) {
        // the two halves stay bound by a thread of starlight
        const other = tops.find(o => o !== t && alive(o) && o.splitPart && teamOf(o) === teamOf(t));
        if (other && t.splitPart === 'α') {
          ctx.globalCompositeOperation = 'screen'; dashLine(x, y, other.x, other.y, t.c.primary || '#9af', .35, r);
          for (let i = 0; i < 4; i++) { const q = (now() * .8 + i / 4) % 1; glowDisc(x + (other.x - x) * q, y + (other.y - y) * q, r * .22, '#ffffff', .6 * Math.sin(q * Math.PI)); }
        }
      }
      // rod breaker's fang marks on its victims
      const marks = clamp(t.breakerMarkCount || 0, 0, 3);
      if (marks && !t.phaseInvisible) {
        ctx.translate(x, y); ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < marks; i++) { ctx.save(); ctx.rotate(-Math.PI / 2 + (i - (marks - 1) / 2) * .5); ctx.translate(r * 1.35, 0); ctx.fillStyle = hx(t.breakerMarkColor || '#ff5b6b', .9); ctx.beginPath(); ctx.moveTo(-r * .15, -r * .12); ctx.lineTo(r * .25, 0); ctx.lineTo(-r * .15, r * .12); ctx.closePath(); ctx.fill(); ctx.restore(); }
        ctx.translate(-x, -y);
      }
      if (kind === 'phase' && t.phaseInvisible) {
        // two decoy afterimages drift around the hidden top
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < 2; i++) { const a = now() * 1.3 + i * Math.PI; glowDisc(x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 1.2, r * .9, acc, .12); }
      }
      if (t.twinInheritanceMode === 'guardian' && t.twinInheritanceAwakened) { ctx.translate(x, y); hexShield(r * 1.45, t.c.accent || '#cfe', .45 + .15 * Math.sin(now() * 4)); ctx.translate(-x, -y); }
    } finally { ctx.restore(); }
  }
  function heart(x, y, s, col, a) {
    if (a <= .02) return; ctx.save(); ctx.translate(x, y); ctx.fillStyle = hx(col, a);
    ctx.beginPath(); ctx.moveTo(0, s * .35); ctx.bezierCurveTo(-s, -s * .3, -s * .35, -s, 0, -s * .38); ctx.bezierCurveTo(s * .35, -s, s, -s * .3, 0, s * .35); ctx.fill(); ctx.restore();
  }
  function sword(len, col, a) {
    const g = ctx.createLinearGradient(-len * .2, 0, len, 0); g.addColorStop(0, hx(col, a * .4)); g.addColorStop(1, hx('#ffffff', a));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-len * .15, -len * .06); ctx.lineTo(len * .85, -len * .045); ctx.lineTo(len, 0); ctx.lineTo(len * .85, len * .045); ctx.lineTo(-len * .15, len * .06); ctx.closePath(); ctx.fill();
    ctx.fillStyle = hx(col, a); ctx.fillRect(-len * .2, -len * .14, len * .06, len * .28);
  }
  function hexShield(R, col, a) { ctx.strokeStyle = hx(col, a); ctx.lineWidth = R * .07; ctx.fillStyle = hx(col, a * .18); ctx.beginPath(); for (let i = 0; i < 6; i++) { const ang = i * TAU / 6 + now() * .5; ctx.lineTo(Math.cos(ang) * R, Math.sin(ang) * R); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
  function dashLine(x0, y0, x1, y1, col, a, r) { ctx.save(); ctx.strokeStyle = hx(col, a); ctx.lineWidth = r * .09; ctx.setLineDash([r * .5, r * .35]); ctx.lineDashOffset = -now() * r * 6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore(); }

  /* =================== activation layer =================== */
  // fx comes from skill-effects-v4: {x,y,life(1→0),color,secondary,label,kind,state,bond,strength,angle,radius,vx,vy,seed,top}
  function activation(fx) {
    const top = fx.top && alive(fx.top) ? fx.top : null;
    const p = u(1 - fx.life), x = top ? top.x : fx.x, y = top ? top.y - liftOf(top) : fx.y, r = fx.radius || 16, col = fx.color || '#8df', sec = fx.secondary || '#fff';
    const seed = fx.seed || 1, st = String(fx.state || ''), kind = fx.kind || '';
    ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'screen'; ctx.lineCap = 'round';
    try {
      if (kind === 'breaker') {
        // two fangs snap shut in front of the top, then a bite flash
        const ang = top ? Math.atan2(top.vy || 0, top.vx || 1) : fx.angle || 0, close = ease(p / .35);
        ctx.rotate(ang);
        for (const s of [-1, 1]) { ctx.save(); ctx.translate(r * 1.6, s * r * (1.3 - close * 1.05)); ctx.rotate(s * (.9 - close * .9)); ctx.scale(1, s); crescentFang(r * 1.1, '#ffe5e5', col, 1 - u((p - .5) / .5)); ctx.restore(); }
        if (p > .3) glowDisc(r * 1.6, 0, r * (1 + (p - .3) * 2), col, (1 - p) * .9);
      } else if (kind === 'twin') {
        // a star core splits: two orbs fly apart on looping paths, trailing sparkles
        const d = r * (.4 + ease(p) * 2.6);
        for (const s of [-1, 1]) { const a = s * (1.1 + p * 2.5), ox = Math.cos(a) * d, oy = Math.sin(a) * d * .6; glowDisc(ox, oy, r * (.8 - p * .4), s < 0 ? col : sec, 1 - p); for (let i = 1; i <= 4; i++) { const q = p - i * .05; if (q < 0) continue; const aa = s * (1.1 + q * 2.5), dd = r * (.4 + ease(q) * 2.6); star(Math.cos(aa) * dd, Math.sin(aa) * dd * .6, r * .18, '#ffffff', (1 - p) * (1 - i * .2)); } }
        star(0, 0, r * (1.2 + p * 1.5), '#ffffff', (1 - p) * .8, 4, p * 2);
      } else if (kind === 'sky') {
        if (st === 'climb' || st === 'orbit' || /攀升/.test(fx.label)) {
          // wind spiral rising off the floor
          for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(i * TAU / 3 + p * 6); ctx.strokeStyle = hx('#ffffff', (1 - p) * .7); ctx.lineWidth = r * .1 * (1 - p); ctx.beginPath(); for (let j = 0; j <= 20; j++) { const q = j / 20, a = q * 3, d = r * (.8 + q * 1.8 * ease(p)); const px = Math.cos(a) * d, py = Math.sin(a) * d - q * r * 2 * p; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); ctx.restore(); }
        } else {
          // dive: a beam from the sky and an impact ring with dust
          const beam = ctx.createLinearGradient(0, -r * 9, 0, 0); beam.addColorStop(0, hx(col, 0)); beam.addColorStop(1, hx('#ffffff', (1 - p) * .85));
          ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(-r * .45 * (1 - p), -r * 9); ctx.lineTo(r * .45 * (1 - p), -r * 9); ctx.lineTo(r * .2, 0); ctx.lineTo(-r * .2, 0); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = hx(col, (1 - p) * .8); ctx.lineWidth = r * .18 * (1 - p); ctx.beginPath(); ctx.ellipse(0, r * .2, r * (1 + ease(p) * 3.2), r * (1 + ease(p) * 3.2) * .7, 0, 0, TAU); ctx.stroke();
          for (let i = 0; i < 10; i++) { const a = hash(seed, i) * TAU, d = r * (1 + ease(p) * (2 + hash(seed, i + 9) * 2)); glowDisc(Math.cos(a) * d, Math.sin(a) * d * .7, r * .25, '#d8e6ff', (1 - p) * .35); }
        }
      } else if (kind === 'phase') {
        // a puff of mist and a shimmering refraction ring
        for (let i = 0; i < 9; i++) { const a = hash(seed, i) * TAU, d = r * (.6 + ease(p) * (1.6 + hash(seed, i + 3))); glowDisc(Math.cos(a) * d, Math.sin(a) * d, r * (.7 + p), sec, (1 - p) * .28); }
        ctx.strokeStyle = hx(sec, (1 - p) * .8); ctx.lineWidth = r * .08; ctx.beginPath(); for (let j = 0; j <= 60; j++) { const a = j / 60 * TAU, d = r * (1.2 + ease(p) * 1.8) * (1 + .08 * Math.sin(a * 7 + p * 20)); const px = Math.cos(a) * d, py = Math.sin(a) * d; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke();
      } else if (kind === 'charm') {
        // a crescent moon rises and heart-shaped song waves roll out
        ctx.save(); ctx.translate(0, -r * (1.6 + p * 1.2)); ctx.rotate(-.4); crescent(r * .9, r * .45, '#fff1fa', (1 - p) * .95); ctx.restore();
        for (let i = 0; i < 3; i++) { const q = u(p * 1.4 - i * .18); if (q <= 0 || q >= 1) continue; ctx.strokeStyle = hx(col, (1 - q) * .8); ctx.lineWidth = r * .1; ctx.beginPath(); ctx.arc(0, 0, r * (1.2 + q * 3.5), -.8, .8); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r * (1.2 + q * 3.5), Math.PI - .8, Math.PI + .8); ctx.stroke(); }
        for (let i = 0; i < 5; i++) { const a = hash(seed, i) * TAU, d = r * (1 + ease(p) * 2.6); heart(Math.cos(a) * d, Math.sin(a) * d, r * .3, col, (1 - p) * .9); }
      } else if (kind === 'rage') {
        // the blood rage flares: a red shock ring, embers and the 怒 sigil
        ctx.strokeStyle = `rgba(255,60,40,${(1 - p) * .85})`; ctx.lineWidth = r * .22 * (1 - p); ctx.beginPath(); ctx.arc(0, 0, r * (1.1 + ease(p) * 3), 0, TAU); ctx.stroke();
        for (let i = 0; i < 12; i++) { const a = hash(seed, i) * TAU, d = r * (1 + ease(p) * (2 + hash(seed, i + 4) * 2.5)); glowDisc(Math.cos(a) * d, Math.sin(a) * d - p * r, r * .2, '#ff7a3a', (1 - p)); }
        sigil('怒', r, '#ff4535', 1 - p, p);
      } else if (kind === 'morph') {
        // hex shards fly in from outside and lock around the top
        for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + seed, d = r * (1.3 + (1 - ease(p / .5)) * 3); ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d); ctx.rotate(a + p * 3); ctx.strokeStyle = hx(col, 1 - u((p - .6) / .4)); ctx.lineWidth = r * .07; ctx.beginPath(); for (let j = 0; j < 6; j++) { const b = j * TAU / 6; ctx.lineTo(Math.cos(b) * r * .32, Math.sin(b) * r * .32); } ctx.closePath(); ctx.stroke(); ctx.restore(); }
        if (p > .45) { ctx.strokeStyle = hx('#ffffff', (1 - p) * 1.6); ctx.lineWidth = r * .1; ctx.beginPath(); ctx.arc(0, 0, r * (1.3 + (p - .45) * 2), 0, TAU); ctx.stroke(); }
      } else if (kind === 'taiji') {
        // yin draws a swirl inward, yang bursts outward in warm light
        const yang = /陽|yang/.test(fx.label + st);
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + (yang ? 1 : -1) * p * 2, d = yang ? r * (1 + ease(p) * 3) : r * (4 - ease(p) * 3); ctx.strokeStyle = hx(yang ? '#ffb15a' : '#7fe8ff', (1 - p) * .8); ctx.lineWidth = r * .09; ctx.beginPath(); ctx.arc(0, 0, d, a, a + .6); ctx.stroke(); }
        ctx.save(); ctx.rotate(p * (yang ? 4 : -4)); ctx.globalAlpha = (1 - p) * .9; taijiGlyph(r * 1.1); ctx.restore();
      } else if (kind === 'sword') {
        // a sword art: a crescent slash sweeps across the front
        const tgt = fx.top && fx.top.swordTarget && alive(fx.top.swordTarget) ? fx.top.swordTarget : null, ang = tgt ? Math.atan2(tgt.y - y, tgt.x - x) : (fx.angle || 0);
        ctx.rotate(ang);
        const sweep = ease(p / .5), a0 = -1.3, a1 = a0 + 2.6 * sweep;
        ctx.strokeStyle = hx('#ffffff', (1 - p) * .95); ctx.lineWidth = r * .22 * (1 - p * .7); ctx.beginPath(); ctx.arc(r * .6, 0, r * 2, a0, a1); ctx.stroke();
        ctx.strokeStyle = hx(col, (1 - p) * .6); ctx.lineWidth = r * .5 * (1 - p); ctx.beginPath(); ctx.arc(r * .6, 0, r * 1.75, a0, a1); ctx.stroke();
        if (/guard|格擋|鏡/.test(fx.label + st)) { ctx.rotate(-ang); hexShield(r * 1.6 * (1 + p * .3), '#dff6ff', (1 - p)); }
      } else if (kind === 'chrono') {
        // a ring of clock ticks spins up, then the second hand sweeps a full turn
        ctx.strokeStyle = hx(col, (1 - p) * .9); ctx.lineWidth = r * .1;
        const R = r * (1.4 + ease(p) * 2.2);
        for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + p * 1.5; ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * .86, Math.sin(a) * R * .86); ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); ctx.stroke(); }
        const hand = -Math.PI / 2 + ease(p) * TAU;
        ctx.strokeStyle = hx('#ffffff', (1 - p) * .95); ctx.lineWidth = r * .12; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(hand) * R, Math.sin(hand) * R); ctx.stroke();
        if (/領域|stop/.test(fx.label + st)) { ctx.fillStyle = `rgba(150,220,255,${(1 - p) * .18})`; ctx.beginPath(); ctx.arc(0, 0, R * 1.6, 0, TAU); ctx.fill(); }
      } else if (kind === 'colossus') {
        ctx.strokeStyle = hx(sec, (1 - p) * .8); ctx.lineWidth = r * .25 * (1 - p); ctx.beginPath(); ctx.ellipse(0, r * .2, r * (1.4 + ease(p) * 4), r * (1.4 + ease(p) * 4) * .85, 0, 0, TAU); ctx.stroke();
        for (let i = 0; i < 8; i++) { const a = hash(seed, i) * TAU, d = r * (1.2 + ease(p) * 3.2); ctx.fillStyle = `rgba(210,190,160,${(1 - p) * .8})`; ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d * .85 - Math.sin(p * Math.PI) * r * 1.4); ctx.rotate(a + p * 6); ctx.fillRect(-r * .12, -r * .1, r * .24, r * .2); ctx.restore(); }
      } else if (kind === 'wooden') {
        for (let i = 0; i < 4; i++) { const q = u(p * 1.3 - i * .1); ctx.strokeStyle = `rgba(240,190,110,${(1 - q) * .7})`; ctx.lineWidth = r * .09; ctx.beginPath(); ctx.ellipse(0, 0, r * (1.2 + q * 3), r * (1.1 + q * 2.8), .3, 0, TAU); ctx.stroke(); }
        for (let i = 0; i < 6; i++) { const a = hash(seed, i) * TAU, d = r * (1 + ease(p) * 3); leaf(Math.cos(a) * d, Math.sin(a) * d, r * .3, a + p * 5, 1 - p); }
      } else {
        ctx.strokeStyle = hx(col, (1 - p) * .8); ctx.lineWidth = r * .14; ctx.beginPath(); ctx.arc(0, 0, r * (1.2 + ease(p) * 2.5), 0, TAU); ctx.stroke();
      }
    } finally { ctx.restore(); }
    if (fx.label && !fx.noBanner) banner(fx, x, y, r, col, p);
  }
  function crescentFang(len, light, col, a) {
    if (a <= .02) return;
    const g = ctx.createLinearGradient(0, 0, len, 0); g.addColorStop(0, hx(col, a * .4)); g.addColorStop(1, hx(light, a));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * .5, -len * .55, len, -len * .1); ctx.quadraticCurveTo(len * .45, -len * .25, 0, len * .12); ctx.closePath(); ctx.fill();
  }
  function star(x, y, s, col, a, n = 4, rot = 0) {
    if (a <= .02) return; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = hx(col, a); ctx.beginPath();
    for (let i = 0; i < n * 2; i++) { const ang = i * Math.PI / n, rr = i % 2 ? s * .22 : s; ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function leaf(x, y, s, rot, a) { if (a <= .02) return; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = `rgba(150,210,110,${a * .8})`; ctx.beginPath(); ctx.ellipse(0, 0, s, s * .45, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  function taijiGlyph(R) {
    ctx.fillStyle = 'rgba(235,245,242,.9)'; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(20,30,34,.9)'; ctx.beginPath(); ctx.arc(0, 0, R, Math.PI / 2, Math.PI * 1.5); ctx.arc(0, -R / 2, R / 2, -Math.PI / 2, Math.PI / 2); ctx.arc(0, R / 2, R / 2, -Math.PI / 2, Math.PI / 2, true); ctx.fill();
  }
  function sigil(ch, r, col, a, p) {
    if (a <= .02) return; ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.translate(0, -r * (1.8 + p * .6)); ctx.scale(1 + (1 - p) * .4, 1 + (1 - p) * .4);
    ctx.font = `900 ${r * 1.1}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = r * .14; ctx.strokeStyle = `rgba(30,0,0,${a * .8})`; ctx.strokeText(ch, 0, 0); ctx.fillStyle = hx(col, a); ctx.fillText(ch, 0, 0); ctx.restore();
  }
  // slanted name cut-in next to the top
  function banner(fx, x, y, r, col, p) {
    const inP = ease(p / .12), out = 1 - u((p - .75) / .25), a = inP * out; if (a <= .02) return;
    const text = String(fx.label).slice(0, 14), fs = Math.max(11, r * .85), team = fx.team ?? 0;
    ctx.save(); ctx.font = `900 ${fs}px system-ui,"Noto Sans TC",sans-serif`;
    const w = ctx.measureText(text).width + fs * 1.4, h = fs * 1.6;
    let bx = x + (team ? -w - r * 1.2 : r * 1.2), by = y - r * 2.4 - h;
    bx = clamp(bx, 4, W - w - 4); by = clamp(by, 4, H - h - 4);
    ctx.translate(bx + (1 - inP) * (team ? 30 : -30), by); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, hx(col, .92)); g.addColorStop(1, hx('#0a1020', .9));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(h * .35, 0); ctx.lineTo(w, 0); ctx.lineTo(w - h * .35, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(h * .35 - 3, 0, 3, h);
    ctx.textBaseline = 'middle'; ctx.lineWidth = fs * .16; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.strokeText(text, fs * .7, h / 2 + 1); ctx.fillStyle = '#ffffff'; ctx.fillText(text, fs * .7, h / 2 + 1);
    ctx.restore();
  }

  window.ArenaSkillFx5 = { burst: activation, floor, live };
  window.ArenaSkillModels = Object.freeze({
    draw: (t, kind) => live(t, kind || kindOf(t)),
    bond: old.bond || (() => { }),
    burst: () => { },
    bondKind: old.bondKind || (() => '')
  });
  document.documentElement.dataset.skillFx = 'v5';
})();
