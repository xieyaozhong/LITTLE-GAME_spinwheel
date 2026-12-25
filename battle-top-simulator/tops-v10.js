/* Tops V10 — ten new tops, each with a trait nobody else has, a 戰技 and an 絕招.
     雙極磁輪  a magnetic field that changes sides: it pulls, then it pushes
     織命蛛后  threads between itself and the rival; whoever runs into one sticks
     彈甲犰狳  walls make it faster, and every bounce is saved up for the next blow
     遁地鑽王  a drill: every touch bites, and it goes underground
     金尾毒蠍  poison that builds up with every touch
     千瓣蓮華  three layers of petals take the heavy blows and grow back
     震天雷鼓  every clash is a beat, the fourth beat is a shock wave
     破浪舵輪  guns at its sides, and an anchor to swing round
     雙月界門  leaves the arena on one side and comes back on the other
     命運輪盤  whatever the wheel stops at
   Physics only, in the way of moves-v9.js: inside the fixed step, deterministic maths (Math.* is looked up on every
   call), the shared battle random stream, and plain events for picture and sound:
     trait {k, a, b, n, x, y …}   something a trait did */
(() => {
  const MV = window.ArenaMoves, Shapes = window.ArenaShapes; if (!MV || !Shapes) return;
  const { M, SETS, TRAITS, ZONES } = MV, { TAU, L, lerp, smooth, fx, dist, to, ahead, open, free, side, boost, go, brake, carry, spinUp, take, setMass, shove, shock, shot, zone, part, dashes, dashDone } = MV.kit;
  const share = f => Math.pow(1.5 / (f.mass || 1.5), .8);                                                // how much of a steady push a top of its weight feels
  const trait = (k, a, o = {}) => fx({ type: 'trait', k, a, x: a.x, y: a.y, ...o });
  const inside = (o, r) => { const dx = o.x - W / 2, dy = o.y - H / 2, d = mag(dx, dy) || 1, m = outerR - r; if (d > m) { o.x = W / 2 + dx / d * m; o.y = H / 2 + dy / d * m; } return o; };
  const place = t => { t.zone = mag(t.x - W / 2, t.y - H / 2) > innerR ? 'outer' : 'inner'; t.rimCooldown = Math.max(t.rimCooldown, .15); };

  /* ======================================== who they are ======================================== */
  const ROSTER = {
    polarMagnet: { name: '雙極磁輪', en: 'Polar Magnet', combo: '2-60 Taper', rank: '吸斥交替・電磁加速', type: 'balance', a: 84, d: 86, s: 91, w: 92, b: 90, spin: 'R', shape: 'magnet', primary: '#e8383d', secondary: '#2a6df4', accent: '#ffc58a', metal: '#dde5ee' },
    silkMatron: { name: '織命蛛后', en: 'Silk Matron', combo: '8-55 Point', rank: '結網設伏・步步進逼', type: 'defense', a: 72, d: 90, s: 88, w: 84, b: 86, spin: 'L', shape: 'spider', primary: '#4a2f78', secondary: '#c4f24a', accent: '#f3ecff', metal: '#cfd3e6' },
    ricochetArmadillo: { name: '彈甲犰狳', en: 'Ricochet Armadillo', combo: '9-50 Ball', rank: '越彈越快・厚甲滾撞', type: 'defense', a: 68, d: 92, s: 82, w: 88, b: 91, spin: 'R', shape: 'armadillo', primary: '#c98a3a', secondary: '#1f9c94', accent: '#ffe6b8', metal: '#e6d9c4' },
    burrowDrill: { name: '遁地鑽王', en: 'Burrow Drill', combo: '3-55 Flat', rank: '破甲鑽擊・地底突襲', type: 'attack', a: 92, d: 72, s: 74, w: 90, b: 74, spin: 'R', shape: 'drill', primary: '#ff7a14', secondary: '#39424f', accent: '#ffe08a', metal: '#cfd8e2' },
    amberScorpion: { name: '金尾毒蠍', en: 'Amber Scorpion', combo: '3-60 Flat', rank: '層層蠍毒・鉗刺連環', type: 'attack', a: 86, d: 74, s: 78, w: 86, b: 78, spin: 'L', shape: 'scorpion', primary: '#e6a11c', secondary: '#2b2333', accent: '#c05bff', metal: '#e9dcc0' },
    lotusBloom: { name: '千瓣蓮華', en: 'Lotus Bloom', combo: '8-60 Ball', rank: '瓣甲護身・蓮台回轉', type: 'stamina', a: 58, d: 84, s: 92, w: 82, b: 90, spin: 'R', shape: 'lotus', primary: '#ff9cc2', secondary: '#1f8a5f', accent: '#ffe39a', metal: '#f3eef6' },
    thunderDrum: { name: '震天雷鼓', en: 'Thunder Drum', combo: '8-65 Taper', rank: '四拍震波・落雷收尾', type: 'balance', a: 80, d: 88, s: 87, w: 93, b: 92, spin: 'R', shape: 'drum', primary: '#b3202a', secondary: '#f0b83c', accent: '#fff1cf', metal: '#d8c9a8' },
    corsairHelm: { name: '破浪舵輪', en: 'Corsair Helm', combo: '8-60 Flat', rank: '側舷火砲・拋錨迴旋', type: 'attack', a: 91, d: 76, s: 80, w: 88, b: 78, spin: 'L', shape: 'corsair', primary: '#8a4a22', secondary: '#17406b', accent: '#f4cf83', metal: '#dcd6c8' },
    moonGate: { name: '雙月界門', en: 'Moongate', combo: '2-70 Taper', rank: '穿牆回返・無盡墜落', type: 'balance', a: 80, d: 82, s: 88, w: 84, b: 87, spin: 'L', shape: 'gate', primary: '#3a3f9e', secondary: '#dfe8ff', accent: '#ffd06a', metal: '#cdd8f2' },
    fortuneWheel: { name: '命運輪盤', en: 'Fortune Wheel', combo: '12-60 Ball', rank: '輪盤定勝負・金幣雨', type: 'balance', a: 80, d: 84, s: 90, w: 86, b: 91, spin: 'R', shape: 'roulette', primary: '#e9b52c', secondary: '#c4223c', accent: '#fff4d2', metal: '#f0dfae' }
  };
  for (const [key, { en, ...c }] of Object.entries(ROSTER)) metaPresets[key] = { label: `[新] ${c.name}｜${en}`, tier: 'NEW', englishName: en, ...c };

  /* the outline of their blades: what is seen is what hits (see top-shapes.js) */
  Object.assign(Shapes.defs, {
    magnet: { n: 2, mat: 'heavy', line: true, pts: [[0, .84], [.05, .97], [.13, 1], [.23, .97], [.28, .84], [.40, .78], [.50, .76], [.55, .84], [.60, .97], [.68, 1], [.78, .97], [.83, .84], [.92, .80]] },
    spider: { n: 8, mat: 'metal', line: true, pts: [[0, .68], [.26, .70], [.40, .86], [.52, 1], [.60, .95], [.70, .72]] },
    armadillo: { n: 9, mat: 'stone', pts: [[0, .925], [.30, .97], [.62, 1], [.86, .985], [.95, .93]] },
    drill: { n: 3, mat: 'metal', pts: [[0, .72], [.24, .80], [.48, .91], [.66, 1], [.74, .97], [.84, .77]] },
    scorpion: { n: 3, mat: 'metal', pts: [[0, .74], [.12, .86], [.21, .90], [.30, .80], [.46, .82], [.62, .96], [.69, 1], [.76, .93], [.86, .75]] },
    lotus: { n: 8, mat: 'glass', pts: [[0, .86], [.22, .95], [.50, 1], [.78, .95]] },
    drum: { n: 8, mat: 'wood', pts: [[0, .82], [.14, .93], [.32, .99], [.50, 1], [.68, .99], [.86, .93]] },
    corsair: { n: 8, mat: 'wood', line: true, pts: [[0, .82], [.36, .82], [.41, .95], [.46, 1], [.54, 1], [.59, .95], [.64, .82]] },
    gate: { n: 2, mat: 'crystal', pts: [[0, .76], [.10, .84], [.26, .94], [.44, 1], [.60, .985], [.72, .90], [.80, .77], [.90, .75]] },
    roulette: { n: 12, mat: 'metal', line: true, pts: [[0, .955], [.38, .955], [.44, 1], [.56, 1], [.62, .955]] }
  });
  Object.assign(SETS, { magnet: ['flip', 'rail'], spider: ['spit', 'web'], armadillo: ['roll', 'pinball'], drill: ['bore', 'burrow'], scorpion: ['sting', 'pincers'], lotus: ['whorl', 'bloom'], drum: ['paradiddle', 'thunder'], corsair: ['broadside', 'anchor'], gate: ['slip', 'abyss'], roulette: ['dice', 'jackpot'] });

  /* ======================================== 雙極磁輪 ======================================== */
  TRAITS.magnet = {
    name: '磁場換極', text: '每隔四秒換一次極：紅極把附近的對手吸過來，藍極把他推開。',
    init(t) { t.trN = 0; t.trT = 3.4; },
    step(t, f, dt) {
      t.trT -= dt; if (t.trT <= 0) { t.trN = 1 - t.trN; t.trT = 4.2; trait('pole', t, { n: t.trN }); }
      if (!f || !open(f) || f.timeFrozenBy || f.mvHeld > 0 || t.mvPh === 2 || (f.wtH || 0) > 40) return;
      const [ux, uy, d] = to(t, f.x, f.y), R = 220; if (d > R) return; const F = (t.trN ? 170 : -150) * (1 - d / R) * dt; f.vx += ux * F * share(f); f.vy += uy * F * share(f); t.vx -= ux * F * .45; t.vy -= uy * F * .45;
    }
  };
  M.flip = {
    name: '極性彈射', text: '強力磁吸把對手拉到身邊，瞬間換極把他彈飛。', wind: .12, max: 1, reach: [18, 200],
    step(t, f, dt, T) {
      if (f.timeFrozenBy || !open(f)) return true; const [ux, uy, d] = to(t, f.x, f.y);
      if (T < .55 && d - t.r - f.r > 6) { f.mvStun = Math.max(f.mvStun, .08); go(f, -ux, -uy, 325, 8 * share(f), dt); go(t, ux, uy, 120, 7, dt); f.ixQuiet = 0; return false; }
      if (t.c.shape === 'magnet') { t.trN = 1; t.trT = 3; } part(t, f, 1); shove(t, f, ux, uy, 116, { drain: 1.25, hop: 55, k: 'pole' }); t.vx -= ux * 75; t.vy -= uy * 75; return true;
    }
  };
  M.rail = {
    name: '電磁軌道砲', big: 1, text: '鋪出兩條磁軌，一段段把自己加速成砲彈，射穿對手。', wind: .55, max: 1.2,
    aim(t, f) { if (t.mvT < .44) { const [ux, uy] = ahead(t, f, 470); t.mvX = ux; t.mvY = uy; } },
    start(t) { setMass(t, 1.5); zone(t, { k: 'rails', x: t.x, y: t.y, ux: t.mvX, uy: t.mvY, r: 24, life: 1.05 }); },
    step(t, f, dt, T) {
      go(t, t.mvX, t.mvY, 220 + 340 * Math.min(1, T / .5), 24, dt); if (t.mvN < 3 && T > .06 + t.mvN * .13) { t.mvN++; part(t, f, t.mvN); }
      const cx = t.x - W / 2, cy = t.y - H / 2, d = mag(cx, cy) || 1; return (t.mvK && T - t.mvA > .2) || (T > .16 && d > outerR - 54 && t.mvX * cx + t.mvY * cy > 0);
    },
    hit(t, f, nx, ny) { if (t.mvK) return false; t.mvK = 1; t.mvA = t.mvT; shove(t, f, t.mvX * .85 + nx * .15, t.mvY * .85 + ny * .15, 58 + mag(t.vx, t.vy) * .12, { drain: 2.3, hop: 75, k: 'rail' }); return false; }
  };

  /* ======================================== 織命蛛后 ======================================== */
  TRAITS.spider = {
    name: '隨行結網', text: '邊走邊在自己和對手之間拉絲，對手撞上去就被黏住一下。',
    init(t) { t.trT = 2.4; },
    step(t, f, dt) {
      t.trT -= dt; if (t.trT > 0 || !f || t.mvPh || t.wtH > 3 || f.timeFrozenBy) return; const [ux, uy, d] = to(t, f.x, f.y); if (d < t.r + f.r + 30 || d > 280) { t.trT = .2; return; }
      const old = t.mvZones.filter(z => z.k === 'silk'); if (old.length > 2) old[0].life = old[0].age; const k = t.r + 15; t.trT = 3.3; zone(t, { k: 'silk', x: t.x + ux * k, y: t.y + uy * k, ux: -uy, uy: ux, r: 60, life: 8, arm: .2 }).id = 'silk';
    }
  };
  ZONES.silk = (t, z, f) => {
    if (z.age < z.arm || !free(f) || f.wtH > 8 || f.timeFrozenBy) return; const dx = f.x - z.x, dy = f.y - z.y; if (Math.abs(dx * z.ux + dy * z.uy) > z.r + f.r * .3 || Math.abs(dy * z.ux - dx * z.uy) > f.r * .6) return;
    f.vx *= .36; f.vy *= .36; f.mvStun = Math.max(f.mvStun, .28); take(f, .55); f.ixQuiet = 0; z.life = z.age; t.ixLungeCd = Math.min(t.ixLungeCd, .05); const [ux, uy] = to(t, f.x, f.y); fx({ type: 'mvHit', a: t, b: f, id: 'silk', k: 'silk', n: 0, x: f.x, y: f.y, ux, uy, dv: 24 });
  };
  M.spit = {
    name: '黏絲彈索', text: '射出蛛絲把對手黏在原地，跑多遠都會被彈回來。', wind: .14, max: .62, reach: [22, 225],
    start(t, f) { const [ux, uy] = ahead(t, f, 520); shot(t, { k: 'silkball', x: t.x + ux * t.r, y: t.y + uy * t.r, vx: ux * 520, vy: uy * 520, r: 12, life: .5 }); },
    shot(t, f) { f.vx *= .3; f.vy *= .3; shove(t, f, 0, 0, 0, { drain: .5, k: 'stick' }); zone(t, { k: 'tether', x: f.x, y: f.y, r: 26, life: 1.9 }); t.ixLungeCd = Math.min(t.ixLungeCd, .2); },
    step(t, f, dt, T) { brake(t, 2, dt); return T > .06 && !t.mvShots.some(s => s.k === 'silkball'); }
  };
  ZONES.tether = (t, z, f, dt) => {
    if (!open(f) || f.timeFrozenBy || f.mvHeld > 0) return; const [ux, uy, d] = to(f, z.x, z.y); if (d <= z.r) return; const q = Math.min(1, (d - z.r) / 44), away = -(f.vx * ux + f.vy * uy), k = away > 0 ? away * (1 - Math.exp(-6 * dt)) : 0;
    f.vx += ux * (1650 * q * dt + k); f.vy += uy * (1650 * q * dt + k); take(f, .85 * q * dt); f.ixQuiet = 0; f.mvStun = Math.max(f.mvStun, .05);
  };
  M.web = {
    name: '八方羅網', big: 1, text: '在對手腳下張開大網黏住他，蛛后沿著絲線連撲三次。', wind: .5, max: 2.9,
    start(t, f) { zone(t, { k: 'web', x: f.x + f.vx * .16, y: f.y + f.vy * .16, r: 112, life: 2.8 }); t.mvY = side(t, f); },
    step(t, f, dt, T) { return dashes(t, f, dt, T, 3, { v: 365, swing: .38, first: .34, R: 66 }); },
    hit(t, f, nx, ny) { if (!t.mvA) return false; const n = t.mvN + 1, last = n > 2; shove(t, f, nx, ny, last ? 88 : 24, { drain: last ? 1.5 : .85, hop: last ? 70 : 0, k: 'fangs', n }); dashDone(t, t.mvT); return last; }
  };
  ZONES.web = (t, z, f, dt) => { if (z.age < .15 || f.wtH > 6 || !open(f) || f.timeFrozenBy || mag(f.x - z.x, f.y - z.y) > z.r + f.r * .3) return; brake(f, 3.8, dt); f.mvStun = Math.max(f.mvStun, .06); take(f, .35 * dt); };

  /* ======================================== 彈甲犰狳 ======================================== */
  const bounced = (t, vx, vy, least) => { const v0 = Math.min(330, mag(vx, vy) * 1.01), v1 = mag(t.vx, t.vy) || 1; if (v0 > v1) { t.vx *= v0 / v1; t.vy *= v0 / v1; } if (mag(vx, vy) > least && t.trN < 3) { t.trN++; trait('coil', t, { n: t.trN }); } };
  TRAITS.armadillo = {
    name: '彈性甲殼', text: '撞牆不減速，還會存下彈勁，下一次撞擊更重。（最多三層）',
    wall(t, nx, ny, out, vx, vy) { bounced(t, vx, vy, 70); }, ridge(t, nx, ny, out, vx, vy) { bounced(t, vx, vy, 95); },
    touch(t, f, nx, ny, v) { const n = t.trN; if (!n || v < 40 || t.mvPh === 2) return; t.trN = 0; shove(t, f, nx, ny, 10 + 12 * n, { drain: .1 + .15 * n, hop: 18 * n, id: 'coil', k: 'coil', n }); }
  };
  M.roll = {
    name: '縮甲滾撞', text: '縮成一顆又重又硬的球滾過去，撞上也幾乎不掉轉速。', wind: .16, max: 1.15, reach: [20, 220], start(t) { setMass(t, 1.45); },
    step(t, f, dt, T) { const [ux, uy] = ahead(t, f, 280); go(t, ux, uy, 205 + 90 * Math.min(1, T / .4), T < .5 ? 8 : 4, dt); },
    hit(t, f, nx, ny) { shove(t, f, nx, ny, 48, { drain: .5, hop: 40, k: 'shell' }); return ++t.mvN >= 2; }
  };
  M.pinball = {
    name: '彈珠連環', big: 1, text: '化成彈珠在場邊來回彈射，一次比一次快，一次比一次重。', wind: .45, max: 3.4,
    start(t, f) { const [ux, uy] = ahead(t, f, 420); t.mvX = ux; t.mvY = uy; setMass(t, 1.15); },
    step(t, f, dt) {
      const v = 350 + 22 * t.mvN, cx = t.x - W / 2, cy = t.y - H / 2, d = mag(cx, cy) || 1, nx = cx / d, ny = cy / d, out = t.mvX * nx + t.mvY * ny, m = outerR - t.r - 9; t.mvA = Math.max(0, t.mvA - dt);
      if (d > m && out > 0) {                                                                            // off the wall, and a good deal toward the rival
        const [ax, ay] = ahead(t, f, v); let rx = (t.mvX - 2 * out * nx) * .45 + ax * .8, ry = (t.mvY - 2 * out * ny) * .45 + ay * .8; const q = rx * nx + ry * ny + .3; if (q > 0) { rx -= nx * q; ry -= ny * q; } const k = mag(rx, ry) || 1; t.mvX = rx / k; t.mvY = ry / k; t.x = W / 2 + nx * m; t.y = H / 2 + ny * m; if (++t.mvN > 6) return true; part(t, f, t.mvN);
      }
      t.vx = t.mvX * v; t.vy = t.mvY * v; boost(t, v); place(t);
    },
    hit(t, f, nx, ny) {
      if (t.mvA > 0) return false; t.mvA = .16; t.mvK++; shove(t, f, nx, ny, 32 + 7 * t.mvN, { drain: .36 + .07 * t.mvN, hop: 30 + 10 * t.mvN, n: t.mvK, k: 'shell' });
      const q = t.mvX * nx + t.mvY * ny; if (q > 0) { t.mvX -= 1.9 * q * nx; t.mvY -= 1.9 * q * ny; const k = mag(t.mvX, t.mvY) || 1; t.mvX /= k; t.mvY /= k; } return t.mvK >= 3;
    }
  };

  /* ======================================== 遁地鑽王 ======================================== */
  TRAITS.drill = {
    name: '破甲鑽頭', text: '碰到就鑽：每次接觸都多刮一截轉速，也更容易把對手的棘輪鑽鬆。',
    touch(t, f, nx, ny, v) { if (v < 30 || !open(f) || f.mvGuard > 0) return; const k = clamp(v / 200, .2, 1.3); take(f, .30 * k); f.burstMeter += (window.arenaBurstGain || ((_, g) => g))(f, 5 * k * (112 - (f.c.b || 70)) / 42); trait('bite', t, { b: f, n: k, x: f.x - nx * f.r, y: f.y - ny * f.r, ux: nx, uy: ny }); }
  };
  M.bore = {
    name: '貼身鑽擊', text: '貼上去頂著對手猛鑽，鑽夠了再一把頂開。', wind: .1, max: 1.15, reach: [-8, 92],
    step(t, f, dt, T) {
      const [ux, uy, d] = to(t, f.x, f.y); if (!t.mvA) { go(t, ux, uy, 335, 16, dt); if (d - t.r - f.r < 5) { t.mvA = 1; t.mvY = T; part(t, f, 1); } return T > .5; }
      if (!open(f) || f.timeFrozenBy) return true; const q = T - t.mvY; f.mvStun = Math.max(f.mvStun, .08); go(t, ux, uy, 128, 14, dt); go(f, ux, uy, 108, 9, dt); f.ixQuiet = 0;
      if (q > t.mvN * .095 && t.mvN < 5) { t.mvN++; shove(t, f, ux, uy, 7, { drain: .27, n: t.mvN, k: 'bore' }); } if (q > .52) { shove(t, f, ux, uy, 64, { drain: .3, hop: 40, k: 'pierce' }); return true; }
    }
  };
  M.burrow = {
    name: '遁地突襲', big: 1, text: '鑽進地底，土堆一路追到對手腳下，破土而出把他頂上天。', wind: .4, max: 2.4,
    start(t) { t.mvGhost = 1; },
    step(t, f, dt, T) {
      if (!t.mvA) {
        t.mvSink = Math.min(1, T / .24); const [ux, uy, d] = to(t, f.x + f.vx * .1, f.y + f.vy * .1); go(t, ux, uy, Math.min(345, d * 7 + 15), 9, dt); t.mvSafe = Math.max(t.mvSafe, .5);
        if ((T > .62 && d < 16) || T > 1.55) { t.mvA = 1; t.mvY = T; part(t, f, 1); } return false;
      }
      brake(t, 16, dt); if (T - t.mvY < .24) return false; t.mvSink = 0; t.mvGhost = 0; t.wtH = .7; t.wtV = 250; part(t, f, 2); shock(t, t.x, t.y, 66, 40, 120, { drain: 2.2, hop: 330, k: 'erupt' }); return true;
    }
  };

  /* ======================================== 金尾毒蠍 ======================================== */
  const venom = (t, f, n) => { t.trFoe = f; t.trN = Math.min(5, t.trN + n); t.trT = 6; trait('venom', t, { b: f, n: t.trN, x: f.x, y: f.y }); };
  TRAITS.scorpion = {
    name: '層層蠍毒', text: '每碰一下就注入一層毒，最多五層；毒一直磨掉轉速，六秒沒再碰到才散。',
    step(t, f, dt) { if (t.trFoe !== f) { t.trFoe = f; t.trN = 0; } if (!t.trN || !f) return; t.trT -= dt; if (t.trT <= 0) { t.trN = 0; return; } if (!f.timeFrozenBy) take(f, .08 * t.trN * dt); },
    touch(t, f, nx, ny, v) { if (v > 26 && open(f)) venom(t, f, 1); }
  };
  M.sting = {
    name: '尾針點刺', text: '尾巴越過頭頂閃電一刺，隔著距離也能下毒。', wind: .18, max: .4, reach: [4, 112],
    step(t, f, dt, T) { brake(t, 3, dt); if (T > .05 && !t.mvN) { t.mvN = 1; const [ux, uy, d] = to(t, f.x, f.y); t.mvX = ux; t.mvY = uy; if (d - t.r - f.r < 134 && shove(t, f, ux, uy, 40, { drain: .42, k: 'sting' })) venom(t, f, 2); else part(t, f, 1); } return T > .3; }
  };
  M.pincers = {
    name: '毒鉗絞刺', big: 1, text: '雙鉗夾住對手，尾針連刺三下灌滿毒，再甩出去。', wind: .45, max: 2.1,
    step(t, f, dt, T) {
      if (!t.mvA) { const [ux, uy] = ahead(t, f, 345); go(t, ux, uy, 345, 15, dt); return T > .9; }
      if (f.timeFrozenBy || !open(f)) return true; const q = T - t.mvY, k = 1 - Math.exp(-24 * dt), D = (t.r + f.r) * 1.02; t.mvX += t.mvK * 1.4 * dt; const c = Math.cos(t.mvX), s = Math.sin(t.mvX); brake(t, 6, dt);
      f.mvHeld = .05; f.mvStun = Math.max(f.mvStun, .1); f.x += (t.x + c * D - f.x) * k; f.y += (t.y + s * D - f.y) * k; inside(f, f.r * 1.2); f.vx = t.vx; f.vy = t.vy; f.ixQuiet = 0;
      if (t.mvN < 3 && q > .20 + t.mvN * .24) { t.mvN++; shove(t, f, c, s, 0, { drain: .75, n: t.mvN, k: 'sting' }); venom(t, f, 1); }
      if (q > .95) { f.mvHeld = 0; f.vx = f.vy = 0; shove(t, f, c, s, 168, { drain: .6, hop: 60, k: 'throw' }); return true; }
    },
    hit(t, f, nx, ny) { if (t.mvA) return false; t.mvA = 1; t.mvY = t.mvT; t.mvX = Math.atan2(ny, nx); t.mvK = side(f, t); shove(t, f, nx, ny, 0, { drain: .3, k: 'clamp' }); part(t, f, 1); return false; }
  };

  /* ======================================== 千瓣蓮華 ======================================== */
  TRAITS.lotus = {
    name: '三層瓣甲', text: '三層花瓣替本體挨重擊，每層擋一次，幾秒後再長回來。',
    init(t) { t.trN = 3; },
    step(t, f, dt) { if (t.trN >= 3) return; t.trT -= dt; if (t.trT <= 0) { t.trN++; t.trT = 6; trait('sprout', t, { n: t.trN }); } },
    touch(t, f, nx, ny, v, was) {
      if (v < 105 || t.trN < 1) return; t.trN--; t.trT = 6; if (Math.abs(t.omega) < Math.abs(was[2])) { t.omega += (was[2] - t.omega) * .8; t.spin = t.omega; } t.vx = lerp(t.vx, was[0], .4); t.vy = lerp(t.vy, was[1], .4); t.burstMeter = Math.max(0, t.burstMeter - 3);
      trait('petal', t, { b: f, n: t.trN, x: t.x + nx * t.r, y: t.y + ny * t.r, ux: nx, uy: ny });
    }
  };
  M.whorl = {
    name: '旋瓣刃', text: '八片花瓣旋轉飛散再收回來，去和回都會劃傷對手。', wind: .14, max: 1.35, ctl: 0, reach: [-10, 118],
    start(t) { zone(t, { k: 'petals', x: t.x, y: t.y, r: t.r, life: 1.2, cd: 0 }); }, step(t) { return !t.mvZones.some(z => z.k === 'petals'); }
  };
  ZONES.petals = (t, z, f, dt) => {
    z.x = t.x; z.y = t.y; z.r = t.r + 104 * Math.sin(Math.PI * Math.min(1, z.age / z.life)); z.cd -= dt; if (z.cd > 0 || f.wtH > 14 || !open(f) || f.timeFrozenBy) return; const [ux, uy, d] = to(z, f.x, f.y); if (Math.abs(d - z.r) > f.r * .85) return;
    z.cd = .32; const s = z.age < z.life * .5 ? 1 : -1; shove(t, f, ux * s, uy * s, s > 0 ? 36 : 28, { drain: .6, id: 'whorl', k: 'petal', n: s });                         // out they push, back they pull
  };
  M.bloom = {
    name: '滿開淨蓮', big: 1, text: '綻放成一座蓮台調息回轉，花瓣風暴把靠近的對手往外吹，最後一起炸開。', wind: .5, max: 3.1, ctl: 0, self: 1,
    start(t) { t.mvX = t.x; t.mvY = t.y; if (t.c.shape === 'lotus') t.trN = 3; zone(t, { k: 'lotus', x: t.x, y: t.y, r: 118, life: 2.8 }); },
    step(t, f, dt, T) {
      brake(t, 2.4, dt); const [ux, uy, d] = to(t, t.mvX, t.mvY); t.vx += ux * d * 7 * dt; t.vy += uy * d * 7 * dt; t.tilt += (t.baseTilt * .7 - t.tilt) * Math.min(1, 4 * dt); t.tiltVel *= Math.exp(-4 * dt); spinUp(t, .45 * dt);
      if (T < 2.7) return false; part(t, f, 1); shock(t, t.mvX, t.mvY, 124, 66, 165, { drain: 1.6, hop: 90, k: 'petal' }); return true;
    }
  };
  ZONES.lotus = (t, z, f, dt) => { const [ux, uy, d] = to(z, f.x, f.y); if (d > z.r + f.r * .4 || !open(f) || f.wtH > 20 || f.timeFrozenBy) return; const q = (1 - d / (z.r + f.r)) * share(f) * dt, s = L(t.omega); f.vx += (ux * 430 - uy * 200 * s) * q; f.vy += (uy * 430 + ux * 200 * s) * q; take(f, .45 * dt); f.ixQuiet = 0; };

  /* ======================================== 震天雷鼓 ======================================== */
  TRAITS.drum = {
    name: '四拍鼓點', text: '每撞一下算一拍，第四拍自動擂出一圈震波。',
    touch(t, f, nx, ny, v) { if (v < 28) return; t.trN = (t.trN + 1) % 4; trait('beat', t, { b: f, n: t.trN || 4 }); if (!t.trN) shock(t, t.x, t.y, 112, 44, 126, { drain: 1.25, hop: 60, id: 'beat', k: 'drum' }); }
  };
  M.paradiddle = {
    name: '雙槌急擂', text: '左右開弓連敲兩下，兩圈震波接連推出去。', wind: .12, max: .62, reach: [-10, 112],
    step(t, f, dt, T) { brake(t, 2, dt); if (t.mvN < 2 && T > t.mvN * .24) { t.mvN++; part(t, f, t.mvN); shock(t, t.x, t.y, 114, 26 + 10 * t.mvN, 62 + 24 * t.mvN, { drain: .6 + .18 * t.mvN, hop: 40, n: t.mvN, k: 'drum' }); } return T > .45; }
  };
  M.thunder = {
    name: '萬雷擂鼓', big: 1, text: '鼓點越敲越急，震得對手原地彈跳，最後一槌引下落雷。', wind: .5, max: 2.8,
    start(t) { t.mvK = .02; },
    step(t, f, dt, T) {
      brake(t, 2.2, dt); if (T > t.mvK && t.mvN < 8) {
        t.mvN++; t.mvK = T + lerp(.34, .13, t.mvN / 8); part(t, f, t.mvN); shock(t, t.x, t.y, 172, 9, 20 + 3 * t.mvN, { drain: .24, hop: 72, n: t.mvN, k: 'drum' });
        if (t.mvN === 8) { t.mvA = T; shot(t, { k: 'thunder', x: f.x + f.vx * .18, y: f.y + f.vy * .18, fall: .34, r: 42, dv: 150, drain: 2.3, hop: 170 }); }
      } return t.mvN >= 8 && T > t.mvA + .5;
    }
  };

  /* ======================================== 破浪舵輪 ======================================== */
  const ball = (t, ux, uy, id) => { shot(t, { k: 'ball', x: t.x + ux * t.r * 1.05, y: t.y + uy * t.r * 1.05, vx: ux * 410, vy: uy * 410, ux, uy, r: 10, life: .75, dv: 38, drain: .47, hop: 24 }).id = id; t.vx -= ux * 34; t.vy -= uy * 34; };
  TRAITS.corsair = {
    name: '側舷火砲', text: '對手從側面經過就自動開一砲，後座力把自己往反方向推。',
    init(t) { t.trT = 2.4; },
    step(t, f, dt) {
      t.trT -= dt; if (t.trT > 0 || !f || t.mvPh || !free(f) || f.timeFrozenBy || t.wtH > 4) return; const [ux, uy, d] = ahead(t, f, 410), v = mag(t.vx, t.vy) || 1; if (d < t.r + f.r + 22 || d > 220 || (v > 40 && Math.abs(t.vx * ux + t.vy * uy) / v > .64)) return;
      t.trT = 3.2; ball(t, ux, uy, 'cannon'); trait('fire', t, { ux, uy });
    }
  };
  M.broadside = {
    name: '舷側齊射', text: '三門砲依序開火，砲彈掃出一片扇形。', wind: .16, max: .6, reach: [26, 235],
    step(t, f, dt, T) { if (t.mvN < 3 && T > t.mvN * .1) { const [ux, uy] = ahead(t, f, 410), a = Math.atan2(uy, ux) + (t.mvN - 1) * .15; t.mvN++; t.mvX = Math.cos(a); t.mvY = Math.sin(a); ball(t, t.mvX, t.mvY, 'broadside'); part(t, f, t.mvN); } return T > .42; }
  };
  M.anchor = {
    name: '拋錨迴旋', big: 1, text: '把錨拋進地面，拉緊鎖鏈全速甩一大圈，掃飛路上的一切。', wind: .45, max: 2.5,
    start(t, f) {                                                                                         // the anchor lands beside the rival, so that the circle runs right through it
      const [ux, uy, d] = to(t, f.x, f.y), s = side(t, f), R = clamp(d * .6, 72, 100), z = inside({ x: f.x + f.vx * .2 + (ux * .35 - uy * s * .94) * R, y: f.y + f.vy * .2 + (uy * .35 + ux * s * .94) * R }, R + t.r + 10);
      t.mvX = z.x; t.mvY = z.y; t.mvN = R; t.mvA = Math.atan2(t.y - z.y, t.x - z.x); t.mvK = L((f.x - z.x) * -Math.sin(t.mvA) + (f.y - z.y) * Math.cos(t.mvA)); zone(t, { k: 'anchor', x: z.x, y: z.y, r: R, life: 2.4, cd: 0, n: 0 }); setMass(t, 1.35);
    },
    step(t, f, dt, T) {
      const z = t.mvZones.find(q => q.k === 'anchor'); if (!z) return true; z.cd = Math.max(0, z.cd - dt); const q = clamp((T - .2) / 1.3, 0, 1); if (T > .2) t.mvA += t.mvK * lerp(2.4, 5.7, smooth(q)) * dt;
      carry(t, t.mvX + Math.cos(t.mvA) * t.mvN, t.mvY + Math.sin(t.mvA) * t.mvN, 21, 640, dt); if (T > 1.95) { z.life = z.age; return true; }
    },
    hit(t, f, nx, ny) {
      const z = t.mvZones.find(q => q.k === 'anchor'); if (!z || z.cd > 0) return false; z.cd = .3; z.n++; const x = -Math.sin(t.mvA) * t.mvK * .8 + nx * .45, y = Math.cos(t.mvA) * t.mvK * .8 + ny * .45, m = mag(x, y) || 1; shove(t, f, x / m, y / m, 116, { drain: 1.4, hop: 55, n: z.n, k: 'sweep' }); return z.n >= 3;
    },
    end(t) { const z = t.mvZones.find(q => q.k === 'anchor'); if (z) z.life = Math.min(z.life, z.age + .05); }
  };

  /* ======================================== 雙月界門 ======================================== */
  TRAITS.gate = {
    name: '界門回返', text: '重重撞牆、快要飛出場外時打開月門，從對面衝回場內。（七秒一次）',
    hold: t => !(t.trT > 0), step(t, f, dt) { if (t.trT > 0) { t.trT -= dt; if (t.trT <= 0) trait('ready', t); } },
    wall(t, nx, ny, out, vx, vy) {
      if (t.trT > 0 || out < 115 || t.mvPh === 2) return; const x0 = t.x, y0 = t.y, R = outerR - t.r * 1.2 - 8, v0 = mag(vx, vy) || 1, v = clamp(v0, 200, 330); t.x = W / 2 - nx * R; t.y = H / 2 - ny * R; t.vx = vx / v0 * v; t.vy = vy / v0 * v; t.wtV = Math.min(t.wtV, 60); place(t); t.trT = 7;
      t.mvSafe = Math.max(t.mvSafe, .9); boost(t, v + 30); trait('gate', t, { x: x0, y: y0, ux: nx, uy: ny, x1: t.x, y1: t.y });
    }
  };
  M.slip = {
    name: '月影穿行', text: '跨進月門消失，下一瞬間從對手背後殺出來。', wind: .12, max: .95, reach: [26, 320],
    start(t) { t.mvGhost = 1; },
    step(t, f, dt, T) {
      if (t.mvA) { const [ux, uy] = ahead(t, f, 340); go(t, ux, uy, 340, 17, dt); return T - t.mvY > .5; } t.mvSink = Math.min(1, T / .14); brake(t, 9, dt); if (T < .24) return false;
      const v = mag(f.vx, f.vy), [ux, uy] = v > 60 ? [-f.vx / v, -f.vy / v] : to(t, f.x, f.y), D = t.r + f.r + 42, q = inside({ x: f.x + ux * D, y: f.y + uy * D }, t.r + 14); t.x = q.x; t.y = q.y; place(t); t.mvSink = 0; t.mvGhost = 0; t.mvA = 1; t.mvY = T; const [gx, gy] = to(t, f.x, f.y); t.vx = gx * 240; t.vy = gy * 240; part(t, f, 1); return false;
    },
    hit(t, f, nx, ny) { if (!t.mvA) return false; shove(t, f, nx, ny, 50, { drain: .85, k: 'moon' }); return true; }
  };
  M.abyss = {
    name: '無盡墜落', big: 1, text: '腳下的月門連著頭頂的月門，對手越掉越快，第三次落下時門關上了。', wind: .5, max: 3, ctl: 0,
    start(t, f) { zone(t, { k: 'gate', x: f.x + f.vx * .2, y: f.y + f.vy * .2, r: 42, life: 2.9 }); },
    step(t, f, dt, T) {
      const z = t.mvZones.find(q => q.k === 'gate'); if (!z) return true;
      if (!t.mvA) {                                                                                       // the gate looks for its prey; one that is quick enough gets away
        const k = 1 - Math.exp(-6 * dt); z.x += (f.x + f.vx * .08 - z.x) * k; z.y += (f.y + f.vy * .08 - z.y) * k; if (T > .24 && dist(z, f) < 32 && free(f) && !f.timeFrozenBy) { t.mvA = 1; t.mvK = T; shove(t, f, 0, 0, 0, { drain: .3, k: 'swallow' }); part(t, f, 1); } else if (T > 1.05) { z.life = z.age; return true; } return false;
      }
      if (f.timeFrozenBy || !open(f)) return true; const q = (T - t.mvK) / [.42, .34, .27][t.mvN], k = Math.min(1, 22 * dt); f.mvHeld = .05; f.mvStun = Math.max(f.mvStun, .1); f.x += (z.x - f.x) * k; f.y += (z.y - f.y) * k; f.vx = f.vy = 0; f.wtV = 0; f.ixQuiet = 0; take(f, 1.6 * dt);
      if (q < .25) { f.mvSink = clamp(q / .25, 0, 1); f.wtH = 0; } else { const h = Math.min(1, (q - .25) / .75); f.mvSink = 0; f.wtH = 150 * (1 - h * h) + .5; }
      if (q < 1) return false; t.mvN++; t.mvK = T; if (t.mvN < 3) { part(t, f, t.mvN + 1); return false; }
      z.life = z.age; f.mvHeld = 0; f.mvSink = 0; f.wtH = 1; f.wtV = -430; const a = Math.random() * TAU; part(t, f, 9); shove(t, f, Math.cos(a), Math.sin(a), 112, { drain: 3, high: 1, k: 'slam' }); return true;
    },
    end(t, f) { if (f) f.mvSink = 0; for (const z of t.mvZones) if (z.k === 'gate') z.life = Math.min(z.life, z.age + .05); }
  };

  /* ======================================== 命運輪盤 ======================================== */
  const FATE = ['', '猛擊', '護身', '回轉', '疾走', '倒楣'];
  TRAITS.roulette = {
    name: '命運輪轉', text: '輪盤每隔幾秒停一次：猛擊、護身、回轉、疾走，也可能抽到倒楣。', fate: FATE,
    init(t) { t.trT = 3; },
    step(t, f, dt) {
      t.trT -= dt; if (t.trT <= 0) {
        if (t.trN) { t.trN = 0; t.trT = 1.5; trait('spin', t); }                                          // the wheel turns again
        else { const r = Math.random(); t.trN = r < .24 ? 1 : r < .46 ? 2 : r < .66 ? 3 : r < .87 ? 4 : 5; t.trT = 5.2; if (t.trN === 3) spinUp(t, t.omega0 * .034); if (t.trN === 5) t.tiltVel += 1.2; trait('fate', t, { n: t.trN }); }
      }
      if (t.trN === 4 && f && !t.mvPh && !t.timeFrozenBy) { const [ux, uy] = to(t, f.x, f.y); t.vx += ux * 95 * dt; t.vy += uy * 95 * dt; }
    },
    touch(t, f, nx, ny, v, was) {
      if (v < 30) return; if (t.trN === 1) shove(t, f, nx, ny, 34, { drain: .7, hop: 20, id: 'fate', k: 'fate', n: 1 });
      else if (t.trN === 2 && Math.abs(t.omega) < Math.abs(was[2])) { t.omega += (was[2] - t.omega) * .75; t.spin = t.omega; t.burstMeter = Math.max(0, t.burstMeter - 4); trait('ward', t, { x: t.x + nx * t.r, y: t.y + ny * t.r, ux: nx, uy: ny }); }
    }
  };
  M.dice = {
    name: '擲骰突擊', text: '擲兩顆骰子再衝出去，點數越大撞得越重；擲出對子就把對手撞飛。', wind: .3, max: .75, reach: [22, 215],
    aim(t, f) { if (!t.mvK) { t.mvK = 1 + Math.floor(Math.random() * 6); t.mvN = 1 + Math.floor(Math.random() * 6); part(t, f, t.mvK * 10 + t.mvN); } },
    step(t, f, dt) { const v = 285 + (t.mvK + t.mvN) * 9, [ux, uy] = ahead(t, f, v); go(t, ux, uy, v, 16, dt); },
    hit(t, f, nx, ny) { const n = t.mvK + t.mvN, two = t.mvK === t.mvN; shove(t, f, nx, ny, (14 + n * 6) * (two ? 1.35 : 1), { drain: .25 + n * .075, hop: two ? 150 : 20, k: 'dice', n: two ? 1 : 0 }); return true; }
  };
  M.jackpot = {
    name: '三連大獎', big: 1, text: '拉下拉霸：中得越大，砸下來的金幣越多，三個七就是金幣雨。', wind: .8, max: 2.6, ctl: 0,
    start(t, f) { const r = Math.random(); t.mvK = r < .17 ? 3 : r < .62 ? 2 : 1; t.mvA = [0, 7, 10, 16][t.mvK]; part(t, f, 10 + t.mvK); if (t.mvK === 3) spinUp(t, t.omega0 * .04); },
    step(t, f, dt, T) {
      if (t.mvN < t.mvA && T > t.mvN * .085) { t.mvN++; const q = .42, s = t.mvK === 3 ? 24 : 32; shot(t, { k: 'coin', x: f.x + f.vx * q + rnd(-s, s), y: f.y + f.vy * q + rnd(-s, s), fall: q, r: 17, dv: 30, drain: .46, hop: 46, x0: t.x, y0: t.y }); }
      return t.mvN >= t.mvA && T > t.mvN * .085 + .45;
    }
  };

  const T = window.ArenaBalance?.TUNE.trim; if (T) Object.assign(T, { magnet: .950, spider: 1.021, armadillo: 1.107, drill: 1.103, scorpion: 1.102, lotus: 1.068, drum: .970, corsair: .957, gate: .975, roulette: .955 });   // see battle-balance.js
  /* two against two: which special cores they team up with, and what the pair is called */
  const R = window.__relayTeamSynergy, TEAMS = {
    enchantressSiren: { corsairHelm: '破浪航歌', lotusBloom: '蓮潮月影' }, skyPouncer: { moonGate: '月門天襲', ricochetArmadillo: '彈空俯衝', corsairHelm: '順風揚帆' }, bloodrageBerserker: { burrowDrill: '鑽地怒濤', amberScorpion: '毒怒穿心', thunderDrum: '戰鼓血怒' },
    twinNova: { polarMagnet: '磁星雙極', moonGate: '雙月星橋' }, chronoClockEmperor: { fortuneWheel: '命運時輪', thunderDrum: '鼓點秒針' }, taijiMysticWheel: { lotusBloom: '蓮華太極', ricochetArmadillo: '圓甲化勁' },
    sevenfoldSwordSovereign: { amberScorpion: '尾針劍印', silkMatron: '絲劍纏印', burrowDrill: '鑽鋒破印' }, omniObserver: { polarMagnet: '磁場解析', fortuneWheel: '賭局觀測' }, mirageChameleon: { silkMatron: '霧網潛伏', moonGate: '幻月穿霧' }
  };
  if (R?.definitions) for (const [core, list] of Object.entries(TEAMS)) for (const [key, name] of Object.entries(list)) { const d = R.definitions[core]; if (!d) continue; if (!d.partners.includes(key)) d.partners.push(key); if (R.variants) (R.variants[core] = R.variants[core] || {})[key] = name; }

  window.ArenaTops10 = { ROSTER, FATE, keys: Object.keys(ROSTER) };
  if (typeof renderPanel === 'function') for (const id of ['p1', 'p2']) renderPanel(id);                    // the lists on the page were written before these tops were there
  document.documentElement.dataset.arenaTops = 'v10';
})();
