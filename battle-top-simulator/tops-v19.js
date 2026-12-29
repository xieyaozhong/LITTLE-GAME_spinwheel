/* Tops V19 — ten more tops, each with a trait nobody else has, a 戰技 and an 絕招.
     彈彈布丁  soft: a blow squashes it, a moment later it springs back
     鼓氣河豚  every blow blows it up a little more, until it lets go
     墨染章魚  suckers that hold on and swing the rival round; ink in his eyes
     搗月玉兔  never runs, always hops; leaps in the moon's light gravity
     蒸汽特快  builds up steam as long as it runs freely
     醒獅獻瑞  a dancing lion after its greens; the rival can trample them
     蜂炮祭典  every clash lights another rocket
     影縫忍者  was that a log?
     牽星飛碟  floats up and lets the rival run through below
     彈簧拳王  two blows compress the spring, the third fires the glove
   Physics only, in the way of moves-v9.js and tops-v10.js: inside the fixed step, deterministic maths (Math.* is looked up
   on every call), the shared battle random stream, and plain events for picture and sound. */
(() => {
  const MV = window.ArenaMoves, Shapes = window.ArenaShapes; if (!MV || !Shapes) return;
  const { M, SETS, TRAITS, ZONES } = MV, { TAU, L, lerp, smooth, turn, fx, dist, to, ahead, open, free, side, boost, go, brake, carry, spinUp, take, setMass, shove, shock, shot, zone, wall, part, touching } = MV.kit;
  const share = f => Math.pow(1.5 / (f.mass || 1.5), .8);                                                // how much of a steady push a top of its weight feels
  const trait = (k, a, o = {}) => fx({ type: 'trait', k, a, x: a.x, y: a.y, ...o });
  const inside = (o, r) => { const dx = o.x - W / 2, dy = o.y - H / 2, d = mag(dx, dy) || 1, m = outerR - r; if (d > m) { o.x = W / 2 + dx / d * m; o.y = H / 2 + dy / d * m; } return o; };
  const place = t => { t.zone = mag(t.x - W / 2, t.y - H / 2) > innerR ? 'outer' : 'inner'; t.rimCooldown = Math.max(t.rimCooldown, .15); };
  const lost = f => !f || f.timeFrozenBy || !open(f), gapOf = (t, f) => dist(t, f) - t.r - f.r;
  /* the rival is in somebody's hands: he goes to (x, y) and can do nothing meanwhile */
  const grip = (f, x, y, k, dt, h = 0) => { const q = 1 - Math.exp(-k * dt); f.mvHeld = .05; f.mvStun = Math.max(f.mvStun, .1); f.x += (x - f.x) * q; f.y += (y - f.y) * q; inside(f, f.r * 1.2); place(f); f.vx = f.vy = 0; f.wtV = 0; f.wtH = h; f.ixQuiet = 0; };
  const letGo = f => { f.mvHeld = 0; f.mvSink = 0; f.vx = f.vy = 0; };
  const calm = t => !t.mvPh && !(t.mvStun > 0) && !(t.mvHeld > 0) && !(t.mvBubble > 0) && !t.charmedBy && !t.timeFrozenBy && t.wtH < 3;
  const hopTo = (t, x, y, p, h) => { t.x = x; t.y = y; t.wtH = Math.max(.5, h); t.wtV = 0; t.mvSafe = Math.max(t.mvSafe, .6); place(t); };      // a leap that is drawn, not thrown

  /* ======================================== who they are ======================================== */
  const ROSTER = {
    bouncyPudding: { name: '彈彈布丁', en: 'Bouncy Pudding', combo: '10-60 Ball', rank: '壓扁回彈・一口吞下', type: 'defense', a: 60, d: 92, s: 87, w: 82, b: 93, spin: 'R', shape: 'pudding', primary: '#ffd24a', secondary: '#8a3d0f', accent: '#fff4df', metal: '#e6edf5' },
    grumpyPuffer: { name: '鼓氣河豚', en: 'Grumpy Puffer', combo: '12-60 Point', rank: '越打越鼓・洩氣亂飛', type: 'defense', a: 66, d: 94, s: 84, w: 78, b: 90, spin: 'L', shape: 'puffer', primary: '#ffc531', secondary: '#1f8fd6', accent: '#ff8a1f', metal: '#d8e8f4' },
    inkOctopus: { name: '墨染章魚', en: 'Ink Octopus', combo: '8-60 Orb', rank: '吸盤纏甩・噴墨八爪', type: 'balance', a: 80, d: 83, s: 88, w: 83, b: 87, spin: 'L', shape: 'octopus', primary: '#c2337f', secondary: '#2c5f7a', accent: '#ffd08a', metal: '#cfdae6' },
    moonRabbit: { name: '搗月玉兔', en: 'Moon Rabbit', combo: '5-70 Ball', rank: '輕功蹦跳・搗杵連擊', type: 'stamina', a: 64, d: 80, s: 96, w: 76, b: 88, spin: 'R', shape: 'rabbit', primary: '#ffe28a', secondary: '#8fa6e8', accent: '#e9b84a', metal: '#dfe6f4' },
    steamExpress: { name: '蒸汽特快', en: 'Steam Express', combo: '10-55 Flat', rank: '蓄壓爆衝・環場列車', type: 'attack', a: 88, d: 74, s: 78, w: 88, b: 78, spin: 'R', shape: 'train', primary: '#1f6b45', secondary: '#20262e', accent: '#e8b23a', metal: '#cfd6dc' },
    lionDance: { name: '醒獅獻瑞', en: 'Lion Dance', combo: '6-60 Flat', rank: '採青提氣・梅花樁步', type: 'attack', a: 90, d: 78, s: 80, w: 86, b: 82, spin: 'L', shape: 'lion', primary: '#d8232a', secondary: '#f5b92e', accent: '#fff6e6', metal: '#e9dcc0' },
    festivalRockets: { name: '蜂炮祭典', en: 'Festival Rockets', combo: '10-60 Rush', rank: '一碰就炸・萬炮齊發', type: 'attack', a: 90, d: 70, s: 80, w: 84, b: 76, spin: 'R', shape: 'rocket', primary: '#ff3d7f', secondary: '#3b2f8f', accent: '#ffd93b', metal: '#dfe3f0' },
    shadowNinja: { name: '影縫忍者', en: 'Shadow Ninja', combo: '4-70 Point', rank: '替身脫險・影縫連斬', type: 'balance', a: 88, d: 78, s: 86, w: 77, b: 83, spin: 'L', shape: 'ninja', primary: '#2d3350', secondary: '#c9a44a', accent: '#e0263c', metal: '#dfe7ef' },
    starSaucer: { name: '牽星飛碟', en: 'Star Saucer', combo: '12-70 Orb', rank: '升空閃避・牽引光束', type: 'stamina', a: 64, d: 84, s: 95, w: 72, b: 86, spin: 'R', shape: 'saucer', primary: '#5cf2c8', secondary: '#7a4fe0', accent: '#ffd95c', metal: '#dfe6ef' },
    springBoxer: { name: '彈簧拳王', en: 'Spring Boxer', combo: '4-60 Kick', rank: '壓縮反擊・上鉤拳KO', type: 'attack', a: 91, d: 76, s: 76, w: 88, b: 80, spin: 'R', shape: 'boxer', primary: '#1f57d6', secondary: '#e62a32', accent: '#ffffff', metal: '#dbe2ea' }
  };
  for (const [key, { en, ...c }] of Object.entries(ROSTER)) metaPresets[key] = { label: `[新] ${c.name}｜${en}`, tier: 'NEW', englishName: en, ...c };

  /* the outline of their blades: what is seen is what hits (see top-shapes.js) */
  Shapes.MATERIAL.rubber = { e: .68, mu: .30, ring: .05 };
  Object.assign(Shapes.defs, {
    pudding: { n: 10, mat: 'rubber', pts: [[0, .925], [.25, .965], [.50, 1], [.75, .965]] },
    puffer: { n: 12, mat: 'rubber', pts: [[0, .90], [.28, .95], [.50, 1], [.72, .95]] },
    octopus: { n: 8, mat: 'rubber', pts: [[0, .76], [.28, .80], [.52, .91], [.72, 1], [.84, .98], [.94, .82]] },
    rabbit: { n: 5, mat: 'metal', pts: [[0, .82], [.20, .93], [.42, 1], [.62, .97], [.82, .87]] },
    train: { n: 10, mat: 'heavy', line: true, pts: [[0, .945], [.34, .945], [.40, 1], [.62, 1], [.68, .945]] },
    lion: { n: 6, mat: 'wood', pts: [[0, .89], [.25, .95], [.50, 1], [.75, .96]] },
    rocket: { n: 10, mat: 'wood', pts: [[0, .88], [.32, .93], [.50, 1], [.68, .94]] },
    ninja: { n: 4, mat: 'metal', pts: [[0, .60], [.20, .67], [.40, .81], [.60, 1], [.67, .93], [.77, .68], [.90, .60]] },
    saucer: { n: 16, mat: 'metal', pts: [[0, .985], [.50, 1]] },
    boxer: { n: 4, mat: 'heavy', pts: [[0, .760], [.20, .790], [.36, .885], [.45, .970], [.50, 1], [.55, .970], [.64, .885], [.80, .790]] }
  });
  Object.assign(SETS, { pudding: ['triplehop', 'gulp'], puffer: ['prickle', 'raspberry'], octopus: ['squirt', 'slams'], rabbit: ['moonleap', 'mochi'], train: ['toot', 'express'], lion: ['pounce', 'poles'], rocket: ['candle', 'swarm'], ninja: ['shuriken', 'shadowbind'], saucer: ['abduct', 'triangle'], boxer: ['jabs', 'uppercut'] });

  /* ======================================== 彈彈布丁 ======================================== */
  TRAITS.pudding = {
    name: '軟彈身體', text: '被撞會先壓扁把力道存起來，下一瞬間整顆彈回去，把對手頂開。',
    step(t, f, dt) {                                                                                      // trA how flat it is, trB what it has stored, trT when it springs back
      t.trA *= Math.exp(-5 * dt); if (!(t.trT > 0)) return; t.trT -= dt; if (t.trT > 0) return; const k = t.trB; t.trB = 0; trait('spring', t, { b: f, n: k });
      if (!f || lost(f) || f.mvHeld > 0 || gapOf(t, f) > 30) return; const [ux, uy] = to(t, f.x, f.y); shove(t, f, ux, uy, 12 + 38 * k, { drain: .10 + .38 * k, hop: 26 + 30 * k, id: 'spring', k: 'spring', n: k }); t.tiltVel *= .6;
    },
    touch(t, f, nx, ny, v, was) {
      if (v < 45 || t.trT > 0) return; const k = clamp(v / 230, .2, 1.25); t.trB = k; t.trT = .085; t.trA = Math.min(1, .35 + .65 * k); trait('squash', t, { b: f, n: k, ux: nx, uy: ny });
      if (Math.abs(t.omega) < Math.abs(was[2])) { t.omega += (was[2] - t.omega) * .20; t.spin = t.omega; }                                                                                              // soft things take a blow well
    }
  };
  M.triplehop = {
    name: '布丁三連蹦', text: '軟Q彈跳三下，一下比一下高，也一下比一下重。', wind: .1, max: 2, reach: [-10, 128],
    start(t) { t.wtH = .7; t.wtV = 205; t.mvK = 0; },
    step(t, f, dt, T) {
      if (t.wtH > 0 || T - t.mvK < .1) { const [ux, uy] = ahead(t, f, 170); go(t, ux, uy, 165, 9, dt); return false; }
      const n = ++t.mvN; if (t.c.shape === 'pudding') t.trA = 1; part(t, f, n); shock(t, t.x, t.y, 82 + 12 * n, 16 + 8 * n, 46 + 24 * n, { drain: .30 + .14 * n, hop: 46 + 26 * n, n, k: 'plop' }); if (n >= 3) { brake(t, 24, dt); return true; }
      t.wtH = .7; t.wtV = 215 + 45 * n; t.mvK = T; return false;
    }
  };
  M.gulp = {
    name: '一口吞下', big: 1, text: '整顆布丁張大把對手吞進肚子裡，咕嚕咕嚕搖三下，再噗一聲吐出去。', wind: .5, max: 3.2,
    step(t, f, dt, T) {
      if (!t.mvA) { const [ux, uy] = ahead(t, f, 330); go(t, ux, uy, 330, 14, dt); return T > 1; }
      if (lost(f)) return true; const q = T - t.mvY; brake(t, 3, dt); grip(f, t.x, t.y, 26, dt); f.mvSink = Math.min(1, q / .14); take(f, .45 * dt);
      if (t.mvN < 3 && q > .42 + t.mvN * .36) { t.mvN++; part(t, f, 1 + t.mvN); const a = t.mvX + t.mvN * 2.3; t.vx += Math.cos(a) * 95; t.vy += Math.sin(a) * 95; shove(t, f, 0, 0, 0, { drain: .52, k: 'churn', n: t.mvN }); }              // he does not like it in there
      if (q > 1.62) {
        const cx = W / 2 - t.x, cy = H / 2 - t.y, d = mag(cx, cy) || 1, w = clamp(d / 190, 0, .85), a = t.mvX + t.mvK * 2.2; let ux = Math.cos(a) * (1 - w) + cx / d * w, uy = Math.sin(a) * (1 - w) + cy / d * w; const m = mag(ux, uy) || 1; ux /= m; uy /= m;
        letGo(f); const D = (t.r + f.r) * 1.05; f.x = t.x + ux * D; f.y = t.y + uy * D; inside(f, f.r * 1.2); place(f); part(t, f, 9); shove(t, f, ux, uy, 222, { drain: .55, hop: 120, k: 'spit' }); t.vx -= ux * 90; t.vy -= uy * 90; if (t.c.shape === 'pudding') t.trA = 1; return true;
      }
    },
    hit(t, f, nx, ny) { if (t.mvA) return false; t.mvA = 1; t.mvY = t.mvT; t.mvX = Math.atan2(ny, nx); t.mvK = side(f, t); setMass(t, 1.4); shove(t, f, nx, ny, 0, { drain: .4, k: 'gulped' }); part(t, f, 1); return false; },
    end(t, f) { if (f) f.mvSink = 0; }
  };

  /* ======================================== 鼓氣河豚 ======================================== */
  TRAITS.puffer = {
    name: '越打越鼓', text: '每挨一下就鼓大一圈，尖刺也跟著豎起來；鼓到第五下，一口氣全部噴出去。',
    step(t, f, dt) {
      if (!t.trA) t.trA = t.r; t.trB += (t.trN - t.trB) * (1 - Math.exp(-9 * dt)); t.r = t.trA * (1 + .045 * t.trB);
      if (t.trN > 0 && !t.mvPh && (t.trT -= dt) <= 0) { t.trN--; t.trT = 1.3; trait('sigh', t, { n: t.trN }); }
    },
    touch(t, f, nx, ny, v) {
      if (v < 38 || t.mvPh === 2) return; if (t.trN >= 2 && open(f)) { take(f, .13 * t.trN); trait('prick', t, { b: f, n: t.trN, x: t.x + nx * t.r, y: t.y + ny * t.r, ux: nx, uy: ny }); } t.trT = 4; t.trN++;
      if (t.trN < 5) { trait('puff', t, { n: t.trN }); return; } t.trN = 0; trait('blow', t, { b: f }); shock(t, t.x, t.y, 108, 42, 122, { drain: 1.05, hop: 62, id: 'blow', k: 'blow' });
    }
  };
  M.prickle = {
    name: '鼓氣彈刺', text: '猛吸一口氣瞬間撐到最大，全身尖刺一起彈出來。', wind: .16, max: .55, reach: [-12, 62],
    start(t, f) { if (t.c.shape === 'puffer') { t.trN = 4; t.trT = 2.4; } part(t, f, 1); shock(t, t.x, t.y, 92, 50, 116, { drain: .95, hop: 48, k: 'spike' }); },
    step(t, f, dt, T) { brake(t, 5, dt); return T > .32; }
  };
  M.raspberry = {
    name: '洩氣亂飛', big: 1, text: '吸飽了氣突然鬆口，像沒綁好的氣球滿場亂竄，撞到誰誰倒楣。', wind: .6, max: 2.7,
    aim(t) { if (t.c.shape === 'puffer') { t.trN = 4; t.trT = 2; } },
    start(t, f) { const [ux, uy] = ahead(t, f, 420); t.mvX = Math.atan2(uy, ux); t.mvY = Math.random() * TAU; t.mvK = side(t, f); },
    step(t, f, dt, T) {
      if (t.c.shape === 'puffer') t.trN = Math.max(0, Math.ceil(4 * (1 - T / 2.5)));
      const v = lerp(455, 300, T / 2.6), want = turn(Math.atan2(f.y - t.y, f.x - t.x) - t.mvX); t.mvA = Math.max(0, t.mvA - dt);
      t.mvX += (Math.sin(T * 11 + t.mvY) * 6.5 + t.mvK * 1.6 + clamp(want * 3.4, -5, 5) * (t.mvA > 0 ? 0 : 1)) * dt;                                                                                 // it wobbles, but more or less after him
      let c = Math.cos(t.mvX), s = Math.sin(t.mvX); const cx = t.x - W / 2, cy = t.y - H / 2, d = mag(cx, cy) || 1, nx = cx / d, ny = cy / d, out = c * nx + s * ny, m = outerR - t.r - 8;
      if (d > m && out > 0) { c -= 2 * out * nx; s -= 2 * out * ny; t.mvX = Math.atan2(s, c); t.x = W / 2 + nx * m; t.y = H / 2 + ny * m; part(t, f, 20); }
      t.vx = c * v; t.vy = s * v; boost(t, v); place(t);
    },
    hit(t, f, nx, ny) { if (t.mvA > 0) return false; t.mvA = .24; t.mvN++; shove(t, f, nx, ny, 46 + 9 * t.mvN, { drain: .62 + .06 * t.mvN, hop: 44, n: t.mvN, k: 'bump' }); t.mvX = Math.atan2(-ny, -nx) + rnd(-.9, .9); return t.mvN >= 4; },
    end(t) { if (t.c.shape === 'puffer') t.trN = 0; }
  };

  /* ======================================== 墨染章魚 ======================================== */
  TRAITS.octopus = {
    name: '吸盤腳', text: '碰到就用吸盤黏住，拉著對手繞半圈再甩出去。（約五秒一次）',
    init(t) { t.trT = 1.2; },
    step(t, f, dt) {
      if (!(t.trA > 0)) { t.trT -= dt; return; } t.trA -= dt; if (lost(f) || f.mvHeld > 0 || f.mvGuard > 0 || f.wtH > 20 || t.mvPh || f.mvPh === 2 || t.wtH > 20 || dist(t, f) > t.r + f.r + 60) { t.trA = 0; t.trT = 3; return; }
      const [ux, uy, d] = to(t, f.x, f.y), D = t.r + f.r + 9, s = t.trB, q = 1 - Math.exp(-15 * dt), k = clamp(share(f), .55, 1.2), v = 252 * k; f.vx += (t.vx - uy * s * v - ux * (d - D) * 9 - f.vx) * q; f.vy += (t.vy + ux * s * v - uy * (d - D) * 9 - f.vy) * q; t.vx += (uy * s * 60 - t.vx * .2) * q; t.vy += (-ux * s * 60 - t.vy * .2) * q;
      f.mvStun = Math.max(f.mvStun, .08); f.ixQuiet = t.ixQuiet = 0; take(f, .55 * dt); if (t.trA > 0) return; t.trT = 4.8; shove(t, f, -uy * s * .9 + ux * .43, ux * s * .9 + uy * .43, 52, { drain: .4, hop: 34, id: 'sucker', k: 'sucker' });
    },
    touch(t, f, nx, ny, v) { if (v < 34 || t.trT > 0 || t.trA > 0 || t.mvPh || !free(f) || f.timeFrozenBy || f.c?.juggernautEngine) return; t.trA = .46; t.trB = side(f, t); trait('cling', t, { b: f, ux: nx, uy: ny }); }
  };
  M.squirt = {
    name: '噴墨後退', text: '對著臉噴一大口墨汁，自己借力彈開；墨汁讓對手失去方向，地上還留下一灘滑溜溜的墨。', wind: .14, max: .7, reach: [-12, 104],
    start(t, f) {
      const [ux, uy] = to(t, f.x, f.y); t.mvX = ux; t.mvY = uy; part(t, f, 1); shove(t, f, ux, uy, 44, { drain: .75, hop: 20, k: 'ink' }); f.mvStun = Math.max(f.mvStun, .85); f.mvSlip = Math.max(f.mvSlip, .5); const p = inside({ x: f.x + ux * 26, y: f.y + uy * 26 }, 50); zone(t, { k: 'ink', x: p.x, y: p.y, r: 54, life: 4.6 });
      t.vx = -ux * 300; t.vy = -uy * 300; t.mvSafe = Math.max(t.mvSafe, .9); boost(t, 300);
    },
    step(t, f, dt, T) { brake(t, 1.6, dt); return T > .42; }
  };
  ZONES.ink = (t, z, f, dt) => { ZONES.ice(t, z, f, dt); if (f.wtH < 3 && mag(f.x - z.x, f.y - z.y) < z.r) take(f, .34 * dt); };
  M.slams = {
    name: '八爪連摔', big: 1, text: '遠遠伸出觸手捲住對手，左摔、右摔、再左摔，最後整個拋出去。', wind: .5, max: 3.2,
    step(t, f, dt, T) {
      if (!t.mvA) {
        const [ux, uy, d] = to(t, f.x, f.y); go(t, ux, uy, 290, 12, dt); if (T < .12 || d - t.r - f.r > 92) return T > 1; if (!free(f) || lost(f)) return T > 1;
        t.mvA = 1; t.mvK = T; t.mvX = Math.atan2(uy, ux); t.mvY = side(f, t); setMass(t, 1.5); shove(t, f, ux, uy, 0, { drain: .35, k: 'grab' }); part(t, f, 1); return false;
      }
      if (lost(f)) return true; const n = t.mvN, len = [.52, .40, .34, .26][n], p = Math.min(1, (T - t.mvK) / len); brake(t, 7, dt);
      if (n > 2) {                                                                                        // three times round its head, then away with him
        const a = t.mvX + t.mvY * p * 3.6, D = (t.r + f.r) * 1.15; grip(f, t.x + Math.cos(a) * D, t.y + Math.sin(a) * D, 34, dt, 14 * p); if (p < 1) return false; const c = Math.cos(a), s = Math.sin(a); letGo(f); part(t, f, 9); shove(t, f, -s * t.mvY * .8 + c * .6, c * t.mvY * .8 + s * .6, 185, { drain: .5, hop: 75, k: 'throw' }); return true;
      }
      const a = t.mvX + (n % 2 ? Math.PI : 0), u = Math.cos(Math.PI * smooth(p)), D = (t.r + f.r) * 1.2; grip(f, t.x + Math.cos(a) * D * u, t.y + Math.sin(a) * D * u, 30, dt, 112 * Math.sin(Math.PI * smooth(p)) + .5);
      if (p < 1) return false; f.wtH = 0; t.mvN++; t.mvK = T; part(t, f, 1 + t.mvN); shove(t, f, 0, 0, 0, { drain: .74 + .12 * n, k: 'slam', n: t.mvN }); f.tiltVel += .5; return false;
    },
    end(t, f) { if (f && f.wtH > 40) f.wtH = 40; }
  };

  /* ======================================== 搗月玉兔 ======================================== */
  TRAITS.rabbit = {
    name: '蹦跳步伐', text: '不用跑的，用跳的：每次落地都踩出一圈小震波，還會順勢調穩重心。',
    init(t) { t.trT = 2.6; },
    step(t, f, dt) {
      if (t.trA > 0) {
        t.trA += dt; if (t.wtH > 0 || t.trA < .1) { if (f && !t.mvPh && !(t.mvStun > 0)) { const [ux, uy] = ahead(t, f, 150); t.vx += ux * 210 * dt; t.vy += uy * 210 * dt; } return; }
        t.trA = 0; t.trT = 1.45; trait('land', t, { n: 1 }); shock(t, t.x, t.y, 62, 16, 44, { drain: .50, hop: 34, id: 'hop', k: 'hop' }); spinUp(t, .19); t.tilt += (t.baseTilt - t.tilt) * .22; t.tiltVel *= .7; return;
      }
      t.trT -= dt; if (t.trT > 0 || !f || !calm(t) || t.ctRide > 0 || t.ixDuel > 0 || mag(t.x - W / 2, t.y - H / 2) > innerR - 26) return; t.trA = .001; t.wtH = .7; t.wtV = 205; trait('hop', t);
    }
  };
  M.moonleap = {
    name: '月面大跳', text: '在月球重力裡慢慢飄過對手頭頂，落到他背後補上一腳。', wind: .14, max: 1.5, reach: [16, 205],
    start(t, f) { const [ux, uy, d] = to(t, f.x + f.vx * .3, f.y + f.vy * .3); t.mvX = t.x; t.mvY = t.y; t.mvA = Math.atan2(uy, ux); t.mvK = d; t.wtH = .7; },
    step(t, f, dt, T) {
      const p = Math.min(1, T / .86); if (t.mvN) { brake(t, 6, dt); return T - t.mvK > .16; }
      const c = Math.cos(t.mvA), s = Math.sin(t.mvA), q = inside({ x: f.x + f.vx * .06 + c * (t.r + f.r + 10), y: f.y + f.vy * .06 + s * (t.r + f.r + 10) }, t.r + 12), e = smooth(p), x = lerp(t.mvX, q.x, e), y = lerp(t.mvY, q.y, e); t.vx = clamp((x - t.x) / dt, -520, 520) * .5; t.vy = clamp((y - t.y) / dt, -520, 520) * .5; hopTo(t, x, y, p, 88 * Math.sin(Math.PI * p));
      if (p < 1) return false; t.mvN = 1; t.mvK = T; t.wtH = 0; t.vx = t.vy = 0; const [ux, uy, d] = to(t, f.x, f.y); t.mvX = ux; t.mvY = uy; part(t, f, 1); if (d - t.r - f.r < 44) shove(t, f, ux, uy, 84, { drain: .85, hop: 52, k: 'kick' }); return false;
    }
  };
  M.mochi = {
    name: '月宮搗麻糬', big: 1, text: '把對手扣進大石臼裡，一杵一杵搗得軟綿綿，再像拉麻糬一樣甩出去。', wind: .55, max: 3.4, ctl: 0,
    start(t, f) { const q = inside({ x: f.x + f.vx * .2, y: f.y + f.vy * .2 }, 62); zone(t, { k: 'mortar', x: q.x, y: q.y, r: 40, life: 3.3 }); },
    step(t, f, dt, T) {
      const z = t.mvZones.find(q => q.k === 'mortar'); if (!z) return true;
      if (!t.mvA) {
        const k = 1 - Math.exp(-5.5 * dt); z.x += (f.x + f.vx * .08 - z.x) * k; z.y += (f.y + f.vy * .08 - z.y) * k; inside(z, 58); if (T > .26 && dist(z, f) < 34 && free(f) && !f.timeFrozenBy) { t.mvA = 1; t.mvK = T; shove(t, f, 0, 0, 0, { drain: .3, k: 'caught' }); part(t, f, 1); } else if (T > 1.15) { z.life = z.age; return true; } return false;
      }
      if (lost(f)) return true; const q = T - t.mvK, [ux, uy, d] = to(t, z.x, z.y), D = z.r + t.r + 16; go(t, ux, uy, clamp((d - D) * 6, -200, 260), 12, dt); if (q < 1.72) { grip(f, z.x, z.y, 24, dt); f.mvSink = Math.max(0, .42 - (q - t.mvX) * 1.3) * (t.mvN ? 1 : 0); }
      if (t.mvN < 4 && q > .28 + t.mvN * .34) { t.mvN++; t.mvX = q; part(t, f, 1 + t.mvN); shove(t, f, 0, 0, 0, { drain: .60 + .12 * t.mvN, k: 'pound', n: t.mvN }); f.tiltVel += .35; t.wtH = Math.max(t.wtH, .7); t.wtV = 130; }
      if (q < 1.72) return false; if (!t.mvY) { t.mvY = Math.atan2(z.y - t.y, z.x - t.x) + side(t, f) * .5; part(t, f, 8); }                                                                       // he is drawn out long …
      const c = Math.cos(t.mvY), s = Math.sin(t.mvY), p = (q - 1.72) / .30; if (p < 1) { grip(f, z.x - c * 34 * smooth(p), z.y - s * 34 * smooth(p), 24, dt); return false; }
      letGo(f); z.life = z.age; part(t, f, 9); shove(t, f, c, s, 208, { drain: .5, hop: 90, k: 'sling' }); return true;                                                                         // … and lets fly
    },
    end(t, f) { if (f) f.mvSink = 0; for (const z of t.mvZones) if (z.k === 'mortar') z.life = Math.min(z.life, z.age + .05); }
  };

  /* ======================================== 蒸汽特快 ======================================== */
  TRAITS.train = {
    name: '蒸汽加速', text: '跑得越久蒸汽壓越高、速度越快，下一次撞擊會把整鍋蒸汽一次放出來。',
    step(t, f, dt) {
      const v = mag(t.vx, t.vy); t.trC += (1.1 + 5.2 * t.trA) * dt; if (t.trC > TAU) t.trC -= TAU; if (t.mvPh || t.wtH > 2) return;
      const old = t.trA; t.trA = Math.min(1, t.trA + (v > 45 ? .15 : .06) * dt); if (old < 1 && t.trA >= 1) trait('steamy', t); if (v > 30 && v < 215) { const k = 36 * t.trA * dt / v; t.vx += t.vx * k; t.vy += t.vy * k; }
    },
    touch(t, f, nx, ny, v) { const k = t.trA; if (v < 30 || k < .3 || t.mvPh === 2) return; t.trA = 0; trait('release', t, { b: f, n: k, ux: nx, uy: ny }); shove(t, f, nx, ny, 50 * k, { drain: .58 * k, hop: 42 * k, id: 'steam', k: 'steam', n: k }); }
  };
  M.toot = {
    name: '汽笛噴氣', text: '嗚——！兩側噴出滾燙蒸汽把對手吹開，趁勢拉滿速度撞上去。', wind: .12, max: .95, reach: [-10, 185],
    start(t, f) { part(t, f, 1); if (t.c.shape === 'train') t.trA = Math.max(t.trA, .55); const [ux, uy, d] = to(t, f.x, f.y); if (d - t.r - f.r < 58) shove(t, f, ux, uy, 46, { drain: .5, hop: 34, k: 'jet' }); },
    step(t, f, dt, T) { if (T < .16) { brake(t, 3, dt); return false; } const v = 300 + 95 * Math.min(1, (T - .16) / .35), [ux, uy] = ahead(t, f, v); go(t, ux, uy, v, 12, dt); },
    hit(t, f, nx, ny) { if (t.mvT < .16) return false; shove(t, f, nx, ny, 56, { drain: .62, hop: 30, k: 'ram' }); return true; }
  };
  M.express = {
    name: '環場特快', big: 1, text: '鋪好一圈鐵軌，拖著長長的車廂越跑越快，繞著場地一路撞過去，最後出軌直衝。', wind: .55, max: 3.6,
    start(t, f) {
      const d = mag(t.x - W / 2, t.y - H / 2), R = clamp(mag(f.x - W / 2, f.y - H / 2), 84, 196); t.mvA = d > 12 ? Math.atan2(t.y - H / 2, t.x - W / 2) : 0; t.mvX = R; t.mvK = L((t.x - W / 2) * t.vy - (t.y - H / 2) * t.vx); t.mvY = 0; setMass(t, 1.4);
      zone(t, { k: 'track', x: W / 2, y: H / 2, r: R, life: 3.2, cd: 0, s: t.mvK, a: t.mvA, cars: 0, n: 0 });
    },
    step(t, f, dt, T) {
      const z = t.mvZones.find(q => q.k === 'track'); if (!z) t.mvY = 1;
      if (!t.mvY) {
        const v = lerp(250, 520, smooth(T / 1.7)), want = clamp(mag(f.x - W / 2, f.y - H / 2), 78, 204); t.mvX += clamp(want - t.mvX, -46 * dt, 46 * dt); z.r = t.mvX; z.cd = Math.max(0, z.cd - dt); t.mvA += t.mvK * v / t.mvX * dt; z.a = t.mvA; z.cars = Math.min(4, T / .16);
        carry(t, W / 2 + Math.cos(t.mvA) * t.mvX, H / 2 + Math.sin(t.mvA) * t.mvX, 22, 690, dt);
        // the carriages behind it: whoever is on the line gets run over by all of them
        if (z.cd <= 0 && !lost(f) && !(f.mvHeld > 0) && f.wtH < 24) for (let i = 1; i <= z.cars; i++) { const a = t.mvA - t.mvK * (i * 45 + 4) / t.mvX, x = W / 2 + Math.cos(a) * t.mvX, y = H / 2 + Math.sin(a) * t.mvX, [ux, uy, d] = to({ x, y }, f.x, f.y); if (d > f.r + 17) continue; z.cd = .26; const c = -Math.sin(a) * t.mvK, s = Math.cos(a) * t.mvK, mx = ux * .8 + c * .6, my = uy * .8 + s * .6, m = mag(mx, my) || 1; shove(t, f, mx / m, my / m, 40, { drain: .42, hop: 26, k: 'car', n: i, x: x + ux * 17, y: y + uy * 17 }); break; }
        if (T < 2.35 && z.n < 3) return false; t.mvY = 1; t.mvN = T; z.life = Math.min(z.life, z.age + .5); part(t, f, 1); return false;
      }
      const [ux, uy] = ahead(t, f, 455); go(t, ux, uy, 455, 11, dt); return T - t.mvN > .75;
    },
    hit(t, f, nx, ny) {
      const z = t.mvZones.find(q => q.k === 'track'); if (t.mvY) { shove(t, f, nx, ny, 136, { drain: 1.45, hop: 78, k: 'derail' }); part(t, f, 9); return true; } if (!z || z.cd > 0) return false; z.cd = .30; z.n++;
      const c = -Math.sin(t.mvA) * t.mvK, s = Math.cos(t.mvA) * t.mvK, x = nx * .7 + c * .6, y = ny * .7 + s * .6, m = mag(x, y) || 1; shove(t, f, x / m, y / m, 66, { drain: .85, hop: 45, n: z.n, k: 'loco' }); return false;
    },
    end(t) { const z = t.mvZones.find(q => q.k === 'track'); if (z) z.life = Math.min(z.life, z.age + .05); }
  };

  /* ======================================== 醒獅獻瑞 ======================================== */
  TRAITS.lion = {
    name: '採青', text: '場上會掛出一把生菜，醒獅吃到就回復轉速、多一口氣，下一擊更重；對手也可以先去把它踩爛。',
    init(t) { t.trT = 3.6; },
    step(t, f, dt) {
      if (t.trA > 0) t.trA -= dt; const z = t.mvZones.find(q => q.k === 'greens');
      if (!z) { t.trT -= dt; if (t.trT > 0 || !f || t.mvPh) return; const a = Math.random() * TAU, R = rnd(40, 128), x = W / 2 + Math.cos(a) * R, y = H / 2 + Math.sin(a) * R; t.trT = 7; zone(t, { k: 'greens', x, y, r: 13, life: 9, arm: .5 }).id = 'greens'; return; }
      if (z.age < z.arm || t.mvPh || t.mvStun > 0 || t.wtH > 14) return; const [ux, uy, d] = to(t, z.x, z.y); if (d > t.r + 15) { t.vx += ux * 78 * dt; t.vy += uy * 78 * dt; return; }
      z.life = z.age; t.trB = 1; t.trT = 7.5; t.trA = 1.2; spinUp(t, t.omega0 * .017); if (t.mvSet?.big) t.mvGauge = Math.min(100, t.mvGauge + 12); t.tilt += (t.baseTilt - t.tilt) * .4; trait('greens', t, { x: z.x, y: z.y, n: 1 });
    },
    touch(t, f, nx, ny, v) { if (!t.trB || v < 34 || t.mvPh === 2) return; t.trB = 0; shove(t, f, nx, ny, 46, { drain: .7, hop: 38, id: 'cheer', k: 'cheer' }); trait('cheer', t, { b: f, ux: nx, uy: ny }); }
  };
  ZONES.greens = (t, z, f) => { if (z.age < z.arm || f.wtH > 8 || !open(f) || mag(f.x - z.x, f.y - z.y) > f.r + 5) return; z.life = z.age; t.trT = 6; trait('greens', t, { b: f, x: z.x, y: z.y, n: 2 }); };
  M.pounce = {
    name: '獅頭撲咬', text: '縱身撲上去一口咬住，左右猛甩，再扔到一邊。', wind: .16, max: 1.5, reach: [14, 195],
    start(t) { t.wtH = .7; t.wtV = 235; },
    step(t, f, dt, T) {
      if (!t.mvA) { const [ux, uy] = ahead(t, f, 350); go(t, ux, uy, 350, 13, dt); return T > .8; } if (lost(f)) return true; const q = T - t.mvY, a = t.mvX + .62 * Math.sin(q * 26), D = (t.r + f.r) * 1.02; brake(t, 8, dt); grip(f, t.x + Math.cos(a) * D, t.y + Math.sin(a) * D, 36, dt);
      if (t.mvN < 3 && q > .08 + t.mvN * .13) { t.mvN++; part(t, f, 1 + t.mvN); shove(t, f, 0, 0, 0, { drain: .27, k: 'shake', n: t.mvN }); }
      if (q > .46) { letGo(f); const b = t.mvX + t.mvK * .8; shove(t, f, Math.cos(b), Math.sin(b), 94, { drain: .3, hop: 55, k: 'throw' }); return true; }
    },
    hit(t, f, nx, ny) { if (t.mvA) return false; t.mvA = 1; t.mvY = t.mvT; t.mvX = Math.atan2(ny, nx); t.mvK = side(f, t); shove(t, f, nx, ny, 0, { drain: .3, k: 'bite' }); part(t, f, 1); return false; }
  };
  const PERCH = 78;
  M.poles = {
    name: '梅花樁', big: 1, text: '五根紅樁圍住對手，醒獅在樁上一步步跳，邊跳邊放鞭炮，最後從高處撲下來。', wind: .5, max: 3.4,
    start(t, f) {
      const q = inside({ x: f.x + f.vx * .2, y: f.y + f.vy * .2 }, 112); t.mvX = q.x; t.mvY = q.y; t.mvA = Math.atan2(t.y - q.y, t.x - q.x); t.mvK = 0; t.mvN = 0;
      for (let i = 0; i < 5; i++) { const a = t.mvA + i * TAU / 5; wall(t, { k: 'stake', n: i, x: q.x + Math.cos(a) * 84, y: q.y + Math.sin(a) * 84, r: 11, arm: .10 + i * .05, life: 3, hp: 99, dv: 32, drain: .34 }); } t.mvFx = t.x; t.mvFy = t.y; t.mvFh = 0;
    },
    step(t, f, dt, T) {
      const n = t.mvN, W5 = t.mvWalls.filter(w => w.k === 'stake'); if (W5.length < 5 && n < 5) return true; const p = Math.min(1, (T - t.mvK) / (n < 5 ? .33 : .30));
      if (n < 5) {                                                                                        // from pole to pole: every second one, so that it crosses the ring
        const w = W5[n * 2 % 5], e = smooth(p), x = lerp(t.mvFx, w.x, e), y = lerp(t.mvFy, w.y, e); t.vx = (x - t.x) / dt * .4; t.vy = (y - t.y) / dt * .4; hopTo(t, x, y, p, lerp(t.mvFh, PERCH, e) + 34 * Math.sin(Math.PI * p));
        if (p < 1) return false; t.mvFx = w.x; t.mvFy = w.y; t.mvFh = PERCH; t.mvK = T; t.mvN++; part(t, f, t.mvN); if (t.mvN > 1 && t.mvN < 5) for (let i = 0; i < 2; i++) shot(t, { k: 'cracker', x: f.x + f.vx * .3 + rnd(-24, 24), y: f.y + f.vy * .3 + rnd(-24, 24), fall: .28 + i * .09, r: 25, dv: 30, drain: .30, hop: 40, x0: t.x, y0: t.y, h0: PERCH }); return false;
      }
      const e = smooth(p), k = 1 - Math.exp(-14 * dt); t.mvX += (f.x + f.vx * .05 - t.mvX) * (p < .75 ? k : 0); t.mvY += (f.y + f.vy * .05 - t.mvY) * (p < .75 ? k : 0); if (n === 5) { t.mvN = 6; t.mvX = f.x; t.mvY = f.y; } const x = lerp(t.mvFx, t.mvX, e), y = lerp(t.mvFy, t.mvY, e); t.vx = (x - t.x) / dt * .4; t.vy = (y - t.y) / dt * .4; hopTo(t, x, y, p, PERCH * (1 - p * p) + 40 * Math.sin(Math.PI * p));
      if (p < 1) return false; t.wtH = 0; t.vx = t.vy = 0; for (const w of W5) w.life = Math.min(w.life, w.age + .12); part(t, f, 9); shock(t, t.x, t.y, 80, 52, 158, { drain: 1.7, hop: 120, k: 'dive' }); return true;
    },
    end(t) { if (t.wtH > 84) t.wtH = 84; for (const w of t.mvWalls) if (w.k === 'stake') w.life = Math.min(w.life, w.age + .12); }
  };

  /* ======================================== 蜂炮祭典 ======================================== */
  const MAG = 10, STATION = i => (i + .5) / MAG * TAU;
  const light = t => { let i = 0; const s0 = Math.floor(Math.random() * MAG); while (i < MAG && t.trB >> (s0 + i) % MAG & 1) i++; if (i >= MAG) return -1; i = (s0 + i) % MAG; t.trB |= 1 << i; t.trN--; return i; };         // the next rocket that is still there
  const rocket = (t, a, v, o) => { const ux = Math.cos(a), uy = Math.sin(a); return shot(t, { k: 'rocket', x: t.x + ux * t.r * 1.05, y: t.y + uy * t.r * 1.05, vx: ux * v, vy: uy * v, v, r: 7, ...o }); };
  TRAITS.rocket = {
    name: '星火引信', text: '每次碰撞都會點著一支沖天炮，嘶的一聲追著對手飛；十支放完要重新裝填。',
    init(t) { t.trN = MAG; },
    step(t, f, dt) {
      if (t.trT > 0) { t.trT -= dt; if (t.trT <= 0 && t.trN <= 0) { t.trN = MAG; t.trB = 0; trait('reload', t); } } if (!(t.trA > 0)) return; t.trA -= dt; if (t.trA > 0 || !f || !(t.trN > 0) || t.mvPh === 2) return;
      const i = light(t); if (i < 0) return; const a = t.angle + STATION(i) * (t.c.spin === 'L' ? -1 : 1), ux = Math.cos(a), uy = Math.sin(a); rocket(t, a, 175, { v: 330, life: 1.5, home: 4.4, dv: 31, drain: .46, hop: 26 }).id = 'fuse'; t.vx -= ux * 26; t.vy -= uy * 26; t.trT = t.trN > 0 ? .55 : 5; trait('launch', t, { ux, uy, n: t.trN });
    },
    touch(t, f, nx, ny, v) { if (v < 34 || t.trT > 0 || t.trA > 0 || !(t.trN > 0)) return; t.trA = .20; trait('fizz', t, { b: f, ux: nx, uy: ny }); }
  };
  M.candle = {
    name: '連珠花筒', text: '咻咻咻連射六顆彩色火球，一顆接一顆追著打。', wind: .16, max: 1.05, reach: [22, 245],
    step(t, f, dt, T) { brake(t, 1.6, dt); if (t.mvN < 6 && T > .03 + t.mvN * .095) { const [ux, uy] = ahead(t, f, 400), a = Math.atan2(uy, ux) + (t.mvN % 2 ? .10 : -.10) * (1 - t.mvN / 8); t.mvN++; t.mvX = Math.cos(a); t.mvY = Math.sin(a); shot(t, { k: 'flare', x: t.x + t.mvX * t.r, y: t.y + t.mvY * t.r, vx: t.mvX * 400, vy: t.mvY * 400, r: 8, life: .8, dv: 20, drain: .25, hop: 14, n: t.mvN }); t.vx -= t.mvX * 12; t.vy -= t.mvY * 12; part(t, f, t.mvN); } return T > .78; }
  };
  M.swarm = {
    name: '萬炮齊發', big: 1, text: '整座蜂炮一次點燃，十二支火箭亂竄著撲向對手，最後一顆大煙火在他頭上炸開。', wind: .6, max: 3.1, ctl: 0,
    start(t) { t.mvA = Math.random() * TAU; if (t.c.shape === 'rocket') t.trT = 0; },
    step(t, f, dt, T) {
      brake(t, 2, dt); if (t.mvN < 12 && T > t.mvN * .085) { const n = t.mvN++, a = t.mvA + n * 2.4; if (t.c.shape === 'rocket' && t.trN > 0) light(t); rocket(t, a, 215, { life: 1.9, dv: 23, drain: .30, hop: 20, n, w: Math.random() * TAU }); part(t, f, t.mvN); }
      if (t.mvN === 12 && T > 1.55) { t.mvN = 13; const q = .52; shot(t, { k: 'bomb', x: f.x + f.vx * q * .8, y: f.y + f.vy * q * .8, fall: q, r: 58, dv: 118, drain: 1.55, hop: 125, x0: t.x, y0: t.y }).id = 'bigshell'; part(t, f, 13); } return t.mvN > 12 && T > 2.35;
    },
    /* a cheap rocket: it goes where it likes, but the wick smells the rival */
    fly(t, s, f, dt) {
      const v = Math.min(385, 215 + s.age * 330); if (f && !lost(f) && s.age > .12) { const a = Math.atan2(s.vy, s.vx), want = turn(Math.atan2(f.y - s.y, f.x - s.x) - a), b = a + (clamp(want * 7, -5.2, 5.2) + Math.sin(s.age * 17 + s.w) * 5.5) * dt; s.vx = Math.cos(b) * v; s.vy = Math.sin(b) * v; }
      s.x += s.vx * dt; s.y += s.vy * dt; const cx = s.x - W / 2, cy = s.y - H / 2, d = mag(cx, cy) || 1;
      if (f && touching(f, s.x, s.y, s.r)) { const m = mag(s.vx, s.vy) || 1; s.hit = 1; if (f.mvGuard > 0) fx({ type: 'mvBlock', a: f, b: t, x: s.x, y: s.y, ux: -s.vx / m, uy: -s.vy / m, power: 40 }); else shove(t, f, s.vx / m, s.vy / m, s.dv, { drain: s.drain, hop: s.hop, id: s.id, k: s.k, x: s.x, y: s.y }); return true; }
      if (d > outerR - 9) { const out = (s.vx * cx + s.vy * cy) / d; if (out > 0) { s.vx -= 1.9 * out * cx / d; s.vy -= 1.9 * out * cy / d; } } if (s.age < s.life) return false; fx({ type: 'mvGone', a: t, s, k: s.k, x: s.x, y: s.y }); return true;
    },
    end(t) { if (t.c.shape === 'rocket' && t.trN <= 0) t.trT = 4; }
  };

  /* ======================================== 影縫忍者 ======================================== */
  TRAITS.ninja = {
    name: '替身術', text: '挨重擊的瞬間留下一段木頭，本人已經繞到對手背後。（約八秒一次）',
    init(t) { t.trT = 3; }, step(t, f, dt) { if (t.trT > 0) t.trT -= dt; },
    touch(t, f, nx, ny, v, was) {
      if (v < 118 || t.trT > 0 || t.mvPh === 2 || lost(f) || f.mvPh === 2 && f.mvId === 'palm') return; const x0 = t.x, y0 = t.y; if (Math.abs(t.omega) < Math.abs(was[2])) { t.omega += (was[2] - t.omega); t.spin = t.omega; } t.burstMeter = Math.max(0, t.burstMeter - 3);
      const D = t.r + f.r + 34, a = Math.atan2(ny, nx) + side(t, f) * .35, q = inside({ x: f.x + Math.cos(a) * D, y: f.y + Math.sin(a) * D }, t.r + 14); t.x = q.x; t.y = q.y; place(t); const [ux, uy] = to(t, f.x, f.y); t.vx = ux * 215; t.vy = uy * 215; t.wtH = 0; t.wtV = 0; t.mvSafe = Math.max(t.mvSafe, .9); boost(t, 235); t.trT = 7.5; f.mvStun = Math.max(f.mvStun, .28); take(f, .6);
      trait('log', t, { b: f, x: x0, y: y0, x1: t.x, y1: t.y, ux: -nx, uy: -ny });
    }
  };
  M.shuriken = {
    name: '四方手裏劍', text: '一次撒出四枚手裏劍，打到場邊還會彈回來再追一次。', wind: .14, max: .6, reach: [26, 250],
    start(t, f) { const [ux, uy] = ahead(t, f, 420), a = Math.atan2(uy, ux); for (let i = 0; i < 4; i++) { const b = a + (i - 1.5) * .21; shot(t, { k: 'shuriken', x: t.x + Math.cos(b) * t.r, y: t.y + Math.sin(b) * t.r, vx: Math.cos(b) * 420, vy: Math.sin(b) * 420, r: 8, life: 1.6, dv: 28, drain: .56, hop: 14, n: 0 }); } },
    step(t, f, dt, T) { brake(t, 1.5, dt); return T > .34; },
    fly(t, s, f, dt) {
      s.x += s.vx * dt; s.y += s.vy * dt; const cx = s.x - W / 2, cy = s.y - H / 2, d = mag(cx, cy) || 1;
      if (f && touching(f, s.x, s.y, s.r)) { const m = mag(s.vx, s.vy) || 1; s.hit = 1; if (f.mvGuard > 0) fx({ type: 'mvBlock', a: f, b: t, x: s.x, y: s.y, ux: -s.vx / m, uy: -s.vy / m, power: 40 }); else shove(t, f, s.vx / m, s.vy / m, s.dv, { drain: s.drain, hop: s.hop, id: s.id, k: s.k, x: s.x, y: s.y, n: s.n }); return true; }
      if (d > outerR - 8 && s.vx * cx + s.vy * cy > 0) {
        if (s.n++ > 0) { fx({ type: 'mvGone', a: t, s, k: s.k, x: s.x, y: s.y }); return true; } const nx = cx / d, ny = cy / d, out = s.vx * nx + s.vy * ny; let vx = s.vx - 2 * out * nx, vy = s.vy - 2 * out * ny; if (f && open(f)) { const [ux, uy] = to(s, f.x + f.vx * .2, f.y + f.vy * .2); vx = vx * .45 + ux * 420 * .55; vy = vy * .45 + uy * 420 * .55; }
        const q = vx * nx + vy * ny + 60; if (q > 0) { vx -= nx * q; vy -= ny * q; } const m = mag(vx, vy) || 1; s.vx = vx / m * 420; s.vy = vy / m * 420; s.age = Math.min(s.age, .8); trait('clink', t, { x: s.x, y: s.y, ux: -nx, uy: -ny });
      }
      if (s.age < s.life) return false; fx({ type: 'mvGone', a: t, s, k: s.k, x: s.x, y: s.y }); return true;
    }
  };
  M.shadowbind = {
    name: '影縫連斬', big: 1, text: '苦無釘住對手的影子讓他動彈不得，來回穿斬四次；收刀入鞘的那一刻，所有刀痕同時爆開。', wind: .48, max: 2.6,
    step(t, f, dt, T) {
      if (!t.mvA) {
        const [ux, uy, d] = to(t, f.x, f.y); if (T < .05) { t.mvX = ux; t.mvY = uy; return false; } if (!t.mvN) { t.mvN = 1; part(t, f, 0); } go(t, ux, uy, 250, 8, dt); if (T < .18) return false; if (d > 235 || !free(f) || lost(f)) return T > .8;
        t.mvA = 1; t.mvN = 0; t.mvK = T; t.mvGhost = 1; t.mvY = Math.atan2(t.y - f.y, t.x - f.x); shove(t, f, 0, 0, 0, { drain: .35, k: 'pin' }); zone(t, { k: 'pin', x: f.x, y: f.y, r: f.r, life: 1.75, a: t.mvY }); part(t, f, 1); t.mvFx = t.x; t.mvFy = t.y; return false;
      }
      if (lost(f)) return true; const q = T - t.mvK, n = Math.floor((q - .10) / .165); grip(f, f.x, f.y, 1, dt);
      if (n < 4) {                                                                                        // four times straight through him
        const p = q < .10 ? 0 : (q - .10) / .165 - n, R = 82, A = i => t.mvY + i * 2.2, k = Math.max(0, n), at = i => inside({ x: f.x + Math.cos(A(i)) * R, y: f.y + Math.sin(A(i)) * R }, t.r + 8), a = k ? { x: t.mvFx, y: t.mvFy } : at(0), b = inside({ x: 2 * f.x - a.x, y: 2 * f.y - a.y }, t.r + 8);
        if (q < .10) { const e = q / .10; t.x = lerp(t.x, a.x, e); t.y = lerp(t.y, a.y, e); place(t); return false; } if (t.mvN <= k) { t.mvN = k + 1; t.mvX = Math.atan2(b.y - a.y, b.x - a.x); part(t, f, 2 + k); if (k) { t.x = a.x; t.y = a.y; } else { t.mvFx = a.x; t.mvFy = a.y; } }
        const e = smooth(p), x = lerp(t.mvFx, 2 * f.x - t.mvFx, e), y = lerp(t.mvFy, 2 * f.y - t.mvFy, e); t.vx = clamp((x - t.x) / dt, -900, 900) * .3; t.vy = clamp((y - t.y) / dt, -900, 900) * .3; t.x = x; t.y = y; inside(t, t.r + 8); place(t); if (p > .97) { const c = at(k + 1); t.mvFx = c.x; t.mvFy = c.y; } return false;
      }
      brake(t, 20, dt); if (t.mvN < 9) { t.mvN = 9; part(t, f, 8); } if (q < 1.18) return false; letGo(f); const [ux, uy] = to(t, f.x, f.y); part(t, f, 9); shove(t, f, ux, uy, 128, { drain: 3.1, hop: 88, k: 'cuts' }); return true;                                    // … and only now he feels it
    },
    end(t) { for (const z of t.mvZones) if (z.k === 'pin') z.life = Math.min(z.life, z.age + .05); }
  };

  /* ======================================== 牽星飛碟 ======================================== */
  TRAITS.saucer = {
    name: '升空閃避', text: '有人全速衝過來就輕輕往上飄，讓對手從底下撲空，再落回來壓他一下。（約五秒一次）',
    init(t) { t.trT = 2.6; },
    step(t, f, dt) {
      if (t.trA > 0) { t.trA += dt; if (t.wtH > 30 && t.wtV < 0 && t.trA < .62) t.wtV += 1300 * dt * .86; if (t.wtH > 0 || t.trA < .1) return; t.trA = 0; t.trT = 5; trait('land', t, { n: 2 }); shock(t, t.x, t.y, 64, 20, 54, { drain: .45, hop: 34, id: 'press', k: 'press' }); return; }
      if (t.trT > 0) t.trT -= dt; if (t.trT > 0 || !f || !calm(t) || lost(f) || f.wtH > 12 || f.mvPh && MV.M[f.mvId]?.big) return; const [ux, uy, d] = to(t, f.x, f.y), gap = d - t.r - f.r, v = -(f.vx - t.vx) * ux - (f.vy - t.vy) * uy; if (v < 135 || gap < 1 || gap / v > .17) return;
      t.trA = .001; t.wtH = .7; t.wtV = 390; t.mvSafe = Math.max(t.mvSafe, .7); trait('dodge', t, { b: f });
    }
  };
  M.abduct = {
    name: '牽引光束', text: '飛到對手頭上打出光束把他吸起來，帶著飄一段，然後——放手。', wind: .2, max: 1.9, reach: [-12, 175],
    step(t, f, dt, T) {
      if (!t.mvA) { t.wtH = Math.min(64, T * 330); t.wtV = 0; const [ux, uy, d] = to(t, f.x + f.vx * .08, f.y + f.vy * .08); go(t, ux, uy, Math.min(330, d * 9), 12, dt); if (T < .2 || d > 20 || !free(f) || lost(f)) return T > .85; t.mvA = 1; t.mvY = T; t.mvX = Math.atan2(H / 2 - t.y, W / 2 - t.x) + rnd(-1.2, 1.2); shove(t, f, 0, 0, 0, { drain: .3, k: 'caught' }); part(t, f, 1); return false; }
      if (lost(f)) return true; const q = T - t.mvY, p = Math.min(1, q / .78); t.wtH = 64 + 46 * smooth(p); t.wtV = 0; go(t, Math.cos(t.mvX), Math.sin(t.mvX), 135 * Math.sin(Math.PI * p), 9, dt); grip(f, t.x, t.y, 20, dt, 74 * smooth(p)); f.mvSafe = Math.max(f.mvSafe, .1); take(f, .5 * dt);
      if (p < 1) return false; letGo(f); f.wtH = 70; f.wtV = -470; part(t, f, 9); const a = Math.random() * TAU; shove(t, f, Math.cos(a), Math.sin(a), 46, { drain: 1.15, high: 1, k: 'drop' }); f.wtV = -470; t.wtV = 120; t.vx = -Math.cos(a) * 120; t.vy = -Math.sin(a) * 120; return true;
    },
    end(t) { if (t.wtH > 60) t.wtV = Math.min(t.wtV, 60); }
  };
  M.triangle = {
    name: '三角光網', big: 1, text: '三架小飛碟拉出一座光線三角陣，越縮越小；對手碰到光網就被彈回來，最後整個吊起來砸下。', wind: .55, max: 3.4, ctl: 0,
    start(t, f) { const q = inside({ x: f.x + f.vx * .18, y: f.y + f.vy * .18 }, 100); zone(t, { k: 'triangle', x: q.x, y: q.y, r: 132, a: Math.random() * TAU, life: 3.3, cd: 0, n: 0 }); },
    step(t, f, dt, T) {
      const z = t.mvZones.find(q => q.k === 'triangle'); if (!z) return true; if (!t.mvA) {
        z.a += dt * (.5 + 1.1 * T); z.r = lerp(132, 52, smooth((T - .3) / 1.75)); if (T < 2.1) return false; if (lost(f) || !free(f) || mag(f.x - z.x, f.y - z.y) > z.r + f.r) { z.life = Math.min(z.life, z.age + .2); return true; } t.mvA = 1; t.mvK = T; part(t, f, 1); return false;
      }
      if (lost(f)) return true; const p = Math.min(1, (T - t.mvK) / .62); z.a += dt * 7 * p; grip(f, z.x, z.y, 16, dt, 105 * smooth(p)); if (p < 1) return false; letGo(f); f.wtH = 100; f.wtV = -560; const a = Math.random() * TAU; part(t, f, 9); shove(t, f, Math.cos(a), Math.sin(a), 92, { drain: 1.5, high: 1, k: 'drop' }); f.wtV = -560; z.life = z.age + .08; return true;
    },
    end(t) { for (const z of t.mvZones) if (z.k === 'triangle') z.life = Math.min(z.life, z.age + .15); }
  };
  ZONES.triangle = (t, z, f, dt) => {
    z.cd = Math.max(0, z.cd - dt); if (z.age < .28 || lost(f) || f.mvHeld > 0 || f.wtH > 40) return; const m = z.r * .5 - f.r * .55;                                   // the three lines lie half a radius from the middle
    for (let i = 0; i < 3; i++) {
      const a = z.a + Math.PI / 3 + i * TAU / 3, nx = Math.cos(a), ny = Math.sin(a), d = (f.x - z.x) * nx + (f.y - z.y) * ny - m; if (d < 0 || d > 34) continue; f.x -= nx * d * .35; f.y -= ny * d * .35; const vn = f.vx * nx + f.vy * ny; if (vn > 0) { f.vx -= nx * vn * 1.8; f.vy -= ny * vn * 1.8; } f.mvSafe = Math.max(f.mvSafe, .2);
      if (z.cd <= 0 && z.n < 6) { z.cd = .24; z.n++; shove(t, f, -nx, -ny, 30, { drain: .40, hop: 14, id: 'triangle', k: 'laser', n: z.n, x: f.x + nx * f.r, y: f.y + ny * f.r }); } return;
    }
  };

  /* ======================================== 彈簧拳王 ======================================== */
  TRAITS.boxer = {
    name: '壓縮反擊', text: '挨兩拳都在壓彈簧，第三下整顆拳套轟出去，自己也被後座力推開。',
    step(t, f, dt) {
      if (t.trB > 0) t.trB -= dt; if (!(t.trT > 0)) return; t.trT -= dt; if (t.trT > 0) return; t.trN = 0; t.trB = .26; const ok = f && !lost(f) && !(f.mvHeld > 0) && gapOf(t, f) < 62, [ux, uy] = f ? to(t, f.x, f.y) : [1, 0]; trait('punch', t, { b: f, ux, uy, n: ok ? 1 : 0 }); if (!ok) return;
      shove(t, f, ux, uy, 78, { drain: .80, hop: 52, id: 'counter', k: 'glove' }); t.vx -= ux * 62; t.vy -= uy * 62;
    },
    touch(t, f, nx, ny, v) { if (v < 34 || t.trT > 0 || t.trB > 0 || t.mvPh === 2) return; t.trN++; trait('wind', t, { b: f, n: t.trN }); if (t.trN > 2) t.trT = .07; }
  };
  M.jabs = {
    name: '左右刺拳', text: '左、右、再一記重直拳，拳拳朝臉。', wind: .1, max: 1.1, reach: [-10, 84],
    step(t, f, dt, T) {
      const [ux, uy, d] = to(t, f.x, f.y), gap = d - t.r - f.r; go(t, ux, uy, clamp((gap - 22) * 9, -90, 235), 13, dt); if (t.mvN < 3 && T > [.05, .24, .50][t.mvN]) { const n = ++t.mvN; t.mvK = n % 2 ? 1 : -1; t.mvX = ux; t.mvY = uy; t.mvA = T; part(t, f, n); if (gap < 66 && !lost(f)) shove(t, f, ux, uy, n > 2 ? 76 : 19, { drain: n > 2 ? .72 : .34, hop: n > 2 ? 48 : 0, n, k: 'jab' }); if (n > 2) { t.vx -= ux * 40; t.vy -= uy * 40; } } return T > .72;
    }
  };
  M.uppercut = {
    name: '上鉤拳KO', big: 1, text: '貼上去一輪腹部連打，一記上鉤拳把對手打上天，等他掉下來再補一發直拳。', wind: .5, max: 3,
    step(t, f, dt, T) {
      const [ux, uy, d] = to(t, f.x, f.y), gap = d - t.r - f.r;
      if (!t.mvA) { const [ax, ay] = ahead(t, f, 345); go(t, ax, ay, 345, 15, dt); if (gap < 9 && free(f) && !lost(f)) { t.mvA = 1; t.mvY = T; part(t, f, 1); } return T > .95; }
      if (lost(f)) return true; const q = T - t.mvY;
      if (t.mvA === 1) {
        go(t, ux, uy, clamp((gap - 4) * 14, -80, 260), 18, dt); f.mvStun = Math.max(f.mvStun, .1); go(f, ux, uy, 44, 9, dt); if (t.mvN < 4 && q > .05 + t.mvN * .115) { t.mvN++; t.mvK = t.mvN % 2 ? 1 : -1; shove(t, f, ux, uy, 9, { drain: .26, n: t.mvN, k: 'body' }); }
        if (q < .62) return false; t.mvA = 2; t.mvY = T; part(t, f, 6); shove(t, f, ux, uy, 34, { drain: .75, k: 'upper' }); f.wtH = Math.max(f.wtH, 1); f.wtV = 545; f.mvStun = Math.max(f.mvStun, 1); f.vx = ux * 62; f.vy = uy * 62; return false;
      }
      f.mvStun = Math.max(f.mvStun, .1); f.mvSafe = Math.max(f.mvSafe, .1); brake(f, 1.5, dt); const D = t.r + f.r + 24; go(t, ux, uy, clamp((d - D) * 8, -160, 260), 12, dt);
      if (f.wtV > 0 || f.wtH > 24) return q > 1.5; t.mvN = 9; t.mvK = 1; f.wtH = Math.min(f.wtH, 20); f.wtV = 0; part(t, f, 9); if (gap < 66) shove(t, f, ux, uy, 178, { drain: 1.2, hop: 70, k: 'ko' }); t.vx -= ux * 80; t.vy -= uy * 80; return true;
    }
  };

  const T = window.ArenaBalance?.TUNE.trim; if (T) Object.assign(T, { pudding: 1.084, puffer: 1.009, octopus: 0.955, rabbit: 0.921, train: 1.234, lion: 1.063, rocket: 1.049, ninja: 0.830, saucer: 0.965, boxer: 1.103 });   // see battle-balance.js
  window.ArenaTops19 = { ROSTER, keys: Object.keys(ROSTER) };
  if (typeof renderPanel === 'function') for (const id of ['p1', 'p2']) renderPanel(id);
  document.documentElement.dataset.arenaTops = 'v19';
})();
