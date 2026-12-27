/* Bonds V14 — two against two: any two tops make a team, and some pairs have a 羈絆 (bond).
   A bonded team fills a second gauge in battle, with time and with every clash. When it is full the player lets it go (the button
   under the arena); left alone it goes off by itself a few seconds later. Then the partner waiting outside really jumps into the
   arena, with its own model, weight and parts, and both tops carry out one joint move:
     夾擊 pincer  彈弓 sling   疊擊 tower   環繞 binary   護衛 guard   連擊 rally
     震地 quake   漩渦 vortex  拖網 sweep   砲擊 cannon   換位 decoy   跳馬 vault
   A partner that has already fallen can come back once more, cracked and slower, for a last joint move.
   Everything is physics inside the fixed 120 Hz step, on the shared battle random stream (Math.* is looked up on every call), so all
   devices of an online battle agree. The partner is a guest: it is not in `tops`, so it cannot win, lose or be hurt.
   For picture and sound (ArenaFXQueue), in the form of events that are there already:
     trait {k: 'bond', ph: ready | call | go | part | grind | gear | end}   a bond and its stages; a = the top in battle, g = the partner, b = the rival
     hit {a: the partner}                                                   the partner itself struck the rival
     mvHit {id: 'bond', k: 'b:' + kind}                                     a joint blow reached the rival
   window.ArenaBonds: LIST, KINDS, EL, of(a, b), view(team), press(team), begin(lineups), off(). */
