/* Parts V13 — a top is no longer one piece: three of its parts can be changed.
     配重環  a ring bolted under the blades: how heavy the top is, where that weight sits, what a blow meets
     棘輪    the ratchet that holds it all together: how high it stands, how hard it is to break apart
     軸尖    the tip it runs on: how it moves, how it grips, how long it spins
   The blades stay what makes the top this top: outline, moves and trait come from them.
   Every part is a real difference in the physics, not a number in a table: a spring tip leaps when it charges, a rubber
   tip bites into the floor, a ring on ball bearings lets blows slide off, an eccentric ratchet hits hard with one side.
   A top on its own parts behaves to the last digit as it did before there were any others.
   Inside the fixed step, deterministic maths (Math.* is looked up on every call), plain events (type `parts`) for
   parts-fx-v13.js. The menus are in parts-ui-v13.js, the models in parts-forge-v13.js. */
(() => {
  const L = v => v < 0 ? -1 : 1, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), teamOf = t => t?.teamIndex ?? (t?.index ? 1 : 0);
  const fx = e => { const q = window.ArenaFXQueue; if (q) { e.type = 'parts'; e.time = time; q.push(e); if (q.length > 160) q.splice(0, q.length - 160); } };

  /* ======================================== the parts ========================================
     a d s w b   what it adds to 攻擊 防禦 耐力 重量 爆裂抗性
     mass        times the weight of the top           inertia  the same for how hard it is to change its spin
     e mu bite   bounciness, grip and sharpness of a contact       hold   more of the spin a contact costs is kept
     hit knock   strength of its own blows, how far others' blows throw it       burst  share of the damage to its ratchet
     hop wall    how high it is thrown up, how well the outer wall holds it       lean   how far a blow tips it
     high        -1 low … 1 tall: the lower one gets under the other
     tip         friction, rolling loss, own drive, steadiness, bite into the rail, bounce off the ridge
     hold brake  pull towards the lowest point of the bowl (px/s²), friction of a broad foot (per s)
     orbit       the speed at which it keeps circling the middle
     seek ridge  drives itself out to the rail (px/s²), how much of the low ridge is left for it to climb
     steer       how it answers a finger               late     how long its last turns take
     trim        its share of all lost spin, found by letting tops with all parts play each other thousands of times */
  const RING = {
    light: { name: '輕量環', text: '起步快、轉彎靈活；被撞時也飛得比較遠。', w: -9, mass: .74, inertia: .92, s: 2, tags: ['起步快', '容易被撞飛'], trim: .906 },
    heavy: { name: '重鋼環', text: '重了一大截，很難被推動，落地也特別沉；起步和轉彎都變慢。', w: 9, mass: 1.38, inertia: 1.06, s: -3, tags: ['推不動', '轉彎慢'], trim: 1.078 },
    fly: { name: '飛輪環', text: '重量集中在最外圈，碰撞時轉速掉得少，也站得更穩；轉彎比較慢。', w: 3, mass: 1.07, inertia: 1.42, d: 3, s: -2, steady: 1.14, tags: ['碰撞少掉轉速', '轉彎慢'], trim: 1.085 },
    saw: { name: '鋸齒環', text: '撞得更狠，還會磨掉對手的轉速；自己的鎖扣也比較容易鬆。', a: 7, b: -4, w: 1, mass: 1.02, bite: .11, hit: 1.20, burst: 1.12, tags: ['撞擊更狠', '容易鬆脫'], trim: .963 },
    bumper: { name: '橡膠護環', text: '把衝擊吸掉，不容易被撞飛或解體；撞人的力道也變小。', a: -5, d: 5, b: 6, w: 2, mass: 1.04, e: -.22, mu: .05, burst: .64, knock: .72, hit: .82, tags: ['吸收衝擊', '撞擊變軟'], trim: 1.035 },
    roller: { name: '滾珠環', text: '外圈會自己空轉，對手的攻擊一碰就滑開，交鋒時很省轉速；反擊比較弱。', a: -4, d: 4, w: 3, mass: 1.05, mu: -.16, bite: -.09, hold: .20, knock: .90, hit: .90, free: 1, tags: ['攻擊滑開', '反擊較弱'], trim: 1.068 },
    wing: { name: '導流翼環', text: '旋轉時把自己壓向地面，很難被掀飛或撞出界；風阻讓轉速掉得快一點。', d: 4, w: -1, mass: .98, hop: .50, wall: 1.40, lean: .88, drag: .00007, tags: ['緊貼地面', '風阻較大'], trim: 1.016 }
  };
  const LOCK = {
    low: { name: '三爪低鎖', text: '貼近地面，能鏟到對手底下把它掀起來；歪掉時容易刮到地。', sides: 3, h: 48, high: -1, scoop: 1, a: 3, b: -4, w: -2, mass: .97, steady: 1.06, tags: ['掀起對手', '容易刮地'], trim: .999 },
    tall: { name: '五爪高鎖', text: '站得高，歪很多也不會刮地，從上面壓制對手；但比較容易被掀起來。', sides: 5, h: 86, high: 1, a: 4, w: 1, mass: 1.02, press: .55, steady: .95, tags: ['從上壓制', '容易被掀'], trim: 1.035 },
    nine: { name: '九環密鎖', text: '鎖得最緊，很難解體，也重一些；沒有突出的爪，撞擊比較圓。', sides: 9, h: 60, a: -2, b: 10, w: 3, mass: 1.06, burst: .58, tags: ['很難解體', '撞擊較圓'], trim: 1.049 },
    offset: { name: '偏心鎖', text: '重心偏在一邊：重的那側打中就是重擊；自己轉起來也會晃。', sides: 1, h: 60, a: 3, d: -3, off: .85, wobble: .035, steady: .94, tags: ['一側重擊', '轉動會晃'], trim: .934 },
    damper: { name: '避震鎖', text: '裡面有避震器，被撞時不容易歪倒；打出去的力道也軟一點。', sides: 6, h: 66, d: 4, b: 3, w: 1, mass: 1.02, lean: .52, burst: .86, hit: .93, knock: .92, tags: ['不容易歪倒', '力道較軟'], trim: 1.055 },
    clutch: { name: '離合鎖', text: '每次交鋒都從對手身上搶走一點轉速；鎖扣比較脆弱。', sides: 4, h: 60, b: -5, w: 1, mass: 1.02, steal: .62, burst: 1.18, tags: ['搶走轉速', '鎖扣脆弱'], trim: 1.17 }
  };
  const TIP = {
    flat: { name: '平底軸', text: '滿場飛奔，常常衝上外圈軌道；轉速消耗得快。', a: 2, s: -2, steer: 1.08, ridge: .6, tip: { mu: .34, rolling: .046, drive: 3.60, stability: .80, rail: 1.28, bounce: .54 }, tags: ['滿場飛奔', '耗轉速'], trim: 1.022 },
    rubber: { name: '橡膠軸', text: '抓地力最強，被撞後很快煞住，手指拖曳也最靈敏；最耗轉速。', a: 1, d: 3, s: -4, steer: 1.32, grip: 2.0, brake: .40, knock: .90, tip: { mu: .48, rolling: .056, drive: 2.40, stability: .88, rail: 1.05, bounce: .46 }, tags: ['抓地煞得住', '最耗轉速'], trim: 1.116 },
    gear: { name: '齒輪軸', text: '用齒咬住外圈軌道，衝刺更久也更快；轉速消耗偏快。', a: 3, s: -2, dash: 1, ridge: .25, seek: 150, tip: { mu: .27, rolling: .041, drive: 1.05, stability: .86, rail: 1.78, bounce: .56 }, tags: ['軌道衝刺', '耗轉速'], trim: 1.05 },
    hexa: { name: '六角軸', text: '站定中央不讓位，被推開也很快站回來；不太追人。', d: 4, w: 1, steer: .92, anchor: .72, hold: 92, brake: .45, tip: { mu: .26, rolling: .026, drive: .30, stability: 1.42, rail: .50, bounce: .60 }, tags: ['守住中央', '不太追人'], trim: 1.518 },
    ball: { name: '圓珠軸', text: '圓滑地繞著圈走，省轉速；比較不會主動追人。', s: 3, steer: .92, orbit: 122, tip: { mu: .085, rolling: .013, drive: .18, stability: 1.18, rail: .34, bounce: .64 }, tags: ['滑順省轉', '不太追人'], trim: 1.282 },
    needle: { name: '針尖軸', text: '只有一個點著地：高速時穩得像陀螺儀，轉速一低就容易倒。', s: 5, d: -2, steer: .78, upright: 1, hold: 62, tip: { mu: .05, rolling: .008, drive: .07, stability: 1.2, rail: .10, bounce: .60 }, tags: ['高速最穩', '低速易倒'], trim: 1.337 },
    bearing: { name: '軸承軸', text: '軸心自己空轉，轉速掉得最慢；使不上力，會被撞著跑。', s: 6, a: -4, steer: .66, knock: 1.32, tip: { mu: .03, rolling: .003, drive: .02, stability: 1.04, rail: .10, bounce: .68 }, tags: ['最省轉速', '會被撞著跑'], trim: 1.193 },
    dish: { name: '寬碟軸', text: '底盤又寬又低，轉速快用完了還能撐著轉；動作比較慢。', d: 3, w: 2, mass: 1.04, steer: .9, late: 1.55, brake: .60, tip: { mu: .17, rolling: .023, drive: .26, stability: 1.30, rail: .36, bounce: .56 }, tags: ['收尾最久', '動作慢'], trim: 1.265 },
    spring: { name: '彈簧軸', text: '衝刺時會跳起來，落地把附近的對手震開；落地會耗一點轉速。', a: 2, spring: 1, hop: 1.25, tip: { mu: .26, rolling: .036, drive: .74, stability: .94, rail: .90, bounce: .72 }, tags: ['跳躍重踏', '落地耗轉'], trim: .957 }
  };
  const SLOT = { ring: { name: '配重環', stock: '不加環', of: RING }, lock: { name: '棘輪', stock: '原廠棘輪', of: LOCK }, tip: { name: '軸尖', stock: '原廠軸尖', of: TIP } }, SLOTS = ['ring', 'lock', 'tip'], NONE = '-.-.-';
  const TUNE = {
    traction: [.55, .45],              // how well a tip lets a top hunt: base, and per unit of its own drive
    leap: { v: 212, bounce: .46, min: 105, R: 104, dv: [12, 60], hop: 78, drain: .22, cost: .30 },      // 彈簧軸: speed upwards of a leap, how lively it lands, what the landing does to others and costs itself
    grip: { from: 95, k: 1.0 },        // 橡膠軸: a struck top digs in: above this speed, per 100 px/s and s
    upright: [.52, 1.10],              // 針尖軸: steadiness at no spin, and what full spin adds
    offset: [-.20, 1],                 // 偏心鎖: what a blow with the light side lacks, what one with the heavy side has more (times off)
    steal: { per: .0042, max: 1.05 },  // 離合鎖: rad/s taken per px/s of closing speed, the most at once
    press: [.0034, .16],               // 五爪高鎖: rad/s pressed out of a lower rival per px/s, share of its speed it loses under the blow
    scoop: [.62, 175],                 // 三爪低鎖: how fast a taller rival is thrown up, per px/s, the most
    dash: { v: 58, reach: 7, again: .45 }       // 齒輪軸: faster on the rail, catches it from further away, sooner again
  };

  /* ---------- which parts: 'ring.lock.tip', '-' = its own ---------- */
  function read(code) { const p = String(code || '').split('.'), k = { ring: RING[p[0]] ? p[0] : '', lock: LOCK[p[1]] ? p[1] : '', tip: TIP[p[2]] ? p[2] : '' }; return k.ring || k.lock || k.tip ? k : null; }
  const code = k => k ? SLOTS.map(s => k[s] && SLOT[s].of[k[s]] ? k[s] : '-').join('.') : NONE, clean = c => code(read(c));
  /* one block of stone, one block of wood: the giant has nothing to unscrew, the wooden top only its nail */
  const may = (c, slot) => !c ? false : c.juggernautEngine || c.relayDoubleSlot ? false : c.shape === 'wooden' ? slot === 'tip' : true, only = (c, k) => { if (!k) return null; const o = {}; let any = false; for (const s of SLOTS) { o[s] = may(c, s) ? k[s] : ''; if (o[s]) any = true; } return any ? o : null; };
  function random(rnd = Math.random, p = .7) { const o = {}; for (const s of SLOTS) { const K = Object.keys(SLOT[s].of); o[s] = rnd() < p ? K[Math.floor(rnd() * K.length)] : ''; } return code(o); }

  /* the top with its parts: a new configuration. ptRaw keeps the numbers of the blades alone, for everything that asks what kind of top this is */
  const STATS = ['a', 'd', 's', 'w', 'b'];
  function fit(c) {
    const k = only(c, read(c?.pt)); if (!k) return c; const P = SLOTS.map(s => SLOT[s].of[k[s]]).filter(Boolean), out = { ...c, pt: code(k), ptRaw: {} };
    for (const q of STATS) { const v = +c[q] || 0; out.ptRaw[q] = v; let n = v; for (const p of P) n += p[q] || 0; out[q] = clamp(n, 15, 108); }
    const K = LOCK[k.lock]; if (K) { const s = String(c.combo || ''), t = `${K.sides}-${K.h}`; out.combo = /\d+\s*-\s*\d+/.test(s) ? s.replace(/\d+\s*-\s*\d+/, t) : `${t} ${s}`; }
    return out;
  }
  const times = (P, f) => P.reduce((v, p) => v * (p[f] ?? 1), 1), sum = (P, f) => P.reduce((v, p) => v + (p[f] || 0), 0);

  /* ======================================== on the top ======================================== */
  const PreviousTop = Top;
  Top = class Top extends PreviousTop {
    constructor(index, data) {
      const c = fit(data); super(index, c); this.ptKit = null;
      this.ptE = this.ptMu = this.ptBite = this.ptHold = this.ptHigh = 0; this.ptHit = this.ptKnock = this.ptBurst = this.ptHop = this.ptWall = this.ptLean = this.ptDrive = this.ptSteer = this.ptLate = this.ptTrim = this.ptI = this.ptRidge = 1; this.ptRail = this.ptN = 0;      // neutral: nothing below changes a digit
      if (c !== data) equip(this, read(c.pt));
    }
    update(dt, opponent) {
      const K = this.ptKit; if (!K || this.out || this.burst) return super.update(dt, opponent);
      const w = Math.abs(this.omega), share = clamp(w / (this.omega0 || 50), 0, 1), lunge = this.ixLunge, h = this.wtH, v = this.wtV, T = K.T;
      if (T?.upright) this.tip.stability = K.st * (TUNE.upright[0] + TUNE.upright[1] * share);
      if (T?.anchor) { const cx = this.x - W / 2, cy = this.y - H / 2; this.ptKnock = K.knock * (cx * cx + cy * cy < innerR * innerR * .22 ? T.anchor : 1); }
      if (T) run(this, T, share, dt); super.update(dt, opponent); if (this.out || this.burst || this.timeFrozenBy) return;
      if (K.drag) { this.omega -= L(this.omega) * Math.min(w, K.drag * w * w * dt); this.spin = this.omega; this.lift = Math.max(0, this.lift - dt * .9); }
      if (T?.grip && this.wtSkid > 0 && this.wtH <= 0 && !(this.ctRide > 0) && !(this.mvPh === 2)) { const G = TUNE.grip, q = mag(this.vx, this.vy); if (q > G.from) { const f = Math.exp(-G.k * T.grip * (q - G.from) / 100 * dt); this.vx *= f; this.vy *= f; if (q > 150 && !(this.ptMark > time)) { this.ptMark = time + .12; fx({ k: 'skid', a: this, x: this.x, y: this.y, power: q }); } } }
      if (T?.spring) spring(this, lunge, h, v);
      if (T?.dash && K.ride > 0 && !(this.ctRide > 0)) { this.xDashCooldown = Math.max(0, this.xDashCooldown - TUNE.dash.again); this.impactBoost = Math.max(this.impactBoost, 34); } if (T?.dash) K.ride = this.ctRide;
    }
  };
  /* what a tip does all the time: a broad foot brakes, a post stays in the middle, a gear looks for the rail */
  function run(t, T, share, dt) {
    if (t.timeFrozenBy || t.wtH > 1 || t.ctRide > 0 || t.mvPh || window.ArenaInteraction.busy(t)) return; const x = t.x - W / 2, y = t.y - H / 2, d = mag(x, y) || 1, free = 1 - Math.min(1, t.ixSteering || 0);
    if (T.brake && !(t.ixLunge > .2)) { const f = Math.exp(-T.brake * dt); t.vx *= f; t.vy *= f; }
    if (T.hold && !(t.ixLunge > .2) && !(t.ixDuel > 0)) { const a = T.hold * free * (.35 + .65 * share) * Math.min(1.4, d / innerR * 1.6) * dt; t.vx -= x / d * a; t.vy -= y / d * a; }
    if (T.orbit && !(t.ixLunge > .2) && !(t.ixDuel > 0)) { const s = L(t.omega), r = innerR * .56, tx = -y / d * s, ty = x / d * s, v = T.orbit * (.45 + .55 * share), gx = tx * v + x / d * (r - d) * 1.5 - t.vx, gy = ty * v + y / d * (r - d) * 1.5 - t.vy, g = mag(gx, gy) || 1, a = Math.min(g * 2.4, 150) * free * dt; t.vx += gx / g * a; t.vy += gy / g * a; }
    if (T.seek && t.xDashCooldown <= 0 && share > .42 && t.ixQuiet > .3) { const s = L(t.omega), a = T.seek * free * dt; t.vx += (x / d - y / d * s * .55) * a; t.vy += (y / d + x / d * s * .55) * a; }
  }
  function equip(t, k) {
    const R = RING[k.ring], K = LOCK[k.lock], T = TIP[k.tip], P = [R, K, T].filter(Boolean), was = t.tip;
    const M = window.ArenaContact.TUNE.weight, m = clamp(clamp(1.5 * Math.exp((t.c.ptRaw.w - M.mid) * M.spread), M.min, M.max) * times(P, 'mass'), .62, 2.7) / t.mass, i = times(P, 'inertia'); t.mass *= m; t.invMass = 1 / t.mass; t.ptI = i; t.inertia *= m * i; t.invInertia = 1 / t.inertia; t.wtAgile = Math.pow(1.5 / t.mass, M.agile);       // the weight itself is `mass`; `w` only says so in the menus
    t.tip = { ...was, ...(T?.tip || {}) }; t.tip.stability *= times(P, 'steady'); t.baseTilt += sum(P, 'wobble');
    t.ptE = sum(P, 'e'); t.ptMu = sum(P, 'mu'); t.ptBite = sum(P, 'bite'); t.ptHold = sum(P, 'hold'); t.ptHigh = sum(P, 'high');
    for (const [f, q] of [['ptHit', 'hit'], ['ptKnock', 'knock'], ['ptBurst', 'burst'], ['ptHop', 'hop'], ['ptWall', 'wall'], ['ptLean', 'lean'], ['ptSteer', 'steer'], ['ptLate', 'late'], ['ptTrim', 'trim']]) t[f] = times(P, q); t.ptN = P.length;
    if (T) { const g = d => TUNE.traction[0] + TUNE.traction[1] * d; t.ptDrive = clamp(g(T.tip.drive) / g(was.drive), .5, 1.6); if (T.dash) t.ptRail = 1; } t.ptRidge = times(P, 'ridge');
    t.ptKit = { ...k, R, K, T, st: t.tip.stability, knock: t.ptKnock, drag: sum(P, 'drag'), off: K?.off || 0, steal: K?.steal || 0, press: K?.press || 0, scoop: K?.scoop || 0, free: !!R?.free, ride: 0 };
  }

  /* 彈簧軸: a charge begins with a leap, and coming down it kicks away whatever stands near */
  function spring(t, lunge, h, v) {
    const Q = TUNE.leap; if (t.ixLunge === 1 && lunge !== 1 && t.wtH <= .5 && !t.mvPh && !(t.dgRim > 0)) { t.wtV = Math.max(t.wtV, Q.v * Math.pow(1.5 / t.mass, .35)); t.wtH = Math.max(t.wtH, .6); fx({ k: 'leap', a: t, x: t.x, y: t.y }); return; }
    if (!(h > 0) || t.wtH > 0 || !(v < -Q.min) || t.bbAge < .5) return; const q = clamp(-v / 210, .4, 1.3); t.wtV = Math.min(120, -v * Q.bounce); const w = Math.abs(t.omega); t.omega = L(t.omega) * (w - Math.min(w * .02, Q.cost * q)); t.spin = t.omega;
    window.ArenaMoves?.kit.shock(t, t.x, t.y, Q.R, Q.dv[0] * q, Q.dv[1] * q, { hop: Q.hop * q, drain: Q.drain, id: 'parts', k: 'stomp', mute: 1 }); fx({ k: 'stomp', a: t, x: t.x, y: t.y, power: q });
  }

  /* 偏心鎖: does the heavy side (at the angle of the body) face the rival? n = direction to it. 1 = fully, -1 = the light one */
  const side = (t, nx, ny) => Math.cos(t.angle) * nx + Math.sin(t.angle) * ny;
  /* asked by interaction-v2: how much harder (or softer) this blow is */
  function blow(t, nx, ny) { const K = t.ptKit; if (!K?.off) return t.ptHit; const c = side(t, nx, ny), q = TUNE.offset; return t.ptHit * (1 + q[0] + K.off * q[1] * Math.max(0, c) * Math.max(0, c)); }

  /* after a contact: what the clutch takes, what the tall one presses out, how hard the heavy side struck */
  const previousCollide = collide;
  collide = function (a, b) {
    if (!a?.ptKit && !b?.ptKit || !a || !b || a.out || b.out || a.burst || b.burst || teamOf(a) === teamOf(b)) return previousCollide(a, b);
    const dx = b.x - a.x, dy = b.y - a.y, d = mag(dx, dy) || 1, nx = dx / d, ny = dy / d, v = -((b.vx - a.vx) * nx + (b.vy - a.vy) * ny), r = previousCollide(a, b);
    if (a.ixContactWith !== b || a.ixContactFrames !== 1 || v < 40 || a.out || b.out || a.burst || b.burst) return r;
    for (const [t, f, s] of [[a, b, 1], [b, a, -1]]) {
      const K = t.ptKit, giant = f.c.juggernautEngine; if (!K) continue;
      if (K.steal) { const w = Math.abs(f.omega), g = Math.min(TUNE.steal.max, v * TUNE.steal.per * K.steal, w * .05); if (g > .05) { f.omega = L(f.omega) * (w - g); f.spin = f.omega; const m = Math.abs(t.omega); if (m < t.omega0) { t.omega = L(t.omega) * Math.min(t.omega0, m + g * .8); t.spin = t.omega; } if (t.ixStats) t.ixStats.stolen += g * .8; t.ixSteal = Math.min(1, (t.ixSteal || 0) + g * .5); fx({ k: 'steal', a: t, b: f, x: a.x + nx * a.r, y: a.y + ny * a.r, power: g }); } }
      if (K.press && t.ptHigh > f.ptHigh && !giant) { const w = Math.abs(f.omega); f.omega = L(f.omega) * (w - Math.min(w * .05, v * TUNE.press[0] * K.press)); f.spin = f.omega; f.wtV = Math.min(f.wtV, 60); f.vx *= 1 - TUNE.press[1]; f.vy *= 1 - TUNE.press[1]; if (v > 100) fx({ k: 'press', a: t, b: f, x: a.x + nx * a.r, y: a.y + ny * a.r, power: v }); }
      if (K.scoop && t.ptHigh < f.ptHigh && v > 70 && !(f.wtH > 3) && !giant) { f.wtV = Math.max(f.wtV, Math.min(TUNE.scoop[1], v * TUNE.scoop[0]) * Math.pow(1.5 / f.mass, .4) * (f.ptHop || 1)); fx({ k: 'scoop', a: t, b: f, x: a.x + nx * a.r, y: a.y + ny * a.r, ux: nx * s, uy: ny * s, power: v }); }
      if (K.off && v > 95 && side(t, nx * s, ny * s) > .72) fx({ k: 'offset', a: t, b: f, x: a.x + nx * a.r, y: a.y + ny * a.r, ux: nx * s, uy: ny * s, power: v });
      if (K.free && v > 70) fx({ k: 'roll', a: t, b: f, x: a.x + nx * a.r, y: a.y + ny * a.r, ux: nx * s, uy: ny * s, power: v });
      if (K.ring === 'bumper' && v > 90) fx({ k: 'bump', a: t, b: f, x: a.x + nx * a.r, y: a.y + ny * a.r, ux: nx * s, uy: ny * s, power: v });
      if (K.ring === 'saw' && v > 90) fx({ k: 'saw', a: t, b: f, x: a.x + nx * a.r, y: a.y + ny * a.r, ux: nx * s, uy: ny * s, power: v });
    }
    return r;
  };

  /* ======================================== who has which parts ======================================== */
  /* Remembered on this device for every top, for blue and for red (two people may share a screen). Online one's own tops are always
     blue's, whatever colour one plays. What the other side has chosen arrives with its top and is never stored here. */
  const KEY = 'spinarena.parts', q = s => document.querySelector(s), RS = () => window.__relayBattleState; let kept = { p1: {}, p2: {} };
  try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); for (const id of ['p1', 'p2']) if (o && o[id] && typeof o[id] === 'object') for (const [k, v] of Object.entries(o[id])) if (metaPresets[k] && read(v)) kept[id][k] = clean(v); } catch (_) { }
  const mine = id => id === 'p2' && window.ArenaOnline?.role?.() === 'guest' ? 'p1' : id, stored = (id, key) => kept[mine(id)][key] || NONE, given = [null, null];
  function remember(id, key, c) { const o = kept[mine(id)]; if (read(c)) o[key] = clean(c); else delete o[key]; try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch (_) { } }
  /* the parts now on the top `key` of a side: the one that starts, or the one that waits */
  const lead = (id, key) => cfg[id]?.preset === key;
  const topOf = (id, key) => lead(id, key) ? cfg[id] : metaPresets[key];
  function now(id, key = cfg[id]?.preset) { if (lead(id, key)) dress(id); const c = topOf(id, key); let v = lead(id, key) && cfg[id].ptOf === key ? cfg[id].pt : !lead(id, key) && given[id === 'p2' ? 1 : 0]?.key === key ? given[id === 'p2' ? 1 : 0].pt : stored(id, key); return code(only(c, read(v))); }
  function change(id, key, c) { c = code(only(topOf(id, key), read(c))); remember(id, key, c); if (lead(id, key)) { cfg[id].pt = c; cfg[id].ptOf = key; } given[id === 'p2' ? 1 : 0] = null; return c; }
  // a top that has just been picked gets the parts it had last time
  function dress(id) { const c = cfg[id]; if (!c || c.ptOf === c.preset) return; if (c.preset === 'custom' && c.ptOf) { c.ptOf = 'custom'; return; } c.pt = code(only(c, read(stored(id, c.preset)))); c.ptOf = c.preset; }      // moving a slider makes a top a custom one: it keeps its parts
  const previousRenderPanel = renderPanel; renderPanel = function (id) { dress(id); previousRenderPanel(id); };
  /* online-battle.js: what goes along with a side, and what came with one */
  const pack = id => { dress(id); const k = RS()?.reserveKeys?.[id === 'p1' ? 0 : 1]; return k ? now(id, k) : NONE; };
  function unpack(id, kit) { const c = cfg[id], team = id === 'p1' ? 0 : 1; if (c.ptOf !== c.preset) { c.pt = NONE; c.ptOf = c.preset; } c.pt = clean(c.pt); const k = RS()?.reserveKeys?.[team]; given[team] = k ? { key: k, pt: clean(kit) } : null; }

  // the second top of a team is made from the plain list: give it its parts before it is needed
  const start = q('#start'), go = start?.onclick;
  if (start && go) start.onclick = function (...a) {
    const late = ['p1', 'p2'].map(id => { dress(id); const k = RS()?.reserveKeys?.[id === 'p1' ? 0 : 1]; return k ? now(id, k) : NONE; }), r = go.apply(this, a), S = RS();
    if (S?.enabled) S.lineups.forEach((list, team) => { if (list[1]) { list[1].pt = late[team]; list[1].ptOf = list[1].preset; } }); given[0] = given[1] = null; return r;
  };

  window.ArenaParts = { RING, LOCK, TIP, SLOT, SLOTS, NONE, TUNE, read, code, clean, may, only, random, fit, blow, now, change, dress, pack, unpack, stored, get kept() { return kept; } };
  document.documentElement.dataset.arenaParts = 'v13';
})();
