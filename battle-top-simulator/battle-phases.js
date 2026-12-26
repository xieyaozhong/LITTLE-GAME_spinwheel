/* Battle phases — 1 選陀螺 → 2 戰鬥 → 3 結算.
   - Stage 1 shows the pickers (your own top online, both tops offline) and hides the arena.
   - Stage 2 hides everything but the arena, the energy bars and pause/fullscreen.
   - Stage 3 is a full-screen results card: winner, how and when, the score, and per-side stats
     (spin left, burst damage, clashes, heavy hits, top impact, spin stolen, lunges, moves used and broken),
     with 再戰一場 and 換陀螺.
   The stage follows the game state, so a battle started by the host or a rematch moves every phone
   along together. Purely interface: nothing here touches the battle. */
(() => {
  const q = s => document.querySelector(s);
  const TAU = Math.PI * 2;
  const A = () => window.ArenaOnline;
  const teamOf = t => t?.teamIndex ?? (t?.index ? 1 : 0);
  let phase = '', lastRunning = false, resultAt = 0, snapshot = null;
  let score0 = [0, 0], begun = false;
  /* What the results page adds up. A battle that is caught up on (a reload, a fight played again after a gap) runs many
     steps between two pictures, so tops and skills are noted from the very first step, not once per picture. */
  const seen = new Map(), note = t => { let s = seen.get(t); if (!s) seen.set(t, s = { uses: 0, at: -9 }); return s; };

  /* ---------- markup ---------- */
  const steps = document.createElement('nav');
  steps.className = 'phase-steps'; steps.setAttribute('aria-label', '對戰階段');
  steps.innerHTML = '<span data-p="select"><i>1</i>選陀螺</span><span data-p="battle"><i>2</i>戰鬥</span><span data-p="result"><i>3</i>結算</span>';
  q('header')?.insertAdjacentElement('afterend', steps);
  const screen = document.createElement('div');
  screen.className = 'result-screen'; screen.hidden = true; screen.setAttribute('role', 'dialog'); screen.setAttribute('aria-label', '對戰結算');
  screen.innerHTML = `
    <div class="result-card">
      <div class="result-kicker">結算</div>
      <div class="result-portraits"><canvas width="240" height="240" data-side="0"></canvas><span class="result-vs">VS</span><canvas width="240" height="240" data-side="1"></canvas></div>
      <div class="result-winner"></div>
      <div class="result-how"></div>
      <div class="result-score"><span class="b"><em>藍方</em><b id="resS1">0</b></span><span class="dash">—</span><span class="r"><b id="resS2">0</b><em>紅方</em></span></div>
      <div class="result-table"></div>
      <div class="result-note" hidden></div>
      <div class="result-actions"><button type="button" class="result-again">再戰一場</button><button type="button" class="result-change">換陀螺</button><button type="button" class="result-match" hidden>找真人</button></div>
    </div>`;
  document.body.appendChild(screen);
  const style = document.createElement('link'); style.rel = 'stylesheet'; style.href = 'battle-phases.css?v=8'; document.head.appendChild(style);

  /* ---------- switching ---------- */
  function setPhase(p) {
    if (p === phase) return;
    phase = p;
    document.body.classList.remove('phase-select', 'phase-battle', 'phase-result');
    document.body.classList.add('phase-' + p);
    const order = ['select', 'battle', 'result'];
    steps.querySelectorAll('span').forEach(s => {
      const i = order.indexOf(s.dataset.p), cur = order.indexOf(p);
      s.classList.toggle('on', i === cur); s.classList.toggle('done', i < cur);
    });
    screen.hidden = p !== 'result';
    if (p === 'battle') fitArena();
    if (p === 'battle') {
      const shell = q('.arena-shell');
      requestAnimationFrame(() => { try { if (document.documentElement.scrollHeight - innerHeight < 70) scrollTo(0, 0); else shell?.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) { } });
    } else if (p === 'select') {
      requestAnimationFrame(() => {
        const role = A()?.role?.(), mine = role === 'guest' ? '#p2' : role === 'host' ? '#p1' : null;
        const target = mine ? q(mine)?.closest('.side') : steps;
        try { (innerWidth <= 840 && target ? target : steps).scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) { }
      });
    }
    window.dispatchEvent(new CustomEvent('arena-phase', { detail: { phase: p } }));
  }

  /* The arena is hidden while picking, so its size reads as zero then. Keep the last real size
     through window resizes, and measure again the moment the arena is shown. */
  let keep = { W, H, outerR, innerR };
  addEventListener('resize', () => {
    if (W >= 10 && H >= 10) keep = { W, H, outerR, innerR };
    else ({ W, H, outerR, innerR } = keep);
  });
  function fitArena() {
    if (A()?.applyLogicalSize) { A().applyLogicalSize(); return; }   // fixed logical arena: fit the drawing to the screen
    if (!running || cv.width < 10) { resize(); if (W >= 10) keep = { W, H, outerR, innerR }; }
  }
  // a start from the picking stage shows the arena first, so the battle begins at the real size
  document.addEventListener('click', e => {
    if (running || phase !== 'select' || !(e.target.closest && e.target.closest('#start'))) return;
    if ((A()?.role?.() || 'off') !== 'off') return;          // online, the host's start decides
    setPhase('battle');
  }, true);

  window.addEventListener('arena-battle-begin', () => { seen.clear(); begun = true; });
  if (window.arenaStepBattle) { const step = window.arenaStepBattle; window.arenaStepBattle = function () { for (const t of tops) if (!seen.has(t)) note(t); return step.apply(this, arguments); }; }
  window.addEventListener('arena-skill-activation', e => {
    const t = e.detail?.top; if (!running || !t || e.detail.bond || /階段/.test(e.detail.label || '')) return;      // a bond at work or growing angrier is not a move
    const s = note(t); if (time - s.at > 1.2) s.uses++; s.at = time;                               // winding up, letting go and what follows are one move
  });

  function frame() {
    if (running && !lastRunning) {          // a battle began (here or on the host's phone)
      if (!begun) seen.clear(); score0 = [score[0], score[1]]; resultAt = 0; snapshot = null;
      setPhase('battle');
    }
    begun = false; if (running) for (const t of tops) note(t);
    if (!running && lastRunning) {
      if (tops.length) { snapshot = capture(); resultAt = performance.now() + 1700; }
      else { snapshot = null; resultAt = 0; setPhase('select'); }       // stopped by 重置 / leaving: no result
    }
    if (resultAt && !running && !tops.length) { resultAt = 0; snapshot = null; setPhase('select'); }   // reset before the result came up
    if (resultAt && performance.now() > resultAt) { resultAt = 0; if (!running && snapshot) show(snapshot); }
    if (!running && !resultAt && phase !== 'select' && phase !== 'result' && !tops.length) setPhase('select');
    if (!running && phase === 'battle' && !resultAt && !snapshot) setPhase('select');
    lastRunning = running;
  }
  const prevDraw = drawScene;
  drawScene = function () { prevDraw(); try { frame(); } catch (e) { console.error(e); } };
  // a reset always goes back to picking
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#reset') && !(A()?.role?.() === 'guest' || A()?.role?.() === 'watch')) setTimeout(() => { if (!running) { snapshot = null; resultAt = 0; setPhase('select'); } }, 0); });

  /* ---------- results ---------- */
  function capture() {
    const won = score[0] > score0[0] ? 0 : score[1] > score0[1] ? 1 : -1;
    const big = q('#over .big')?.textContent || '', small = q('#over .small')?.textContent || '';
    const sides = [0, 1].map(team => {
      const list = [...seen.keys()].filter(t => teamOf(t) === team);
      const last = list.filter(t => !t.out && !t.burst).pop() || list[list.length - 1];
      const sum = k => list.reduce((s, t) => s + (t.ixStats?.[k] || 0), 0), max = k => list.reduce((m, t) => Math.max(m, t.ixStats?.[k] || 0), 0);
      const names = [...new Set(list.map(t => t.c?.name).filter(Boolean))];
      return {
        names, c: last?.c || list[0]?.c, mate: list.map(t => t.c).filter(c => c && c.splitPart !== 'β' && c.name !== last?.c?.name).pop() || null, stop: last && !last.out && !last.burst ? last.stoppedAt || 0 : 0, energy: Math.max(0, Math.round(last?.energy || 0)), fate: last ? (last.burst ? '爆裂' : last.out ? '出界' : (last.energy || 0) <= 0 ? '停轉' : '存活') : '—',
        peakBurst: list.some(t => t.burst) ? 100 : Math.round(max('peakBurst')), parts: [...new Map(list.map(t => window.ArenaPartsFx?.row(t.c)).filter(Boolean).map(r => [r.text, r])).values()], clashes: sum('clashes'), heavy: sum('heavy'), maxImpact: Math.round(max('maxImpact')),
        stolen: Math.round(sum('stolen') * 10) / 10, lunges: sum('lunges'), bond: window.ArenaBonds?.view(team)?.bond.name || '', bonds: sum('bonds'), skills: list.reduce((s, t) => s + (seen.get(t)?.uses || 0), 0) + sum('moves'), breaks: sum('breaks')
      };
    });
    // a photo finish: both ran out of spin, so say by how much the winner outlasted the other
    const more = won >= 0 && sides[0].stop && sides[1].stop ? sides[won].stop - sides[1 - won].stop : 0; if (more > 0) sides[won].fate = more < .1 ? '險勝 不到 0.1 秒' : `多轉 ${more.toFixed(1)} 秒`;
    return { won, big, small, time, sides, score: [score[0], score[1]], relay: !!window.__relayBattleState?.enabled };
  }
  function portrait(canvas, side, won) {
    const g = canvas.getContext('2d'); if (!g || !side.c) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    const c = side.c, glow = g.createRadialGradient(120, 120, 10, 120, 120, 120);
    glow.addColorStop(0, (c.primary || '#7df') + '55'); glow.addColorStop(1, (c.primary || '#7df') + '00');
    g.fillStyle = glow; g.fillRect(0, 0, 240, 240);
    try { window.ArenaModels?.render(g, { c, x: 120, y: 118, r: 78, angle: -.5, energy: won ? 100 : 40, omega: 0, omega0: 50, tilt: won ? .08 : .3, precession: 1.1, index: 0, ixHitFlash: 0 }, { preview: true }); } catch (_) { }
    if (side.mate) try { window.ArenaModels?.render(g, { c: side.mate, x: canvas.dataset.side === '1' ? 62 : 178, y: 182, r: 38, angle: .6, energy: 60, omega: 0, omega0: 50, tilt: .12, precession: 2, index: 0, ixHitFlash: 0 }, { preview: true }); } catch (_) { }      // two against two: the other one of the team beside it
    if (!won) { g.fillStyle = 'rgba(5,8,18,.45)'; g.fillRect(0, 0, 240, 240); }
  }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  function show(r) {
    const card = screen.querySelector('.result-card');
    const winSide = r.won >= 0 ? r.sides[r.won] : null, col = winSide?.c?.primary || '#ffd277';
    card.style.setProperty('--win', col);
    card.style.setProperty('--team', r.won === 0 ? '#5fd4ff' : r.won === 1 ? '#ff7896' : '#ffd277');   // the side's colour: a red top may well play for blue
    const team = r.won === 0 ? '藍方' : r.won === 1 ? '紅方' : '';
    const role = A()?.role?.(), mine = role === 'guest' ? 1 : role === 'host' ? 0 : window.ArenaCPU?.active ? 0 : -1;
    const verdict = r.won < 0 ? '平手' : mine < 0 ? `${team}勝利` : r.won === mine ? '你贏了！' : '你輸了';
    screen.querySelector('.result-winner').innerHTML = `<b>${esc(verdict)}</b><span>${esc(r.won < 0 ? '雙方同時倒下' : `${team} ${winSide?.names.join('・') || ''}`)}</span>`;
    screen.querySelector('.result-how').textContent = r.small || `${r.time.toFixed(1)} 秒`;
    screen.querySelector('#resS1').textContent = r.score[0]; screen.querySelector('#resS2').textContent = r.score[1];
    screen.querySelectorAll('.result-portraits canvas').forEach(cv2 => { const i = +cv2.dataset.side; portrait(cv2, r.sides[i], r.won === i || r.won < 0); cv2.classList.toggle('win', r.won === i); });
    const rows = [
      ['結局', s => s.fate], ['剩餘轉速', s => s.energy + '%', s => s.energy], ['爆裂損傷', s => s.peakBurst + '%', s => s.peakBurst, true],
      ['交鋒次數', s => s.clashes, s => s.clashes], ['重擊', s => s.heavy, s => s.heavy], ['最大衝擊', s => s.maxImpact, s => s.maxImpact],
      ['搶到轉速', s => s.stolen, s => s.stolen], ['衝刺', s => s.lunges, s => s.lunges], ['出招', s => s.skills, s => s.skills], ['破招', s => s.breaks, s => s.breaks],
      ...(r.sides.some(s => s.bond) ? [['羈絆', s => s.bond ? `${s.bond} ×${s.bonds}` : '—', s => s.bonds]] : [])
    ];
    screen.querySelector('.result-table').innerHTML = `
      <div class="rt-head"><span class="b">${esc(r.sides[0].names.join('・') || '藍方')}</span><span></span><span class="r">${esc(r.sides[1].names.join('・') || '紅方')}</span></div>
      ${r.sides.some(s => s.parts?.length) ? `<div class="rt-row rt-parts">${r.sides.map((s, i) => `<span class="${i ? 'r' : 'b'}">${s.parts?.length ? s.parts.map(p => p.html + `<small>${esc(p.text)}</small>`).join('') : '<small>原廠零件</small>'}</span>`).join('<span class="label">零件</span>')}</div>` : ''}
      ${rows.map(([label, fmt, val, lowGood]) => {
        const a = val ? +val(r.sides[0]) : 0, b = val ? +val(r.sides[1]) : 0, total = Math.max(1, a + b);
        const lead = !val || a === b ? -1 : (lowGood ? (a < b ? 0 : 1) : (a > b ? 0 : 1));
        return `<div class="rt-row"><span class="b ${lead === 0 ? 'lead' : ''}">${esc(fmt(r.sides[0]))}</span><span class="label">${label}${val ? `<i class="meter"><i class="mb" style="width:${a / total * 100}%"></i><i class="mr" style="width:${b / total * 100}%"></i></i>` : ''}</span><span class="r ${lead === 1 ? 'lead' : ''}">${esc(fmt(r.sides[1]))}</span></div>`;
      }).join('')}`;
    updateActions();
    setPhase('result');
  }
  function updateActions() {
    const again = screen.querySelector('.result-again'), change = screen.querySelector('.result-change'), note = screen.querySelector('.result-note');
    const more = screen.querySelector('.result-match');
    const role = A()?.role?.(), auto = !!A()?.auto?.(), cpu = !!window.ArenaCPU?.active;
    again.hidden = role === 'watch'; change.textContent = role === 'watch' ? '關閉' : '換陀螺';
    more.hidden = !(cpu || auto || role === 'off'); more.textContent = cpu ? '找真人' : auto ? '重新配對' : '配對對戰';
    screen.querySelector('.result-actions').classList.toggle('three', !more.hidden);
    note.hidden = true;
    if (auto && (role === 'host' || role === 'guest')) {
      const ready = !!A().ready(), left = A().pickLeft?.() || 0, gone = role === 'host' && !A().Net?.room?.seat;
      again.textContent = ready ? '已準備，等對手' : '再戰一場'; again.disabled = ready || gone;
      note.hidden = false;
      note.textContent = gone ? '對手已離開，按「重新配對」找新的對手。' : (ready ? '對手也準備好就開戰' : '按「再戰一場」準備；想換陀螺按「換陀螺」') + (left ? `・${left} 秒後自動開戰` : '');
    } else if (role === 'guest') {
      const ready = !!A()?.Net?.ready;
      again.textContent = ready ? '已準備，等房主開始' : '再戰一場（準備）'; again.disabled = ready;
    } else if (role === 'host') {
      const why = A()?.canStart?.() || '';
      again.textContent = '再戰一場'; again.disabled = false;
      if (why) { note.hidden = false; note.textContent = why; }
    } else { again.textContent = '再戰一場'; again.disabled = false; }
  }
  setInterval(() => { if (phase === 'result') updateActions(); }, 700);
  screen.querySelector('.result-again').addEventListener('click', () => {
    const role = A()?.role?.();
    if (A()?.auto?.() && (role === 'host' || role === 'guest')) { if (!A().ready()) A().toggleReady(); updateActions(); return; }
    if (role === 'guest') { if (!A().Net.ready) A().toggleReady(); updateActions(); return; }
    if (role === 'host' && A().canStart()) { updateActions(); return; }
    q('#start')?.click();
    setTimeout(() => { if (!running && role !== 'host') setPhase('select'); }, 60);
  });
  screen.querySelector('.result-change').addEventListener('click', () => {
    snapshot = null;
    if (A()?.auto?.() && A().ready()) A().toggleReady();   // changing your top means you are not ready any more
    setPhase('select');
  });
  screen.querySelector('.result-match').addEventListener('click', () => { snapshot = null; setPhase('select'); A()?.rematch?.(); });
  window.addEventListener('keydown', e => { if (phase === 'result' && e.key === 'Escape') { snapshot = null; setPhase('select'); } });

  setPhase(running ? 'battle' : 'select');
  window.ArenaPhases = { get phase() { return phase; }, setPhase, show: () => snapshot && show(snapshot), capture };
  document.documentElement.dataset.battlePhases = 'v1';
})();