(() => {
  const MV = window.ArenaMoves; if (!MV?.kit) return;
  const { TAU, L, lerp, smooth, turn, to, ahead, open, free, go, brake, carry, spinUp, take, setMass, shove, shock, zone, teamOf, alive, hold, fx } = MV.kit;
  const TUNE = {
    gauge: { start: 22, base: 5, again: 3.7, clash: 3.4, behind: 1.25 },    // % at the start, per second until the first and after it, per hard clash, for the side that is behind
    wait: 6,             // s a full gauge waits for the player before it goes off by itself
    apart: 1.8,          // s between two joint moves
    from: 7,             // s: not before both tops have met
    after: 2.5,          // s a newly launched top is left alone
    power: 1, spent: .85, give: 1.4,                                                   // strength of all of it; of a partner that has already fallen; rad/s of spin the partner hands over as it pushes off
    burst: [.3, .7]      // share of the burst damage in contacts meanwhile: for the bonded top, for the rival
  };
  const G = 1300;                                                            // how fast things fall here (contact-v3.js)

  /* ======================================== the pairs ======================================== */
  const LIST = [
    ['shark', 'whaleT1', '深海夾擊', 'pincer', 'water', '鯊魚從前、巨鯨從後，兩道浪把對手夾上半空。'],
    ['silver', 'tyrannoT1', '雙獸圍獵', 'pincer', 'beast', '銀狼繞背，暴龍堵住正面，同時撲上去咬住。'],
    ['omniObserver', 'fortuneWheel', '命運十字', 'pincer', 'gold', '算準落點再下注，兩顆在同一瞬間撞上。'],
    ['bloodrageBerserker', 'corsairHelm', '接舷狂襲', 'pincer', 'fire', '海盜船靠上來擋住退路，狂戰士從另一側殺到。'],

    ['ricochetArmadillo', 'silkMatron', '絲繩彈弓', 'sling', 'silk', '蛛絲拴住犰狳，甩滿一圈再放手射出去。'],
    ['phoenixT1', 'bloodrageBerserker', '焚血突擊', 'sling', 'fire', '抓著火翼迴旋加速，化成一團火砸向對手。'],
    ['custom', 'fortuneWheel', '自創奇蹟', 'sling', 'gold', '輪盤帶著你的陀螺轉到最快，賭上這一擊。'],
    ['tyrannoT1', 'dran', '龍尾迴旋', 'sling', 'beast', '咬住龍尾甩動整個身體，再順勢衝撞。'],

    ['knightT1', 'burrowDrill', '破陣衝車', 'tower', 'steel', '鑽王架在騎士背上，合成一台攻城衝車往前輾。'],
    ['woodenSage', 'custom', '初心同行', 'tower', 'wood', '疊在一起，用兩顆的重量一步一步推過去。'],
    ['cobalt', 'aero', '天馬龍騎', 'tower', 'wind', '龍騎士跨上天馬，帶著兩倍重量衝鋒。'],
    ['golemT1', 'rodBreaker', '岩座神兵', 'tower', 'earth', '獠牙站上岩石底座，誰碰到都會被頂開。'],

    ['dran', 'cobalt', '雙龍盤柱', 'binary', 'wind', '兩條龍互相纏繞，像迴旋刀一樣掃過對手。'],
    ['twinNova', 'polarMagnet', '磁星雙極', 'binary', 'magnet', '星核與磁極互相吸住，繞著共同的重心飛轉。'],
    ['aero', 'dran', '風龍共舞', 'binary', 'wind', '順風加速繞行，每轉半圈就輪到一顆出手。'],
    ['corsairHelm', 'fortuneWheel', '賭命航線', 'binary', 'gold', '舵輪咬著輪盤滾動，一路撞到底。'],

    ['wizard', 'lotusBloom', '聖蓮守陣', 'guard', 'petal', '蓮華擋在前面，把轉速一點一點傳給神杖。'],
    ['knightT1', 'sevenfoldSwordSovereign', '劍盾同盟', 'guard', 'steel', '一顆當盾一顆當劍，撞上來的都會被架開。'],
    ['lotusBloom', 'taijiMysticWheel', '蓮心太極', 'guard', 'petal', '繞著太極緩緩轉動，把來勢化掉、把轉速補回來。'],
    ['phoenixT1', 'lotusBloom', '涅槃蓮火', 'guard', 'fire', '火蓮貼著旋轉，傷痕癒合，轉速重新點燃。'],
    ['woodenSage', 'omniObserver', '古今見證', 'guard', 'wood', '看穿來路就先站過去，用木頭吸收衝擊。'],

    ['wizard', 'rodBreaker', '宿敵聯手', 'rally', 'light', '本來是死對頭，卻把對手當球來回打。'],
    ['rodBreaker', 'sevenfoldSwordSovereign', '斬鋼連閃', 'rally', 'steel', '一劍接一牙，左右輪流斬過去。'],
    ['golemT1', 'ricochetArmadillo', '滾石連彈', 'rally', 'earth', '岩壁和滾球，把對手夾在中間彈來彈去。'],
    ['omniObserver', 'chronoClockEmperor', '預知連擊', 'rally', 'gear', '早一步站在對手要飛過去的地方，再打回去。'],
    ['bloodrageBerserker', 'tyrannoT1', '狂獸暴走', 'rally', 'beast', '兩頭猛獸搶著出手，一下比一下重。'],

    ['cobalt', 'meteor', '雙星龍墜', 'quake', 'star', '一起衝上高空，一左一右砸在對手兩側。'],
    ['tyrannoT1', 'golemT1', '巨岩踏陣', 'quake', 'earth', '兩個重量級先後落地，地面連震兩次。'],
    ['golemT1', 'thunderDrum', '天鼓震岳', 'quake', 'thunder', '雷鼓敲響，巨岩落下，震波疊在一起。'],

    ['whaleT1', 'enchantressSiren', '潮歌雙渦', 'vortex', 'water', '歌聲和鯨浪各捲起一道水渦，把對手拖進中間。'],
    ['enchantressSiren', 'lotusBloom', '蓮潮月影', 'vortex', 'petal', '花瓣隨潮水打轉，轉到對手分不清方向。'],
    ['burrowDrill', 'amberScorpion', '流沙陷阱', 'vortex', 'sand', '兩邊同時掏空沙地，對手越陷越深。'],
    ['taijiMysticWheel', 'polarMagnet', '兩儀磁渦', 'vortex', 'magnet', '一陰一陽兩個磁場，把對手扯著打轉再甩開。'],

    ['shark', 'corsairHelm', '怒濤拖網', 'sweep', 'water', '拉開漁網並排前進，把對手一路拖到場邊。'],
    ['silkMatron', 'amberScorpion', '毒網纏殺', 'sweep', 'venom', '毒絲橫掃過去，絆住對手的軸尖。'],
    ['sevenfoldSwordSovereign', 'moonGate', '月下劍線', 'sweep', 'light', '兩顆之間拉出一道劍光，貼著地面掃過全場。'],

    ['thunderDrum', 'polarMagnet', '電磁軌道砲', 'cannon', 'thunder', '繞著磁場加速，再帶著閃電一直線射出。'],
    ['twinNova', 'chronoClockEmperor', '時光星砲', 'cannon', 'gear', '沿著錶盤越轉越快，秒針歸零就發射。'],
    ['burrowDrill', 'ricochetArmadillo', '穿山砲彈', 'cannon', 'earth', '把蜷成一球的犰狳當砲彈打出去。'],

    ['silver', 'moonGate', '狼月奇襲', 'decoy', 'ice', '月門一開，留在原地的是夥伴，銀狼已經在背後。'],
    ['mirageChameleon', 'moonGate', '幻月穿霧', 'decoy', 'shadow', '看見的是幻影，真正的攻擊從背後來。'],
    ['mirageChameleon', 'amberScorpion', '隱毒伏殺', 'decoy', 'venom', '一顆引誘對手，一顆從死角刺出。'],

    ['aero', 'skyPouncer', '雙翼俯衝', 'vault', 'wind', '踩著夥伴起飛，連續三次從天上撲下來。'],
    ['skyPouncer', 'moonGate', '月門天襲', 'vault', 'shadow', '借月門的力道彈上高空，落點就在對手頭上。'],
    ['meteor', 'phoenixT1', '隕火天墜', 'vault', 'fire', '一次次躍起再砸下，每次都留下火苗。'],
    ['skyPouncer', 'thunderDrum', '雷霆跳馬', 'vault', 'thunder', '鼓面當跳床，越跳越高，帶著雷落下。'],
    ['chronoClockEmperor', 'sevenfoldSwordSovereign', '刻印連斬', 'vault', 'gear', '踏著齒輪躍起，三次落點排成一刻。']
  ].map(([a, b, name, kind, el, text], i) => ({ id: 'b' + (i + 1), no: i + 1, a, b, name, kind, el, text }));
  // more pairs, and the joint moves they bring (bonds-v16.js)
  function add(rows, kinds = {}) { Object.assign(K, kinds); for (const [a, b, name, kind, el, text] of rows) { const d = { id: 'b' + (LIST.length + 1), no: LIST.length + 1, a, b, name, kind, el, text, fresh: 1 }; LIST.push(d); pairs.set(a + '|' + b, d); pairs.set(b + '|' + a, d); } }
  // what a bond is made of: its light, its bright core, and the word for it
  const EL = {
    water: ['#4fc3ff', '#dff6ff', '水'], fire: ['#ff7430', '#ffe0a0', '火'], ice: ['#9fe4ff', '#ffffff', '冰'], wind: ['#6fe8c8', '#effff8', '風'], thunder: ['#ffd83a', '#eaf4ff', '雷'], earth: ['#d99a58', '#ffe6c0', '岩'], steel: ['#b8d0ee', '#ffffff', '鋼'],
    light: ['#ffe58a', '#ffffff', '光'], shadow: ['#a07cff', '#e8dcff', '影'], star: ['#c08cff', '#ffeab0', '星'], silk: ['#d6dcff', '#ffffff', '絲'], venom: ['#96e048', '#f0ffc8', '毒'], sand: ['#e6b964', '#fff0cc', '沙'], gear: ['#ffbf5a', '#bff0ff', '時'],
    magnet: ['#ff6a96', '#9fd0ff', '磁'], gold: ['#ffc93c', '#fff6d0', '金'], petal: ['#ff8ccb', '#fff0fa', '蓮'], wood: ['#cf9a56', '#e6f5b4', '木'], beast: ['#ff8648', '#ffe4c0', '獸']
  };
  const TWIN = { id: 'twin', no: 0, a: '', b: '', name: '鏡影同調', kind: 'pincer', el: 'light', text: '兩顆一模一樣的陀螺，像照鏡子一樣從兩側同時撞上去。' };
  const pairs = new Map(); for (const d of LIST) { pairs.set(d.a + '|' + d.b, d); pairs.set(d.b + '|' + d.a, d); }
  const single = k => !!metaPresets[k]?.relayDoubleSlot;                     // a giant is a whole team
  const of = (a, b) => !a || !b || single(a) || single(b) ? null : a === b ? TWIN : pairs.get(a + '|' + b) || null;

  /* ======================================== the joint moves ========================================
     from (R)        where the partner comes down
     ctl: 0          the top in battle goes on playing by itself
     max             s it may last
     step (R, dt, T) return true when done      hit (R, nx, ny, v)  the top met the rival      ghit (R, ux, uy, v)  the partner did
     R = {t: the top in battle, g: the partner, f: the rival, n, a, w, z, s, x, y: numbers of the move}                               */
  const at = (o, ang, d) => ({ x: o.x + Math.cos(ang) * d, y: o.y + Math.sin(ang) * d });
  const inside = (p, m) => { const dx = p.x - W / 2, dy = p.y - H / 2, d = mag(dx, dy) || 1, r = outerR - m; return d > r ? { x: W / 2 + dx / d * r, y: H / 2 + dy / d * r } : { x: p.x, y: p.y }; };
  const bearing = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const part = (R, n = 0, o = {}) => fx({ type: 'trait', k: 'bond', ph: 'part', a: R.t, g: R.g, b: R.f, bond: R.b, kind: R.b.kind, n, ...o });
  // a blow by the pair: heavier tops give more to it
  const might = R => TUNE.power * K[R.b.kind].pw * (R.old ? TUNE.spent : 1);
  function strike(R, by, ux, uy, dv, o = {}) {
    const p = might(R), m = clamp(Math.pow((by.mass || 1.5) / 1.5, .35), .86, 1.2);
    const ok = shove(R.t, R.f, ux, uy, dv * p * m, { x: by.x + ux * by.r, y: by.y + uy * by.r, ...o, drain: (o.drain || 0) * p, id: 'bond', k: 'b:' + R.b.kind, high: 1 }); if (ok) R.hits++; return ok;
  }
  // what the last blow of a bond leaves behind
  function trail(R, x, y) {
    const { t, f, b } = R;
    if (b.el === 'fire' || b.el === 'star') for (let i = 0; i < 2; i++) { const p = inside(at({ x, y }, bearing(f, t) + (i ? 1 : -1) * .9, 44), 30); zone(t, { k: 'ember', x: p.x, y: p.y, r: 19, life: 2.6, arm: .3 }).id = 'embers'; }
    else if (b.el === 'ice') zone(t, { k: 'ice', x, y, r: 84, life: 1.8 }).id = 'frost';
    else if (b.el === 'thunder' || b.el === 'gear') f.mvStun = Math.max(f.mvStun, .4);
    else if (b.el === 'petal' || b.el === 'light' || b.el === 'wood') { spinUp(t, 1); t.burstMeter = Math.max(0, t.burstMeter - 6); }
    else if (b.el === 'venom' || b.el === 'sand' || b.el === 'silk') { f.mvSlip = Math.max(f.mvSlip, .1); take(f, .5); brake(f, 26, .012); }
  }
  const mid = (o, p) => ({ x: (o.x + p.x) / 2, y: (o.y + p.y) / 2 });

  const K = {
    pincer: {
      name: '夾擊', text: '夥伴跳到對手背後，兩顆同時撞上去把它夾住，擠上半空。', max: 2.1, pw: 0.38,
      from: R => at(R.f, bearing(R.t, R.f), 116),
      start(R) { R.a = bearing(R.f, R.t); R.s = Math.random() < .5 ? -1 : 1; },
      step(R, dt, T) {
        const { t, g, f } = R, S = [[t, 0], [g, Math.PI]];
        if (!R.n) { for (const [o, q] of S) { const p = inside(at(f, R.a + q, t.r + f.r + 40), o.r + 6); carry(o, p.x, p.y, 9, 330, dt); } if (T > .36) { R.n = 1; R.z = T; part(R, 1); } return false; }
        if (R.n === 1) {
          for (const [o] of S) { const [ux, uy] = ahead(o, f, 325); go(o, ux, uy, 325, 17, dt); }
          if ((R.x && R.y) || T - R.z > .85) { if (!R.x && !R.y) return true; R.n = 2; R.z = T; R.a = bearing(g, t); part(R, 2); } return false;
        }
        // held between two spinning rims: it can go nowhere, and both grind its spin away
        f.mvHeld = .05; f.mvStun = Math.max(f.mvStun, .12); f.ixQuiet = 0; brake(f, 16, dt); take(f, 3.2 * might(R) * dt); for (const [o, q] of S) { const p = at(f, R.a + q, o.r + f.r - 2); carry(o, p.x, p.y, 22, 260, dt); }
        if ((R.w += dt) > .06) { R.w = 0; fx({ type: 'trait', k: 'bond', ph: 'grind', a: t, g, b: f, bond: R.b, kind: 'pincer' }); }
        if (T - R.z < .42) return false; f.mvHeld = 0; const a = R.a + R.s * Math.PI / 2; strike(R, mid2(R), Math.cos(a), Math.sin(a), 66, { drain: .9, hop: 270, x: f.x, y: f.y });
        for (const [o, q] of S) { o.vx = Math.cos(R.a + q) * 130; o.vy = Math.sin(R.a + q) * 130; } trail(R, f.x, f.y); return true;
      },
      hit(R, nx, ny) { if (R.n !== 1 || R.x) return; R.x = 1; strike(R, R.t, nx, ny, 30, { drain: .5 }); },
      ghit(R, ux, uy) { if (R.n !== 1 || R.y) return; R.y = 1; strike(R, R.g, ux, uy, 30, { drain: .5 }); },
      end(R) { R.f.mvHeld = 0; }
    },
    sling: {
      name: '彈弓', text: '夥伴釘在地上拉住它，甩滿一圈再放手，整顆射向對手。', max: 2.9, pw: 0.5,
      from: R => at(R.t, bearing(R.f, R.t), 74),
      start(R) { R.a = bearing(R.g, R.t); R.s = L((R.t.x - R.g.x) * R.t.vy - (R.t.y - R.g.y) * R.t.vx || 1); R.w = 2.6; R.x = clamp(mag(R.t.x - R.g.x, R.t.y - R.g.y), 60, 84); },
      step(R, dt, T) {
        const { t, g, f } = R;
        if (!R.n) {
          R.w = Math.min(7.4, R.w + 7.6 * dt); R.a += R.s * R.w * dt; R.x += (76 - R.x) * Math.min(1, 5 * dt); const c = Math.cos(R.a), q = Math.sin(R.a), v = R.w * R.x, ux = -q * R.s, uy = c * R.s, p = inside({ x: g.x + c * R.x, y: g.y + q * R.x }, t.r + 4);
          t.vx = ux * v * .5 + (p.x - t.x) * 24; t.vy = uy * v * .5 + (p.y - t.y) * 24; kickup(t, 700); brake(g, 7, dt); const pull = R.w * R.w * R.x * .16 * t.mass / g.mass * dt; g.vx += c * pull; g.vy += q * pull; t.tilt = Math.min(.5, t.tilt + dt * .3);
          const [ax, ay] = ahead(t, f, 620); if ((R.w > 6 && ux * ax + uy * ay > .965) || T > 1.75) { R.n = 1; R.z = T; t.vx = ax * 620; t.vy = ay * 620; g.vx -= ax * 90; g.vy -= ay * 90; part(R, 1, { ux: ax, uy: ay }); } return false;
        }
        const [ux, uy] = ahead(t, f, 620); go(t, ux, uy, 620, 11, dt); return R.n > 1 || T - R.z > 1;
      },
      hit(R, nx, ny) { if (R.n !== 1) return; R.n = 2; strike(R, R.t, nx, ny, 118, { drain: 1.7, hop: 80 }); trail(R, R.f.x, R.f.y); }
    },
    tower: {
      name: '疊擊', text: '夥伴跳到頭頂疊成一座塔，用兩顆的重量往前撞，最後再從上面砸下去。', max: 4.2, pw: 0.31, stick: 1, seat: R => R.n < 9 ? R.t : null,
      from: R => ({ x: R.t.x, y: R.t.y }),
      start(R) { R.w = 1 + .30 * R.g.mass / R.t.mass; setMass(R.t, R.w); R.t.tiltVel += .5; },
      step(R, dt, T) {
        const { t, g, f } = R;
        if (R.n < 9) {
          sit(R); if (R.z > 0) { R.z -= dt; brake(t, 1.2, dt); } else { const [ux, uy] = ahead(t, f, 244); go(t, ux, uy, 244, 7, dt); } t.tilt += (t.baseTilt - t.tilt) * Math.min(1, 6 * dt);
          if (R.n < 2 && T < 2.4) return false; if (R.z > .06) return false; R.n = 9; R.w = T; g.wtV = 440; g.wtH += 1; setMass(t, 1); part(R, 9); return false;
        }
        const left = Math.max(.05, .70 - (T - R.w)), [ux, uy, d] = to(g, f.x + f.vx * Math.min(.3, left), f.y + f.vy * Math.min(.3, left)); go(g, ux, uy, Math.min(420, d / left), 14, dt); if (g.wtH > 0 && T - R.w < 1) return false;
        blast(R, g, 96, 44, 88, { drain: 1.1, hop: 170 }); part(R, 10, { x: g.x, y: g.y }); trail(R, g.x, g.y); g.vx *= .3; g.vy *= .3; return true;
      },
      hit(R, nx, ny) { if (R.n > 1 || R.z > 0) return; R.n++; R.z = .24; strike(R, R.t, nx, ny, 50 + 8 * R.n, { drain: .7, hop: 46 }); },
      end(R) { setMass(R.t, 1); }
    },
    binary: {
      name: '環繞', text: '兩顆互相繞著共同的重心飛轉，像雙星一樣一路掃過對手。', max: 2.9, pw: 0.52,
      from: R => at(R.t, bearing(R.f, R.t), R.t.r * 2 + 10),
      start(R) { R.a = bearing(R.g, R.t); R.s = L(R.t.omega); R.w = 2; const q = R.t.mass / (R.t.mass + R.g.mass); R.x = lerp(R.g.x, R.t.x, q); R.y = lerp(R.g.y, R.t.y, q); R.vx = R.vy = 0; },
      step(R, dt, T) {
        const { t, g, f } = R, M = t.mass + g.mass, D = t.r + g.r + 8; R.w = Math.min(7.9, R.w + 15 * dt); R.a += R.s * R.w * dt; const [ux, uy] = to({ x: R.x, y: R.y }, f.x + f.vx * .12, f.y + f.vy * .12), v = lerp(70, 188, smooth(T / .7)), k = 1 - Math.exp(-5 * dt); R.vx += (ux * v - R.vx) * k; R.vy += (uy * v - R.vy) * k;
        const C = inside({ x: R.x + R.vx * dt, y: R.y + R.vy * dt }, D * .62 + t.r); R.x = C.x; R.y = C.y; const c = Math.cos(R.a), q = Math.sin(R.a);
        for (const [o, side, r] of [[t, 1, D * g.mass / M], [g, -1, D * t.mass / M]]) { const px = R.x + c * r * side, py = R.y + q * r * side; o.vx = R.vx + -q * R.s * R.w * r * side * .55 + (px - o.x) * 24; o.vy = R.vy + c * R.s * R.w * r * side * .55 + (py - o.y) * 24; kickup(o, 520); }
        if (R.z > 0) R.z -= dt; return R.n >= 4 || T > 2.5;
      },
      lash(R, by, ux, uy) {
        if (R.z > 0 || R.n >= 4) return; R.n++; R.z = .19; const [cx, cy] = to({ x: R.x, y: R.y }, R.f.x, R.f.y); let x = cx * .7 - cy * R.s * .6, y = cy * .7 + cx * R.s * .6; const m = mag(x, y) || 1, end = R.n === 4;
        strike(R, by, x / m, y / m, end ? 78 : 37, { drain: end ? .9 : .55, hop: end ? 110 : 26 }); if (end) trail(R, R.f.x, R.f.y);
      },
      hit(R, nx, ny) { K.binary.lash(R, R.t, nx, ny); }, ghit(R, ux, uy) { K.binary.lash(R, R.g, ux, uy); }
    },
    guard: {
      name: '護衛', text: '夥伴貼著它繞行擋下攻擊，外圈像齒輪一樣咬住，把轉速傳過去。', max: 4.4, pw: 0.3, ctl: 0,
      from: R => at(R.t, bearing(R.t, R.f), R.t.r * 2 + 4),
      start(R) { R.a = bearing(R.t, R.g); },
      step(R, dt, T) {
        const { t, g, f } = R, d = turn(bearing(t, f) - R.a), D = t.r + g.r + 1; R.a += clamp(d * 9, -7.5, 7.5) * dt; const c = Math.cos(R.a), q = Math.sin(R.a); g.vx = t.vx + (t.x + c * D - g.x) * 26; g.vy = t.vy + (t.y + q * D - g.y) * 26; if (t.wtH > 4) g.wtH = Math.max(g.wtH, t.wtH * .8);
        spinUp(t, .12 * dt * (R.old ? TUNE.spent : 1)); t.burstMeter = Math.max(0, t.burstMeter - 1.8 * dt); t.tilt += (t.baseTilt - t.tilt) * Math.min(1, 2 * dt); if (R.z > 0) R.z -= dt;
        if ((R.w += dt) > .16) { R.w = 0; fx({ type: 'trait', k: 'bond', ph: 'gear', a: t, g, b: f, bond: R.b, kind: 'guard', x: t.x + c * t.r, y: t.y + q * t.r, ux: -q * L(t.omega), uy: c * L(t.omega) }); }
        if (R.n >= 4 || T > 4.2) { if (R.hits) trail(R, t.x + c * D, t.y + q * D); return true; } return false;
      },
      ghit(R, ux, uy, v) { if (R.z > 0) return; R.z = .42; R.n++; strike(R, R.g, ux, uy, 54 + Math.min(46, v * .22), { drain: .85, hop: 50 }); R.t.vx *= .8; R.t.vy *= .8; }
    },
    rally: {
      name: '連擊', text: '夥伴守在另一頭，兩顆把對手當球來回打，一下比一下重。', max: 3.6, pw: 0.3,
      from: R => at(R.f, bearing(R.t, R.f), 118),
      start(R) { R.z = 0; R.x = 0; },
      step(R, dt, T) {
        const { t, g, f } = R, h = R.n % 2 ? g : t, o = h === t ? g : t; if (R.x > 0) { R.x -= dt; brake(h, 4, dt); } else { const [ux, uy] = ahead(h, f, 292); go(h, ux, uy, 292, 15, dt); }
        const p = inside(at(f, bearing(h, f), o.r + f.r + 42), o.r + 5); carry(o, p.x + f.vx * .12, p.y + f.vy * .12, 8, 320, dt);
        if ((R.z += dt) > .95) { R.z = 0; R.n++; } return R.n >= 4;
      },
      volley(R, by, nx, ny) {
        const { t, g, f } = R, h = R.n % 2 ? g : t; if (by !== h || R.x > 0 || R.n > 3) return; const [px, py] = to(f, (h === t ? g : t).x, (h === t ? g : t).y), x = nx * .45 + px * .55, y = ny * .45 + py * .55, m = mag(x, y) || 1, n = R.n++; R.z = 0; R.x = .1; h.vx *= .35; h.vy *= .35;
        strike(R, by, x / m, y / m, 50 + 10 * n, { drain: .5 + .12 * n, hop: n > 2 ? 150 : 34 }); part(R, n + 1); if (n > 2) trail(R, f.x, f.y);
      },
      hit(R, nx, ny) { K.rally.volley(R, R.t, nx, ny); }, ghit(R, ux, uy) { K.rally.volley(R, R.g, ux, uy); }
    },
    quake: {
      name: '震地', text: '兩顆一起躍上高空，先後砸在對手兩側，兩道震波疊在一起。', max: 2.2, pw: 1.25,
      from: R => at(R.t, bearing(R.f, R.t) + 1.2, 84),
      start(R) { R.a = bearing(R.f, R.t); R.t.wtH = R.g.wtH = .7; R.t.wtV = 590; R.g.wtV = 720; },
      step(R, dt, T) {
        const { t, g, f } = R; for (const [o, side, air] of [[t, 0, .905], [g, Math.PI, 1.105]]) { const left = air - T; if (left < -.02) { brake(o, 5, dt); continue; } const s = clamp(left, .05, .3), q = inside(at({ x: f.x + f.vx * s, y: f.y + f.vy * s }, R.a + side, 46), o.r), [ux, uy, d] = to(o, q.x, q.y); go(o, ux, uy, Math.min(430, d / Math.max(.06, left)), 12, dt); }
        if (!R.n && T > .15 && t.wtH <= 0) { R.n = 1; blast(R, t, 128, 44, 112, { drain: 1.25, hop: 150 }); part(R, 1, { x: t.x, y: t.y }); }
        if (R.n < 2 && T > .3 && g.wtH <= 0) { const late = !R.n; R.n = late ? 1 : 2; blast(R, g, 128, 52, 128, { drain: 1.35, hop: 210 }); part(R, 2, { x: g.x, y: g.y }); trail(R, g.x, g.y); if (late) return true; } return R.n > 1 && T > 1.3;
      }
    },
    vortex: {
      name: '漩渦', text: '兩顆守在兩側同時捲起漩渦，把對手拖進中間打轉，再甩出去。', max: 2.6, pw: 0.84,
      from: R => at(R.f, bearing(R.t, R.f), 108),
      start(R) { R.x = lerp(R.f.x, W / 2, .3); R.y = lerp(R.f.y, H / 2, .3); R.a = bearing({ x: R.x, y: R.y }, R.t); R.s = L(R.t.omega); },
      step(R, dt, T) {
        const { t, g, f } = R, Q = { x: R.x, y: R.y }; R.a += R.s * lerp(.6, 2.6, smooth(T / 1.2)) * dt; for (const [o, q] of [[t, 0], [g, Math.PI]]) { const p = inside(at(Q, R.a + q, 100), o.r + 5); carry(o, p.x, p.y, 9, 330, dt); }
        const [ux, uy, d] = to(Q, f.x, f.y), wx = -uy * R.s, wy = ux * R.s;
        if (T < 1.7) { if (open(f) && !f.timeFrozenBy && f.wtH < 30) { const p = smooth(T / .35), k = (1 - Math.exp(-7 * dt)) * p * clamp(Math.pow(1.5 / f.mass, .5), .6, 1.15), v = 225; f.vx += (wx * v - ux * (d - 24) * 6 - f.vx) * k; f.vy += (wy * v - uy * (d - 24) * 6 - f.vy) * k; f.mvStun = Math.max(f.mvStun, .1); f.mvTossed = Math.max(f.mvTossed, .8); f.ixQuiet = 0; f.impactBoost = Math.max(f.impactBoost, 40); take(f, 1.2 * might(R) * p * dt); } return false; }
        const x = wx * .8 + ux * .6, y = wy * .8 + uy * .6; strike(R, mid2(R), x, y, 122, { drain: 1.1, hop: 110, x: f.x, y: f.y }); part(R, 1); trail(R, f.x, f.y); return true;
      }
    },
    sweep: {
      name: '拖網', text: '兩顆拉開一條線並排前進，把對手兜在線上一路拖行，再絆倒甩開。', max: 2.7, pw: 1.3, span: 172,
      from: R => { const a = bearing(R.t, R.f), side = L((R.t.x - W / 2) * Math.sin(a) - (R.t.y - H / 2) * Math.cos(a)); return at(R.t, a + side * Math.PI / 2, 130); },
      start(R) { const { t, g, f } = R, a = bearing(mid(t, g), f); R.a = a; R.s = L((g.x - t.x) * -Math.sin(a) + (g.y - t.y) * Math.cos(a)); },
      step(R, dt, T) {
        const { t, g, f } = R, S = K.sweep.span / 2, S1 = [[t, -R.s], [g, R.s]], line = () => { const m = mid(t, g), c = Math.cos(R.a), q = Math.sin(R.a); return [(f.x - m.x) * c + (f.y - m.y) * q, (f.x - m.x) * -q + (f.y - m.y) * c, m]; };
        if (!R.n) { R.a += turn(bearing(mid(t, g), f) - R.a) * Math.min(1, 6 * dt); const b = at(f, R.a + Math.PI, 104); for (const [o, q] of S1) { const p = inside(at(b, R.a + Math.PI / 2, q * S), o.r + 4); carry(o, p.x, p.y, 9, 340, dt); } if (T > .42) { R.n = 1; R.z = T; part(R, 1); } return false; }
        const c = Math.cos(R.a), q = Math.sin(R.a), [al, ac, m] = line(), v = R.n === 1 ? 325 : 250;
        for (const [o, w] of S1) { const x = -q * w * S, y = c * w * S, ex = m.x + x - o.x, ey = m.y + y - o.y, sideways = clamp(ac * 5, -150, 150) * (R.n === 1 ? 1 : .3), k = 1 - Math.exp(-14 * dt); o.vx += (c * v - q * sideways + ex * 9 - o.vx) * k; o.vy += (q * v + c * sideways + ey * 9 - o.vy) * k; kickup(o, 400); }
        if (R.n === 1) { if (al < f.r * .8 && Math.abs(ac) < S - 8 && open(f) && f.wtH < 20 && !f.timeFrozenBy) { R.n = 2; R.z = T; part(R, 2); strike(R, mid2(R), c, q, 26, { drain: .5, x: f.x - c * f.r, y: f.y - q * f.r }); } return T - R.z > 1.05 || al < -50; }
        const k = 1 - Math.exp(-16 * dt); f.vx += (c * v + (m.x + c * f.r * .7 - f.x) * 9 - f.vx) * k; f.vy += (q * v + (m.y + q * f.r * .7 - f.y) * 9 - f.vy) * k; f.mvHeld = .03; f.mvStun = Math.max(f.mvStun, .1); f.mvTossed = 1; f.ixQuiet = 0; f.impactBoost = Math.max(f.impactBoost, 60); f.tiltVel += 1.1 * dt; take(f, 1.8 * might(R) * dt);
        const out = (m.x - W / 2) * c + (m.y - H / 2) * q; if (T - R.z < .62 && out < outerR - 92) return false; f.mvHeld = 0; strike(R, mid2(R), c, q, 84, { drain: 1.2, hop: 170, x: f.x, y: f.y }); part(R, 3); trail(R, f.x, f.y); for (const [o] of S1) { o.vx *= .35; o.vy *= .35; } return true;
      },
      end(R) { R.f.mvHeld = 0; }
    },
    cannon: {
      name: '砲擊', text: '夥伴繞著它越轉越快，對準的瞬間放開，自己變成砲彈射出去。', max: 3, pw: 0.53,
      from: R => at(R.t, bearing(R.f, R.t) + .9, R.t.r * 2 + 6),
      start(R) { R.a = bearing(R.t, R.g); R.s = L(R.t.omega); R.w = 2.5; },
      step(R, dt, T) {
        const { t, g, f } = R;
        if (!R.n) {
          R.w = Math.min(7.8, R.w + 8.4 * dt); R.a += R.s * R.w * dt; const D = t.r + g.r + 4, c = Math.cos(R.a), q = Math.sin(R.a), ux = -q * R.s, uy = c * R.s, v = R.w * D; brake(t, 5, dt); const pull = R.w * R.w * D * .10 * g.mass / t.mass * dt; t.vx += c * pull; t.vy += q * pull;
          g.vx = t.vx + ux * v * .5 + (t.x + c * D - g.x) * 26; g.vy = t.vy + uy * v * .5 + (t.y + q * D - g.y) * 26; const [ax, ay] = ahead(g, f, 640);
          if ((R.w > 6.6 && ux * ax + uy * ay > .97) || T > 1.7) { R.n = 1; R.z = T; g.vx = ax * 640; g.vy = ay * 640; const back = 105 * clamp(g.mass / t.mass, .7, 1.4); t.vx -= ax * back; t.vy -= ay * back; t.mvSafe = Math.max(t.mvSafe, .8); part(R, 1, { ux: ax, uy: ay }); } return false;
        }
        const [ux, uy] = to(g, f.x + f.vx * .08, f.y + f.vy * .08), k = 1 - Math.exp(-(T - R.z > .45 ? 7 : 4) * dt); g.vx += (ux * 640 - g.vx) * k; g.vy += (uy * 640 - g.vy) * k; return R.n > 1 || T - R.z > 1.1;
      },
      ghit(R, ux, uy) { if (R.n !== 1) return; R.n = 2; const g = R.g; strike(R, g, ux, uy, 124, { drain: 1.75, hop: 95 }); trail(R, R.f.x, R.f.y); g.vx = -ux * 210 - uy * 90; g.vy = -uy * 210 + ux * 90; g.wtH = 1; g.wtV = 400; }
    },
    decoy: {
      name: '換位', text: '夥伴頂替它留在原地當誘餌，它自己沉入地面，從對手背後冒出來。', max: 2.1, pw: 1.12,
      from: R => { const a = bearing(R.t, R.f); return at(R.t, a, 14); },
      step(R, dt, T) {
        const { t, g, f } = R;
        if (!R.n) {
          t.mvGhost = 1; t.mvSink = Math.min(1, T / .16); brake(t, 9, dt); const [ux, uy] = to(g, f.x, f.y); go(g, ux, uy, 150, 5, dt); if (T < .46) return false;
          const a = bearing(g, f), p = inside(at(f, a, t.r + f.r + 44), t.r + 14); t.x = p.x; t.y = p.y; t.trail = []; t.zone = mag(t.x - W / 2, t.y - H / 2) > innerR ? 'outer' : 'inner'; t.rimCooldown = Math.max(t.rimCooldown, .15); t.vx = t.vy = 0; R.n = 1; R.z = T; part(R, 1, { x: t.x, y: t.y }); return false;
        }
        if (T - R.z < .13) { t.mvSink = 1 - (T - R.z) / .13; brake(t, 9, dt); return false; } t.mvSink = 0; t.mvGhost = 0; const [ux, uy] = ahead(t, f, 385); go(t, ux, uy, 385, 20, dt); return R.n > 1 || T - R.z > .85;
      },
      hit(R, nx, ny) { if (R.n !== 1) return; R.n = 2; strike(R, R.t, nx, ny, 112, { drain: 1.8, hop: 76 }); trail(R, R.f.x, R.f.y); },
      ghit(R, ux, uy) { if (R.x) return; R.x = 1; R.f.mvStun = Math.max(R.f.mvStun, .32); strike(R, R.g, ux, uy, 24, { drain: .5 }); },
      end(R) { R.t.mvSink = 0; R.t.mvGhost = 0; }
    },
    vault: {
      name: '跳馬', text: '夥伴踩著它一次次彈上天空，連續三次從上面撲向對手。', max: 4, pw: 1.06, ctl: 0, stick: 1, apart: () => true,
      from: R => ({ x: R.t.x, y: R.t.y }),
      start(R) { vaultUp(R, 0); },
      step(R, dt) {
        const { t, g, f } = R; R.z -= dt; const goal = R.x ? t : f, s = clamp(R.z, .03, .4), [ux, uy, d] = to(g, goal.x + goal.vx * s, goal.y + goal.vy * s); go(g, ux, uy, Math.min(560, d / Math.max(.05, R.z)), 16, dt); if (g.wtV > 0) return false;
        if (R.x) { if (g.wtH > t.wtH + t.r * .62 && R.z > -.25) return false; spinUp(t, .45); t.tiltVel += .25; vaultUp(R, R.n); return false; }
        if (g.wtH > 13 + f.wtH && R.z > -.2) return false; const n = R.n++, [hx, hy, e] = to(g, f.x, f.y), near = e < g.r + f.r + 14; let x = hx, y = hy; if (e < 8) { x = Math.cos(R.a); y = Math.sin(R.a); }
        if (near) strike(R, g, x, y, 46 + 9 * n, { drain: .72 + .12 * n, hop: 90 }); else blast(R, g, 80, 26, 54, { drain: .5, hop: 60 }); part(R, n + 1, { x: g.x, y: g.y }); g.wtH = Math.max(1, g.wtH); if (R.n >= 3) { trail(R, f.x, f.y); g.wtV = 380; g.vx = -x * 220; g.vy = -y * 220; return true; }
        g.wtV = 300; R.x = 1; R.z = .46; return false;
      }
    }
  };
  const mid2 = R => ({ ...mid(R.t, R.g), r: 0, mass: (R.t.mass + R.g.mass) / 2 });
  const kickup = (o, v) => { o.impactBoost = Math.max(o.impactBoost, v - 218 - o.c.a * .95); o.mvSafe = Math.max(o.mvSafe || 0, .5); };   // it may go this fast now, and does not throw itself out
  const sit = (R, o = R.t, up = 0) => { const { g } = R; g.x = o.x; g.y = o.y; g.vx = o.vx; g.vy = o.vy; g.wtH = o.wtH + o.r * .60 + up; g.wtV = 0; };
  function vaultUp(R, n) { const g = R.g; g.wtH = Math.max(g.wtH, 2); g.wtV = 390 + 24 * n; R.z = .60 + .036 * n; R.x = 0; R.a = Math.random() * TAU; part(R, 20 + n, { x: g.x, y: g.y }); }
  function blast(R, o, r, a, b, q) { const p = might(R), m = clamp(Math.pow((o.mass || 1.5) / 1.5, .35), .86, 1.2); if (shock(R.t, o.x, o.y, r, a * p * m, b * p * m, { ...q, drain: q.drain * p, id: 'bond', k: 'b:' + R.b.kind })) R.hits++; }

  /* ======================================== the two teams ======================================== */
  const S = { on: false, team: [null, null], run: null, last: -9 }, guests = window.ArenaGuests = [];
  const side = i => S.team[i], lead = i => tops.find(t => teamOf(t) === i && alive(t) && t.splitPart !== 'β') || tops.find(t => teamOf(t) === i && alive(t));
  function begin(lineups) {
    off(); S.on = true; S.last = -9;
    S.team = lineups.map(l => { const [a, b] = l, d = b && of(a.preset, b.preset); return d ? { bond: d, cfg: [a, b], q: TUNE.gauge.start, uses: 0, armed: 0, full: 0, was: 0, back: 1, told: 0 } : null; });
  }
  function off() { S.on = false; S.team = [null, null]; S.run = null; guests.length = 0; }
  const now = i => window.__relayBattleState?.active?.[i] || 0;               // who is in battle: 0 the first, 1 the second
  /* the button (or the computer) says now. A gauge that is not full takes no notice */
  function press(i) { const d = side(i); if (!S.on || !d || d.q < 100 || d.armed) return false; d.armed = 1; return true; }

  function charge(i, dt) {
    const d = side(i); if (!d || S.run?.team === i) return; const t = lead(i), f = lead(1 - i), n = now(i); if (n !== d.was) { d.was = n; } if (!t || (n && !d.back)) { d.full = 0; return; }
    if (d.q < 100) { d.q = Math.min(100, d.q + (d.uses ? TUNE.gauge.again : TUNE.gauge.base) * (f && t.energy < f.energy - 7 ? TUNE.gauge.behind : 1) * dt); d.full = 0; d.armed = 0; if (d.q >= 100) fx({ type: 'trait', k: 'bond', ph: 'ready', a: t, bond: d.bond, kind: d.bond.kind }); }
    else { d.full += dt; if (d.full > TUNE.wait) d.armed = 1; }
  }
  const fit = t => t.wtH < 3 && !t.mvPh && !(t.mvStun > 0) && !(t.mvBubble > 0) && !(t.mvHeld > 0) && !(t.dgRim > 0) && !t.timeFrozenBy && !t.charmedBy && open(t) && !(t.ixDuel > 0) && !(t.ctRide > 0) && Math.abs(t.omega) > 8.5 && (t.bbAge ?? 9) > TUNE.after;
  function wants(i) {
    const d = side(i); if (!d || !d.armed || time < TUNE.from || time - S.last < TUNE.apart) return false; const t = lead(i), f = t && MV.rival(t); if (!t || !f || !fit(t)) return false;
    return free(f) && f.wtH < 12 && !f.timeFrozenBy && !(f.dgRim > 0) && (f.bbAge ?? 9) > TUNE.after && !(f.mvPh === 2 && MV.M[f.mvId]?.big);
  }
  function call(i) {
    const d = side(i), n = now(i), t = lead(i), f = MV.rival(t), c = d.cfg[1 - n], R = { team: i, b: d.bond, t, f, old: n === 1, ph: 'in', T: 0, n: 0, a: 0, w: 0, z: 0, s: 1, x: 0, y: 0, hits: 0, touch: 0 }; d.q = 0; d.armed = 0; d.full = 0; d.uses++; if (R.old) d.back = 0;
    const g = R.g = new Top(i, { ...c }); g.teamIndex = i; g.relayOrder = 1 - n; g.bdGuest = 1; g.bbAge = 9; g.omega = L(g.omega) * g.omega0 * (R.old ? .6 : .92); g.spin = g.omega; g.energy = R.old ? 45 : 100; g.burstMeter = R.old ? 90 : 0; g.trail = []; g.impactBoost = 0; g.tilt = g.baseTilt; g.tiltVel = 0;
    const p = R.p = inside(K[d.bond.kind].from(R), g.r + 6), o = mag(p.x - W / 2, p.y - H / 2) > 40 ? Math.atan2(p.y - H / 2, p.x - W / 2) : bearing(f, t), far = outerR + 70 - mag(p.x - W / 2, p.y - H / 2); g.x = p.x + Math.cos(o) * far; g.y = p.y + Math.sin(o) * far; g.wtH = 46; R.fly = .52; g.wtV = (.5 * G * R.fly * R.fly - 46) / R.fly;      // over the wall, from outside
    if (t.ixStats) t.ixStats.bonds = (t.ixStats.bonds || 0) + 1; S.run = R; guests.length = 0; guests.push(g); fx({ type: 'trait', k: 'bond', ph: 'call', a: t, g, b: f, bond: R.b, kind: R.b.kind, old: R.old, x: t.x, y: t.y }); addLog(`${t.c.name} 和 ${c.name} 發動羈絆「${R.b.name}」！`);
  }

  /* how the guest moves: like any top, only that nobody but the bond steers it */
  function drift(R, dt) {
    const g = R.g; g.x += g.vx * dt; g.y += g.vy * dt; g.angle += g.omega * dt; const v = mag(g.vx, g.vy), lean = clamp(.05 + v / 1500, .03, .34); if (v > 40) g.precession += turn(Math.atan2(g.vy, g.vx) - g.precession) * Math.min(1, 7 * dt); g.tilt += (lean - g.tilt) * Math.min(1, 9 * dt); g.ixHitFlash = Math.max(0, (g.ixHitFlash || 0) - dt * 4); g.impactBoost = Math.max(0, g.impactBoost - 70 * dt);
    if (g.wtH > 0 || g.wtV) { g.wtV -= G * dt; g.wtH += g.wtV * dt; if (g.wtH <= 0) { const q = -g.wtV; g.wtH = 0; g.wtV = q > 150 ? Math.min(120, q * .16) : 0; if (q > 60) fx({ type: 'land', a: g, x: g.x, y: g.y, power: Math.min(q, 420), mass: g.mass, first: q > 420 }); } }
    if (R.ph !== 'go') return; const dx = g.x - W / 2, dy = g.y - H / 2, d = mag(dx, dy) || 1, m = outerR - g.r * 1.02; if (d > m) { const nx = dx / d, ny = dy / d, o = g.vx * nx + g.vy * ny; g.x = W / 2 + nx * m; g.y = H / 2 + ny * m; if (o > 0) { g.vx -= nx * o * 1.6; g.vy -= ny * o * 1.6; if (o > 60) fx({ type: 'wall', a: g, x: W / 2 + nx * outerR, y: H / 2 + ny * outerR, ux: nx, uy: ny, power: o, spin: L(g.omega) }); } }
  }
  /* the guest meets the rival: both give way by their weight, and the bond says what the blow does */
  function meet(R, dt) {
    const { g, f } = R; if (!f || !open(f) || f.timeFrozenBy || Math.abs(g.wtH - (f.wtH || 0)) > 24 || f.mvHeld > 0 || f.dgRim > 0) { R.touch = 0; return; } const [ux, uy, d] = to(g, f.x, f.y), over = g.r + f.r - d; if (over <= 0) { if (over < -4) R.touch = 0; return; }
    const q = g.mass / (g.mass + f.mass), v = (g.vx - f.vx) * ux + (g.vy - f.vy) * uy; f.x += ux * over * q; f.y += uy * over * q; g.x -= ux * over * (1 - q); g.y -= uy * over * (1 - q);
    if (v > 0) { const j = v * 1.3; g.vx -= ux * j * (1 - q); g.vy -= uy * j * (1 - q); f.vx += ux * v * .45 * q; f.vy += uy * v * .45 * q; f.impactBoost = Math.max(f.impactBoost, 40); }
    if (R.touch) return; R.touch = 1; if (v > 24) fx({ type: 'hit', a: g, b: f, x: g.x + ux * g.r, y: g.y + uy * g.r, ux, uy, impact: Math.min(330, v * .8), tier: v > 300 ? 2 : 1, dv: v * .3 }); g.ixHitFlash = 1; K[R.b.kind].ghit?.(R, ux, uy, Math.max(0, v));
  }

  function leave(R) {                                                          // the partner hops back over the wall
    const { g, f, t } = R, k = K[R.b.kind]; k.end?.(R); if (t) { t.mvCtl = 0; t.mvGhost = 0; t.mvSink = 0; t.mvSafe = Math.max(t.mvSafe || 0, 1.1); t.mvRest = Math.max(t.mvRest || 0, .6); t.mvBigEnd = time; if (alive(t)) spinUp(t, TUNE.give * (R.b.kind === 'guard' ? .5 : 1) * (R.old ? TUNE.spent : 1)); } R.ph = 'out'; R.T = 0; S.last = time;
    const o = mag(g.x - W / 2, g.y - H / 2) > 30 ? Math.atan2(g.y - H / 2, g.x - W / 2) : bearing(f || t, g), far = outerR + 60 - mag(g.x - W / 2, g.y - H / 2), up = Math.max(g.wtV, 430), air = (up + Math.sqrt(up * up + 2 * G * (g.wtH + 1))) / G; g.wtH = Math.max(g.wtH, 1); g.wtV = up; g.vx = Math.cos(o) * far / air * 1.12; g.vy = Math.sin(o) * far / air * 1.12; R.fly = air;
    fx({ type: 'trait', k: 'bond', ph: 'end', a: t, g, b: f, bond: R.b, kind: R.b.kind, hits: R.hits });
  }
  function run(R, dt) {
    const k = K[R.b.kind], { t, g } = R; R.T += dt;
    if (R.ph === 'out') { drift(R, dt); g.bdFade = clamp((R.T - R.fly * .55) / (R.fly * .4), 0, 1); if (R.T >= R.fly) { S.run = null; guests.length = 0; } return; }
    if (!tops.includes(t) || !alive(t) || t.dgRim > 0 || t.charmedBy) return leave(R);
    if (!alive(R.f) || !tops.includes(R.f)) { const f = MV.rival(t); if (!f || !alive(f) || (f.bbAge ?? 9) < TUNE.after) return leave(R); R.f = f; }
    const f = R.f; t.ixDuel = 0; if (f.ixQuiet > 3) f.ixQuiet = 3; t.mvBigEnd = time; t.mvRest = Math.max(t.mvRest || 0, .25);
    if (R.ph === 'in') {                                                       // on its way: it aims for the place where it is needed by now
      const o = k.stick === 'f' ? f : t; if (k.stick) R.p = { x: o.x + o.vx * .05, y: o.y + o.vy * .05 }; else if (R.T < R.fly * .7) R.p = inside(k.from(R), g.r + 6); brake(t, k.ctl === 0 ? .4 : 1.4, dt);
      const left = Math.max(dt, R.fly - R.T); g.vx = (R.p.x - g.x) / left; g.vy = (R.p.y - g.y) / left; const top = k.stick ? o.r * .60 : 0; drift(R, dt);
      if (R.T < R.fly && g.wtH > top) return; if (k.stick) { g.wtH = Math.max(g.wtH, top); g.wtV = 0; fx({ type: 'land', a: g, x: g.x, y: g.y, power: 230, mass: g.mass, first: false }); } g.vx *= .2; g.vy *= .2;
      R.ph = 'go'; R.T = 0; R.p = { x: g.x, y: g.y }; k.start?.(R); fx({ type: 'trait', k: 'bond', ph: 'go', a: t, g, b: f, bond: R.b, kind: R.b.kind, x: g.x, y: g.y }); return;
    }
    if (k.ctl !== 0) { t.mvCtl = 1; hold(t); t.mvSafe = Math.max(t.mvSafe, .5); } if (f.timeFrozenBy) return leave(R);
    const done = k.step(R, dt, R.T) || R.T > k.max; drift(R, dt); const o = !done && k.seat?.(R); if (o) sit(R, o, k.buck?.(R) || 0); else if (!k.apart?.(R)) meet(R, dt); if (done) leave(R);
  }
  function step(dt) {
    if (!S.on) return; charge(0, dt); charge(1, dt);
    if (S.run) run(S.run, dt); else { const a = wants(0), b = wants(1); if (a || b) call(a && b ? (side(0).full >= side(1).full ? 0 : 1) : a ? 0 : 1); }
    const R = S.run; for (let i = 0; i < 2; i++) { const t = lead(i), d = side(i); if (t) t.bdSum = (d ? d.q + d.full * 7 + d.armed * 1000 + d.uses * 100 : 0) + (R && R.team === i ? R.T * 31 + R.n * 13 + R.g.x + R.g.y * 3 + R.g.wtH : 0); }      // for the fingerprint two devices compare
  }

  /* contacts: they fill the gauges, and while a bond runs the pair strikes with its strong side */
  const previousCollide = collide;
  collide = function (a, b) {
    if (!S.on || !a || !b || a.out || b.out || a.burst || b.burst || teamOf(a) === teamOf(b)) return previousCollide(a, b); const R = S.run, dx = b.x - a.x, dy = b.y - a.y, d = mag(dx, dy) || 1, nx = dx / d, ny = dy / d, v = -((b.vx - a.vx) * nx + (b.vy - a.vy) * ny), fresh = !(a.ixContactWith === b && a.ixContactFrames > 0), t = R && R.ph === 'go' && (R.t === a || R.t === b) && (R.f === a || R.f === b) ? R.t : null, w = t && t.omega, vx = t && t.vx, vy = t && t.vy, r = previousCollide(a, b);
    if (!fresh || a.ixContactWith !== b || a.ixContactFrames !== 1 || a.out || b.out || a.burst || b.burst) return r; if (v > 30) for (const o of [a, b]) { const q = side(teamOf(o)); if (q && q.q < 100 && R?.team !== teamOf(o)) q.q = Math.min(99.99, q.q + TUNE.gauge.clash * clamp(v / 330, 0, 1.2)); }
    if (t) { const k = K[R.b.kind]; if (k.ctl !== 0) { t.vx = lerp(t.vx, vx, .38); t.vy = lerp(t.vy, vy, .38); } if (Math.abs(t.omega) < Math.abs(w)) { t.omega += (w - t.omega) * .62; t.spin = t.omega; } const s = t === a ? 1 : -1; k.hit?.(R, nx * s, ny * s, Math.max(0, v)); } return r;
  };
  const burstGain = window.arenaBurstGain; if (burstGain) window.arenaBurstGain = (t, g) => burstGain(t, g) * (S.run?.ph === 'go' ? t === S.run.t ? TUNE.burst[0] : t === S.run.f ? TUNE.burst[1] : 1 : 1);

  /* what the interface shows: null = this side has no bond */
  function view(i) { const d = side(i); if (!d) return null; const n = now(i), R = S.run; return { bond: d.bond, partner: d.cfg[1 - n], gauge: d.q / 100, ready: d.q >= 100, armed: !!d.armed, left: Math.max(0, TUNE.wait - d.full), old: n === 1, spent: n === 1 && !d.back, run: R && R.team === i ? R.ph : '', uses: d.uses }; }
  window.ArenaBonds = { TUNE, LIST, TWIN, EL, KINDS: K, of, add, begin, off, step, press, view, state: S, guests, kit: { at, inside, bearing, part, might, strike, trail, mid, mid2, kickup, blast, sit } };
  document.documentElement.dataset.arenaBonds = 'v14';
})();
