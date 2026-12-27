/* Online battle — two phones, one arena.
   Rooms travel over public MQTT relays (MQTT 3.1.1 over secure WebSocket), so no server is needed.
   The host is blue (p1), the first friend to join is red (p2), anyone else watches.
   Each player picks their own top. When the host starts, every phone runs the same fight from the
   same seed with the deterministic core in online-det.js. Every device works out how far its clock is from
   the host's, so all screens show the same step at the same moment, whatever the network delay and however
   slowly one of them draws; a state fingerprint every second confirms they still agree, and a phone that
   ever drifts plays the fight again from the start (in a blink) up to where the host is. */
(() => {
  'use strict';
  // Some effects can briefly compute a negative circle radius, which makes the browser throw mid-frame.
  const P2D = CanvasRenderingContext2D.prototype, arc0 = P2D.arc, ellipse0 = P2D.ellipse;
  P2D.arc = function (x, y, r, ...rest) { return arc0.call(this, x, y, r > 0 ? r : 0, ...rest); };
  if (ellipse0) P2D.ellipse = function (x, y, rx, ry, ...rest) { return ellipse0.call(this, x, y, rx > 0 ? rx : 0, ry > 0 ? ry : 0, ...rest); };

  const Det = window.ArenaDet;
  if (!Det || typeof window.arenaStepBattle !== 'function') return;

  const VERSION = 'ob-20261227a';            // phones on different versions cannot play together
  const HZ = 120, ROOT = 'spinarena/v1/';
  const DELAY = [24, 90];                   // steps between a drag being sent and it taking effect on every phone: long enough for the message to reach the slowest player
  const MAX_FRAME = .25, MAX_STEPS = 32;    // a slow phone draws less often, but its battle keeps real time
  const PICK_MS = 30000;                    // matched rooms: time to pick before the battle starts by itself
  const SEEK_MS = 10000;                    // matchmaking: how long to look for a person before the computer steps in
  const Steer = window.ArenaSteer = window.ArenaSteer || { v: [[0, 0], [0, 0]] };
  const BROKERS = (() => {
    const q = new URLSearchParams(location.search).get('broker');
    if (q) return q.split(',').filter(Boolean);
    return ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  })();
  const q = s => document.querySelector(s);
  const RS = () => window.__relayBattleState;
  const nowMs = () => performance.now();

  /* =====================================================================
     Battle core: deterministic steps, pacing, fingerprints
     ===================================================================== */
  const B = {
    active: false, id: null, L: 0, step: 0, ended: false, score0: [0, 0], result: null,
    mine: new Map(), theirs: new Map(), desync: false, pace: null,
    inputs: new Map(), inputLog: [], inputIds: new Set(), inSeq: 0, logReady: true,
    at: 0, cost: 16, holdUntil: 0, promised: 0, late: 0, corr: 0, moved: 0, trail: [], heals: 0, healing: 0, stopAt: 0
  };
  function addInput(ev) {
    if (!ev || B.inputIds.has(ev.id)) return;
    const s = Math.round(+ev.s), side = ev.side === 'p2' ? 'p2' : 'p1', v = Array.isArray(ev.v) ? ev.v : [0, 0];
    const clean = { s, side, id: +ev.id || 0, k: ev.k ? 1 : 0, v: [clamp(Math.round(+v[0] || 0), -100, 100), clamp(Math.round(+v[1] || 0), -100, 100)] };
    B.inputIds.add(clean.id);
    if (!B.inputs.has(s)) B.inputs.set(s, []);
    const list = B.inputs.get(s); list.push(clean); list.sort((a, b) => a.id - b.id);
  }

  // Visual effects run inside physics steps but must not touch the shared random stream.
  const baseEmit = emit, baseWave = wave, baseEffects = effects, baseAddLog = addLog;
  emit = function (...a) { return Det.fx(() => baseEmit.apply(this, a)); };
  wave = function (...a) { return Det.fx(() => baseWave.apply(this, a)); };
  effects = function (...a) { return Det.fx(() => baseEffects.apply(this, a)); };
  addLog = function (...a) { return Det.fx(() => baseAddLog.apply(this, a)); };

  const hv = new DataView(new ArrayBuffer(8));
  function fingerprint() {
    let h = 0x811c9dc5;
    const num = v => { hv.setFloat64(0, v); for (let i = 0; i < 8; i++) { h ^= hv.getUint8(i); h = Math.imul(h, 16777619); } };
    const str = s => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } };
    num(time); num(tops.length); num(score[0]); num(score[1]); num(running ? 1 : 0);
    for (const t of tops) {
      for (const k of PHYS_KEYS) {
        const v = t[k];
        if (typeof v === 'number') num(v); else if (typeof v === 'boolean') num(v ? 1 : 0);
        else if (typeof v === 'string') str(v); else num(-7);
      }
    }
    return (h >>> 0).toString(36);
  }
  const PHYS_KEYS = ['index', 'teamIndex', 'x', 'y', 'vx', 'vy', 'omega', 'spin', 'angle', 'energy', 'burstMeter', 'tilt', 'tiltVel',
    'lift', 'impactBoost', 'xDashCooldown', 'rimCooldown', 'zone', 'out', 'burst', 'precession', 'nutationPhase', 'r', 'mass', 'ctRide', 'ctRideDir', 'ctHits', 'wtH', 'wtV', 'wtSkid', 'ixQuiet', 'ixDuel', 'stoppedAt',
    'mvId', 'mvPh', 'mvT', 'mvN', 'mvA', 'mvK', 'mvX', 'mvY', 'mvGauge', 'mvCd', 'mvRest', 'mvCtl', 'mvGuard', 'mvGhost', 'mvStun', 'mvBubble', 'mvHeld', 'mvMass', 'mvSum', 'mvSink', 'trN', 'trT',
    'gtPress', 'gtDrop', 'gtT', 'gtN', 'gtRage', 'gtRest', 'gtLeap', 'gtRun', 'gtF', 'gtFt', 'gtFw', 'gtFa', 'gtFs', 'gtFc', 'gtFx', 'gtFlung', 'colossusJumpHeight', 'quakeVerticalVelocity', 'quakeAnchorX', 'quakeAnchorY', 'dgLow', 'dgLast', 'dgMore', 'dgCrit', 'dgRim', 'dgTip', 'dgTipV', 'dgArc', 'dgSlide', 'bdSum', 'ptA', 'ptAt', 'ptB', 'ptBt', 'ptC', 'ptCt', 'ptHigh', 'ptDrive', 'ptHit'];

  function physicsStep() {
    const was = running;
    const due = B.inputs.get(B.step + 1);
    if (due) { for (const ev of due) { const i = ev.side === 'p2' ? 1 : 0; if (ev.k) window.ArenaBonds?.press(i); else Steer.v[i] = ev.v; } B.inputs.delete(B.step + 1); }
    Det.enter();
    try { window.arenaStepBattle(); } finally { Det.exit(); }
    B.step++;
    if (B.step % HZ === 0) {
      const h = fingerprint();
      B.mine.set(B.step, h);
      if (B.mine.size > 90) B.mine.delete(B.mine.keys().next().value);
      compareFingerprint(B.step);
      Net.onFingerprint(B.step, h);
    }
    if (was && !running) battleFinished();
  }
  function compareFingerprint(step) {
    const a = B.mine.get(step), b = B.theirs.get(step);
    if (a == null || b == null) return;
    if (a === b || B.desync) return;
    console.warn('[online] state differs from host at step', step); if (B.heals < 2 && !isHost()) return heal(); B.desync = true; UI.render();
  }

  /* This phone's fight drifted from the host's, or ran ahead while the host was away: fetch all drags and play it again from the first step */
  function heal() { if (isHost() || !inRoom() || (B.healing && nowMs() - B.healing < 3000)) return; B.healing = nowMs(); sendToHost({ t: 'log?', b: B.id }); }
  function replay(list) {
    const rb = Net.room && Net.room.battle; if (!rb || rb.id !== B.id || !running) { B.healing = 0; return; }
    const tk = Net.tick, heals = B.heals + 1, theirs = new Map(B.theirs), was = paused, to = tk && tk.b === B.id ? Math.min(tk.u, tk.s + Math.max(0, Math.round((nowMs() + (Clock.off || 0) - tk.h) * HZ / 1000 * (tk.p || tk.idle ? 0 : 1)))) : B.step;
    beginBattle(rb); B.heals = heals; list.forEach(addInput); B.logReady = true; for (const [k, v] of theirs) B.theirs.set(k, v);
    fastForward(Math.max(0, to)); paused = was; over.classList.add('hide'); if (window.ArenaFXQueue) window.ArenaFXQueue.length = 0; particles = []; waves = []; UI.render();
  }

  function readResult() {
    const win = score[0] > B.score0[0] ? 0 : score[1] > B.score0[1] ? 1 : -1;
    return {
      win, score: [score[0], score[1]], endStep: B.step,
      big: q('#over .big')?.textContent || '', small: q('#over .small')?.textContent || '',
      color: q('#over .big')?.style?.color || ''
    };
  }
  function battleFinished() {
    B.ended = true; B.result = readResult();
    Net.onBattleEnd(B.result);
    UI.render();
  }
  // Safety net: if this phone ever disagreed with the host, show the host's result.
  function adoptHostResult(r) {
    if (!r || !B.result) return;
    if (r.win === B.result.win && r.score[0] === score[0] && r.score[1] === score[1]) return;
    score[0] = r.score[0]; score[1] = r.score[1];
    q('#s1').textContent = score[0]; q('#s2').textContent = score[1];
    over.classList.remove('hide');
    over.innerHTML = '<div><div class="big"></div><div class="small"></div></div>';
    const big = q('#over .big'), small = q('#over .small');
    big.textContent = r.big; small.textContent = r.small + '・以房主畫面為準';
    if (/^(#[0-9a-f]{3,8}|rgb\([\d,\s.]+\))$/i.test(r.color)) big.style.color = r.color;
    B.result = r;
  }

  // Every phone simulates in the same logical arena size, then scales the drawing to its own screen.
  // Offline play uses the same size too, so a battle plays the same on a phone as on a computer
  // (a small screen used to mean a small arena, and far more early ring-outs).
  const ARENA_L = 600;
  function applyLogicalSize() {
    const L = B.L || ARENA_L;
    const css = cv.getBoundingClientRect().width;
    W = H = L; outerR = Math.min(W, H) * .445; innerR = outerR * .72;
    dpr = window.ArenaPixelRatio ? window.ArenaPixelRatio(css) : Math.min(devicePixelRatio || 1, 2);
    if (css > 10) { cv.width = Math.round(css * dpr); cv.height = Math.round(css * dpr); }   // hidden arena: keep the last pixel size
    const s = (css > 10 ? css : cv.width / dpr) / L;
    ctx.setTransform(dpr * s, 0, 0, dpr * s, 0, 0);
  }
  addEventListener('resize', () => applyLogicalSize());
  function releaseLogicalSize() { B.L = 0; applyLogicalSize(); }
  applyLogicalSize();

  /* Keeping to the host's picture. `late` = how many ms this screen shows things later than the host's (from the
     host's ticks, see onTick). A little of it is made up every frame, so nobody sees it; a big gap is jumped over.
     Everything done beyond the natural pace is counted in `moved`, so that an older tick is not answered twice. */
  function follow(want, frame, now) {
    const p = B.pace ? B.pace(now) : null; if (!p) return want; let n = want;
    if (p.to != null) n = Math.max(0, Math.min(900, p.to - B.step));                                     // the end is known, or the fight stands still
    else if (B.late > 750) n = want + Math.min(900, Math.round(B.late * HZ / 1000));                     // joined late, or the tab was hidden
    else if (B.late < -400) n = 0;
    else if (Math.abs(B.late) > 10) { B.corr += B.late * HZ / 1000 * (1 - Math.exp(-frame / .13)); const c = Math.trunc(B.corr); B.corr -= c; n = Math.max(0, want + c); }
    if (p.cap != null) n = Math.max(0, Math.min(n, p.cap - B.step));
    B.moved += n - want; B.late -= (n - want) * 1000 / HZ; return n;
  }
  function trail(now) { const T = B.trail; T.push([B.step, now, B.moved]); if (T.length > 600) T.splice(0, 200); }

  const prevLoop = loop;
  loop = function (ts) {
    if (!B.active) return prevLoop(ts);
    const real = Math.max((ts - last) / 1000 || 0, 0), frame = Math.min(real, MAX_FRAME); last = ts;
    const now = nowMs(); let moving = false;
    if (running && !paused) {
      if (now < B.holdUntil) accumulator = 0;                                                               // the start signal is still on its way to the other screens
      else { moving = true;
        const pace = window.ArenaTime?.scale ?? 1; accumulator += frame * pace;                             // big moments run in slow motion on every phone
        let want = Math.min(Math.floor(accumulator / PHYS_DT), MAX_STEPS);
        accumulator -= want * PHYS_DT; if (want === MAX_STEPS) accumulator = 0;
        if (real > frame) B.late += Math.min(real - frame, 20) * 1000 * pace;                               // the page stood still for a while
        want = follow(want, frame, now); if (B.stopAt) want = Math.min(want, B.stopAt - B.step);
        for (let n = 0; n < want && running; n++) physicsStep();
        if (B.stopAt && B.step >= B.stopAt && running) hostSetPause(true);
      }
      bars();
    } else { effects(frame); accumulator = 0; if (running && paused) catchPause(); }
    requestAnimationFrame(ts => loop(ts));
    try { drawScene(); } catch (error) { if (!loop.drawError) { loop.drawError = true; console.error(error); } }
    // the moment that counts is when the picture is finished: a phone that draws slowly works that much ahead
    const shown = nowMs(); B.at = Math.max(shown, B.holdUntil); if (moving) trail(shown); B.cost += (shown - now + Math.min(real, 1) * 500 - B.cost) * .06;
  };
  // paused by the host: stop at the very same step
  function catchPause() { const tk = Net.tick; if (isHost() || !inRoom() || !tk || !tk.p || tk.b !== B.id || !B.logReady) return; for (let n = 0; n < 90 && running && B.step < tk.s; n++) physicsStep(); }

  const startHandler = q('#start').onclick;
  const pauseHandler = q('#pause').onclick;
  const resetHandler = q('#reset').onclick;

  /* ---------- side data: what one player chose ---------- */
  const clone = o => JSON.parse(JSON.stringify(o));
  const cleanStr = v => String(v).replace(/[<>"'`&\\]/g, '').slice(0, 60);
  function sanitizeCfg(c) {
    const out = {};
    if (!c || typeof c !== 'object') return clone(metaPresets.custom);
    for (const [k, v] of Object.entries(c)) {
      if (!/^[A-Za-z0-9_]{1,40}$/.test(k)) continue;
      if (typeof v === 'number') { if (Number.isFinite(v)) out[k] = v; }
      else if (typeof v === 'boolean') out[k] = v;
      else if (typeof v === 'string') out[k] = cleanStr(v);
      else if (v === null) out[k] = null;
    }
    if (!out.name) out.name = '陀螺';
    return out;
  }
  const validPreset = k => (typeof k === 'string' && metaPresets[k]) ? k : '';
  const validLaunch = k => (typeof k === 'string' && typeof LAUNCH_POINTS === 'object' && LAUNCH_POINTS[k]) ? k : 'standard';
  function readSide(id) {
    const team = id === 'p1' ? 0 : 1, rs = RS(), reserve = rs?.reserveKeys?.[team] || '', kit = window.ArenaParts?.pack(id) || '';       // the parts of the second top; those of the first are in cfg.pt
    return { cfg: clone(cfg[id]), launch: launchSelections[id] || 'standard', reserve, own: reserve === 'custom' && rs.reserveCfg?.[team] ? clone(rs.reserveCfg[team]) : null, kit };      // own: the numbers of a second top the player designed
  }
  function writeSide(id, d, render) {
    if (!d) return;
    const team = id === 'p1' ? 0 : 1;
    cfg[id] = sanitizeCfg(d.cfg);
    launchSelections[id] = validLaunch(d.launch);
    cfg[id].launchPoint = launchSelections[id];
    const rs = RS();
    if (rs && validPreset(d.reserve)) { rs.reserveKeys[team] = d.reserve; if (rs.reserveCfg) rs.reserveCfg[team] = d.reserve === 'custom' && d.own ? sanitizeCfg(d.own) : null; }
    window.ArenaParts?.unpack(id, d.kit);
    if (render) {
      UI.applying = true;
      try { renderPanel(id); } finally { UI.applying = false; }
      const n = q(id === 'p1' ? '#n1' : '#n2'); if (n && !running) n.textContent = cfg[id].name;
    }
  }
  function currentMode() { return RS()?.enabled ? 'relay' : 'single'; }
  function applyMode(mode, viaUI) {
    const sel = q('#relayBattleMode'), rs = RS();
    if (!sel || !rs) return false;
    const want = mode === 'relay';
    if (rs.enabled === want && sel.value === (want ? 'relay' : 'single')) return false;
    sel.value = want ? 'relay' : 'single';
    if (viaUI) { UI.applying = true; try { sel.dispatchEvent(new Event('change', { bubbles: true })); } finally { UI.applying = false; } }
    else rs.enabled = want;
    return true;
  }

  /* ---------- starting a battle on this phone ---------- */
  function beginBattle(p) {
    B.active = true; B.id = String(p.id); B.L = Math.max(200, Math.min(1200, Math.round(+p.L) || 600)); B.step = 0; B.ended = false; B.result = null;
    B.mine.clear(); B.theirs.clear(); B.desync = false; B.at = nowMs(); B.holdUntil = 0; B.promised = 0; B.late = B.corr = B.moved = 0; B.trail = []; B.heals = 0; B.healing = 0; B.stopAt = 0;
    B.inputs.clear(); B.inputLog = []; B.inputIds.clear(); B.inSeq = 0;
    Steer.v[0] = [0, 0]; Steer.v[1] = [0, 0]; Input.release();
    B.logReady = !inRoom() || isHost();                     // a guest waits for the host's first tick, which says how many drags there have been
    if (!B.logReady) (Net.pendingIn[B.id] || []).forEach(addInput);
    Net.pendingIn = {};
    applyMode(p.mode, false);
    writeSide('p1', p.sides.p1, false); writeSide('p2', p.sides.p2, false);
    score[0] = +p.score0[0] || 0; score[1] = +p.score0[1] || 0;
    q('#s1').textContent = score[0]; q('#s2').textContent = score[1];
    B.score0 = [score[0], score[1]];
    B.revealed = { p1: JSON.stringify(p.sides.p1), p2: JSON.stringify(p.sides.p2) };
    applyLogicalSize();
    Det.seed(+p.seed >>> 0);
    Det.enter();
    try { startHandler.call(q('#start')); } finally { Det.exit(); }
    window.dispatchEvent(new Event('arena-battle-begin'));
    if (window.__arenaDebug) window.__arenaDebug.start = { W, H, outerR, innerR, L: B.L, tops: tops.map(t => Object.fromEntries(Object.entries(t).filter(([, v]) => ['number', 'boolean', 'string'].includes(typeof v)))) };
    accumulator = 0; last = nowMs();
    UI.render();
    if (running && inRoom()) {
      const shell = q('.arena-shell'), r = shell && shell.getBoundingClientRect();
      if (r && (r.top < -r.height * .25 || r.bottom > innerHeight + r.height * .25)) shell.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return running;
  }
  function stopBattleLocally() {
    if (running || tops.length) resetHandler?.call(q('#reset'));
    B.ended = true;
  }

  /* =====================================================================
     Minimal MQTT client (same as 台灣道)
     ===================================================================== */
  class MiniMQTT {
    constructor(url, clientId) { this.url = url; this.cid = clientId; this.buf = new Uint8Array(0); this.subs = new Set(); this.pid = 1; this.onmessage = null; this.onstatus = null; this.closedByUser = false; this.retry = 0; this.connected = false; }
    static str(s) { const b = new TextEncoder().encode(s); const o = new Uint8Array(2 + b.length); o[0] = b.length >> 8; o[1] = b.length & 255; o.set(b, 2); return o; }
    static cat(...parts) { let n = 0; parts.forEach(p => n += p.length); const o = new Uint8Array(n); let k = 0; parts.forEach(p => { o.set(p, k); k += p.length; }); return o; }
    static pkt(type, flags, body) { const len = []; let n = body.length; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; len.push(d); } while (n > 0); return MiniMQTT.cat(new Uint8Array([(type << 4) | flags, ...len]), body); }
    connect(timeout = 6000) {
      return new Promise((resolve, reject) => {
        let done = false;
        const fail = e => { if (done) return; done = true; try { this.ws && this.ws.close(); } catch (_) { } reject(e); };
        let ws;
        try { ws = new WebSocket(this.url, ['mqtt']); } catch (e) { return fail(e); }
        this.ws = ws; ws.binaryType = 'arraybuffer';
        const timer = setTimeout(() => fail(new Error('timeout')), timeout);
        ws.onopen = () => { ws.send(MiniMQTT.pkt(1, 0, MiniMQTT.cat(MiniMQTT.str('MQTT'), new Uint8Array([4, 0x02, 0, 30]), MiniMQTT.str(this.cid)))); };
        ws.onmessage = e => this._data(new Uint8Array(e.data));
        ws.onerror = () => fail(new Error('ws error'));
        ws.onclose = () => {
          clearTimeout(timer);
          const was = this.connected; this.connected = false; clearInterval(this.ping);
          if (!done) { fail(new Error('closed')); return; }
          if (was && !this.closedByUser) { this.onstatus && this.onstatus('reconnecting'); this._reconnect(); }
        };
        this._onConnack = rc => {
          clearTimeout(timer);
          if (rc !== 0) return fail(new Error('refused ' + rc));
          done = true; this.connected = true; this.retry = 0;
          this.ping = setInterval(() => { try { this.ws.send(new Uint8Array([0xC0, 0])); } catch (_) { } }, 20000);
          this.subs.forEach(t => this._sendSub(t));
          this.onstatus && this.onstatus('online');
          resolve(this);
        };
      });
    }
    _reconnect(now) {
      if (this.reconnecting || this.closedByUser) return;
      this.reconnecting = true;
      const wait = now ? 0 : Math.min(15000, 1000 * Math.pow(2, this.retry++));
      setTimeout(() => {
        if (this.closedByUser) { this.reconnecting = false; return; }
        this.connect().then(() => { this.reconnecting = false; if (this.closedByUser) { this.close(); return; } this.onreconnect && this.onreconnect(); })
          .catch(() => { this.reconnecting = false; this._reconnect(); });
      }, wait);
    }
    _data(chunk) {
      this.buf = MiniMQTT.cat(this.buf, chunk);
      while (this.buf.length >= 2) {
        let mult = 1, len = 0, i = 1, byte;
        do { if (i >= this.buf.length) return; byte = this.buf[i++]; len += (byte & 127) * mult; mult *= 128; } while (byte & 128);
        if (this.buf.length < i + len) return;
        const type = this.buf[0] >> 4, flags = this.buf[0] & 15, body = this.buf.subarray(i, i + len);
        this._handle(type, flags, body);
        this.buf = this.buf.slice(i + len);
      }
    }
    _handle(type, flags, body) {
      if (type === 2) this._onConnack && this._onConnack(body[1]);
      else if (type === 3) {
        const tl = (body[0] << 8) | body[1], topic = new TextDecoder().decode(body.subarray(2, 2 + tl));
        let off = 2 + tl; if (((flags >> 1) & 3) > 0) off += 2;
        const payload = new TextDecoder().decode(body.subarray(off));
        if (this.onmessage) try { this.onmessage(topic, payload, !!(flags & 1)); } catch (e) { console.error(e); }
      }
    }
    _sendSub(topic) { const id = this.pid++ & 0xffff || 1; this.ws.send(MiniMQTT.pkt(8, 2, MiniMQTT.cat(new Uint8Array([id >> 8, id & 255]), MiniMQTT.str(topic), new Uint8Array([0])))); }
    subscribe(topic) { this.subs.add(topic); if (this.connected) this._sendSub(topic); }
    publish(topic, text, retain = false) {
      if (!this.connected) return false;
      try { this.ws.send(MiniMQTT.pkt(3, retain ? 1 : 0, MiniMQTT.cat(MiniMQTT.str(topic), new TextEncoder().encode(text)))); return true; } catch (_) { return false; }
    }
    close() { this.closedByUser = true; clearInterval(this.ping); try { this.ws.send(new Uint8Array([0xE0, 0])); this.ws.close(); } catch (_) { } }
  }
  // The host stays on every relay it can reach, so friends find the room whichever relay they land on.
  class MultiMQ {
    constructor(urls, mk) { this.urls = urls; this.mk = mk; this.list = []; this.closedByUser = false; this.onmessage = null; this.onstatus = null; this.onreconnect = null; }
    get connected() { return this.list.some(m => m.connected); }
    start(timeout = 9000) {
      return new Promise((resolve, reject) => {
        let left = this.urls.length, done = false;
        this.urls.forEach(url => {
          const mq = this.mk(url); this.list.push(mq);
          mq.onmessage = (t, p, r) => this.onmessage && this.onmessage(t, p, r);
          mq.onstatus = () => this.onstatus && this.onstatus(this.connected ? 'online' : 'reconnecting');
          mq.onreconnect = () => { this.onstatus && this.onstatus('online'); this.onreconnect && this.onreconnect(); };
          mq.connect(timeout).then(() => {
            if (this.closedByUser) { mq.close(); return; }
            if (!done) { done = true; resolve(this); } else mq.onreconnect();
          }).catch(() => {
            if (--left === 0 && !done) { done = true; this.close(); reject(new Error('no broker')); return; }
            if (!this.closedByUser) mq._reconnect();
          });
        });
      });
    }
    subscribe(t) { this.list.forEach(m => m.subscribe(t)); }
    publish(t, s, r = false) { let ok = false; this.list.forEach(m => { if (m.publish(t, s, r)) ok = true; }); return ok; }
    close() { this.closedByUser = true; this.list.forEach(m => m.close()); }
  }

  /* =====================================================================
     Room session
     ===================================================================== */
  const store = {
    get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (_) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) { } }
  };
  const Net = {
    mode: 'off',             // off | connecting | host | guest | watch
    id: store.get('spinarena-cid') || ('c' + Math.random().toString(36).slice(2, 10)),
    code: '', mq: null, room: null, tick: null, hostSeen: 0, seatSeen: 0, watchers: new Map(),
    lastRoomAt: 0, roomTimer: 0, tickTimer: 0, presTimer: 0, sideTimer: 0, lastSideJson: '', ready: false,
    lastHash: null, error: '', closed: false, version: VERSION, pendingIn: {}, far: new Map()
  };
  const Clock = { off: null, lag: 0, near: 0, list: [], timer: 0, left: 0 };                                  // how far the host's clock is from ours, and how long a message takes
  store.set('spinarena-cid', Net.id);
  const T = k => ROOT + Net.code + '/' + k;
  const isHost = () => Net.mode === 'host', isGuest = () => Net.mode === 'guest', isWatch = () => Net.mode === 'watch';
  const inRoom = () => isHost() || isGuest() || isWatch();
  const mySide = () => isHost() ? 'p1' : isGuest() ? 'p2' : null;
  const newMQ = url => new MiniMQTT(url, 'spa-' + Net.id + '-' + Math.random().toString(36).slice(2, 6));
  const parse = s => { try { return JSON.parse(s); } catch (_) { return null; } };
  function roomCode() { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 5; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }
  function setUrlRoom(code) {
    const u = new URL(location.href);
    if (code) u.searchParams.set('room', code); else u.searchParams.delete('room');
    history.replaceState(null, '', u.toString());
  }
  function inviteUrl() {
    const u = new URL(location.href); u.search = ''; u.hash = '';
    u.searchParams.set('room', Net.code);
    const b = new URLSearchParams(location.search).get('broker'); if (b) u.searchParams.set('broker', b);
    return u.toString();
  }

  /* ---------- host ---------- */
  function freshRoom() {
    return { t: 'room', v: VERSION, host: Net.id, code: Net.code, seat: null, ready: false, mode: currentMode(),
      sides: { p1: readSide('p1'), p2: null }, score: [score[0], score[1]], battle: null, paused: false, watchers: 0, rs: 0, at: Date.now() };
  }
  async function hostCreate(opts = {}) {
    if (!opts.auto) { CPU.stop(); matchCancel(); }
    Net.mode = 'connecting'; Net.error = ''; UI.render();
    Net.code = opts.code || roomCode();
    try {
      const mq = opts.mq || await new MultiMQ(BROKERS, newMQ).start();
      Net.mq = mq; Net.mode = 'host'; Net.closed = false;
      wireHost();
      Net.room = freshRoom();
      if (opts.auto) { Net.room.auto = true; Net.room.hostReady = !!opts.ready; Net.room.pickDeadline = 0; }
      setUrlRoom(Net.code);
      publishRoom(true);
      enterRoomUI();
      return true;
    } catch (e) {
      Net.mode = 'off'; Net.error = '連不上中繼伺服器，請確認網路後再試一次。'; UI.render();
      return false;
    }
  }
  // A host that reloads the page gets its room back from the relay's retained copy.
  function hostResume(mq, room) {
    Net.mq = mq; Net.mode = 'host'; Net.closed = false;
    wireHost();
    Net.room = room; room.at = Date.now();
    applyMode(room.mode, true);
    setTimeout(() => {
      writeSide('p1', room.sides.p1, true);
      if (room.sides.p2) writeSide('p2', room.sides.p2, true);
      score[0] = room.score[0]; score[1] = room.score[1]; q('#s1').textContent = score[0]; q('#s2').textContent = score[1];
      if (room.battle && !room.battle.ended) {
        beginBattle(room.battle);
        const behind = Math.max(0, Math.round((Date.now() - room.battle.startedAt) / 1000 * HZ));
        fastForward(behind);
      }
      publishRoom(true); enterRoomUI();
    }, 30);
  }
  function wireHost() {
    const mq = Net.mq;
    mq.onmessage = onHostMessage;
    mq.onstatus = st => { Net.linkOk = st === 'online'; UI.render(); };
    mq.onreconnect = () => publishRoom(true);
    mq.subscribe(T('c'));
    clearInterval(Net.tickTimer); Net.tickTimer = setInterval(() => { sendTick(); autoRoomTick(); }, 100);
    clearInterval(Net.presTimer); Net.presTimer = setInterval(hostPresence, 4000);
    Net.linkOk = true;
  }
  function publishRoom(now) {
    if (!isHost() || !Net.mq) return;
    clearTimeout(Net.roomTimer);
    const go = () => {
      Net.lastRoomAt = Date.now();
      Net.room.at = Date.now(); Net.room.watchers = Net.watchers.size;
      Net.mq.publish(T('room'), JSON.stringify(Net.room), true);
      UI.render();
    };
    if (now) go(); else Net.roomTimer = setTimeout(go, 120);
  }
  function hostPresence() {
    const now = Date.now();
    for (const [cid, at] of Net.watchers) if (now - at > 25000) Net.watchers.delete(cid);
    const seat = Net.room.seat;
    if (seat) {
      const online = now - (Net.seatSeen || 0) < 20000;
      if (seat.online !== online) { seat.online = online; publishRoom(); }
    }
    if (now - Net.lastRoomAt > 10000) publishRoom(true);
  }
  // matched rooms start by themselves: both ready, or the pick timer runs out
  function autoRoomTick() {
    const r = Net.room;
    if (!isHost() || !r || !r.auto || running || !r.seat || !r.seat.online || !r.sides.p2) return;
    const both = r.ready && r.hostReady;
    if (!both) Net.bothAt = 0; else if (!Net.bothAt) Net.bothAt = Date.now();
    if ((both && Date.now() - Net.bothAt > 1400) || (r.pickDeadline && Date.now() >= r.pickDeadline)) { Net.bothAt = 0; hostStart(true); }
  }
  function hostToggleReady() {
    const r = Net.room; if (!isHost() || !r || !r.auto || running) return;
    r.sides.p1 = readSide('p1'); r.hostReady = !r.hostReady; publishRoom(true); UI.render();
  }
  function readyToggle() { if (isGuest()) guestToggleReady(); else if (isHost()) hostToggleReady(); }
  const myReady = () => isGuest() ? !!Net.ready : !!(Net.room && Net.room.hostReady);
  // how long a message takes to the player on the red seat (that phone measures it and tells us)
  const farMs = () => { const f = Net.far.get(Net.room?.seat?.cid); return f && Date.now() - f.at < 40000 ? f.d : 150; };
  const delaySteps = () => clamp(Math.ceil((farMs() + 150) * HZ / 1000), DELAY[0], DELAY[1]);
  function sendTick() {
    if (!isHost() || !B.active || !Net.room.battle || Net.room.battle.id !== B.id) return;
    if (!running && B.ended) return;
    const lastDrag = B.inputLog[B.inputLog.length - 1], calm = !lastDrag || (B.step - lastDrag.s > 150 && !lastDrag.v[0] && !lastDrag.v[1]);
    B.promised = Math.max(B.promised, B.step + delaySteps() + (calm && farMs() > 330 ? 60 : 0));          // no drag will take effect at or before this step (a very slow tablet gets more room while nobody drags)
    const msg = { t: 'tick', b: B.id, s: B.step, p: paused ? 1 : 0, h: Math.round(B.at * 10) / 10, w: Math.round(nowMs() * 10) / 10, u: B.promised, n: B.inSeq, z: B.stopAt };
    if (Net.lastHash) { msg.hs = Net.lastHash[0]; msg.hh = Net.lastHash[1]; }
    Net.mq.publish(T('live'), JSON.stringify(msg));
  }
  function onHostMessage(topic, payload) {
    if (topic !== T('c')) return;
    const m = parse(payload); if (!m || typeof m.from !== 'string' || m.from === Net.id) return;
    const room = Net.room, seat = room.seat, from = m.from;
    if (m.t === 'probe') { if (Date.now() - Net.lastRoomAt > 700) publishRoom(true); return; }
    if (m.t === 'clock') {
      if (Number.isFinite(m.c)) Net.mq.publish(T('live'), JSON.stringify({ t: 'clock', to: from, c: m.c, h: Math.round(nowMs() * 10) / 10 }));
      if (m.d >= 0) Net.far.set(from, { d: Math.min(1500, +m.d), at: Date.now() }); return;
    }
    if (m.t === 'hello') {
      if (m.v !== VERSION) { publishRoom(true); return; }
      const seatFree = !seat || seat.cid === from || (!seat.online && Date.now() - (Net.seatSeen || 0) > 30000);
      if (seatFree) {
        if (!seat || seat.cid !== from) {
          room.seat = { cid: from, online: true }; room.ready = false; room.sides.p2 = null;
          if (room.auto) room.pickDeadline = Date.now() + PICK_MS;
        }
        room.seat.online = true; Net.seatSeen = Date.now(); Net.watchers.delete(from);
      } else Net.watchers.set(from, Date.now());
      publishRoom(true);
      return;
    }
    if (m.t === 'log?') { if (m.b === B.id) Net.mq.publish(T('live'), JSON.stringify({ t: 'log', b: B.id, list: B.inputLog, h: B.step, to: from })); return; }
    if (seat && from === seat.cid) {
      Net.seatSeen = Date.now();
      if (!seat.online) { seat.online = true; publishRoom(); }
      if (m.t === 'side' && m.data) {
        const data = { cfg: sanitizeCfg(m.data.cfg), launch: validLaunch(m.data.launch), reserve: validPreset(m.data.reserve), own: m.data.own ? sanitizeCfg(m.data.own) : null, kit: window.ArenaParts?.clean(m.data.kit) || '' };
        room.sides.p2 = data; room.ready = !!m.ready;
        if (!running) writeSide('p2', data, true);
        publishRoom();
      } else if (m.t === 'ready') { room.ready = !!m.v && !!room.sides.p2; publishRoom(); }
      else if (m.t === 'pause') { if (running && !!m.v !== paused) hostSetPause(!!m.v); }
      else if (m.t === 'steer' && Array.isArray(m.v)) hostInput('p2', m.v);
      else if (m.t === 'bond') hostInput('p2', [0, 0], 1);
      else if (m.t === 'leave') { room.seat = null; room.ready = false; room.sides.p2 = null; publishRoom(true); }
      return;
    }
    if (m.t === 'ping') Net.watchers.set(from, Date.now());
    else if (m.t === 'leave') { Net.watchers.delete(from); publishRoom(); }
  }
  function hostCanStart() {
    const r = Net.room;
    if (r.auto) {
      if (!r.seat) return '對手已離開。按「重新配對」找新的對手。';
      if (!r.seat.online) return '對手目前離線，等他回來再開始。';
      if (!r.sides.p2) return '對手還在載入，請稍等一下。';
      if (!(r.ready && r.hostReady) && Date.now() < (r.pickDeadline || 0)) return '雙方都按「準備」，或倒數結束就開戰。';
      return '';
    }
    if (!r.seat) return '還沒有對手加入，先把房號傳給朋友。';
    if (!r.seat.online) return '對手目前離線，等他回來再開始。';
    if (!r.sides.p2) return '對手還在載入，請稍等一下。';
    if (!r.ready) return '對手還在挑選，等他按「準備」。';
    return '';
  }
  function hostStart(force) {
    if (running) return;
    const why = force ? '' : hostCanStart();
    if (why) { UI.flash(why); return; }
    const room = Net.room;
    room.sides.p1 = readSide('p1');
    const p = {
      id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      seed: (Math.random() * 4294967296) >>> 0,
      L: Math.max(280, Math.min(760, Math.round(B.L || ARENA_L))),
      mode: currentMode(), sides: { p1: clone(room.sides.p1), p2: clone(room.sides.p2) },
      score0: [score[0], score[1]], startedAt: Date.now(), ended: false, result: null
    };
    Net.lastHash = null;
    if (!beginBattle(p)) {                       // e.g. an invalid relay lineup: the game already explained why
      B.active = true; if (room.auto) room.pickDeadline = Date.now() + 10000; UI.render(); return;
    }
    if (room.auto) { room.ready = false; room.hostReady = false; room.pickDeadline = 0; }
    room.battle = p; room.paused = false; B.at = B.holdUntil = nowMs() + clamp(farMs() * 1.3 + 200, 260, 1100);      // both screens launch at the same moment
    publishRoom(true);
    sendTick();
  }
  function hostInput(side, v, k = 0) {                       // v: how far the finger pulls; k: 1 = the button of the bond instead
    if (!B.active || !running || paused || B.ended) return;
    const ev = { s: Math.max(B.step + delaySteps(), B.promised) + 1, side, v, id: ++B.inSeq, ...(k ? { k } : {}) };
    B.inputLog.push(ev); addInput(ev);
    Net.mq.publish(T('live'), JSON.stringify({ t: 'in', b: B.id, e: ev, h: B.step }));
  }
  function hostSetPause(v) {
    if (v && running && !paused && !B.stopAt) { B.stopAt = B.step + Math.ceil((farMs() + 90) * HZ / 1000); sendTick(); return; }      // announced a moment ahead, so every screen stops at the very same step
    B.stopAt = 0; paused = v; accumulator = 0;
    q('#pause').textContent = paused ? '繼續' : '暫停';
    Net.room.paused = paused;
    publishRoom(true); sendTick();
  }
  function hostReset() {
    resetHandler?.call(q('#reset'));
    const room = Net.room;
    room.score = [0, 0]; room.battle = null; room.paused = false; room.rs = (room.rs || 0) + 1;
    B.ended = true;
    publishRoom(true);
  }
  function fastForward(n) {
    const end = B.step + n;
    while (B.step < end && running) physicsStep();
  }

  /* ---------- guest / spectator ---------- */
  async function joinRoom(code, opts = {}) {
    if (!opts.auto) { CPU.stop(); matchCancel(); Net.autoPick = null; }
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
    if (code.length !== 5) { Net.error = '房號是 5 個英文或數字。'; UI.render(); return; }
    Net.mode = 'connecting'; Net.error = ''; Net.code = code; UI.render();
    const roomT = T('room'), all = [];
    let reached = false;
    const hit = await new Promise(res => {
      let left = BROKERS.length, over = false;
      const end = v => { if (over) return; over = true; clearTimeout(giveUp); res(v); };
      const giveUp = setTimeout(() => end(null), 15000);
      const miss = () => { if (--left === 0) end(null); };
      BROKERS.forEach(url => {
        const mq = newMQ(url); all.push(mq);
        mq.connect(9000).then(() => {
          if (over) return;
          reached = true;
          mq.onmessage = (t, p) => { const m = t === roomT && parse(p); if (m && m.t === 'room') { clearInterval(knock); end({ mq, payload: p }); } };
          mq.subscribe(roomT);
          const probe = () => { if (over) { clearInterval(knock); return; } mq.publish(T('c'), JSON.stringify({ t: 'probe', from: Net.id })); };
          const knock = setInterval(probe, 1500); probe();
          setTimeout(() => { clearInterval(knock); miss(); }, 7000);
        }).catch(miss);
      });
    });
    all.forEach(m => { if (!hit || m !== hit.mq) m.close(); });
    if (!hit) {
      Net.mode = 'off'; Net.code = '';
      Net.error = reached ? '找不到這個房間。請確認房號，並請房主留在遊戲畫面。' : '連不上中繼伺服器，請確認網路後再試一次。';
      setUrlRoom(''); UI.render(); return;
    }
    const room = parse(hit.payload);
    if (room.host === Net.id) {                                     // this tab created the room before reloading
      hit.mq.close();
      try { const mq = await new MultiMQ(BROKERS, newMQ).start(); hostResume(mq, room); }
      catch (_) { Net.mode = 'off'; Net.error = '連不上中繼伺服器，請確認網路後再試一次。'; UI.render(); }
      return;
    }
    Net.mq = hit.mq; Net.mode = 'watch'; Net.closed = false; Net.ready = false; Net.lastSideJson = '';
    Net.mq.onmessage = onGuestMessage;
    Net.mq.onstatus = st => { Net.linkOk = st === 'online'; UI.render(); if (st === 'reconnecting') scheduleFailover(); };
    Net.mq.onreconnect = () => sendHello();
    Net.mq.subscribe(T('live'));
    Net.linkOk = true;
    setUrlRoom(Net.code);
    onGuestMessage(roomT, hit.payload);
    sendHello();
    clearInterval(Net.presTimer); Net.presTimer = setInterval(guestPresence, 6000); Clock.off = null; Clock.list = []; askClock(7);
    enterRoomUI();
  }
  function sendToHost(obj) { if (Net.mq) Net.mq.publish(T('c'), JSON.stringify({ ...obj, from: Net.id })); }
  function sendHello() { sendToHost({ t: 'hello', v: VERSION }); }
  function guestPresence() {
    if (!inRoom() || isHost()) return;
    sendToHost({ t: 'ping' });
    if (isWatch() && Net.room && (!Net.room.seat || Net.room.seat.cid === Net.id)) sendHello();
    UI.render();
  }
  function scheduleFailover() {
    clearTimeout(Net.foTimer);
    Net.foTimer = setTimeout(async () => {
      const old = Net.mq;
      if (!old || old.connected || old.closedByUser || isHost()) return;
      for (const url of BROKERS.filter(u => u !== old.url).concat(old.url)) {
        try {
          const mq = newMQ(url); await mq.connect(8000);
          if (Net.mq !== old || old.connected) { mq.close(); return; }
          old.close();
          Net.mq = mq; mq.onmessage = onGuestMessage;
          mq.onstatus = st => { Net.linkOk = st === 'online'; UI.render(); if (st === 'reconnecting') scheduleFailover(); };
          mq.onreconnect = () => sendHello();
          mq.subscribe(T('room')); mq.subscribe(T('live'));
          Net.linkOk = true; Clock.list = []; sendHello(); askClock(5); UI.render();
          return;
        } catch (_) { }
      }
      scheduleFailover();
    }, 8000);
  }
  /* Whose "now" is it? Every device asks the host for its clock. The quickest answers tell how far the two clocks
     are apart, so a tick says exactly when the host's screen showed a step, not just when the message came in. */
  function askClock(times = 1) {
    clearTimeout(Clock.timer); if (Net.mode === 'off' || isHost()) return; if (!inRoom()) { Clock.timer = setTimeout(() => askClock(times), 250); return; } Clock.left = Math.max(Clock.left, times) - 1;
    sendToHost({ t: 'clock', c: Math.round(nowMs() * 10) / 10, d: Clock.off == null ? -1 : Math.round(Clock.lag + (running ? B.cost : 16)) });
    Clock.timer = setTimeout(askClock, Clock.left > 0 ? 260 : 3000);
  }
  function onClock(m) {
    const now = nowMs(), rtt = now - m.c, off = m.h - m.c - rtt / 2; if (!(rtt >= 0 && rtt < 6000) || !Number.isFinite(off)) return;
    let L = Clock.list.filter(q => now - q.at < 90000); const quick = () => L.reduce((a, b) => b.rtt < a.rtt ? b : a);
    if (L.length && Math.abs(quick().off - off) > (quick().rtt + rtt) / 2 + 40) L = [];                // one of the devices was asleep: start over
    L.push({ at: now, rtt, off }); if (L.length > 20) L.shift(); Clock.list = L; Clock.off = quick().off; Clock.near = quick().rtt / 2; const r = L.map(q => q.rtt).sort((a, b) => a - b); Clock.lag = r[Math.floor((r.length - 1) * .8)] / 2;
  }
  // the host's screen showed step s at its time h: when did ours?
  function onTick(m) {
    const now = nowMs(), pv = Net.tick, off = Clock.off ?? (m.w - now + 90), have = B.inputIds.size, same = pv && pv.b === m.b;
    const tk = Net.tick = { b: m.b, s: +m.s || 0, p: !!m.p, h: +m.h || 0, u: +m.u || 0, n: +m.n || 0, z: +m.z || 0, rx: now, idle: m.w - m.h > 450 };
    if (!B.active || m.b !== B.id) return;
    if (tk.n > have) { tk.u = same ? pv.u : B.step; if (now - (B.asked || 0) > 500) { B.asked = now; sendToHost({ t: 'log?', b: B.id }); } }          // a drag got lost on the way
    else if (!B.logReady) { B.logReady = true; if (tk.s === 0 && tk.h - off - now > 0) B.holdUntil = Math.min(now + 1500, tk.h - off); }                       // the launch signal
    if (tk.p || tk.idle || (same && (pv.p || pv.idle))) { B.trail = []; B.late = tk.p || tk.idle ? 0 : B.late; if (tk.p || tk.idle) return; }
    if (now < B.holdUntil || !B.logReady) return;
    const T = B.trail; let late; if (T.length > 1 && T[0][0] <= tk.s && T[T.length - 1][0] >= tk.s) {
      let k = T.length - 1; while (k > 0 && T[k - 1][0] >= tk.s) k--; const a = T[Math.max(0, k - 1)], b = T[k], q = b[0] > a[0] ? (tk.s - a[0]) / (b[0] - a[0]) : 1; late = a[1] + (b[1] - a[1]) * q + off - tk.h - (B.moved - a[2] - (b[2] - a[2]) * q) * 1000 / HZ;
    } else late = now + off - tk.h + (tk.s - B.step) * 1000 / HZ;
    B.late = Math.abs(late - B.late) > 500 ? late : B.late + (late - B.late) * .5; if (late < -2500 && B.heals < 2) heal();
  }
  function onGuestMessage(topic, payload) {
    if (topic === T('live')) {
      const m = parse(payload); if (!m) return;
      Net.hostSeen = Date.now();
      if (m.t === 'in' && m.e) {
        if (B.active && m.b === B.id) addInput(m.e); else (Net.pendingIn[m.b] = Net.pendingIn[m.b] || []).push(m.e);
        return;
      }
      if (m.t === 'clock') { if (m.to === Net.id) onClock(m); return; }
      if (m.t === 'log') {
        if (!B.active || m.b !== B.id || (m.to && m.to !== Net.id && !(Net.tick && Net.tick.n > B.inputIds.size))) return; const list = Array.isArray(m.list) ? m.list : [];
        if (B.healing) replay(list); else { list.forEach(addInput); if (Net.tick && Net.tick.b === B.id && B.inputIds.size >= Net.tick.n) B.logReady = true; }
        return;
      }
      if (m.t !== 'tick') return;
      onTick(m);
      if (B.active && m.b === B.id) {
        if (m.hs) { B.theirs.set(m.hs, m.hh); if (B.theirs.size > 90) B.theirs.delete(B.theirs.keys().next().value); compareFingerprint(m.hs); }
        if (running && !!m.p !== paused) { paused = !!m.p; q('#pause').textContent = paused ? '繼續' : '暫停'; }
      }
      return;
    }
    if (topic !== T('room')) return;
    if (!payload) { roomClosed(); return; }
    const room = parse(payload); if (!room || room.t !== 'room') return;
    Net.hostSeen = Date.now();
    const prev = Net.room; Net.room = room;
    if (room.at) Net.skew = room.at - Date.now();
    if (room.v !== VERSION) { Net.error = '你和房主的遊戲版本不同，請兩邊都重新整理頁面。'; UI.render(); return; }
    const wasMode = Net.mode;
    Net.mode = room.seat && room.seat.cid === Net.id ? 'guest' : 'watch';
    if (Net.mode !== wasMode) Net.error = '';
    // mode first (it rebuilds both panels), then the other player's choices
    const modeChanged = !running && applyMode(room.mode, true);
    const applySides = () => {
      if (!running) {
        writeIfChanged('p1', room.sides.p1);
        if (!isGuest()) writeIfChanged('p2', room.sides.p2);
        else if (wasMode !== 'guest' || !room.sides.p2) {
          // just took the red seat (or came back after a reload): restore what we picked before, then report it
          if (room.auto && Net.autoPick) { writeSide('p2', Net.autoPick, true); Net.autoPick = null; Net.lastSideJson = ''; sendSide(true); Net.ready = true; Net.readyAt = Date.now(); sendToHost({ t: 'ready', v: true }); }
          else { if (room.sides.p2 && !Net.lastSideJson) writeSide('p2', room.sides.p2, true); sendSide(true); }
        } else if (modeChanged) sendSide(true);
      }
      if (!running && !(B.active && room.battle && room.battle.id === B.id && !B.ended)) {
        score[0] = room.score[0]; score[1] = room.score[1]; q('#s1').textContent = score[0]; q('#s2').textContent = score[1];
      }
      if (isGuest() && Date.now() - (Net.readyAt || 0) > 2000 && !Net.sideDirty) Net.ready = !!room.ready;
      followBattle(room, prev);
      UI.render();
    };
    if (modeChanged) setTimeout(applySides, 40); else applySides();
  }
  const shown = { p1: '', p2: '' };
  function writeIfChanged(id, data) {
    if (!data) return;
    const j = JSON.stringify(data);
    if (shown[id] === j) return;
    shown[id] = j; writeSide(id, data, true);
  }
  function followBattle(room, prev) {
    const rb = room.battle;
    if (prev && (prev.rs || 0) !== (room.rs || 0)) { stopBattleLocally(); }
    if (!rb) return;
    if (rb.id !== B.id) {
      if (rb.ended) return;                     // joined after that battle: the score above is enough
      Net.tick = null;
      beginBattle(rb);
      return;
    }
    if (rb.ended && rb.result && B.ended) adoptHostResult(rb.result);
    if (running && room.paused !== paused && !rb.ended) { paused = !!room.paused; q('#pause').textContent = paused ? '繼續' : '暫停'; }
  }
  B.pace = now => {
    if (isHost() || !inRoom()) return null;
    const rb = Net.room && Net.room.battle;
    if (rb && rb.id === B.id && rb.ended && rb.result) {
      if (running && B.step >= rb.result.endStep) { finishFromHost(rb.result); return null; }
      const end = rb.result.endStep; return !B.logReady ? { to: B.step, cap: B.step } : end - B.step > 120 ? { to: end, cap: end } : { cap: end };
    }
    if (!B.logReady) return { to: B.step, cap: B.step };         // wait for the first tick, or for the drags of this battle
    const tk = Net.tick; if (!tk || tk.b !== B.id) return { to: B.step, cap: B.step };
    if (now - tk.rx > 7000) return { cap: null };                // the host went quiet: keep playing on our own
    const cap = tk.z ? Math.min(tk.u, tk.z) : tk.u; return tk.idle ? { to: Math.max(B.step, tk.s), cap } : { cap };
  };
  // The host's fight ended but this phone's did not (it disagreed somewhere): end it the host's way.
  function finishFromHost(r) {
    running = false; paused = false;
    const start = q('#start'); if (start) { start.disabled = false; start.textContent = '再戰一場'; }
    q('#pause').disabled = true;
    B.ended = true; B.result = readResult();
    adoptHostResult(r);
    UI.render();
  }
  function roomClosed() {
    if (!inRoom() || isHost()) return;
    leaveRoom(true);
    Net.error = '房主已關閉房間。';
    UI.render();
  }

  /* ---------- my own side: send when it changes ---------- */
  function sendSide(force) {
    const id = mySide(); if (!id || running) return;
    const data = readSide(id), j = JSON.stringify(data);
    if (!force && j === Net.lastSideJson) return;
    const changed = j !== Net.lastSideJson && Net.lastSideJson !== '';
    Net.lastSideJson = j;
    if (isHost()) {
      Net.room.sides.p1 = data;
      if (changed) Net.room.ready = Net.room.ready;   // the host never needs to re-confirm
      publishRoom();
    } else {
      if (changed && Net.ready) { Net.ready = false; Net.readyAt = Date.now(); }
      sendToHost({ t: 'side', data, ready: Net.ready });
    }
    Net.sideDirty = false;
    UI.render();
  }
  function onPanelEdit(e) {
    const id = mySide(); if (!id || UI.applying) return;
    const panel = q('#' + id); if (!panel || !panel.contains(e.target)) return;
    Net.sideDirty = true;
    clearTimeout(Net.sideTimer); Net.sideTimer = setTimeout(() => sendSide(false), 260);
  }
  ['input', 'change', 'click'].forEach(type => document.addEventListener(type, onPanelEdit, true));
  document.addEventListener('change', e => {
    if (e.target && e.target.id === 'relayBattleMode' && isHost() && !UI.applying) {
      setTimeout(() => { Net.room.mode = currentMode(); Net.room.ready = false; Net.lastSideJson = ''; sendSide(true); publishRoom(true); }, 60);
    }
  });
  function guestToggleReady() {
    if (!isGuest() || running) return;
    if (!Net.ready) sendSide(true);
    Net.ready = !Net.ready; Net.readyAt = Date.now();
    sendToHost({ t: 'ready', v: Net.ready });
    UI.render();
  }

  // The three game buttons do online things while in a room.
  document.addEventListener('click', e => {
    if (!inRoom()) return;
    const btn = e.target.closest && e.target.closest('#start,#pause,#reset');
    if (!btn) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (btn.id === 'start') { if (isHost()) { if (Net.room && Net.room.auto) hostToggleReady(); else hostStart(); } else if (isGuest()) guestToggleReady(); }
    else if (btn.id === 'pause') {
      if (!running) return;
      if (isHost()) hostSetPause(!paused); else if (isGuest()) sendToHost({ t: 'pause', v: !paused });
    } else if (btn.id === 'reset') { if (isHost()) hostReset(); }
  }, true);

  Net.onFingerprint = (step, h) => { if (isHost()) Net.lastHash = [step, h]; };
  Net.onBattleEnd = r => {
    const rb = Net.room && Net.room.battle;
    if (!isHost()) { if (rb && rb.id === B.id && rb.ended && rb.result) adoptHostResult(rb.result); return; }
    if (!rb || rb.id !== B.id) return;
    Net.room.battle.ended = true; Net.room.battle.result = r;
    Net.room.score = [score[0], score[1]]; Net.room.paused = false;
    if (Net.room.auto) { Net.room.ready = false; Net.room.hostReady = false; Net.room.pickDeadline = Date.now() + PICK_MS + 5000; }
    publishRoom(true);
  };

  function leaveRoom(silent) {
    if (isGuest() || isWatch()) sendToHost({ t: 'leave' });
    if (isHost() && Net.mq) { Net.mq.publish(T('room'), '', true); }
    const mq = Net.mq;
    setTimeout(() => mq && mq.close(), 150);
    clearInterval(Net.tickTimer); clearInterval(Net.presTimer); clearTimeout(Net.foTimer); clearTimeout(Net.roomTimer);
    clearTimeout(Match.hostWait);
    // a matched guest played red with their own top: put it back on the blue side for next time
    const carry = isGuest() && Net.room && Net.room.auto ? readSide('p2') : null;
    Object.assign(Net, { mode: 'off', code: '', mq: null, room: null, tick: null, ready: false, lastSideJson: '', bothAt: 0, autoPick: null });
    shown.p1 = shown.p2 = '';
    if (running || tops.length) resetHandler?.call(q('#reset'));
    B.active = false; B.id = null;
    releaseLogicalSize();
    setUrlRoom('');
    exitRoomUI();
    if (carry) writeSide('p1', carry, true);
    if (!silent) Net.error = '';
    UI.render();
  }

  /* =====================================================================
     Finger-drag steering
     Drag anywhere on the arena: the further you drag (up to ~56 px), the harder your top is nudged
     that way. Offline every finger grabs the nearest top, so two people can share one phone.
     Online your finger always steers your own colour, and the host times every nudge.
     ===================================================================== */
  const Input = (() => {
    const RADIUS = 56, pointers = new Map();
    let sendTimer = 0, lastSent = { v: [0, 0], at: 0 }, hintShown = false;
    const arenaEl = q('.arena');
    const teamOfTop = t => t?.teamIndex ?? (t?.index ? 1 : 0);
    function logicalPoint(cx, cy) {
      const r = cv.getBoundingClientRect();
      const x = (cx - r.left) * W / (r.width || 1), y = (cy - r.top) * H / (r.height || 1);
      return window.ArenaCamera ? window.ArenaCamera.toWorld(x, y) : [x, y];
    }
    function grabTeam(e) {
      if (inRoom()) {
        if (!isHost() && !isGuest()) return -1;
        const team = isHost() ? 0 : 1;
        for (const p of pointers.values()) if (p.team === team) return -1;
        return team;
      }
      if (CPU.active) { for (const p of pointers.values()) if (p.team === 0) return -1; return 0; }
      const [lx, ly] = logicalPoint(e.clientX, e.clientY), taken = new Set([...pointers.values()].map(p => p.team));
      let best = -1, bestD = Infinity;
      for (const t of tops) {
        if (t.out || t.burst || taken.has(teamOfTop(t))) continue;
        const d = Math.hypot(t.x - lx, t.y - ly);
        if (d < bestD) { bestD = d; best = teamOfTop(t); }
      }
      return best;
    }
    function vectorOf(p) {
      let dx = (p.x - p.x0) / RADIUS, dy = (p.y - p.y0) / RADIUS;
      const m = Math.hypot(dx, dy);
      if (m < .16) return [0, 0];
      if (m > 1) { dx /= m; dy /= m; }
      return [Math.round(dx * 100), Math.round(dy * 100)];
    }
    function push(team, v, now) {
      if (!inRoom()) { Steer.v[team] = v; return; }
      // online: send at most ~12 times a second, but a release goes out at once
      const send = () => {
        lastSent = { v, at: performance.now() };
        if (isHost()) hostInput('p1', v); else if (isGuest()) sendToHost({ t: 'steer', v });
      };
      clearTimeout(sendTimer);
      const same = v[0] === lastSent.v[0] && v[1] === lastSent.v[1];
      if (same) return;
      const wait = 80 - (performance.now() - lastSent.at);
      if (now || wait <= 0 || (v[0] === 0 && v[1] === 0)) send(); else sendTimer = setTimeout(send, wait);
    }
    function showHint() {
      if (hintShown || !arenaEl) return;
      hintShown = true;
      const tip = document.createElement('div');
      tip.className = 'steer-hint'; tip.textContent = '在競技盤上拖曳，可以微調陀螺方向';
      arenaEl.appendChild(tip);
      setTimeout(() => tip.classList.add('gone'), 3200); setTimeout(() => tip.remove(), 4200);
    }
    if (arenaEl) {
      arenaEl.addEventListener('pointerdown', e => {
        if (!running || paused || e.button > 0) return;
        const team = grabTeam(e); if (team < 0) return;
        e.preventDefault();
        try { arenaEl.setPointerCapture(e.pointerId); } catch (_) { }
        pointers.set(e.pointerId, { team, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, v: [0, 0] });
      });
      arenaEl.addEventListener('pointermove', e => {
        const p = pointers.get(e.pointerId); if (!p) return;
        e.preventDefault();
        p.x = e.clientX; p.y = e.clientY;
        const v = vectorOf(p);
        if (v[0] !== p.v[0] || v[1] !== p.v[1]) { p.v = v; push(p.team, v); }
      });
      const end = e => {
        const p = pointers.get(e.pointerId); if (!p) return;
        pointers.delete(e.pointerId); p.v = [0, 0]; push(p.team, [0, 0], true);
      };
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => arenaEl.addEventListener(t, end));
    }
    let liveClass = false;
    function frame() {
      const live = running && !paused;
      if (live !== liveClass) {
        liveClass = live; document.body.classList.toggle('arena-live', live);
        if (live && time < 1) showHint();
        if (!live) release();
      }
    }
    function release() {
      for (const p of pointers.values()) push(p.team, [0, 0], true);
      pointers.clear();
      if (!inRoom()) { Steer.v[0] = [0, 0]; if (!CPU.active) Steer.v[1] = [0, 0]; }
    }
    // drawn in the arena's logical space after everything else
    function draw() {
      if (!tops.length) return;
      ctx.save();
      for (const t of tops) {
        if (t.out || t.burst) continue;
        const m = Math.hypot(t.ixSteerX || 0, t.ixSteerY || 0); if (m < .05) continue;
        const ux = t.ixSteerX / m, uy = t.ixSteerY / m, team = teamOfTop(t), col = team ? '255,96,132' : '80,210,255';
        const start = t.r * 1.25, len = t.r * (1.1 + m * 1.6);
        const grad = ctx.createLinearGradient(t.x + ux * start, t.y + uy * start, t.x + ux * (start + len), t.y + uy * (start + len));
        grad.addColorStop(0, `rgba(${col},0)`); grad.addColorStop(1, `rgba(${col},${.35 + m * .45})`);
        ctx.strokeStyle = grad; ctx.lineWidth = Math.max(2, t.r * .16); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(t.x + ux * start, t.y + uy * start); ctx.lineTo(t.x + ux * (start + len), t.y + uy * (start + len)); ctx.stroke();
        const hx = t.x + ux * (start + len), hy = t.y + uy * (start + len), w = t.r * .32;
        ctx.fillStyle = `rgba(${col},${.5 + m * .45})`;
        ctx.beginPath(); ctx.moveTo(hx + ux * w * 1.2, hy + uy * w * 1.2); ctx.lineTo(hx - uy * w, hy + ux * w); ctx.lineTo(hx + uy * w, hy - ux * w); ctx.closePath(); ctx.fill();
      }
      for (const p of pointers.values()) {
        const [ox, oy] = logicalPoint(p.x0, p.y0), [px, py] = logicalPoint(p.x, p.y);
        const k = W / (cv.getBoundingClientRect().width || W) / (window.ArenaCamera?.z || 1), R = RADIUS * k, col = p.team ? '255,96,132' : '80,210,255';
        let dx = px - ox, dy = py - oy; const m = Math.hypot(dx, dy); if (m > R) { dx = dx / m * R; dy = dy / m * R; }
        ctx.strokeStyle = `rgba(${col},.45)`; ctx.lineWidth = 2 * k; ctx.setLineDash([5 * k, 5 * k]);
        ctx.beginPath(); ctx.arc(ox, oy, R, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = `rgba(${col},.22)`; ctx.beginPath(); ctx.arc(ox, oy, R, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(${col},.85)`; ctx.beginPath(); ctx.arc(ox + dx, oy + dy, 13 * k, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.5 * k; ctx.stroke();
      }
      ctx.restore();
    }
    return { frame, draw, release, pointers };
  })();
  const drawSceneBeforeSteer = drawScene;
  drawScene = function () {
    drawSceneBeforeSteer();
    try { Input.draw(); } catch (e) { console.error(e); }
    Input.frame();
    try { CPU.frame(); } catch (e) { console.error(e); }
  };

  /* =====================================================================
     Matchmaking: find someone on the relays, or play the computer
     Everyone looking for a game announces itself on a lobby topic once a second. Of two seekers the
     one with the smaller id proposes a room code, the other accepts, the proposer confirms and opens
     the room (as host, blue), and the other joins it (red). Both already picked their tops, so the
     room starts by itself. Nobody within SEEK_MS: the computer takes the red side.
     ===================================================================== */
  const LOBBY = () => ROOT + 'lobby/' + VERSION + (currentMode() === 'relay' ? '/2' : '');           // who wants to play two against two looks for others who do
  const Match = { state: 'off', mq: null, t0: 0, since: 0, peer: '', code: '', mine: null, seekTimer: 0, tickTimer: 0, hostWait: 0 };
  const matching = () => Match.state !== 'off';
  function lobbySend(o) { if (Match.mq) Match.mq.publish(Match.topic, JSON.stringify({ ...o, from: Net.id })); }
  function seek() { if (Match.state === 'seeking') lobbySend({ t: 'seek' }); }
  function matchStart(retry) {
    if (matching() || running) return;
    if (inRoom()) leaveRoom(true);
    CPU.stop();
    Net.error = '';
    Match.mine = readSide('p1'); Match.topic = LOBBY();
    Match.state = 'connecting'; Match.since = Date.now(); Match.peer = ''; Match.code = '';
    if (!retry || !Match.t0) Match.t0 = Date.now();
    MatchScreen.show('seeking'); UI.render();
    clearInterval(Match.tickTimer); Match.tickTimer = setInterval(matchTick, 200);
    new MultiMQ(BROKERS, newMQ).start(7000).then(mq => {
      if (Match.state !== 'connecting') { mq.close(); return; }
      Match.mq = mq; mq.onmessage = onLobby; mq.subscribe(Match.topic);
      Match.state = 'seeking'; Match.since = Date.now();
      seek(); clearInterval(Match.seekTimer); Match.seekTimer = setInterval(seek, 1000);
      UI.render();
    }).catch(() => { if (Match.state === 'connecting') toCpu('連不上配對伺服器，先和電腦對戰。'); });
  }
  function matchStop() {
    clearInterval(Match.seekTimer); clearInterval(Match.tickTimer);
    const mq = Match.mq; Match.mq = null;
    if (mq) { mq.onmessage = null; mq.close(); }
    Match.state = 'off'; Match.peer = '';
  }
  function matchCancel() {
    if (!matching()) return;
    matchStop(); Match.t0 = 0; MatchScreen.hide(); UI.render();
  }
  function onLobby(topic, payload) {
    if (topic !== Match.topic) return;
    const m = parse(payload); if (!m || typeof m.from !== 'string' || m.from === Net.id) return;
    if (m.to && m.to !== Net.id) return;
    if (m.t === 'seek') {
      if (Match.state === 'seeking' && Net.id < m.from) {
        Match.state = 'proposing'; Match.peer = m.from; Match.code = roomCode(); Match.since = Date.now();
        lobbySend({ t: 'match', to: m.from, code: Match.code });
      }
    } else if (m.t === 'match') {
      if (Match.state === 'seeking' && typeof m.code === 'string' && /^[A-Z0-9]{5}$/.test(m.code)) {
        Match.state = 'accepting'; Match.peer = m.from; Match.code = m.code; Match.since = Date.now();
        lobbySend({ t: 'accept', to: m.from, code: m.code });
      }
    } else if (m.t === 'accept') {
      if (Match.state === 'proposing' && m.from === Match.peer && m.code === Match.code) {
        lobbySend({ t: 'go', to: m.from, code: Match.code });
        matched('host');
      }
    } else if (m.t === 'go') {
      if (Match.state === 'accepting' && m.from === Match.peer && m.code === Match.code) matched('guest');
    }
  }
  function matchTick() {
    const now = Date.now();
    if (Match.state === 'proposing' && now - Match.since > 3000) { Match.state = 'seeking'; Match.peer = ''; }
    if (Match.state === 'accepting' && now - Match.since > 3500) { Match.state = 'seeking'; Match.peer = ''; }
    if ((Match.state === 'seeking' || Match.state === 'connecting') && now - Match.t0 > SEEK_MS) toCpu();
    MatchScreen.update();
  }
  async function matched(role) {
    clearInterval(Match.seekTimer); clearInterval(Match.tickTimer);
    const mq = Match.mq, code = Match.code; Match.mq = null;
    Match.state = 'off';
    MatchScreen.show('found');
    if (role === 'host') {
      const ok = await hostCreate({ auto: true, code, mq, ready: true });
      if (!ok) { MatchScreen.hide(); return; }
      clearTimeout(Match.hostWait);
      // the other phone never showed up: keep looking
      Match.hostWait = setTimeout(() => {
        if (isHost() && Net.room && Net.room.auto && !Net.room.seat && !running) { leaveRoom(true); matchStart(true); }
      }, 9000);
    } else {
      if (mq) { mq.onmessage = null; mq.close(); }
      Net.autoPick = Match.mine;
      await joinRoom(code, { auto: true });
      if (!inRoom()) { Net.error = ''; matchStart(true); }
    }
  }
  function toCpu(note) {
    matchStop(); Match.t0 = 0;
    CPU.start(note || '');
  }
  function rematch() {           // leave a matched room (or the computer) and look for someone new
    if (running) return;
    if (inRoom()) leaveRoom(false);
    CPU.stop();
    matchStart();
  }

  /* ---------- the computer opponent (red) ---------- */
  const CPU = {
    active: false, note: '', aim: [0, 0], next: 0, sway: 0,
    start(note) {
      this.active = true; this.note = note || '';
      document.body.classList.add('cpu-on');
      this.pick();
      MatchScreen.show('cpu');
      UI.render();
      // you already picked: the computer reveals itself in the arena
      setTimeout(() => { if (this.active && !running && !inRoom()) { MatchScreen.hide(); q('#start')?.click(); } }, 1500);
    },
    stop() {
      if (!this.active) return;
      this.active = false; this.hidden = false;
      Steer.v[1] = [0, 0];
      document.body.classList.remove('cpu-on');
      MatchScreen.hide();
      UI.render();
    },
    pick() {
      const mine = cfg.p1 && cfg.p1.preset;
      const offered = [...document.querySelectorAll('#p1 select[data-k="preset"] option')].map(o => o.value);   // only tops a player can pick
      const keys = (offered.length ? offered : Object.keys(metaPresets)).filter(k => metaPresets[k] && k !== 'custom' && k !== mine && k !== 'worldpressColossus');
      const key = keys[Math.floor(Math.random() * keys.length)] || 'shark';
      const lps = typeof LAUNCH_POINTS === 'object' ? Object.keys(LAUNCH_POINTS) : ['standard'];
      const launch = lps[Math.floor(Math.random() * lps.length)] || 'standard', any = list => list[Math.floor(Math.random() * list.length)];
      const K = window.ArenaParts, some = k => K ? K.code(K.only(metaPresets[k], K.read(K.random(Math.random, .55)))) : undefined;       // the computer changes parts, too; what it has is seen when the battle starts
      let lead = key, reserve = '';
      if (currentMode() === 'relay') {                                                 // a team of two: mostly one with a bond, now and then the giant alone
        const L = (window.ArenaBonds?.LIST || []).filter(d => keys.includes(d.a) && keys.includes(d.b)), d = Math.random() < .72 && L.length ? any(L) : null, turn = Math.random() < .5;
        if (!d && Math.random() < .22 && metaPresets.worldpressColossus) lead = 'worldpressColossus'; else { lead = d ? (turn ? d.a : d.b) : any(keys); reserve = d ? (turn ? d.b : d.a) : any(keys); }
      }
      const pt = some(lead);
      writeSide('p2', { cfg: { ...clone(metaPresets[lead]), preset: lead, ...(K ? { pt, ptOf: lead } : {}) }, launch, reserve, kit: reserve ? some(reserve) : '' }, true);
      this.key = key; this.hidden = true;
    },
    // a modest, human-ish pilot: attackers hunt, the others keep to the middle and sidestep
    frame() {
      if (!this.active) return;
      if (running && this.hidden) { this.hidden = false; UI.render(); }
      if (!running || paused) { if (!running) Steer.v[1] = [0, 0]; return; }
      const mine = tops.find(t => (t.teamIndex ?? (t.index ? 1 : 0)) === 1 && !t.out && !t.burst);
      const foe = tops.find(t => (t.teamIndex ?? (t.index ? 1 : 0)) === 0 && !t.out && !t.burst);
      if (!mine) { Steer.v[1] = [0, 0]; return; }
      const now = (time || 0) * 1000;                                                  // battle clock: thinks at the same pace however fast the phone runs
      if (now < (this.last || 0)) this.next = 0;
      this.last = now;
      if (now >= this.next) {
        this.next = now + 140 + Math.random() * 160;
        const bond = window.ArenaBonds?.view(1); if (bond && bond.ready && !bond.armed && foe && Math.random() < (foe.mvPh === 1 ? .5 : Math.hypot(foe.x - mine.x, foe.y - mine.y) < 190 ? .10 : .03)) window.ArenaBonds.press(1);      // it waits for a good moment, too
        const cx = W / 2, cy = H / 2, dx0 = mine.x - cx, dy0 = mine.y - cy, d0 = Math.hypot(dx0, dy0);
        const type = mine.c?.type || 'balance', R = innerR || outerR * .74;
        let ax = 0, ay = 0, m = 0;
        if (d0 > R * .86) { ax = -dx0; ay = -dy0; m = .9; }                        // too close to the rim: back into the bowl
        else if (foe) {
          const lead = .28, fx = foe.x + (foe.vx || 0) * lead, fy = foe.y + (foe.vy || 0) * lead;
          const tx = fx - mine.x, ty = fy - mine.y, dist = Math.hypot(tx, ty);
          const rush = foe.ixLunging || Math.hypot(foe.vx || 0, foe.vy || 0) > 260;
          if (type === 'attack') { if (dist < R * .75) { ax = tx; ay = ty; m = .65; } }     // short hunting bursts: steering costs spin
          else if (type === 'balance') { if (dist < R * .5) { ax = tx; ay = ty; m = .45; } }
          else if (rush && dist < R * .5) { ax = -ty; ay = tx; m = .55; }                    // stamina / defence: slip past a charge
        }
        const a = Math.atan2(ay, ax) + (Math.random() - .5) * .5;
        this.aim = m > .05 ? [Math.cos(a) * m, Math.sin(a) * m] : [0, 0];
      }
      const lowSpin = (mine.energy || 0) < 18 ? .4 : 1;                               // steering costs spin: ease off when tired
      Steer.v[1] = [Math.round(this.aim[0] * 100 * lowSpin), Math.round(this.aim[1] * 100 * lowSpin)];
    }
  };
  window.ArenaCPU = CPU;
  window.addEventListener('arena-phase', e => { if (CPU.active && e.detail && e.detail.phase === 'select' && !running) { CPU.pick(); UI.render(); } });
  window.addEventListener('arena-relay-mode', () => { if (CPU.active && !running) { CPU.pick(); UI.render(); } });

  /* ---------- the matching screen ---------- */
  const MatchScreen = (() => {
    let el = null, mode = '', raf = 0, angle = 0;
    function build() {
      el = document.createElement('div');
      el.className = 'match-screen'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-live', 'polite');
      el.innerHTML = `<div class="match-card">
        <div class="match-duel"><canvas width="200" height="200" class="match-me"></canvas><span class="match-vs">VS</span><div class="match-foe"><span>?</span></div></div>
        <div class="match-who"><b class="me">你</b><b>對手</b></div>
        <b class="match-title"></b><div class="match-sub"></div>
        <div class="match-bar"><i></i></div>
        <small class="match-hint"></small>
        <button type="button" class="match-cancel">取消配對</button></div>`;
      document.body.appendChild(el);
      el.querySelector('.match-cancel').addEventListener('click', () => { if (mode === 'seeking') matchCancel(); });
    }
    let heavy = 0, nextAt = 0;                                       // on a slow device the portrait turns in steps instead of holding the page up
    function spin(ts) {
      if (!el || el.hidden) { raf = 0; return; }
      raf = requestAnimationFrame(spin); if (ts < nextAt) return; const t0 = performance.now(); angle += .32;
      const g = el.querySelector('.match-me').getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 200, 200);
      try { window.ArenaModels?.render(g, { c: cfg.p1, x: 100, y: 100, r: 66, angle, energy: 100, omega: 40, omega0: 50, tilt: .06, precession: angle * .05, index: 0, ixHitFlash: 0 }, { preview: true }); } catch (_) { }
      heavy += (Math.min(80, performance.now() - t0) - heavy) * .2; nextAt = heavy > 9 ? ts + heavy * 8 : 0;
    }
    function show(m) {
      if (!el) build();
      mode = m; el.hidden = false; el.dataset.mode = m;
      update();
      if (!raf) raf = requestAnimationFrame(spin);
    }
    function hide() { if (el) el.hidden = true; mode = ''; }
    function update() {
      if (!el || el.hidden) return;
      const left = Math.max(0, Math.ceil((SEEK_MS - (Date.now() - Match.t0)) / 1000));
      const foe = el.querySelector('.match-foe');
      const red = mode === 'found' && isGuest(); el.dataset.side = red ? 'r' : 'b'; el.querySelector('.match-who .me').textContent = mode === 'seeking' ? '你' : red ? '你・紅方' : '你・藍方';
      if (mode === 'seeking') {
        el.querySelector('.match-title').textContent = '配對中';
        el.querySelector('.match-sub').textContent = Match.state === 'connecting' ? '正在連上配對伺服器…' : Match.peer ? '找到一位玩家，正在連線…' : `正在尋找線上對手… ${left}`;
        el.querySelector('.match-hint').textContent = `${Math.round(SEEK_MS / 1000)} 秒內沒有真人玩家，就由電腦上場`;
        el.querySelector('.match-bar i').style.width = Math.min(100, (Date.now() - Match.t0) / SEEK_MS * 100) + '%';
        foe.innerHTML = '<span>?</span>'; foe.className = 'match-foe';
      } else if (mode === 'found') {
        el.querySelector('.match-title').textContent = '找到對手！';
        el.querySelector('.match-sub').textContent = '對手已就位，準備開戰';
        el.querySelector('.match-hint').textContent = '雙方的陀螺開戰時才揭曉';
        el.querySelector('.match-bar i').style.width = '100%';
        foe.innerHTML = '<span>?</span>'; foe.className = 'match-foe human';
      } else if (mode === 'cpu') {
        el.querySelector('.match-title').textContent = '電腦對手上場';
        el.querySelector('.match-sub').textContent = CPU.note || '目前沒有線上玩家，先和電腦打一場';
        el.querySelector('.match-hint').textContent = '想等真人，結算後可按「找真人」重新配對';
        el.querySelector('.match-bar i').style.width = '100%';
        foe.innerHTML = '<span>CPU</span>'; foe.className = 'match-foe cpu';
      }
      el.querySelector('.match-cancel').hidden = mode !== 'seeking';
    }
    // once the fight is on, the matching card gets out of the way
    window.addEventListener('arena-phase', e => { if (e.detail && e.detail.phase !== 'select') hide(); });
    setInterval(() => { if (running && mode && mode !== 'seeking') hide(); }, 300);
    return { show, hide, update, get mode() { return mode; } };
  })();

  /* =====================================================================
     Interface
     ===================================================================== */
  const UI = { applying: false, flashMsg: '', flashTimer: 0 };
  function buildUI() {
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = 'online-battle.css?v=4';
    document.head.appendChild(css);
    const box = document.createElement('section');
    box.className = 'online-box'; box.id = 'onlineBox';
    box.innerHTML = `
      <div class="online-head">
        <div class="online-title"><span class="online-dot" aria-hidden="true"></span><b>連線對戰</b><small id="onlineSub">兩支手機，各自操控一顆陀螺</small></div>
        <button type="button" id="onlineCode" class="online-code" hidden title="複製邀請連結"></button>
      </div>
      <div id="onlineBody" class="online-body"></div>
      <div id="onlineMsg" class="online-msg" role="status" aria-live="polite"></div>`;
    const anchor = q('.relay-mode-control') || q('.btns');
    anchor.insertAdjacentElement('beforebegin', box);
    const ready = document.createElement('button');
    ready.type = 'button'; ready.id = 'onlineReady'; ready.className = 'start online-ready'; ready.hidden = true;
    ready.addEventListener('click', readyToggle);
    q('#start').insertAdjacentElement('afterend', ready);
    const match = document.createElement('button');
    match.type = 'button'; match.id = 'matchBtn'; match.className = 'start match-btn'; match.textContent = '配對對戰';
    match.addEventListener('click', () => { if (running) return; if (matching()) matchCancel(); else if (CPU.active) rematch(); else matchStart(); });
    q('#start').insertAdjacentElement('beforebegin', match);
    const local = document.createElement('button');
    local.type = 'button'; local.id = 'localBtn'; local.className = 'local-btn'; local.textContent = '本機雙人'; local.title = '一支手機，兩邊的陀螺都由你挑';
    local.addEventListener('click', () => q('#start')?.click());
    q('#start').insertAdjacentElement('beforebegin', local);
    box.addEventListener('click', onBoxClick);
    box.addEventListener('submit', e => { e.preventDefault(); joinRoom(q('#onlineJoinCode')?.value); });
    document.querySelectorAll('.side').forEach(side => {
      const veil = document.createElement('div'); veil.className = 'online-veil';
      veil.innerHTML = '<div class="veil-top" aria-hidden="true"><span>?</span></div><b>對手正在挑選陀螺</b><small>開始戰鬥時才會揭曉</small>';
      side.querySelector('h2')?.insertAdjacentElement('afterend', veil);
    });
    document.querySelectorAll('.side h2').forEach((h, i) => {
      const tag = document.createElement('span'); tag.className = 'online-tag'; tag.hidden = true; tag.dataset.side = i ? 'p2' : 'p1';
      h.insertBefore(tag, h.querySelector('.side-toggle'));
    });
  }
  async function share() {
    const url = inviteUrl(), text = `來旋刃競技場跟我對戰！房號 ${Net.code}`;
    if (navigator.share) { try { await navigator.share({ title: '旋刃競技場・連線對戰', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    copyLink();
  }
  async function copyLink() {
    const url = inviteUrl();
    try { await navigator.clipboard.writeText(url); UI.flash('邀請連結已複製，貼給朋友就能加入。'); }
    catch (_) { window.prompt('複製這個連結給朋友：', url); }
  }
  function onBoxClick(e) {
    const b = e.target.closest('[data-act]'); if (!b && e.target.id !== 'onlineCode') return;
    const act = b ? b.dataset.act : 'copy';
    if (act === 'create') hostCreate();
    else if (act === 'showjoin') { UI.joinOpen = !UI.joinOpen; UI.render(); if (UI.joinOpen) setTimeout(() => q('#onlineJoinCode')?.focus(), 30); }
    else if (act === 'share') share();
    else if (act === 'line') window.open('https://line.me/R/msg/text/?' + encodeURIComponent(`來旋刃競技場跟我對戰！房號 ${Net.code}\n${inviteUrl()}`), '_blank', 'noopener');
    else if (act === 'copy') copyLink();
    else if (act === 'leave') { if (!running || confirm('對戰還在進行，確定要離開房間嗎？')) leaveRoom(false); }
    else if (act === 'retry') { Net.error = ''; UI.render(); }
    else if (act === 'match') { if (!running) rematch(); }
    else if (act === 'cpu-end') { CPU.stop(); }
  }
  UI.flash = msg => { UI.flashMsg = msg; clearTimeout(UI.flashTimer); UI.flashTimer = setTimeout(() => { UI.flashMsg = ''; UI.render(); }, 4200); UI.render(); };

  function enterRoomUI() {
    document.body.classList.add('online-on'); UI.joinOpen = false; UI.render();
    // on a phone the friend's own (red) panel sits below the host's: fold the host's panel away
    if (isGuest() && innerWidth <= 600) {
      const blue = document.querySelectorAll('.side')[0];
      if (blue && !blue.classList.contains('is-collapsed')) blue.querySelector('h2')?.click();
    }
  }
  function exitRoomUI() {
    document.body.classList.remove('online-on', 'online-host', 'online-guest', 'online-watch');
    document.querySelectorAll('.side.veiled').forEach(s => s.classList.remove('veiled'));
    B.revealed = null;
    ['p1', 'p2'].forEach(id => { const n = q(id === 'p1' ? '#n1' : '#n2'); if (n && !running) n.textContent = cfg[id].name; });
    ['p1', 'p2'].forEach(id => { const el = q('#' + id); if (el) el.inert = false; });
    const label = q('.relay-mode-control label'); if (label) label.inert = false;
  }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  UI.render = function () {
    const body = q('#onlineBody'); if (!body) return;
    const msgEl = q('#onlineMsg'), codeEl = q('#onlineCode'), sub = q('#onlineSub');
    const on = inRoom();
    document.body.classList.toggle('online-on', on);
    document.body.classList.toggle('online-host', isHost());
    document.body.classList.toggle('online-guest', isGuest());
    document.body.classList.toggle('online-watch', isWatch());
    const autoRoom = on && !!(Net.room && Net.room.auto);
    document.body.classList.toggle('online-auto', autoRoom);
    document.body.classList.toggle('matching', matching());
    codeEl.hidden = !on || autoRoom; codeEl.textContent = on ? `房號 ${Net.code}` : '';
    let msg = '', tone = '';
    if (Net.mode === 'off' && CPU.active) {
      sub.textContent = '電腦對手';
      const state = 'cpu|' + (running ? 1 : 0);
      if (body.dataset.state !== state) {
        body.dataset.state = state;
        body.innerHTML = `
          <div class="online-seats">
            <div class="online-seat blue me"><span>藍方</span><b>你</b></div>
            <div class="online-seat red cpu"><span>紅方</span><b>電腦</b><i class="ok">CPU</i></div>
          </div>
          <div class="online-actions small">
            <button type="button" data-act="match" class="online-primary">找真人對手</button>
            <button type="button" data-act="cpu-end" class="ghost">結束電腦對戰</button>
          </div>`;
      }
      msg = running ? '和電腦對戰中。拖曳競技盤可以微調你的陀螺。' : '電腦已挑好陀螺，開戰時揭曉。挑好你的陀螺後按「開始戰鬥」。';
    } else if (Net.mode === 'off') {
      sub.textContent = '自動配對，或開房間和朋友對戰';
      const want = (body.dataset.state !== 'off' || (UI.joinOpen ? 'j' : 'n') !== body.dataset.join);
      if (want) {
        body.dataset.state = 'off'; body.dataset.join = UI.joinOpen ? 'j' : 'n';
        body.innerHTML = `<div class="online-actions"><button type="button" data-act="create" class="online-primary">建立房間</button><button type="button" data-act="showjoin">${UI.joinOpen ? '收起' : '加入房間'}</button></div>
          <form class="online-join" ${UI.joinOpen ? '' : 'hidden'}><input id="onlineJoinCode" inputmode="latin" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="5" placeholder="輸入 5 碼房號" aria-label="房號"><button type="submit" class="online-primary">加入</button></form>`;
      }
      if (Net.error) { msg = Net.error; tone = 'error'; }
      else if (matching()) msg = '配對中…';
      else msg = '挑好藍方陀螺，按下方「配對對戰」自動找對手；沒有人時由電腦上場。';
    } else if (Net.mode === 'connecting') {
      sub.textContent = '連線中';
      if (body.dataset.state !== 'connecting') { body.dataset.state = 'connecting'; body.innerHTML = '<div class="online-wait"><span class="online-spin"></span>正在連上中繼伺服器…</div>'; }
    } else {
      const room = Net.room || {};
      const seat = room.seat, hostOnline = isHost() || Date.now() - Net.hostSeen < 25000;
      const redName = isGuest() ? '你' : seat ? (seat.online === false ? '對手（離線）' : '對手') : '等待加入…';
      const blueName = isHost() ? '你' : hostOnline ? '房主' : '房主（離線）';
      const redState = seat ? (room.ready ? '已準備' : '挑選中') : '';
      const blueState = room.auto ? (room.hostReady ? '已準備' : '挑選中') : '';
      const state = `room|${blueName}|${redName}|${redState}|${blueState}|${room.watchers || 0}|${Net.mode}|${room.auto ? 1 : 0}`;
      sub.textContent = room.auto ? (isHost() ? '配對成功・你是藍方' : isGuest() ? '配對成功・你是紅方' : '觀戰中') : isHost() ? '你是房主・藍方' : isGuest() ? '你是紅方' : '觀戰中';
      if (body.dataset.state !== state) {
        body.dataset.state = state;
        body.innerHTML = `
          <div class="online-seats">
            <div class="online-seat blue ${isHost() ? 'me' : ''}"><span>藍方</span><b>${esc(room.auto && !isHost() ? (hostOnline ? '對手' : '對手（離線）') : blueName)}</b>${blueState ? `<i class="${room.hostReady ? 'ok' : ''}">${blueState}</i>` : ''}</div>
            <div class="online-seat red ${isGuest() ? 'me' : ''} ${seat ? '' : 'empty'}"><span>紅方</span><b>${esc(redName)}</b>${redState ? `<i class="${room.ready ? 'ok' : ''}">${redState}</i>` : ''}</div>
          </div>
          ${room.watchers ? `<div class="online-watchers">另有 ${room.watchers} 人觀戰</div>` : ''}
          ${room.auto ? `<div class="online-actions small">
            <button type="button" data-act="match">重新配對</button>
            <button type="button" data-act="leave" class="ghost">離開</button>
          </div>` : `<div class="online-actions small">
            <button type="button" data-act="share">邀請朋友</button>
            <button type="button" data-act="line" class="line">LINE</button>
            <button type="button" data-act="copy">複製連結</button>
            <button type="button" data-act="leave" class="ghost">離開</button>
          </div>`}`;
      }
      if (Net.error) { msg = Net.error; tone = 'error'; }
      else if (!Net.linkOk) { msg = '連線中斷，正在重新連線…'; tone = 'warn'; }
      else if (!hostOnline) { msg = '房主暫時沒有回應，等他回到畫面。'; tone = 'warn'; }
      else if (B.desync && B.active) { msg = '兩邊畫面出現落差，勝負以房主為準。'; tone = 'warn'; }
      else if (running) msg = paused ? '對戰暫停中，任一方按「繼續」恢復。' : !isHost() && Net.tick?.idle ? '房主離開了畫面，等他回來就繼續。' : `對戰進行中，兩邊畫面同步${!isHost() && Clock.off != null ? `（網路延遲 ${(Clock.near / 1000).toFixed(2)} 秒，已補償）` : ''}。`;
      else if (room.auto && (isHost() || isGuest())) {
        const other = isHost() ? !!room.ready : !!room.hostReady, mine = myReady();
        const left = room.pickDeadline ? Math.max(0, Math.ceil((room.pickDeadline - (Date.now() + (isHost() ? 0 : (Net.skew || 0)))) / 1000)) : 0;
        if (isHost() && !room.seat) msg = '對手已離開。按「重新配對」找新的對手。';
        else if (mine && other) msg = '雙方都準備好了，馬上開戰！';
        else msg = (mine ? '已準備，等對手…' : '挑好陀螺後按「準備」。') + (left ? `　${left} 秒後自動開戰` : '');
      }
      else if (isHost()) msg = hostCanStart() || '對手已準備，按「開始戰鬥」！';
      else if (isGuest()) msg = Net.ready ? '已準備，等房主開始。想換陀螺先按「取消準備」。' : '挑好你的紅方陀螺和發射點，然後按「準備」。';
      else msg = room.seat ? '紅方已有人，你正在觀戰。' : '紅方空著，馬上幫你入座…';
    }
    if (UI.flashMsg) { msg = UI.flashMsg; tone = 'flash'; }
    msgEl.textContent = msg; msgEl.className = `online-msg ${tone}`; msgEl.hidden = !msg;

    // blind pick: in a room you only see your own top until the battle starts
    for (const id of ['p1', 'p2']) {
      const side = q('#' + id)?.closest('.side'), veil = side?.querySelector('.online-veil');
      if (!side || !veil) continue;
      let hide = false;
      if (!on && CPU.active && id === 'p2' && !running && CPU.hidden) hide = true;
      else if (on && id !== mySide() && !running) {
        const cur = Net.room && Net.room.sides && Net.room.sides[id];
        hide = !(B.revealed && cur && B.revealed[id] === JSON.stringify(cur));
      }
      const empty = !(Net.room && Net.room.sides && Net.room.sides[id]);
      veil.querySelector('b').textContent = !on && CPU.active ? '電腦已挑好陀螺' : empty ? '等待對手加入' : '對手正在挑選陀螺';
      if (side.classList.contains('veiled') !== hide) {
        side.classList.toggle('veiled', hide);
        const n = q(id === 'p1' ? '#n1' : '#n2');
        if (n && !running) n.textContent = hide ? (CPU.active && !on ? '電腦' : '？？？') : cfg[id].name;
      } else if (hide) { const n = q(id === 'p1' ? '#n1' : '#n2'), mask = CPU.active && !on ? '電腦' : '？？？'; if (n && n.textContent !== mask) n.textContent = mask; }
    }
    // who can touch what
    const lockAll = running || isWatch();
    const p1 = q('#p1'), p2 = q('#p2');
    if (p1) p1.inert = (on && (lockAll || !isHost() || (Net.room && Net.room.auto && Net.room.hostReady))) || matching();
    if (p2) p2.inert = (on && (lockAll || !isGuest() || Net.ready)) || (!on && CPU.active);
    const label = q('.relay-mode-control label'); if (label) label.inert = (on && (!isHost() || running)) || matching();
    document.querySelectorAll('.online-tag').forEach(tag => {
      tag.hidden = !on;
      const me = tag.dataset.side === mySide();
      tag.textContent = me ? '你' : (tag.dataset.side === 'p2' && !(Net.room && Net.room.seat)) ? '空位' : isWatch() ? '玩家' : '對手';
      tag.classList.toggle('me', me);
    });
    const ready = q('#onlineReady');
    if (ready) {
      const mine = myReady();
      ready.hidden = !(isGuest() || (isHost() && autoRoom));
      ready.disabled = running;
      ready.textContent = running ? '對戰進行中' : mine ? '取消準備' : '準備';
      ready.classList.toggle('is-ready', mine);
    }
    const start = q('#start');
    if (start && isHost()) start.classList.toggle('online-blocked', !running && !!hostCanStart());
    const reset = q('#reset'); if (reset) reset.classList.toggle('online-hidden', on && (!isHost() || autoRoom));
    const mb = q('#matchBtn');
    if (mb) {
      mb.hidden = on;
      mb.textContent = matching() ? '取消配對' : CPU.active ? '找真人' : '配對對戰';
      mb.classList.toggle('secondary', CPU.active);
      mb.disabled = running;
    }
  };
  setInterval(() => { if (inRoom() || CPU.active || matching()) UI.render(); }, 1000);

  buildUI();
  UI.render();
  // installable app: a network-first service worker (see sw.js)
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
  const auto = new URLSearchParams(location.search).get('room');
  if (auto) setTimeout(() => joinRoom(auto), 60);

  /* test hooks (used by the automated multi-phone tests) */
  window.ArenaOnline = {
    version: VERSION, B, Net, fingerprint, beginBattle, physicsStep, readSide, writeSide, applyLogicalSize,
    hostCreate, joinRoom, leaveRoom, hostStart, hostInput, bond: () => { if (isHost()) hostInput('p1', [0, 0], 1); else if (isGuest()) sendToHost({ t: 'bond' }); }, render: () => UI.render(), Input,
    role: () => Net.mode, mySide, canStart: () => isHost() ? hostCanStart() : '', toggleReady: () => readyToggle(),
    ready: () => myReady(), auto: () => !!(inRoom() && Net.room && Net.room.auto), matchStart, matchCancel, rematch, Match, CPU, MatchScreen,
    pickLeft: () => { const r = Net.room; return r && r.auto && r.pickDeadline ? Math.max(0, Math.ceil((r.pickDeadline - (Date.now() + (isHost() ? 0 : (Net.skew || 0)))) / 1000)) : 0; },
    dump: () => tops.map(t => Object.fromEntries(Object.entries(t).filter(([, v]) => ['number', 'boolean', 'string'].includes(typeof v))))
  };
})();
