/* Online battle — two phones, one arena.
   Rooms travel over public MQTT relays (MQTT 3.1.1 over secure WebSocket), so no server is needed.
   The host is blue (p1), the first friend to join is red (p2), anyone else watches.
   Each player picks their own top. When the host starts, every phone runs the same fight from the
   same seed with the deterministic core in online-det.js; the host's ticks keep the screens in step
   and a state fingerprint every second confirms the phones still agree. */
(() => {
  'use strict';
  // Some effects can briefly compute a negative circle radius, which makes the browser throw mid-frame.
  const P2D = CanvasRenderingContext2D.prototype, arc0 = P2D.arc, ellipse0 = P2D.ellipse;
  P2D.arc = function (x, y, r, ...rest) { return arc0.call(this, x, y, r > 0 ? r : 0, ...rest); };
  if (ellipse0) P2D.ellipse = function (x, y, rx, ry, ...rest) { return ellipse0.call(this, x, y, rx > 0 ? rx : 0, ry > 0 ? ry : 0, ...rest); };

  const Det = window.ArenaDet;
  if (!Det || typeof window.arenaStepBattle !== 'function') return;

  const VERSION = 'ob-20261217c';            // phones on different versions cannot play together
  const HZ = 120, ROOT = 'spinarena/v1/';
  const INPUT_DELAY = 24;                   // steps between a drag being sent and it taking effect on every phone (0.2 s)
  const Steer = window.ArenaSteer = window.ArenaSteer || { v: [[0, 0], [0, 0]] };
  const BROKERS = (() => {
    const q = new URLSearchParams(location.search).get('broker');
    if (q) return q.split(',').filter(Boolean);
    return ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  })();
  const q = s => document.querySelector(s);
  const RS = () => window.__relayBattleState;
  const TS = () => window.__relayTeamSynergy;
  const nowMs = () => performance.now();

  /* =====================================================================
     Battle core: deterministic steps, pacing, fingerprints
     ===================================================================== */
  const B = {
    active: false, id: null, L: 0, step: 0, ended: false, score0: [0, 0], result: null,
    mine: new Map(), theirs: new Map(), desync: false, pace: null,
    inputs: new Map(), inputLog: [], inputIds: new Set(), inSeq: 0, logReady: true
  };
  function addInput(ev) {
    if (!ev || B.inputIds.has(ev.id)) return;
    const s = Math.round(+ev.s), side = ev.side === 'p2' ? 'p2' : 'p1', v = Array.isArray(ev.v) ? ev.v : [0, 0];
    const clean = { s, side, id: +ev.id || 0, v: [clamp(Math.round(+v[0] || 0), -100, 100), clamp(Math.round(+v[1] || 0), -100, 100)] };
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
    'lift', 'impactBoost', 'xDashCooldown', 'rimCooldown', 'zone', 'out', 'burst', 'precession', 'nutationPhase', 'r', 'mass'];

  function physicsStep() {
    const was = running;
    const due = B.inputs.get(B.step + 1);
    if (due) { for (const ev of due) Steer.v[ev.side === 'p2' ? 1 : 0] = ev.v; B.inputs.delete(B.step + 1); }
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
    if (a !== b && !B.desync) { B.desync = true; console.warn('[online] state differs from host at step', step); UI.render(); }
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
  function applyLogicalSize() {
    if (!B.L) return;
    const css = cv.getBoundingClientRect().width || B.L;
    W = H = B.L; outerR = Math.min(W, H) * .445; innerR = outerR * .72;
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(css * dpr); cv.height = Math.round(css * dpr);
    const s = css / B.L;
    ctx.setTransform(dpr * s, 0, 0, dpr * s, 0, 0);
  }
  addEventListener('resize', () => { if (B.L) applyLogicalSize(); });
  function releaseLogicalSize() { B.L = 0; resize(); }

  const prevLoop = loop;
  loop = function (ts) {
    if (!B.active) return prevLoop(ts);
    const frame = Math.min((ts - last) / 1000 || 0, .05); last = ts;
    if (running && !paused) {
      accumulator += frame;
      let want = Math.min(Math.floor(accumulator / PHYS_DT), 7);
      accumulator -= want * PHYS_DT;
      if (want === 7) accumulator = 0;
      const pace = B.pace ? B.pace() : null;
      const target = pace ? pace.target : null;
      if (target != null) {
        const lag = target - B.step;
        if (lag > 360) want = Math.min(lag, 900);            // far behind (joined late, tab was hidden): fast-forward
        else if (lag > 6) want += Math.min(lag - 6, 5);       // a little behind: catch up gently
        else if (lag < -10) want = 0;                         // ahead of the host: wait
        else if (lag < -3) want = Math.min(want, 1);
      }
      if (pace && pace.cap != null) want = Math.max(0, Math.min(want, pace.cap - B.step));
      for (let n = 0; n < want && running; n++) physicsStep();
      bars();
    } else { effects(frame); accumulator = 0; }
    requestAnimationFrame(loop);
    try { drawScene(); } catch (error) { if (!loop.drawError) { loop.drawError = true; console.error(error); } }
  };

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
    const team = id === 'p1' ? 0 : 1, b = TS()?.builders?.[team];
    return {
      cfg: clone(cfg[id]), launch: launchSelections[id] || 'standard',
      reserve: RS()?.reserveKeys?.[team] || '',
      builder: b ? { core: b.core || '', partner: b.partner || '', order: b.order === 'partner' ? 'partner' : 'core' } : null
    };
  }
  function writeSide(id, d, render) {
    if (!d) return;
    const team = id === 'p1' ? 0 : 1;
    cfg[id] = sanitizeCfg(d.cfg);
    launchSelections[id] = validLaunch(d.launch);
    cfg[id].launchPoint = launchSelections[id];
    const rs = RS();
    if (rs && validPreset(d.reserve)) rs.reserveKeys[team] = d.reserve;
    const b = TS()?.builders?.[team];
    if (b && d.builder) {
      b.core = validPreset(d.builder.core); b.partner = validPreset(d.builder.partner);
      b.order = d.builder.order === 'partner' ? 'partner' : 'core';
    }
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
    B.mine.clear(); B.theirs.clear(); B.desync = false;
    B.inputs.clear(); B.inputLog = []; B.inputIds.clear(); B.inSeq = 0;
    Steer.v[0] = [0, 0]; Steer.v[1] = [0, 0]; Input.release();
    B.logReady = !inRoom() || isHost();
    if (!B.logReady) { sendToHost({ t: 'log?', b: B.id }); (Net.pendingIn[B.id] || []).forEach(addInput); }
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
    lastHash: null, error: '', closed: false, version: VERSION, pendingIn: {}
  };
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
  async function hostCreate() {
    Net.mode = 'connecting'; Net.error = ''; UI.render();
    Net.code = roomCode();
    try {
      const mq = await new MultiMQ(BROKERS, newMQ).start();
      Net.mq = mq; Net.mode = 'host'; Net.closed = false;
      wireHost();
      Net.room = freshRoom();
      setUrlRoom(Net.code);
      publishRoom(true);
      enterRoomUI();
    } catch (e) {
      Net.mode = 'off'; Net.error = '連不上中繼伺服器，請確認網路後再試一次。'; UI.render();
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
    clearInterval(Net.tickTimer); Net.tickTimer = setInterval(sendTick, 100);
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
  function sendTick() {
    if (!isHost() || !B.active || !Net.room.battle || Net.room.battle.id !== B.id) return;
    if (!running && B.ended) return;
    const msg = { t: 'tick', b: B.id, s: B.step, p: paused ? 1 : 0 };
    if (Net.lastHash) { msg.hs = Net.lastHash[0]; msg.hh = Net.lastHash[1]; }
    Net.mq.publish(T('live'), JSON.stringify(msg));
  }
  function onHostMessage(topic, payload) {
    if (topic !== T('c')) return;
    const m = parse(payload); if (!m || typeof m.from !== 'string' || m.from === Net.id) return;
    const room = Net.room, seat = room.seat, from = m.from;
    if (m.t === 'probe') { if (Date.now() - Net.lastRoomAt > 700) publishRoom(true); return; }
    if (m.t === 'hello') {
      if (m.v !== VERSION) { publishRoom(true); return; }
      const seatFree = !seat || seat.cid === from || (!seat.online && Date.now() - (Net.seatSeen || 0) > 30000);
      if (seatFree) {
        if (!seat || seat.cid !== from) { room.seat = { cid: from, online: true }; room.ready = false; room.sides.p2 = null; }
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
        const data = { cfg: sanitizeCfg(m.data.cfg), launch: validLaunch(m.data.launch), reserve: validPreset(m.data.reserve), builder: m.data.builder || null };
        room.sides.p2 = data; room.ready = !!m.ready;
        if (!running) writeSide('p2', data, true);
        publishRoom();
      } else if (m.t === 'ready') { room.ready = !!m.v && !!room.sides.p2; publishRoom(); }
      else if (m.t === 'pause') { if (running && !!m.v !== paused) hostSetPause(!!m.v); }
      else if (m.t === 'steer' && Array.isArray(m.v)) hostInput('p2', m.v);
      else if (m.t === 'leave') { room.seat = null; room.ready = false; room.sides.p2 = null; publishRoom(true); }
      return;
    }
    if (m.t === 'ping') Net.watchers.set(from, Date.now());
    else if (m.t === 'leave') { Net.watchers.delete(from); publishRoom(); }
  }
  function hostCanStart() {
    const r = Net.room;
    if (!r.seat) return '還沒有對手加入，先把房號傳給朋友。';
    if (!r.seat.online) return '對手目前離線，等他回來再開始。';
    if (!r.sides.p2) return '對手還在載入，請稍等一下。';
    if (!r.ready) return '對手還在挑選，等他按「準備」。';
    return '';
  }
  function hostStart() {
    if (running) return;
    const why = hostCanStart();
    if (why) { UI.flash(why); return; }
    const room = Net.room;
    room.sides.p1 = readSide('p1');
    const css = cv.getBoundingClientRect().width;
    const p = {
      id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      seed: (Math.random() * 4294967296) >>> 0,
      L: Math.max(280, Math.min(760, Math.round(B.L || css || 600))),
      mode: currentMode(), sides: { p1: clone(room.sides.p1), p2: clone(room.sides.p2) },
      score0: [score[0], score[1]], startedAt: Date.now(), ended: false, result: null
    };
    Net.lastHash = null;
    if (!beginBattle(p)) {                       // e.g. an invalid relay lineup: the game already explained why
      B.active = true; UI.render(); return;
    }
    room.battle = p; room.paused = false;
    publishRoom(true);
    sendTick();
  }
  function hostInput(side, v) {
    if (!B.active || !running || paused || B.ended) return;
    const ev = { s: B.step + INPUT_DELAY, side, v, id: ++B.inSeq };
    B.inputLog.push(ev); addInput(ev);
    Net.mq.publish(T('live'), JSON.stringify({ t: 'in', b: B.id, e: ev, h: B.step }));
  }
  function hostSetPause(v) {
    paused = v; accumulator = 0;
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
  async function joinRoom(code) {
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
    clearInterval(Net.presTimer); Net.presTimer = setInterval(guestPresence, 6000);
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
          Net.linkOk = true; sendHello(); UI.render();
          return;
        } catch (_) { }
      }
      scheduleFailover();
    }, 8000);
  }
  function onGuestMessage(topic, payload) {
    if (topic === T('live')) {
      const m = parse(payload); if (!m) return;
      Net.hostSeen = Date.now();
      if (m.t === 'in' && m.e) {
        if (B.active && m.b === B.id) addInput(m.e); else (Net.pendingIn[m.b] = Net.pendingIn[m.b] || []).push(m.e);
        if (B.active && m.b === B.id && Net.tick && Net.tick.b === m.b && +m.h > Net.tick.s) { Net.tick.s = +m.h; Net.tick.rx = nowMs(); }
        return;
      }
      if (m.t === 'log') {
        if (B.active && m.b === B.id && !B.logReady) { (Array.isArray(m.list) ? m.list : []).forEach(addInput); B.logReady = true; }
        return;
      }
      if (m.t !== 'tick') return;
      Net.tick = { b: m.b, s: +m.s || 0, p: !!m.p, rx: nowMs() };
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
          if (room.sides.p2 && !Net.lastSideJson) writeSide('p2', room.sides.p2, true);
          sendSide(true);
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
  B.pace = () => {
    if (isHost() || !inRoom()) return null;
    const rb = Net.room && Net.room.battle;
    if (rb && rb.id === B.id && rb.ended && rb.result) {
      if (running && B.step >= rb.result.endStep) { finishFromHost(rb.result); return null; }
      return B.logReady ? { target: rb.result.endStep, cap: rb.result.endStep } : { target: 0, cap: 0 };
    }
    if (!B.logReady) return { target: 0, cap: B.step };          // wait for the drag log of this battle
    const tk = Net.tick;
    if (!tk || tk.b !== B.id) return { target: null, cap: B.step + INPUT_DELAY };
    const age = (nowMs() - tk.rx) / 1000;
    const cap = tk.s + INPUT_DELAY;
    if (age > 6) return { target: null, cap: null };            // the host went quiet: keep playing on our own
    return { target: Math.min(cap, tk.s + (tk.p ? 0 : Math.round(age * HZ))), cap };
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
    if (btn.id === 'start') { if (isHost()) hostStart(); else if (isGuest()) guestToggleReady(); }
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
    publishRoom(true);
  };

  function leaveRoom(silent) {
    if (isGuest() || isWatch()) sendToHost({ t: 'leave' });
    if (isHost() && Net.mq) { Net.mq.publish(T('room'), '', true); }
    const mq = Net.mq;
    setTimeout(() => mq && mq.close(), 150);
    clearInterval(Net.tickTimer); clearInterval(Net.presTimer); clearTimeout(Net.foTimer); clearTimeout(Net.roomTimer);
    Object.assign(Net, { mode: 'off', code: '', mq: null, room: null, tick: null, ready: false, lastSideJson: '' });
    shown.p1 = shown.p2 = '';
    if (running || tops.length) resetHandler?.call(q('#reset'));
    B.active = false; B.id = null;
    releaseLogicalSize();
    setUrlRoom('');
    exitRoomUI();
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
      return [(cx - r.left) * W / (r.width || 1), (cy - r.top) * H / (r.height || 1)];
    }
    function grabTeam(e) {
      if (inRoom()) {
        if (!isHost() && !isGuest()) return -1;
        const team = isHost() ? 0 : 1;
        for (const p of pointers.values()) if (p.team === team) return -1;
        return team;
      }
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
      if (!inRoom()) { Steer.v[0] = [0, 0]; Steer.v[1] = [0, 0]; }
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
        const k = W / (cv.getBoundingClientRect().width || W), R = RADIUS * k, col = p.team ? '255,96,132' : '80,210,255';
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
  };

  /* =====================================================================
     Interface
     ===================================================================== */
  const UI = { applying: false, flashMsg: '', flashTimer: 0 };
  function buildUI() {
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = 'online-battle.css?v=2';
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
    ready.addEventListener('click', guestToggleReady);
    q('#start').insertAdjacentElement('afterend', ready);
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
    codeEl.hidden = !on; codeEl.textContent = on ? `房號 ${Net.code}` : '';
    let msg = '', tone = '';
    if (Net.mode === 'off') {
      sub.textContent = '兩支手機，各自操控一顆陀螺';
      const want = (body.dataset.state !== 'off' || (UI.joinOpen ? 'j' : 'n') !== body.dataset.join);
      if (want) {
        body.dataset.state = 'off'; body.dataset.join = UI.joinOpen ? 'j' : 'n';
        body.innerHTML = `<div class="online-actions"><button type="button" data-act="create" class="online-primary">建立房間</button><button type="button" data-act="showjoin">${UI.joinOpen ? '收起' : '加入房間'}</button></div>
          <form class="online-join" ${UI.joinOpen ? '' : 'hidden'}><input id="onlineJoinCode" inputmode="latin" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="5" placeholder="輸入 5 碼房號" aria-label="房號"><button type="submit" class="online-primary">加入</button></form>`;
      }
      if (Net.error) { msg = Net.error; tone = 'error'; }
    } else if (Net.mode === 'connecting') {
      sub.textContent = '連線中';
      if (body.dataset.state !== 'connecting') { body.dataset.state = 'connecting'; body.innerHTML = '<div class="online-wait"><span class="online-spin"></span>正在連上中繼伺服器…</div>'; }
    } else {
      const room = Net.room || {};
      const seat = room.seat, hostOnline = isHost() || Date.now() - Net.hostSeen < 25000;
      const redName = isGuest() ? '你' : seat ? (seat.online === false ? '對手（離線）' : '對手') : '等待加入…';
      const blueName = isHost() ? '你' : hostOnline ? '房主' : '房主（離線）';
      const redState = seat ? (room.ready ? '已準備' : '挑選中') : '';
      const state = `room|${blueName}|${redName}|${redState}|${room.watchers || 0}|${Net.mode}`;
      sub.textContent = isHost() ? '你是房主・藍方' : isGuest() ? '你是紅方' : '觀戰中';
      if (body.dataset.state !== state) {
        body.dataset.state = state;
        body.innerHTML = `
          <div class="online-seats">
            <div class="online-seat blue ${isHost() ? 'me' : ''}"><span>藍方</span><b>${esc(blueName)}</b></div>
            <div class="online-seat red ${isGuest() ? 'me' : ''} ${seat ? '' : 'empty'}"><span>紅方</span><b>${esc(redName)}</b>${redState ? `<i class="${room.ready ? 'ok' : ''}">${redState}</i>` : ''}</div>
          </div>
          ${room.watchers ? `<div class="online-watchers">另有 ${room.watchers} 人觀戰</div>` : ''}
          <div class="online-actions small">
            <button type="button" data-act="share">邀請朋友</button>
            <button type="button" data-act="line" class="line">LINE</button>
            <button type="button" data-act="copy">複製連結</button>
            <button type="button" data-act="leave" class="ghost">離開</button>
          </div>`;
      }
      if (Net.error) { msg = Net.error; tone = 'error'; }
      else if (!Net.linkOk) { msg = '連線中斷，正在重新連線…'; tone = 'warn'; }
      else if (!hostOnline) { msg = '房主暫時沒有回應，等他回到畫面。'; tone = 'warn'; }
      else if (B.desync && B.active) { msg = '兩邊畫面出現落差，勝負以房主為準。'; tone = 'warn'; }
      else if (running) msg = paused ? '對戰暫停中，任一方按「繼續」恢復。' : '對戰進行中，兩邊畫面同步。';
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
      if (on && id !== mySide() && !running) {
        const cur = Net.room && Net.room.sides && Net.room.sides[id];
        hide = !(B.revealed && cur && B.revealed[id] === JSON.stringify(cur));
      }
      const empty = !(Net.room && Net.room.sides && Net.room.sides[id]);
      veil.querySelector('b').textContent = empty ? '等待對手加入' : '對手正在挑選陀螺';
      if (side.classList.contains('veiled') !== hide) {
        side.classList.toggle('veiled', hide);
        const n = q(id === 'p1' ? '#n1' : '#n2');
        if (n && !running) n.textContent = hide ? '？？？' : cfg[id].name;
      } else if (hide) { const n = q(id === 'p1' ? '#n1' : '#n2'); if (n && n.textContent !== '？？？') n.textContent = '？？？'; }
    }
    // who can touch what
    const lockAll = running || isWatch();
    const p1 = q('#p1'), p2 = q('#p2');
    if (p1) p1.inert = on && (lockAll || !isHost());
    if (p2) p2.inert = on && (lockAll || !isGuest() || Net.ready);
    const label = q('.relay-mode-control label'); if (label) label.inert = on && (!isHost() || running);
    document.querySelectorAll('.online-tag').forEach(tag => {
      tag.hidden = !on;
      const me = tag.dataset.side === mySide();
      tag.textContent = me ? '你' : (tag.dataset.side === 'p2' && !(Net.room && Net.room.seat)) ? '空位' : isWatch() ? '玩家' : '對手';
      tag.classList.toggle('me', me);
    });
    const ready = q('#onlineReady');
    if (ready) {
      ready.hidden = !isGuest();
      ready.disabled = running;
      ready.textContent = running ? '對戰進行中' : Net.ready ? '取消準備' : '準備';
      ready.classList.toggle('is-ready', Net.ready);
    }
    const start = q('#start');
    if (start && isHost()) start.classList.toggle('online-blocked', !running && !!hostCanStart());
    const reset = q('#reset'); if (reset) reset.classList.toggle('online-hidden', on && !isHost());
  };
  setInterval(() => { if (inRoom()) UI.render(); }, 1000);

  buildUI();
  UI.render();
  // installable app: a network-first service worker (see sw.js)
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
  const auto = new URLSearchParams(location.search).get('room');
  if (auto) setTimeout(() => joinRoom(auto), 60);

  /* test hooks (used by the automated multi-phone tests) */
  window.ArenaOnline = {
    version: VERSION, B, Net, fingerprint, beginBattle, physicsStep, readSide, writeSide, applyLogicalSize,
    hostCreate, joinRoom, leaveRoom, hostStart, render: () => UI.render(), Input,
    dump: () => tops.map(t => Object.fromEntries(Object.entries(t).filter(([, v]) => ['number', 'boolean', 'string'].includes(typeof v))))
  };
})();
