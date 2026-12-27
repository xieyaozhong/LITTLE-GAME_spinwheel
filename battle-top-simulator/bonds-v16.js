/* Bonds V16 — eight more joint moves, all of them games one can play with a rival:
     騎乘 rodeo     the partner rides on the rival's head, steers it into the wall twice and then into the top that waits for it
     跳繩 rope      the pair turns a rope under the rival, faster and faster, until it trips
     翹板 seesaw    a plank under the rival; the partner drops on the other end, and the top meets the rival as it comes down
     溜溜球 yoyo    the partner flies out on a string and comes back, twice; the third time it hooks the rival from behind
     彈珠台 pinball three bumpers and two flippers, and the rival is the ball
     牛頓擺 cradle  the partner in the middle passes every blow on: one comes in on this side, the other goes out on that one
     鏈球 flail     the partner on a long chain, swung round and round
     冰壺 curling   the partner sweeps the ice in front, the top slides after it like a stone and pushes the rival along
   and twenty-four pairs that know them. Same rules as in bonds-v14.js: physics inside the fixed step, on the shared random stream, the
   partner is a guest that nobody can hurt. Whatever carries the rival about keeps it inside the wall (mvSafe). */
(() => {
  const BD = window.ArenaBonds, MV = window.ArenaMoves; if (!BD?.kit || !MV?.kit) return;
  const { TAU, L, lerp, smooth, turn, to, ahead, open, go, brake, carry, take, fx } = MV.kit, { at, inside, bearing, part, might, strike, trail, mid, kickup } = BD.kit;
  const near = (f, m) => mag(f.x - W / 2, f.y - H / 2) > m;
  // the rival is not its own master: it neither steers nor strikes, and it does not drop out either
  const lead = (f, sec = .12) => { f.mvStun = Math.max(f.mvStun, sec); f.mvSafe = Math.max(f.mvSafe || 0, .25); f.ixQuiet = 0; f.ixDuel = 0; f.ixLunge = 0; };
  // move o so that it is at p, and goes on at (vx, vy)
  const put = (o, p, vx, vy, k = 22) => { o.vx = vx + (p.x - o.x) * k; o.vy = vy + (p.y - o.y) * k; };
  const can = f => open(f) && !f.timeFrozenBy;

  const K = {
    rodeo: {
      name: '騎乘', text: '夥伴騎到對手頭上抓住它亂跑，先撞兩次牆，再直直撞上等在前面的主力。', max: 4, pw: .43, stick: 'f',
      from: R => ({ x: R.f.x, y: R.f.y }),
      start(R) { const { f } = R; R.s = Math.random() < .5 ? -1 : 1; R.a = K.rodeo.way(R); f.tiltVel += .4; f.mvTossed = 0; },
      way: R => Math.atan2(H / 2 - R.f.y, W / 2 - R.f.x) + R.s * (near(R.f, outerR * .55) ? .95 : 2.2),      // across the bowl, not through its middle
      seat: R => R.n < 3 ? R.f : null, buck: R => 9 * Math.abs(Math.sin(R.T * 13)),
      step(R, dt, T) {
        const { t, g, f } = R; if (!can(f)) return true; lead(f); R.z += dt; take(f, 1.0 * might(R) * dt);
        if (R.n < 2) {
          const v = 262, c = Math.cos(R.a), s = Math.sin(R.a), q = 1 - Math.exp(-8 * dt), wob = Math.sin(R.T * 9) * 46; f.vx += (c * v - s * wob - f.vx) * q; f.vy += (s * v + c * wob - f.vy) * q; f.impactBoost = Math.max(f.impactBoost, 60);
          const [ux, uy, d] = to(t, W / 2, H / 2); go(t, ux, uy, Math.min(130, d * 2), 5, dt); const dx = f.x - W / 2, dy = f.y - H / 2, e = mag(dx, dy) || 1, nx = dx / e, ny = dy / e;
          if (R.z > .22 && e > outerR - f.r - 12 && f.vx * nx + f.vy * ny > 20 || R.z > 1.25) {
            R.n++; R.z = 0; if (e > outerR - f.r - 26) { fx({ type: 'wall', a: f, x: W / 2 + nx * outerR, y: H / 2 + ny * outerR, ux: nx, uy: ny, power: 250, spin: L(f.omega) }); strike(R, { x: f.x, y: f.y, r: 0, mass: g.mass }, -nx, -ny, 62, { drain: 1, hop: 90, x: f.x + nx * f.r, y: f.y + ny * f.r }); f.tiltVel += .5; } part(R, R.n); R.s = -R.s; R.a = K.rodeo.way(R);
          } return false;
        }
        if (R.n === 2) {                                                       // now straight at the other one, which has been waiting for it
          const [ux, uy] = to(f, t.x + t.vx * .1, t.y + t.vy * .1), q = 1 - Math.exp(-9 * dt); f.vx += (ux * 300 - f.vx) * q; f.vy += (uy * 300 - f.vy) * q; const [ax, ay] = ahead(t, f, 300); go(t, ax, ay, R.z < .28 ? 60 : 300, 12, dt); return R.z > 1.5;
        }
        return R.z > .12;
      },
      hit(R, nx, ny) { if (R.n !== 2) return; R.n = 3; R.z = 0; strike(R, R.t, nx, ny, 104, { drain: 1.5, hop: 130 }); trail(R, R.f.x, R.f.y); R.g.wtV = 430; R.g.vx = -ny * 120; R.g.vy = nx * 120; },
      apart: () => true
    },

    rope: {
      name: '跳繩', text: '兩顆在兩側甩起繩子，對手得跟著一直跳，越甩越快，最後被絆倒掃飛。', max: 3.2, pw: .80, turns: [.42, .92, 1.36, 1.74, 2.08],
      from: R => at(R.f, bearing(R.t, R.f), 104),
      start(R) { R.x = lerp(R.f.x, W / 2, .3); R.y = lerp(R.f.y, H / 2, .3); R.a = bearing({ x: R.x, y: R.y }, R.t); R.s = Math.random() < .5 ? -1 : 1; },
      step(R, dt, T) {
        const { t, g, f } = R, Q = { x: R.x, y: R.y }, B = K.rope.turns; if (!can(f)) return true;
        for (const [o, q] of [[t, 0], [g, Math.PI]]) { const p = inside(at(Q, R.a + q, 98), o.r + 5); carry(o, p.x, p.y, 9, 330, dt); }
        const [ux, uy, d] = to(f, R.x, R.y), k = 1 - Math.exp(-7 * dt), v = Math.min(210, d * 6); lead(f); f.vx += (ux * v - f.vx) * k; f.vy += (uy * v - f.vy) * k;
        // where the rope is: 0 … 1 = one turn, 1 = it goes by under the rival
        const n = R.n, t0 = n ? B[n - 1] : 0; R.w = n < B.length ? clamp((T - t0) / (B[n] - t0), 0, 1) : 1; if (n >= B.length) return T > B[B.length - 1] + .14;
        if (T < B[n]) return false; R.n++; const c = -Math.sin(R.a) * R.s, s = Math.cos(R.a) * R.s;
        if (R.n < B.length) { if (f.wtH < 12) { f.wtV = Math.max(f.wtV, 150 + 14 * n) * Math.pow(1.5 / f.mass, .2); f.wtH = Math.max(f.wtH, .7); } take(f, .75 * might(R)); f.tiltVel += .14 + .05 * n; part(R, R.n, { x: f.x, y: f.y }); return false; }
        strike(R, { x: f.x - c * f.r, y: f.y - s * f.r, r: 0, mass: (t.mass + g.mass) / 2 }, c, s, 108, { drain: 1.5, hop: 190 }); f.tiltVel += .5; part(R, 9, { x: f.x, y: f.y }); trail(R, f.x, f.y); return false;
      }
    },

    seesaw: {
      name: '翹板', text: '夥伴從天上跳到翹板的另一頭，把對手整顆彈上天，主力再等它掉下來時撞飛。', max: 3, pw: .74, arm: 62,
      from: R => { const a = bearing(R.t, R.f) + Math.PI / 2, d = K.seesaw.arm * 2, p = at(R.f, a, d); return near(p, outerR - 40) ? at(R.f, a + Math.PI, d) : p; },
      start(R) { const { g, f } = R; R.a = bearing(g, f); R.x = lerp(f.x, W / 2, .12); R.y = lerp(f.y, H / 2, .12); const c = inside({ x: R.x - Math.cos(R.a) * K.seesaw.arm, y: R.y - Math.sin(R.a) * K.seesaw.arm }, K.seesaw.arm + 26); R.x = c.x; R.y = c.y; g.wtH = Math.max(g.wtH, .7); g.wtV = 600; },
      apart: () => true,
      step(R, dt, T) {                                                         // R.x, R.y = the middle of the plank; the rival stands on the end at +a
        const { t, g, f } = R, m = K.seesaw.arm; if (!can(f)) return true;
        if (!R.n) {
          const e = at(R, R.a, m), o = at(R, R.a + Math.PI, m), left = .93 - T, [ux, uy, d] = to(g, o.x, o.y); go(g, ux, uy, Math.min(420, d / Math.max(.05, left)), 14, dt); lead(f); carry(f, e.x, e.y, 9, 230, dt); const p = inside(at(e, R.a + 1.9 * L(Math.sin(bearing(e, t) - R.a) || 1), 96), t.r + 6); carry(t, p.x, p.y, 5, 230, dt);
          if (T < .2 || g.wtH > 1) return T > 1.4; R.n = 1; R.z = T; const lift = clamp(Math.pow(g.mass / f.mass, .3), .6, 1.15) * (R.old ? .92 : 1); strike(R, { x: e.x, y: e.y, r: 0, mass: g.mass }, Math.cos(R.a), Math.sin(R.a), 26, { drain: 1.1, x: e.x, y: e.y }); f.wtH = Math.max(f.wtH, 1); f.wtV = Math.max(f.wtV, 545 * lift); f.tiltVel += .3; part(R, 1, { x: e.x, y: e.y }); return false;
        }
        if (R.n === 1) {
          brake(g, 6, dt); f.mvStun = Math.max(f.mvStun, .1); f.mvSafe = Math.max(f.mvSafe || 0, .25); brake(f, 1.6, dt); const fall = Math.max(.04, (f.wtV + Math.sqrt(Math.max(0, f.wtV * f.wtV + 2 * 1300 * Math.max(0, f.wtH - 16)))) / 1300), w = bearing(t, f), p = at({ x: f.x + f.vx * fall * .6, y: f.y + f.vy * fall * .6 }, w + Math.PI, t.r + f.r + (fall > .22 ? 34 : -6)), [ux, uy, d] = to(t, p.x, p.y); go(t, ux, uy, Math.min(fall > .22 ? 240 : 430, d / Math.max(.05, fall > .22 ? fall - .18 : fall)), 15, dt);
          if (f.wtV > -40 || f.wtH > 20) return T - R.z > 1.5; const [hx, hy, e] = to(t, f.x, f.y); R.n = 2; R.z = T; if (e < t.r + f.r + 26) { f.wtH = Math.min(f.wtH, 14); f.wtV = 0; strike(R, t, hx, hy, 102, { drain: 1.3, hop: 120 }); part(R, 2, { x: (t.x + f.x) / 2, y: (t.y + f.y) / 2 }); } else { strike(R, { x: f.x, y: f.y, r: 0, mass: 1.5 }, hx, hy, 42, { drain: .9 }); part(R, 3, { x: f.x, y: f.y }); } trail(R, f.x, f.y); return false;
        } return T - R.z > .16;
      }
    },

    yoyo: {
      name: '溜溜球', text: '把夥伴當溜溜球甩出去再拉回來，連打兩下，第三下從背後把對手勾回來迎面撞上。', max: 3.6, pw: .54, reach: 236,
      from: R => at(R.t, bearing(R.t, R.f), R.t.r + R.g.r + 6),
      start(R) { R.a = bearing(R.t, R.f); R.s = Math.random() < .5 ? -1 : 1; R.w = .16; part(R, 10); },                       // w: a moment in the hand
      apart: R => R.n === 2 && R.x < 2 || R.w > 0,
      step(R, dt, T) {                                                         // n: which throw, x: 0 out, 1 back, 2 it has hooked the rival
        const { t, g, f } = R, hand = t.r + g.r + 6; if (!can(f)) return true; R.z += dt; if (R.x < 2) brake(t, 4, dt); const aimed = bearing(t, f); R.a += turn(aimed - R.a) * Math.min(1, 9 * dt);
        if (R.w > 0) { R.w -= dt; const p = at(t, R.a, hand); put(g, p, t.vx, t.vy, 24); if (mag(t.x - f.x, t.y - f.y) > K.yoyo.reach - 40) { const [ux, uy] = ahead(t, f, 240); go(t, ux, uy, 240, 10, dt); R.w = Math.max(R.w, .02); if (T > 2.4) return true; } if (R.w <= 0) { R.z = 0; t.vx -= Math.cos(R.a) * 46; t.vy -= Math.sin(R.a) * 46; g.wtV = 90; g.wtH = Math.max(g.wtH, .5); } return false; }
        const v = 590 + 40 * R.n;
        if (R.x === 0) {
          if (R.n < 2) { const [ux, uy] = ahead(g, f, v); g.vx += (ux * v - g.vx) * (1 - Math.exp(-16 * dt)); g.vy += (uy * v - g.vy) * (1 - Math.exp(-16 * dt)); if (R.z > .42 || mag(g.x - t.x, g.y - t.y) > K.yoyo.reach) { R.x = 1; R.z = 0; } return false; }
          const b = at(f, aimed, f.r + g.r + 6), q = clamp(R.z / .24, 0, 1), side = R.s * (f.r + g.r + 12) * Math.sin(q * Math.PI), p = inside({ x: lerp(t.x + Math.cos(aimed) * hand, b.x, smooth(q)) - Math.sin(aimed) * side, y: lerp(t.y + Math.sin(aimed) * hand, b.y, smooth(q)) + Math.cos(aimed) * side }, g.r + 2); put(g, p, f.vx * q, f.vy * q, 30); lead(f); brake(f, 3, dt); if (q >= 1) { R.x = 2; R.z = 0; strike(R, g, -Math.cos(aimed), -Math.sin(aimed), 30, { drain: .6 }); part(R, 3, { x: g.x, y: g.y }); } return false;
        }
        if (R.x === 1) { const p = at(t, R.a, hand), [ux, uy, d] = to(g, p.x, p.y); if (d < 16 || R.z > .6) { R.n++; R.x = 0; R.w = R.n < 2 ? .10 : .15; part(R, 10 + R.n); return false; } const k = 1 - Math.exp(-20 * dt), w = Math.min(v, d * 14 + 60); g.vx += (ux * w - g.vx) * k; g.vy += (uy * w - g.vy) * k; return false; }
        if (R.x === 3) return R.z > .1;
        // hooked: the string pulls the rival back to the hand that holds it
        const [ux, uy] = to(f, t.x, t.y), k = 1 - Math.exp(-11 * dt); lead(f); f.vx += (ux * 330 - f.vx) * k; f.vy += (uy * 330 - f.vy) * k; const p = at(f, bearing(t, f), f.r + g.r - 2); put(g, p, f.vx, f.vy, 26); const [ax, ay] = ahead(t, f, 260); go(t, ax, ay, R.z < .1 ? 40 : 260, 14, dt); return R.z > 1.1;
      },
      ghit(R, ux, uy) { if (R.n > 1 || R.x) return; strike(R, R.g, ux, uy, 42 + 10 * R.n, { drain: .8, hop: 36 }); part(R, R.n + 1); R.x = 1; R.z = 0; R.g.vx = -ux * 260; R.g.vy = -uy * 260; },
      hit(R, nx, ny) { if (R.x !== 2) return; R.x = 3; R.z = 0; strike(R, R.t, nx, ny, 104, { drain: 1.4, hop: 110 }); trail(R, R.f.x, R.f.y); R.g.vx = ny * 200; R.g.vy = -nx * 200; }
    },

    pinball: {
      name: '彈珠台', text: '地上冒出三顆彈柱，兩顆當擋板，把對手當彈珠打來打去，撞滿七下就開大獎。', max: 4, pw: .54, balls: 7,
      from: R => at(R.f, bearing(R.t, R.f), 128),
      start(R) { R.x = lerp(R.f.x, W / 2, .5); R.y = lerp(R.f.y, H / 2, .5); R.a = bearing(R, R.t); R.P = [0, 1, 2].map(i => { const p = inside(at(R, R.a + Math.PI / 2 + i * TAU / 3, 90), 40); return { x: p.x, y: p.y, r: 17, hot: 0, up: 0 }; }); R.w = -1; part(R, 20, { x: R.x, y: R.y }); },
      step(R, dt, T) {
        const { t, g, f, P } = R; if (!can(f)) return true; const Q = { x: R.x, y: R.y }; for (const p of P) { p.up = Math.min(1, p.up + dt * 5); p.hot = Math.max(0, p.hot - dt * 4); }
        if (R.n < 9) for (const [o, q] of [[t, 0], [g, Math.PI]]) { const p = inside(at(Q, R.a + q, 146), o.r + 4); carry(o, p.x, p.y, 8, 300, dt); }
        if (R.n < 9) {
          lead(f); f.impactBoost = Math.max(f.impactBoost, 150); if (f.wtH > 8) f.wtV = Math.min(f.wtV, 0);
          if (T < .3) { const [ux, uy, d] = to(f, R.x, R.y); f.vx += (ux * Math.min(200, d * 6) - f.vx) * Math.min(1, 9 * dt); f.vy += (uy * Math.min(200, d * 6) - f.vy) * Math.min(1, 9 * dt); return false; }
          if (R.w < 0) { R.w = 0; K.pinball.aim(R, f, 330); part(R, 21, { x: f.x, y: f.y }); }
          R.z += dt; const p = P[R.w], [ux, uy, d] = to(f, p.x, p.y), v = 330 + 14 * R.n, k = 1 - Math.exp(-12 * dt); f.vx += (ux * v - f.vx) * k; f.vy += (uy * v - f.vy) * k;
          if (d > p.r + f.r + 3 && R.z < .7) return false; R.n++; R.z = 0; p.hot = 1; strike(R, { x: p.x, y: p.y, r: p.r, mass: 1.5 }, -ux, -uy, 17, { drain: .42 }); part(R, R.n, { x: p.x, y: p.y, ux: -ux, uy: -uy });
          if (R.n >= K.pinball.balls) { R.n = 9; R.z = 0; f.vx *= .3; f.vy *= .3; R.x = mag(t.x - f.x, t.y - f.y) < mag(g.x - f.x, g.y - f.y) ? t.x : g.x; R.s = mag(t.x - f.x, t.y - f.y) < mag(g.x - f.x, g.y - f.y) ? 1 : -1; return false; }
          let j = (R.w + (Math.random() < .5 ? 1 : 2)) % 3; R.w = j; K.pinball.aim(R, f, v); return false;
        }
        if (R.n > 9) return R.z > .14 ? true : (R.z += dt, false); R.z += dt; lead(f, .1); brake(f, 5, dt); const h = R.s > 0 ? t : g, [ux, uy] = ahead(h, f, 430); go(h, ux, uy, 430, 18, dt); return R.z > .8;
      },
      aim(R, f, v) { const p = R.P[R.w], [ux, uy] = to(f, p.x, p.y); f.vx = ux * v; f.vy = uy * v; },
      jackpot(R, by, ux, uy) { if (R.n !== 9) return; R.n = 10; R.z = 0; strike(R, by, ux, uy, 96, { drain: 1.3, hop: 170 }); part(R, 30, { x: R.f.x, y: R.f.y }); trail(R, R.f.x, R.f.y); },
      hit(R, nx, ny) { if (R.s > 0) K.pinball.jackpot(R, R.t, nx, ny); }, ghit(R, ux, uy) { if (R.s < 0) K.pinball.jackpot(R, R.g, ux, uy); }
    },

    cradle: {
      name: '牛頓擺', text: '夥伴站在正中間傳力：這邊撞進來，那邊就彈出去，來回越撞越重，最後一下放手。', max: 3.8, pw: .74, w: 7.2,
      from: R => at(R.f, bearing(R.f, R.t), R.f.r + R.g.r + 2),
      start(R) { R.a = bearing(R.t, R.f); const c = inside(at(R.f, R.a + Math.PI, R.f.r + R.g.r), 116); R.x = c.x; R.y = c.y; R.z = 0; R.w = 0; },
      apart: () => true,
      step(R, dt, T) {                                                         // w: 0 the top swings in, 1 the rival out and back, 2 the top out and back …
        const { t, g, f } = R; if (!can(f)) return true; const c = Math.cos(R.a), s = Math.sin(R.a), O = K.cradle.w, Dt = t.r + g.r, Df = f.r + g.r; put(g, { x: R.x, y: R.y }, 0, 0, 20); if (R.w !== 5) lead(f); R.z += dt;
        // one arm of it: `out` px away from its place at rest, moving at v along the line
        const arm = (o, side, D, out, v) => put(o, { x: R.x + c * side * (D + out), y: R.y + s * side * (D + out) }, c * side * v, s * side * v, 20), swing = (q, A) => [A * Math.sin(q), A * O * Math.cos(q)];
        if (R.w === 0) { const q = clamp(R.z / .46, 0, 1), A = 78; arm(t, -1, Dt, A * (q < .5 ? smooth(q * 2) : Math.cos((q - .5) * Math.PI)), q < .5 ? 0 : -A * 3); arm(f, 1, Df, 0, 0); if (q < 1) return false; K.cradle.click(R, 1); return false; }
        const q = R.z * O, A = 50 + 7 * R.n; if (R.w === 1) { const [x, v] = swing(q, A * clamp(Math.pow(1.5 / f.mass, .4), .55, 1.1)); arm(f, 1, Df, x, v); arm(t, -1, Dt, 0, 0); if (q < Math.PI) return false; K.cradle.click(R, 2); return false; }
        if (R.w === 2) { const [x, v] = swing(q, A + 8); arm(t, -1, Dt, x, v); arm(f, 1, Df, 0, 0); if (q < Math.PI) return false; K.cradle.click(R, R.n >= 4 ? 5 : 1); return false; }
        brake(t, 5, dt); return R.z > .2;
      },
      click(R, next) {
        const { t, g, f } = R, c = Math.cos(R.a), s = Math.sin(R.a); R.n++; R.z = 0; R.w = next; const toF = next !== 2, side = toF ? 1 : -1, last = next === 5; part(R, last ? 9 : R.n, { x: R.x + c * side * g.r, y: R.y + s * side * g.r, ux: c * side, uy: s * side });
        if (toF) { strike(R, g, c, s, last ? 118 : 30 + 6 * R.n, { drain: last ? 1.4 : .75, hop: last ? 100 : 0 }); if (last) trail(R, f.x, f.y); } else { take(f, .5 * might(R)); g.ixHitFlash = 1; t.ixHitFlash = 1; }
      }
    },

    flail: {
      name: '鏈球', text: '用鐵鏈把夥伴甩在外圈打轉，邊追邊掃，像流星錘一樣一下一下砸過去。', max: 4.2, pw: .52, reach: 90,
      from: R => at(R.t, bearing(R.f, R.t), K.flail.reach),
      start(R) { R.a = bearing(R.t, R.g); R.s = L(R.t.omega); R.w = 3; R.x = mag(R.g.x - R.t.x, R.g.y - R.t.y); },
      step(R, dt, T) {
        const { t, g, f } = R, v = 7.6; if (R.z > 0) R.z -= dt; R.w = Math.min(v, R.w + (v - R.w) * 2.6 * dt + 2.2 * dt); R.a += R.s * R.w * dt; const D = K.flail.reach; R.x += (D - R.x) * Math.min(1, 7 * dt); const c = Math.cos(R.a), s = Math.sin(R.a), w = R.w * R.x;
        const p = inside({ x: t.x + c * R.x, y: t.y + s * R.x }, g.r + 4); g.vx = t.vx + -s * R.s * w * .55 + (p.x - g.x) * 26; g.vy = t.vy + c * R.s * w * .55 + (p.y - g.y) * 26; g.wtH = Math.max(g.wtH, Math.min(7, R.w * .9)); g.wtV = Math.max(g.wtV, 0); const pull = R.w * R.w * R.x * .05 * g.mass / t.mass * dt; t.vx += c * pull; t.vy += s * pull;
        // it keeps the rival at the length of the chain
        const [ux, uy, d] = to(t, f.x + f.vx * .1, f.y + f.vy * .1), gap = d - D * .96; if (gap > 4) go(t, ux, uy, Math.min(300, gap * 5 + 40), 8, dt); else go(t, -ux * .5 - uy * R.s * .5, -uy * .5 + ux * R.s * .5, Math.min(170, -gap * 5 + 20), 7, dt); return R.n >= 5 ? (R.y += dt) > .16 : T > 3.9;
      },
      ghit(R) {
        if (R.z > 0 || R.n >= 5) return; const { t, g, f } = R, n = ++R.n, end = n === 5 || R.T > 3.2, c = Math.cos(R.a), s = Math.sin(R.a), x = -s * R.s * .82 + c * .57, y = c * R.s * .82 + s * .57; if (end) R.n = 5; R.z = .34; if (!end) f.mvSafe = Math.max(f.mvSafe || 0, .8); strike(R, g, x, y, end ? 92 : 40 + 7 * n, { drain: end ? 1.3 : .7, hop: end ? 130 : 30 }); part(R, end ? 9 : n, { x: g.x, y: g.y }); R.w *= .5; if (end) trail(R, f.x, f.y);
      }
    },

    curling: {
      name: '冰壺', text: '夥伴在前面拚命刷冰，主力貼著冰道越滑越快，像冰壺一樣把對手一路推走。', max: 3.6, pw: .68,
      from: R => at(R.t, bearing(R.t, R.f), R.t.r + R.g.r + 34),
      start(R) { R.a = bearing(R.t, R.f); R.s = Math.random() < .5 ? -1 : 1; R.w = 60; R.P = []; },
      apart: () => true,
      step(R, dt, T) {
        const { t, g, f, P } = R; if (!can(f)) return true; R.z += dt; const c = () => Math.cos(R.a), s = () => Math.sin(R.a);
        if (!R.n) {
          const e = mag(f.x - t.x, f.y - t.y), curl = lerp(3.6, 1.9, clamp((e - 70) / 120, 0, 1)); if (T > .35) { f.mvStun = Math.max(f.mvStun, .08); f.ixQuiet = 0; brake(f, 2.6, dt); } R.a += clamp(turn(bearing(t, { x: f.x + f.vx * .2, y: f.y + f.vy * .2 }) - R.a) * 7, -curl, curl) * dt; R.w = Math.min(455, R.w + (T < .3 ? 120 : 430) * dt); const k = 1 - Math.exp(-20 * dt); t.vx += (c() * R.w - t.vx) * k; t.vy += (s() * R.w - t.vy) * k; kickup(t, 560); t.mvSafe = Math.max(t.mvSafe || 0, .4);
          const far = t.r + g.r + 30, off = 24 * Math.sin(T * 24) + R.s * 62 * smooth((150 - e) / 60), p = inside({ x: t.x + c() * far - s() * off, y: t.y + s() * far + c() * off }, g.r + 4); put(g, p, t.vx, t.vy, 20);
          if (!P.length || mag(P[P.length - 1].x - t.x, P[P.length - 1].y - t.y) > 13) { P.push({ x: t.x + c() * 20, y: t.y + s() * 20, a: R.a, at: T }); if (P.length > 26) P.shift(); } return R.z > 2;
        }
        if (R.n === 1) {                                                       // stone on stone: it does not bounce off, it goes on and takes the other along
          const v = Math.max(170, R.w * (1 - R.z * .5)), k = 1 - Math.exp(-14 * dt); lead(f); R.a += clamp(turn(bearing(t, f) - R.a) * 3, -1.4, 1.4) * dt; const e = at(t, R.a, t.r + f.r - 2); f.vx += (c() * v + (e.x - f.x) * 10 - f.vx) * k; f.vy += (s() * v + (e.y - f.y) * 10 - f.vy) * k; t.vx += (c() * v - t.vx) * k; t.vy += (s() * v - t.vy) * k; kickup(t, 420); t.mvSafe = Math.max(t.mvSafe || 0, .4); take(f, 1.8 * might(R) * dt); f.tiltVel += .5 * dt; const p = inside(at(t, R.a + Math.PI * .72 * R.s, t.r + g.r + 6), g.r + 4); put(g, p, t.vx, t.vy, 14);
          const out = (t.x - W / 2) * c() + (t.y - H / 2) * s(); if (R.z < .62 && out < outerR - 118) return false; R.n = 2; R.z = 0; strike(R, t, c(), s(), 92, { drain: 1.2, hop: 40 }); part(R, 2, { x: f.x, y: f.y }); trail(R, f.x, f.y); f.mvSlip = Math.max(f.mvSlip || 0, .5); t.vx *= .3; t.vy *= .3; return false;
        }
        return R.z > .14;
      },
      hit(R, nx, ny) { if (R.n) return; R.n = 1; R.z = 0; R.a = Math.atan2(ny, nx); strike(R, R.t, nx, ny, 34, { drain: .8 }); part(R, 1, { x: R.f.x - nx * R.f.r, y: R.f.y - ny * R.f.r }); }
    }
  };

  BD.add([
    ['knightT1', 'cobalt', '馴龍騎士', 'rodeo', 'steel', '會騎龍的人，騎什麼都行：跳上去抓緊，衝就對了。'],
    ['mirageChameleon', 'corsairHelm', '奪舵劫船', 'rodeo', 'shadow', '悄悄摸上對手的船，搶過舵輪，開去撞牆。'],
    ['silkMatron', 'enchantressSiren', '傀儡絲歌', 'rodeo', 'silk', '歌聲迷住它、絲線牽住它，叫它往哪走就往哪走。'],

    ['silkMatron', 'woodenSage', '童玩跳繩', 'rope', 'wood', '小時候的巷口遊戲，一、二、三……絆倒的就輸。'],
    ['twinNova', 'enchantressSiren', '星歌跳繩', 'rope', 'star', '星光牽成一條繩，跟著歌越甩越快。'],
    ['lotusBloom', 'moonGate', '月下花繩', 'rope', 'petal', '花藤在月光下畫圈，腳步一亂就被捲走。'],

    ['golemT1', 'skyPouncer', '鷹石翹板', 'seesaw', 'earth', '一頭落下巨岩，另一頭的對手就飛上天。'],
    ['whaleT1', 'thunderDrum', '鯨鼓沖天', 'seesaw', 'water', '鯨魚躍起砸上鼓面，噴起的水柱把對手頂上天。'],
    ['custom', 'knightT1', '見習投石', 'seesaw', 'steel', '你的陀螺和騎士一起拆了攻城器，就地改成翹板。'],

    ['woodenSage', 'chronoClockEmperor', '懷舊溜溜', 'yoyo', 'gear', '老玩具配上發條，收放的節拍一秒都不差。'],
    ['ricochetArmadillo', 'taijiMysticWheel', '太極溜溜', 'yoyo', 'wind', '放出去是陽、收回來是陰，力道全在手腕上。'],
    ['custom', 'meteor', '流星許願', 'yoyo', 'star', '抓住流星的尾巴甩出去，許的願是「再打一下」。'],

    ['fortuneWheel', 'polarMagnet', '幸運彈珠', 'pinball', 'gold', '磁力彈柱配上大獎鈴聲，彈越多下獎越大。'],
    ['twinNova', 'omniObserver', '星軌彈台', 'pinball', 'light', '每一次反彈都算好了，角度分毫不差。'],
    ['mirageChameleon', 'aero', '霓虹彈台', 'pinball', 'shadow', '彈柱一閃一閃換顏色，對手彈到頭昏眼花。'],

    ['wizard', 'taijiMysticWheel', '借力打力', 'cradle', 'light', '來多少力，就還多少力，一分都不浪費。'],
    ['dran', 'phoenixT1', '龍鳳和鳴', 'cradle', 'fire', '龍從這頭撞、鳳在中間接，火花一來一往。'],
    ['silver', 'sevenfoldSwordSovereign', '霜刃鐘擺', 'cradle', 'ice', '冰冷的節奏，每擺一下就削掉一點轉速。'],

    ['bloodrageBerserker', 'meteor', '狂戰流星錘', 'flail', 'fire', '把流星拴上鐵鏈，掄起來誰都別想靠近。'],
    ['shark', 'amberScorpion', '毒鏈鯊牙', 'flail', 'venom', '蠍尾當鏈、鯊牙當錘，掃到就是一道傷。'],
    ['rodBreaker', 'burrowDrill', '鎖鏈鑽頭', 'flail', 'steel', '鏈子那頭是還在轉的鑽頭，砸中還會再鑽一下。'],

    ['silver', 'wizard', '極光冰壺', 'curling', 'ice', '月光照出一條冰道，魔杖輕輕一推就停不下來。'],
    ['whaleT1', 'tyrannoT1', '冰河世紀', 'curling', 'ice', '巨鯨開路、暴龍滑冰，長毛象都得讓開。'],
    ['shark', 'ricochetArmadillo', '破冰溜石', 'curling', 'ice', '背鰭切開冰面，蜷成一球的犰狳跟著滑過去。']
  ], K);
  document.documentElement.dataset.bondsMore = 'v16';
})();
