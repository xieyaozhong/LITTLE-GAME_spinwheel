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
     swing fluid armor magnet hook · jack wind valve piston eddy · cup cam flint shift      a part with a life of its own: see `live`, `meet` and TUNE
     seek ridge  drives itself out to the rail (px/s²), how much of the low ridge is left for it to climb
     steer       how it answers a finger               late     how long its last turns take
     trim        its share of all lost spin, found by letting tops with all parts play each other thousands of times */
  const RING = {
    light: { name: '輕量環', text: '起步快、轉彎靈活；被撞時也飛得比較遠。', w: -9, mass: .74, inertia: .92, s: 2, tags: ['起步快', '容易被撞飛'], trim: 0.912 },
    heavy: { name: '重鋼環', text: '重了一大截，很難被推動，落地也特別沉；起步和轉彎都變慢。', w: 9, mass: 1.38, inertia: 1.06, s: -3, tags: ['推不動', '轉彎慢'], trim: 1.093 },
    fly: { name: '飛輪環', text: '重量集中在最外圈，碰撞時轉速掉得少，也站得更穩；轉彎比較慢。', w: 3, mass: 1.07, inertia: 1.42, d: 3, s: -2, steady: 1.14, tags: ['少掉轉速', '轉彎慢'], trim: 1.115 },
    saw: { name: '鋸齒環', text: '撞得更狠，還會磨掉對手的轉速；自己的鎖扣也比較容易鬆。', a: 7, b: -4, w: 1, mass: 1.02, bite: .11, hit: 1.20, burst: 1.12, tags: ['撞擊更狠', '容易鬆脫'], trim: 0.935 },
    bumper: { name: '橡膠護環', text: '把衝擊吸掉，不容易被撞飛或解體；撞人的力道也變小。', a: -5, d: 5, b: 6, w: 2, mass: 1.04, e: -.22, mu: .05, burst: .64, knock: .72, hit: .82, tags: ['吸收衝擊', '撞擊變軟'], trim: 1.077 },
    roller: { name: '滾珠環', text: '外圈會自己空轉，對手的攻擊一碰就滑開，交鋒時很省轉速；反擊比較弱。', a: -4, d: 4, w: 3, mass: 1.05, mu: -.16, bite: -.09, hold: .20, knock: .90, hit: .90, free: 1, tags: ['攻擊滑開', '反擊較弱'], trim: 1.075 },
    wing: { name: '導流翼環', text: '旋轉時把自己壓向地面，很難被掀飛或撞出界；風阻讓轉速掉得快一點。', d: 4, w: -1, mass: .98, hop: .50, wall: 1.40, lean: .88, drag: .00007, tags: ['緊貼地面', '風阻較大'], trim: 1.031 },
    swing: { fresh: 1, name: '擺錘環', text: '轉得快時，四顆重錘往外甩開，打得更遠也更重；轉速掉到一半就收回來，縮成穩穩的小圓。', a: 3, w: 4, mass: 1.10, swing: 1, tags: ['越快越重擊', '慢了就收起'], trim: 1.136 },
    fluid: { fresh: 1, name: '液流環', text: '環裡的重液會跟著一起轉，被撞掉的轉速，液體會慢慢推回來；想再加速時也比較拖。', w: 3, mass: 1.08, fluid: 1, tags: ['轉速推回來', '補轉速較慢'], trim: 1.3 },
    armor: { fresh: 1, name: '裝甲環', text: '三片厚甲各替你擋一記重擊，擋完就剝落；掉光之後，本體反而變輕變快。', w: 7, d: 3, mass: 1.26, armor: 3, tags: ['擋三記重擊', '掉光就變輕'], trim: 1.026 },
    magnet: { fresh: 1, name: '磁力環', text: '把靠近的對手吸過來貼身打，自己也會被拉過去；兩個磁力環碰面，反而互相推開。', w: 2, mass: 1.05, magnet: 1, tags: ['吸住對手', '自己也被拉'], trim: 1.011 },
    hook: { fresh: 1, name: '鉤爪環', text: '撞上時勾住對手，順著旋轉方向把它甩到一旁；自己也會被帶偏。', a: 3, d: -2, w: 1, mass: 1.02, hook: 1, tags: ['把對手甩偏', '自己被帶偏'], trim: 1.052 }
  };
  const LOCK = {
    low: { name: '三爪低鎖', text: '貼近地面，能鏟到對手底下把它掀起來；歪掉時容易刮到地。', sides: 3, h: 48, high: -1, scoop: 1, a: 3, b: -4, w: -2, mass: .97, steady: 1.06, tags: ['掀起對手', '容易刮地'], trim: 0.993 },
    tall: { name: '五爪高鎖', text: '站得高，歪很多也不會刮地，從上面壓制對手；但比較容易被掀起來。', sides: 5, h: 86, high: 1, a: 4, w: 1, mass: 1.02, press: .55, steady: .95, tags: ['從上壓制', '容易被掀'], trim: 1.04 },
    nine: { name: '九環密鎖', text: '鎖得最緊，很難解體，也重一些；沒有突出的爪，撞擊比較圓。', sides: 9, h: 60, a: -2, b: 10, w: 3, mass: 1.06, burst: .58, tags: ['很難解體', '撞擊較圓'], trim: 1.083 },
    offset: { name: '偏心鎖', text: '重心偏在一邊：重的那側打中就是重擊；自己轉起來也會晃。', sides: 1, h: 60, a: 3, d: -3, off: .85, wobble: .035, steady: .94, tags: ['一側重擊', '轉動會晃'], trim: 0.939 },
    damper: { name: '避震鎖', text: '裡面有避震器，被撞時不容易歪倒；打出去的力道也軟一點。', sides: 6, h: 66, d: 4, b: 3, w: 1, mass: 1.02, lean: .52, burst: .86, hit: .93, knock: .92, tags: ['不容易歪倒', '力道較軟'], trim: 1.08 },
    clutch: { name: '離合鎖', text: '每次交鋒都從對手身上搶走一點轉速；鎖扣比較脆弱。', sides: 4, h: 60, b: -5, w: 1, mass: 1.02, steal: .62, burst: 1.18, tags: ['搶走轉速', '鎖扣脆弱'], trim: 1.08 },
    jack: { fresh: 1, name: '升降鎖', text: '開場站得高，從上面壓制對手；轉速掉到一半就整個降下來，改成貼地把對手掀起來。', sides: 4, h: 72, jack: 1, a: 2, w: 2, mass: 1.04, tags: ['先壓制後掀人', '升降要時間'], trim: 1.075 },
    wind: { fresh: 1, name: '發條鎖', text: '每次被撞都把發條上緊；轉速低的時候一口氣放開，重新加速往前衝。', sides: 7, h: 60, wind: 1, s: 2, w: 1, mass: 1.02, tags: ['蓄力再加速', '前段沒效果'], trim: 1.224 },
    valve: { fresh: 1, name: '洩壓鎖', text: '零件快要鬆脫時自動洩壓，鎖扣重新咬緊，噴出的氣把對手震開；每次都耗一點轉速。', sides: 4, h: 60, valve: 1, d: 2, w: 1, mass: 1.02, tags: ['快解體時自救', '洩壓耗轉速'], trim: 1.07 },
    piston: { fresh: 1, name: '活塞鎖', text: '被撞的力量先壓進活塞，下一瞬間原封不動打回去；對手閃遠了就打不到。', sides: 5, h: 66, piston: 1, a: 3, s: -1, w: 2, mass: 1.04, tags: ['隔一瞬打回去', '太遠打不到'], trim: 1.081 },
    eddy: { fresh: 1, name: '渦流鎖', text: '不必碰到，靠近就讓對手越轉越慢；自己也會慢一點。', sides: 8, h: 60, eddy: 1, w: 2, mass: 1.04, tags: ['隔空減速', '自己也變慢'], trim: 1.103 }
  };
  const TIP = {
    flat: { name: '平底軸', text: '滿場飛奔，常常衝上外圈軌道；轉速消耗得快。', a: 2, s: -2, steer: 1.08, ridge: .6, tip: { mu: .34, rolling: .046, drive: 3.60, stability: .80, rail: 1.28, bounce: .54 }, tags: ['滿場飛奔', '耗轉速'], trim: 1.038 },
    rubber: { name: '橡膠軸', text: '抓地力最強，被撞後很快煞住，手指拖曳也最靈敏；最耗轉速。', a: 1, d: 3, s: -4, steer: 1.32, grip: 2.0, brake: .40, knock: .90, tip: { mu: .48, rolling: .056, drive: 2.40, stability: .88, rail: 1.05, bounce: .46 }, tags: ['抓地煞得住', '最耗轉速'], trim: 1.115 },
    gear: { name: '齒輪軸', text: '用齒咬住外圈軌道，衝刺更久也更快；轉速消耗偏快。', a: 3, s: -2, dash: 1, ridge: .25, seek: 150, tip: { mu: .27, rolling: .041, drive: 1.05, stability: .86, rail: 1.78, bounce: .56 }, tags: ['軌道衝刺', '耗轉速'], trim: 1.051 },
    hexa: { name: '六角軸', text: '站定中央不讓位，被推開也很快站回來；不太追人。', d: 4, w: 1, steer: .92, anchor: .72, hold: 92, brake: .45, tip: { mu: .26, rolling: .026, drive: .30, stability: 1.42, rail: .50, bounce: .60 }, tags: ['守住中央', '不太追人'], trim: 1.532 },
    ball: { name: '圓珠軸', text: '圓滑地繞著圈走，省轉速；比較不會主動追人。', s: 3, steer: .92, orbit: 122, tip: { mu: .085, rolling: .013, drive: .18, stability: 1.18, rail: .34, bounce: .64 }, tags: ['滑順省轉', '不太追人'], trim: 1.275 },
    needle: { name: '針尖軸', text: '只有一個點著地：高速時穩得像陀螺儀，轉速一低就容易倒。', s: 5, d: -2, steer: .78, upright: 1, hold: 62, tip: { mu: .05, rolling: .008, drive: .07, stability: 1.2, rail: .10, bounce: .60 }, tags: ['高速最穩', '低速易倒'], trim: 1.313 },
    bearing: { name: '軸承軸', text: '軸心自己空轉，轉速掉得最慢；使不上力，會被撞著跑。', s: 6, a: -4, steer: .66, knock: 1.32, tip: { mu: .03, rolling: .003, drive: .02, stability: 1.04, rail: .10, bounce: .68 }, tags: ['最省轉速', '會被撞著跑'], trim: 1.162 },
    dish: { name: '寬碟軸', text: '底盤又寬又低，轉速快用完了還能撐著轉；動作比較慢。', d: 3, w: 2, mass: 1.04, steer: .9, late: 1.55, brake: .60, tip: { mu: .17, rolling: .023, drive: .26, stability: 1.30, rail: .36, bounce: .56 }, tags: ['收尾最久', '動作慢'], trim: 1.254 },
    spring: { name: '彈簧軸', text: '衝刺時會跳起來，落地把附近的對手震開；落地會耗一點轉速。', a: 2, spring: 1, hop: 1.25, tip: { mu: .26, rolling: .036, drive: .74, stability: .94, rail: .90, bounce: .72 }, tags: ['跳躍重踏', '落地耗轉'], trim: 0.971 },
    cup: { fresh: 1, name: '吸盤軸', text: '一停下來就吸住地面，輕輕撞推不動；夠重的一擊才會把它「啵」一聲拔起來。', d: 4, s: -1, steer: .95, cup: 1, brake: .85, hold: 48, tip: { mu: .30, rolling: .026, drive: .34, stability: 1.26, rail: .30, bounce: .50 }, tags: ['吸住推不動', '重擊會拔起'], trim: 1.434 },
    cam: { fresh: 1, name: '迴旋軸', text: '尖端歪一邊，走起路來一直畫圈，對手很難瞄準；自己也打不太準。', d: 1, cam: 1, wobble: .02, steer: .95, tip: { mu: .16, rolling: .020, drive: .55, stability: 1.0, rail: .50, bounce: .62 }, tags: ['路線難捉摸', '自己也打不準'], trim: 1.055 },
    flint: { fresh: 1, name: '火石軸', text: '跑得越多越燙，燙到冒火就朝對手猛衝一次；一路磨擦也比較耗轉速。', a: 3, s: -2, flint: 1, ridge: .8, tip: { mu: .30, rolling: .040, drive: 1.7, stability: .92, rail: .80, bounce: .56 }, tags: ['跑熱就猛衝', '耗轉速'], trim: 1.02 },
    shift: { fresh: 1, name: '雙段軸', text: '轉得快時是平底，滿場搶攻；慢下來就伸出細尖，安靜地撐到最後。', a: 1, s: 1, shift: 1, ridge: .7, tip: { mu: .32, rolling: .042, drive: 3.0, stability: .86, rail: 1.12, bounce: .55 }, tags: ['先攻後守', '變形後跑不動'], trim: 1.3 }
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
    dash: { v: 58, reach: 7, again: .45 },      // 齒輪軸: faster on the rail, catches it from further away, sooner again
    swing: { from: .40, to: .64, rate: 3.2, inertia: .30, hit: .24, reach: .075 },      // 擺錘環: folded below, spread above this share of its spin; what the spread weights add
    fluid: { share: .40, k: 1.3 },    // 液流環: how much the liquid weighs against the top, how fast the two find one speed (per s)
    armor: { v: 112, rest: .55, knock: .52, burst: .40, hold: .16, bare: .70, drive: 1.16 },      // 裝甲環: what one plate takes, and the weight and drive of the top without them
    magnet: { R: 92, a: 235, self: .8, same: 1.5 },      // 磁力環: reach beyond the rims, px/s² right in front of it
    hook: { v: 78, rest: .75, turn: .86, min: 130, back: .42 },      // 鉤爪環: how much of a rival's flight is bent sideways
    jack: { low: .52, high: .68, rate: 1.7, press: .48, scoop: .85, steady: [1.07, .97] },
    wind: { keep: .62, max: 11, at: [.46, .27, .15], min: 1.1, time: 1.1, push: 120 },      // 發條鎖: share of the spin a contact cost that is wound up, when it is let go
    valve: { at: 44, off: 30, R: 104, dv: [18, 84], hop: 46, drain: .25, cost: .7, rest: 4.5 },
    piston: { v: 78, wait: .17, rest: .8, R: 60, dv: [34, 104], hop: 26, drain: .22, back: 34 },
    eddy: { R: 78, k: .062, self: .42 },      // 渦流鎖: share of the rival's spin per s when almost touching
    cup: { v: 74, after: .22, brake: 5.2, pull: 205, knock: .26, hop: 96, rest: 1.5 },      // 吸盤軸: sticks when this slow for so long; the blow that tears it off
    cam: { a: 470, turn: 5.3 },        // 迴旋軸: px/s² round and round, rad/s
    flint: { way: 840, cool: .03, v: 336, cost: .30, from: .16 },      // 火石軸: px it runs until it glows
    shift: { low: .50, high: .66, rate: 1.9, tip: { mu: .05, rolling: .008, rail: .10, bounce: .60 }, steady: 1.48, drive: .56, hold: 60 }      // 雙段軸: the second tip
  };

  /* ---------- which parts: 'ring.lock.tip', '-' = its own ---------- */
  function read(code) { const p = String(code || '').split('.'), k = { ring: RING[p[0]] ? p[0] : '', lock: LOCK[p[1]] ? p[1] : '', tip: TIP[p[2]] ? p[2] : '' }; return k.ring || k.lock || k.tip ? k : null; }
  const code = k => k ? SLOTS.map(s => k[s] && SLOT[s].of[k[s]] ? k[s] : '-').join('.') : NONE, clean = c => code(read(c));
  /* one block of wood: of the wooden top only the nail can be changed */
  const may = (c, slot) => !c ? false : c.shape === 'wooden' ? slot === 'tip' : true, only = (c, k) => { if (!k) return null; const o = {}; let any = false; for (const s of SLOTS) { o[s] = may(c, s) ? k[s] : ''; if (o[s]) any = true; } return any ? o : null; };
  function random(rnd = Math.random, p = .7) { const o = {}; for (const s of SLOTS) { const K = Object.keys(SLOT[s].of); o[s] = rnd() < p ? K[Math.floor(rnd() * K.length)] : ''; } return code(o); }

  /* the top with its parts: a new configuration. ptRaw keeps the numbers of the blades alone, for everything that asks what kind of top this is */
  /* the giant (titan-v11.js) wears all of them, but walks: a tip is the kind of foot it has, and every part is worth something else to it.
     wide: how much further out from the middle its rim is; run: how much the drifting of a tip moves it; dash: speed of its charge; valve: it holds on longer first;
     trim: share of lost spin per part, as `trim` above, found the same way */
  const GIANT = {
    wide: 30, run: .38, dash: 212, way: .22, valve: 64,
    trim: { light: .87, heavy: 1.16, fly: 1.04, saw: .89, bumper: 1.12, roller: 1.01, wing: .95, swing: 1.20, fluid: 1.16, armor: 1.01, magnet: 1.26, hook: .92, low: .87, tall: 1.05, nine: 1.17, offset: 1.02, damper: 1.14, clutch: .66, jack: 1.04, wind: 1.28, valve: 1.17, piston: 1.10, eddy: 1.06, flat: 1.01, rubber: .96, gear: 1.07, hexa: 1.08, ball: 1.04, needle: 1.14, bearing: 1.13, dish: 1.04, spring: .98, cup: 1.05, cam: 1.00, flint: .99, shift: 1.12 },
    text: {
      heavy: ['腳步更慢，每一步卻震得更遠、更高，拳頭也更重。', ['腳步更震', '走得慢']], light: ['身體變輕，追得更快；踏地的震動和拳頭都輕了一點。', ['追得更快', '拳頭較輕']],
      swing: ['轉得快時重錘甩開，撞擊和拳頭都更重；慢下來就收回。', ['越快拳越重', '慢了就收起']], armor: ['三片厚甲各擋一記重擊；掉光後身體變輕，腳步反而更快。', ['擋三記重擊', '掉光走更快']], magnet: ['把附近的對手吸過來，直接拉進拳頭打得到的地方。', ['吸進拳頭範圍', '自己也被拉']],
      wind: ['每次被撞都把發條上緊；轉速低時一口氣放開，連腳步都會加快。', ['蓄力再加速', '前段沒效果']], piston: ['被撞會用活塞頂回去；揮完一拳，另一隻手立刻再補一拳。', ['連揮兩拳', '太遠打不到']], valve: ['零件快要鬆脫時自動洩壓，用氣浪把身邊的對手震開。', ['快解體時自救', '洩壓耗轉速']],
      flat: ['大步快走，一路緊追對手；比較耗轉速。', ['追得最快', '耗轉速']], rubber: ['每一步都踩得很牢，被撞也不會滑；踏地震得更高。', ['踩得很牢', '耗轉速']], gear: ['一步比一步快，越追越猛；被撞歪就要重新起步。', ['越走越快', '被撞就重來']], hexa: ['守在中央慢慢走，每一步都特別重。', ['守住中央', '走得慢']],
      ball: ['繞著弧線逼近對手，很難看準牠從哪邊來。', ['繞著包抄', '不走直線']], needle: ['腳步又輕又穩，很省轉速；踏地的震動小很多。', ['省轉速', '震動較小']], bearing: ['每一步都往前滑一大段，轉速掉得最慢；也比較容易被推開。', ['一步滑很遠', '會被推著跑']], dish: ['腳掌特別寬，踏一步整片場地都在晃；步伐比較慢。', ['震得最遠', '步伐慢']],
      spring: ['不用走的，用跳的：每一跳都整個砸下來，把附近的對手震飛。', ['跳著走', '落地耗轉']], cup: ['站定就吸住地面，誰都推不動；每一步拔起腳時震得更重。', ['吸住推不動', '重擊會拔起']], cam: ['左一步、右一步地搖晃前進，很難瞄準。', ['左右搖擺', '自己也打不準']], flint: ['腳底越磨越燙，燙到冒火就整個衝向對手。', ['走熱就猛衝', '耗轉速']], shift: ['先大步搶攻，轉速掉到一半就換成細尖，輕步撐到最後。', ['先攻後守', '變形後走得慢']]
    }
  };
  // what a part says about itself, told for the top that wears it
  const told = (slot, id, c) => { const p = SLOT[slot]?.of[id], g = c?.juggernautEngine && GIANT.text[id]; return p && g ? { ...p, text: g[0], tags: g[1] } : p; };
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
      this.ptE = this.ptMu = this.ptBite = this.ptHold = this.ptHigh = 0; this.ptHit = this.ptKnock = this.ptBurst = this.ptHop = this.ptWall = this.ptLean = this.ptDrive = this.ptSteer = this.ptLate = this.ptTrim = this.ptI = this.ptRidge = 1; this.ptRail = this.ptN = this.ptA = this.ptAt = this.ptB = this.ptBt = this.ptC = this.ptCt = 0;      // A B C: what ring, ratchet and tip are doing just now, and since or until when. Neutral: nothing below changes a digit
      if (c !== data) equip(this, read(c.pt));
    }
    update(dt, opponent) {
      const K = this.ptKit; if (!K || this.out || this.burst) return super.update(dt, opponent);
      const w = Math.abs(this.omega), share = clamp(w / (this.omega0 || 50), 0, 1), lunge = this.ixLunge, h = this.wtH, v = this.wtV, T = K.T;
      if (K.turns) turns(this, K, share, dt); if (T?.upright || K.turns) this.tip.stability = K.st * (T?.upright ? TUNE.upright[0] + TUNE.upright[1] * share : 1) * K.more;
      if (T?.anchor) { const cx = this.x - W / 2, cy = this.y - H / 2; this.ptKnock = K.knock * (cx * cx + cy * cy < innerR * innerR * .22 ? T.anchor : 1); }
      if (T) run(this, T, share, dt); super.update(dt, opponent); if (this.out || this.burst || this.timeFrozenBy) return;
      if (K.drag) { this.omega -= L(this.omega) * Math.min(w, K.drag * w * w * dt); this.spin = this.omega; this.lift = Math.max(0, this.lift - dt * .9); }
      if (K.live) live(this, K, opponent, share, dt);
      if (T?.grip && this.wtSkid > 0 && this.wtH <= 0 && !(this.ctRide > 0) && !(this.mvPh === 2)) { const G = TUNE.grip, q = mag(this.vx, this.vy); if (q > G.from) { const f = Math.exp(-G.k * T.grip * (q - G.from) / 100 * dt); this.vx *= f; this.vy *= f; if (q > 150 && !(this.ptMark > time)) { this.ptMark = time + .12; fx({ k: 'skid', a: this, x: this.x, y: this.y, power: q }); } } }
      if (T?.spring) spring(this, lunge, h, v);
      if (T?.dash && K.ride > 0 && !(this.ctRide > 0)) { this.xDashCooldown = Math.max(0, this.xDashCooldown - TUNE.dash.again); this.impactBoost = Math.max(this.impactBoost, 34); } if (T?.dash) K.ride = this.ctRide;
    }
  };
  /* what a tip does all the time: a broad foot brakes, a post stays in the middle, a gear looks for the rail */
  function run(t, T, share, dt) {
    if (t.timeFrozenBy || t.wtH > 1 || t.ctRide > 0 || t.mvPh || window.ArenaInteraction.busy(t)) return; const x = t.x - W / 2, y = t.y - H / 2, d = mag(x, y) || 1, free = (1 - Math.min(1, t.ixSteering || 0)) * t.ptKit.run;
    if (T.brake && !(t.ixLunge > .2)) { const f = Math.exp(-T.brake * dt); t.vx *= f; t.vy *= f; }
    if (T.hold && !(t.ixLunge > .2) && !(t.ixDuel > 0)) { const a = T.hold * free * (.35 + .65 * share) * Math.min(1.4, d / innerR * 1.6) * dt; t.vx -= x / d * a; t.vy -= y / d * a; }
    if (T.orbit && !(t.ixLunge > .2) && !(t.ixDuel > 0)) { const s = L(t.omega), r = innerR * .56, tx = -y / d * s, ty = x / d * s, v = T.orbit * (.45 + .55 * share), gx = tx * v + x / d * (r - d) * 1.5 - t.vx, gy = ty * v + y / d * (r - d) * 1.5 - t.vy, g = mag(gx, gy) || 1, a = Math.min(g * 2.4, 150) * free * dt; t.vx += gx / g * a; t.vy += gy / g * a; }
    if (T.shift && t.ptC < .5 && !(t.ixLunge > .2) && !(t.ixDuel > 0)) { const a = TUNE.shift.hold * free * (1 - 2 * t.ptC) * Math.min(1.4, d / innerR * 1.6) * dt; t.vx -= x / d * a; t.vy -= y / d * a; }
    if (T.cam) { const C = TUNE.cam, a = C.a * free * (.4 + .6 * share) * (t.ixLunge > .2 ? .45 : 1) * dt; t.ptC += C.turn * (.55 + .45 * share) * L(t.omega) * dt; if (t.ptC > Math.PI) t.ptC -= Math.PI * 2; else if (t.ptC < -Math.PI) t.ptC += Math.PI * 2; t.vx += Math.cos(t.ptC) * a; t.vy += Math.sin(t.ptC) * a; }
    if (T.cup) suck(t, dt);
    if (T.seek && t.xDashCooldown <= 0 && share > .42 && t.ixQuiet > .3) { const s = L(t.omega), a = T.seek * free * dt; t.vx += (x / d - y / d * s * .55) * a; t.vy += (y / d + x / d * s * .55) * a; }
  }
  function equip(t, k) {
    const R = RING[k.ring], K = LOCK[k.lock], T = TIP[k.tip], P = [R, K, T].filter(Boolean), was = t.tip, big = !!t.c.juggernautEngine;
    const M = window.ArenaContact.TUNE.weight, m = big ? clamp(times(P, 'mass'), .74, 1.42) : clamp(clamp(1.5 * Math.exp((t.c.ptRaw.w - M.mid) * M.spread), M.min, M.max) * times(P, 'mass'), .62, 2.7) / t.mass, i = times(P, 'inertia'); t.mass *= m; t.invMass = 1 / t.mass; t.ptI = i; t.inertia *= m * i; t.invInertia = 1 / t.inertia; t.wtAgile = big ? .3 * Math.pow(1 / m, M.agile) : Math.pow(1.5 / t.mass, M.agile);       // the weight itself is `mass`; `w` only says so in the menus
    t.tip = { ...was, ...(T?.tip || {}) }; t.tip.stability *= times(P, 'steady'); t.baseTilt += sum(P, 'wobble');
    t.ptE = sum(P, 'e'); t.ptMu = sum(P, 'mu'); t.ptBite = sum(P, 'bite'); t.ptHold = sum(P, 'hold'); t.ptHigh = sum(P, 'high');
    for (const [f, q] of [['ptHit', 'hit'], ['ptKnock', 'knock'], ['ptBurst', 'burst'], ['ptHop', 'hop'], ['ptWall', 'wall'], ['ptLean', 'lean'], ['ptSteer', 'steer'], ['ptLate', 'late'], ['ptTrim', 'trim']]) t[f] = times(P, q); t.ptN = P.length; if (big) t.ptTrim = [k.ring, k.lock, k.tip].reduce((v, n) => v * (GIANT.trim[n] ?? 1), 1);
    if (T) { const g = d => TUNE.traction[0] + TUNE.traction[1] * d; t.ptDrive = clamp(g(T.tip.drive) / g(was.drive), .5, 1.6); if (T.dash) t.ptRail = 1; } t.ptRidge = times(P, 'ridge');
    const own = K || {}, r = R || {}, p = T || {}, w = Math.abs(t.omega);
    if (r.swing) { t.ptA = 1; const q = 1 + TUNE.swing.inertia; t.ptI *= q; t.inertia *= q; t.invInertia = 1 / t.inertia; t.ptHit *= 1 + TUNE.swing.hit; } if (r.fluid) t.ptA = w; if (r.armor) t.ptA = r.armor; if (own.jack) { t.ptB = 1; t.ptHigh += 1; } if (p.shift) t.ptC = 1; if (p.cam) t.ptC = index0(t);
    t.ptKit = { ...k, R, K, T, big, more: 1, far: big ? GIANT.wide : 0, run: big ? GIANT.run : 1, hit: times(P, 'hit'), high: sum(P, 'high'), drive: t.ptDrive, step: 0, r0: t.r, w0: w, kn: 1, bu: 1, ho: 0, rest: 0,
      swing: r.swing, fluid: r.fluid, armor: r.armor, magnet: r.magnet, hook: r.hook, jack: own.jack, wind: own.wind, valve: own.valve, piston: own.piston, eddy: own.eddy, cup: p.cup, flint: p.flint, shift: p.shift,
      turns: !!(r.swing || own.jack || p.shift), live: !!(r.fluid || r.magnet || own.wind || own.valve || own.piston || own.eddy || p.flint), pre: !!(r.swing || r.armor || own.wind || p.cup), st: t.tip.stability, knock: t.ptKnock, drag: sum(P, 'drag'), off: K?.off || 0, steal: K?.steal || 0, press: K?.press || 0, scoop: K?.scoop || 0, free: !!R?.free, ride: 0 };
  }

  /* ---------- parts with a life of their own ---------- */
  const index0 = t => t.index ? Math.PI : 0, setSpin = (t, w) => { t.omega = L(t.omega) * w; t.spin = t.omega; }, there = f => !(f.out || f.burst || f.phaseInvisible || f.skyJumpGhost || f.timeFrozenBy || (f.wtH || 0) > 26 || f.dgRim > 0);
  /* everybody of the other side whose rim is within R: f, the way to it, the gap, and how near (0 … 1) */
  function near(t, R, fn) { for (const f of [...tops]) { if (teamOf(f) === teamOf(t) || !there(f)) continue; const x = f.x - t.x, y = f.y - t.y, d = mag(x, y) || 1, gap = d - f.r - t.r; if (gap < R) fn(f, x / d, y / d, gap, 1 - clamp(gap / R, 0, 1)); } }
  const nearest = (t, R) => { let b = null, m = R; near(t, R, (f, ux, uy, gap) => { if (gap < m) { m = gap; b = { f, ux, uy, gap }; } }); return b; };
  /* before the step: what changes its shape. Weights swing out and in, the ratchet goes down, the second tip comes out */
  function turns(t, K, share, dt) {
    let more = 1;
    if (K.swing) {      // spin is kept the way a skater keeps it: arms in, faster
      const Q = TUNE.swing, was = t.ptA, to = clamp((share - Q.from) / (Q.to - Q.from), 0, 1); t.ptA += (to - was) * Math.min(1, Q.rate * dt); const q = (1 + Q.inertia * t.ptA) / (1 + Q.inertia * was);
      t.inertia *= q; t.invInertia = 1 / t.inertia; t.ptI *= q; setSpin(t, Math.min(t.omega0, Math.abs(t.omega) / q)); t.ptHit = K.hit * (1 + Q.hit * t.ptA); more *= 1.08 - .08 * t.ptA;
      if (!t.ptAt && t.ptA < .32) { t.ptAt = 1; fx({ k: 'tuck', a: t, x: t.x, y: t.y }); } else if (t.ptAt && t.ptA > .72) { t.ptAt = 0; fx({ k: 'spread', a: t, x: t.x, y: t.y }); }
    }
    if (K.jack) {
      const Q = TUNE.jack; if (!t.ptBt && share < Q.low) { t.ptBt = 1; fx({ k: 'lower', a: t, x: t.x, y: t.y }); } else if (t.ptBt && share > Q.high) { t.ptBt = 0; fx({ k: 'raise', a: t, x: t.x, y: t.y }); }
      t.ptB = clamp(t.ptB + (t.ptBt ? -1 : 1) * Q.rate * dt, 0, 1); t.ptHigh = K.high + t.ptB * 2 - 1; K.press = t.ptB > .5 ? Q.press : 0; K.scoop = t.ptB < .5 ? Q.scoop : 0; more *= Q.steady[0] + (Q.steady[1] - Q.steady[0]) * t.ptB;
    }
    if (K.shift) {
      const Q = TUNE.shift; if (!t.ptCt && share < Q.low) { t.ptCt = 1; fx({ k: 'fine', a: t, x: t.x, y: t.y }); } else if (t.ptCt && share > Q.high) { t.ptCt = 0; fx({ k: 'broad', a: t, x: t.x, y: t.y }); }
      const u = t.ptC = clamp(t.ptC + (t.ptCt ? -1 : 1) * Q.rate * dt, 0, 1), A = Q.tip, B = K.T.tip; for (const n of ['mu', 'rolling', 'rail', 'bounce']) t.tip[n] = A[n] + (B[n] - A[n]) * u; t.ptDrive = Q.drive + (K.drive - Q.drive) * u; more *= Q.steady + (1 - Q.steady) * u;
    }
    K.more = more;
  }
  /* after the step: what pulls, brakes, stores and lets go */
  function live(t, K, foe, share, dt) {
    const w = Math.abs(t.omega);
    if (K.fluid) { const Q = TUNE.fluid, q = (t.ptA - w) * Q.k * dt; t.ptA -= q; if (t.omega) setSpin(t, Math.min(t.omega0, w + q * Q.share)); if (t.ptA - w > 2 && !(t.ptAt > time)) { t.ptAt = time + 1.3; fx({ k: 'slosh', a: t, x: t.x, y: t.y, power: t.ptA - w }); } }
    const busy = window.ArenaInteraction.busy(t);
    if (K.magnet && !busy && !(t.wtH > 8) && t.mvPh !== 2) near(t, TUNE.magnet.R, (f, ux, uy, gap, q) => {
      if (window.ArenaInteraction.busy(f)) return; const Q = TUNE.magnet, same = !!f.ptKit?.magnet; if (gap < 1 && !same) return; const g = Q.a * q * (2 - q) * (same ? -Q.same : 1) * dt, a = g * Math.min(1.35, 1.5 / f.mass), b = g * Q.self * Math.min(1.35, 1.5 / t.mass);
      f.vx -= ux * a; f.vy -= uy * a; t.vx += ux * b; t.vy += uy * b; if (q > .22 && !(t.ptAt > time)) { t.ptAt = time + .62; fx({ k: same ? 'repel' : 'pull', a: t, b: f, x: t.x, y: t.y, ux, uy, power: q }); }
    });
    if (K.eddy && !busy && !(t.wtH > 8)) near(t, TUNE.eddy.R, (f, ux, uy, gap, q) => {
      if (window.ArenaInteraction.busy(f)) return; const Q = TUNE.eddy, v = Math.abs(f.omega), g = Q.k * q * dt; setSpin(f, v * (1 - g)); setSpin(t, Math.abs(t.omega) * (1 - g * Q.self)); if (q > .25 && !(t.ptBt > time)) { t.ptBt = time + .55; fx({ k: 'eddy', a: t, b: f, x: t.x, y: t.y, ux, uy, power: q }); }
    });
    if (K.wind) {
      const Q = TUNE.wind; if (t.ptBt > 0) { const q = Math.min(t.ptB, K.step * dt); t.ptB -= q; t.ptBt = Math.max(0, t.ptBt - dt); setSpin(t, Math.min(t.omega0, Math.abs(t.omega) + q)); if (!t.ptBt) t.ptB = 0; }
      else if (K.rest < Q.at.length && share < Q.at[K.rest] && !busy && !t.mvPh) {
        while (K.rest < Q.at.length && share < Q.at[K.rest]) K.rest++;
        if (t.ptB >= Q.min) { t.ptBt = Q.time; K.step = t.ptB / Q.time; const n = nearest(t, 400); if (n) { const k = Q.push * clamp(t.ptB / 6, .35, 1); t.vx += n.ux * k; t.vy += n.uy * k; } fx({ k: 'unwind', a: t, x: t.x, y: t.y, power: clamp(t.ptB / 6, .3, 1.3) }); }
      }
    }
    if (K.valve && t.burstMeter >= (K.big ? GIANT.valve : TUNE.valve.at) && !(t.ptBt > time) && !busy) {
      const Q = TUNE.valve; t.ptBt = time + Q.rest; t.ptB++; t.burstMeter -= Q.off; setSpin(t, Math.max(0, Math.abs(t.omega) - Math.min(Q.cost, w * .03))); window.ArenaMoves?.kit.shock(t, t.x, t.y, Q.R + K.far, Q.dv[0], Q.dv[1], { hop: Q.hop, drain: Q.drain, id: 'parts', k: 'valve', mute: 1 }); fx({ k: 'valve', a: t, x: t.x, y: t.y });
    }
    if (K.piston && t.ptBt > 0 && time >= t.ptBt) {
      const Q = TUNE.piston, q = t.ptB, n = nearest(t, Q.R); t.ptBt = 0; t.ptB = 0; K.rest = time + Q.rest;
      if (n && !busy && !(t.wtH > 14)) { window.ArenaMoves?.kit.shove(t, n.f, n.ux, n.uy, Q.dv[0] + Q.dv[1] * q, { hop: Q.hop * q, drain: Q.drain, id: 'parts', k: 'punch', mute: 1 }); t.vx -= n.ux * Q.back * q; t.vy -= n.uy * Q.back * q; fx({ k: 'punch', a: t, b: n.f, x: t.x + n.ux * t.r, y: t.y + n.uy * t.r, ux: n.ux, uy: n.uy, power: q }); } else fx({ k: 'miss', a: t, x: t.x, y: t.y });
    }
    if (K.flint) {
      const Q = TUNE.flint, v = mag(t.vx, t.vy); t.ptC = clamp(t.ptC + (t.wtH > 1 ? 0 : v * dt / (K.big ? Q.way * GIANT.way : Q.way)) - Q.cool * dt, 0, 1); if (t.ptC < 1 || share < Q.from || busy || t.mvPh || t.gtF || K.big && (t.gtRest > 0 || (t.colossusSkillState || 'idle') !== 'idle') || t.ctRide > 0 || t.wtH > 1 || t.ixDuel > 0 || t.ixLunge > .2) return; const n = nearest(t, innerR * 1.3); if (!n || n.gap < 16) return;
      const lead = clamp((n.gap + t.r) / Q.v, 0, .4), x = n.f.x + n.f.vx * lead - t.x, y = n.f.y + n.f.vy * lead - t.y, m = mag(x, y) || 1, q = K.big ? GIANT.dash : Q.v * Math.pow(1.5 / t.mass, .25); t.vx = t.vx * .25 + x / m * q; t.vy = t.vy * .25 + y / m * q; t.ixLunge = 1; t.impactBoost = Math.max(t.impactBoost, q - 210 - t.c.a * .95 + 30); t.ptC = 0; setSpin(t, w - Math.min(w * .02, Q.cost)); fx({ k: 'ignite', a: t, b: n.f, x: t.x, y: t.y, ux: x / m, uy: y / m });
    }
  }
  /* 吸盤軸: slow enough for a moment and it has sucked itself to the floor. A finger or its own charge peels it off quietly */
  function suck(t, dt) {
    const Q = TUNE.cup, v = mag(t.vx, t.vy); if (t.ptC) { if (t.ixLunge > .2 || t.ixSteering > .35 || t.ixDuel > 0) { t.ptC = 0; t.ptCt = -.5; return; } const f = Math.exp(-Q.brake * dt); t.vx *= f; t.vy *= f; t.wtSkid = Math.min(t.wtSkid, .05); return; }
    if (v > Q.v || t.ixLunge > .2) { t.ptCt = Math.min(t.ptCt, 0); if (t.ptCt < 0) t.ptCt = Math.min(0, t.ptCt + dt); return; } t.ptCt += dt; if (t.ptCt >= Q.after) { t.ptC = 1; t.ptCt = 0; fx({ k: 'stick', a: t, x: t.x, y: t.y }); }
  }
  /* round a contact: weights reach further than the rim, a plate or the suction takes the blow, the clockwork is wound by what it costs */
  function before(t, v) {
    const K = t.ptKit; if (!K?.pre) return; K.r0 = t.r; K.w0 = Math.abs(t.omega); K.kn = t.ptKnock; K.bu = t.ptBurst; K.ho = t.ptHold; if (K.swing) t.r *= 1 + TUNE.swing.reach * t.ptA;
    if (K.armor && t.ptA > 0 && v > TUNE.armor.v) { const Q = TUNE.armor; t.ptKnock *= Q.knock; t.ptBurst *= Q.burst; t.ptHold += Q.hold; } if (K.cup && t.ptC) t.ptKnock *= v > TUNE.cup.pull ? 1.12 : TUNE.cup.knock;
  }
  function behind(t) { const K = t.ptKit; if (!K?.pre) return; t.r = K.r0; t.ptKnock = K.kn; t.ptBurst = K.bu; t.ptHold = K.ho; if (K.wind && !(t.ptBt > 0)) { const q = K.w0 - Math.abs(t.omega); if (q > 0) t.ptB = Math.min(TUNE.wind.max, t.ptB + q * TUNE.wind.keep); } }
  /* the moment two tops meet: t with its part, f the rival, n from t to f */
  function meet(t, f, nx, ny, v, x, y) {
    const K = t.ptKit, giant = f.c.juggernautEngine;
    if (K.armor && t.ptA > 0 && v > TUNE.armor.v && !(t.ptAt > time)) { const Q = TUNE.armor; t.ptA--; t.ptAt = time + Q.rest; if (!t.ptA) { t.mass *= Q.bare; t.invMass = 1 / t.mass; t.inertia *= Q.bare; t.invInertia = 1 / t.inertia; t.wtAgile = K.big ? t.wtAgile * Math.pow(1 / Q.bare, window.ArenaContact.TUNE.weight.agile) : Math.pow(1.5 * (t.mvMass || 1) / t.mass, window.ArenaContact.TUNE.weight.agile); t.ptDrive *= Q.drive; K.drive = t.ptDrive; } fx({ k: t.ptA ? 'plate' : 'bare', a: t, b: f, x, y, ux: nx, uy: ny, power: v, n: t.ptA }); }
    if (K.hook && v > TUNE.hook.v && !(t.ptAt > time) && !window.ArenaInteraction.busy(f)) {
      const Q = TUNE.hook, s = L(t.omega), q = Math.max(Q.min, mag(f.vx, f.vy)) * (giant ? .35 : 1), k = Q.turn * (giant ? .4 : 1), ux = nx * (1 - k) - ny * s * k, uy = ny * (1 - k) + nx * s * k, m = mag(ux, uy) || 1, vx = f.vx, vy = f.vy; t.ptAt = time + Q.rest; f.vx = vx * (1 - k) + ux / m * q * k; f.vy = vy * (1 - k) + uy / m * q * k; f.wtSkid = Math.max(f.wtSkid, .18);
      const b = Q.back * Math.min(1.4, f.mass / t.mass); t.vx -= (f.vx - vx) * b; t.vy -= (f.vy - vy) * b; fx({ k: 'hook', a: t, b: f, x, y, ux: ux / m, uy: uy / m, power: v });
    }
    if (K.piston && v > TUNE.piston.v && !(t.ptBt > 0) && !(K.rest > time)) { t.ptBt = time + TUNE.piston.wait; t.ptB = clamp(v / 300, .25, 1); fx({ k: 'squeeze', a: t, b: f, x, y, ux: nx, uy: ny, power: v }); }
    if (K.cup && t.ptC) { if (v > TUNE.cup.pull) { t.ptC = 0; t.ptCt = -TUNE.cup.rest; t.wtV = Math.max(t.wtV, TUNE.cup.hop * (t.ptHop || 1)); fx({ k: 'pop', a: t, b: f, x: t.x, y: t.y, ux: -nx, uy: -ny, power: v }); } else if (v > 60) fx({ k: 'cling', a: t, b: f, x: t.x, y: t.y, power: v }); }
  }

  /* 彈簧軸: a charge begins with a leap, and coming down it kicks away whatever stands near */
  function spring(t, lunge, h, v) {
    const Q = TUNE.leap; if (t.ixLunge === 1 && lunge !== 1 && t.wtH <= .5 && !t.mvPh && !(t.dgRim > 0)) { t.wtV = Math.max(t.wtV, Q.v * Math.pow(1.5 / t.mass, .35)); t.wtH = Math.max(t.wtH, .6); fx({ k: 'leap', a: t, x: t.x, y: t.y }); return; }
    if (!(h > 0) || t.wtH > 0 || !(v < -Q.min) || t.bbAge < .5 || t.gtDrop) return; const q = clamp(-v / 210, .4, 1.3), K = t.ptKit; t.wtV = K.big ? 0 : Math.min(120, -v * Q.bounce); const w = Math.abs(t.omega); t.omega = L(t.omega) * (w - Math.min(w * .02, Q.cost * q)); t.spin = t.omega;
    window.ArenaMoves?.kit.shock(t, t.x, t.y, Q.R + K.far, Q.dv[0] * q, Q.dv[1] * q, { hop: Q.hop * q, drain: Q.drain, id: 'parts', k: 'stomp', mute: 1 }); fx({ k: 'stomp', a: t, x: t.x, y: t.y, power: q }); if (K.big) window.ArenaTitan?.landed(t, q);
  }

  /* 偏心鎖: does the heavy side (at the angle of the body) face the rival? n = direction to it. 1 = fully, -1 = the light one */
  const side = (t, nx, ny) => Math.cos(t.angle) * nx + Math.sin(t.angle) * ny;
  /* asked by interaction-v2: how much harder (or softer) this blow is */
  function blow(t, nx, ny) { const K = t.ptKit; if (!K?.off) return t.ptHit; const c = side(t, nx, ny), q = TUNE.offset; return t.ptHit * (1 + q[0] + K.off * q[1] * Math.max(0, c) * Math.max(0, c)); }

  /* after a contact: what the clutch takes, what the tall one presses out, how hard the heavy side struck */
  const previousCollide = collide;
  collide = function (a, b) {
    if (!a?.ptKit && !b?.ptKit || !a || !b || a.out || b.out || a.burst || b.burst || teamOf(a) === teamOf(b)) return previousCollide(a, b);
    const dx = b.x - a.x, dy = b.y - a.y, d = mag(dx, dy) || 1, nx = dx / d, ny = dy / d, v = -((b.vx - a.vx) * nx + (b.vy - a.vy) * ny); before(a, v); before(b, v); const r = previousCollide(a, b); behind(a); behind(b);
    if (a.ixContactWith !== b || a.ixContactFrames !== 1 || v < 40 || a.out || b.out || a.burst || b.burst) return r;
    for (const [t, f, s] of [[a, b, 1], [b, a, -1]]) {
      const K = t.ptKit, giant = f.c.juggernautEngine; if (!K) continue; meet(t, f, nx * s, ny * s, v, a.x + nx * a.r, a.y + ny * a.r);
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

  window.ArenaParts = { GIANT, told, RING, LOCK, TIP, SLOT, SLOTS, NONE, TUNE, read, code, clean, may, only, random, fit, blow, now, change, dress, pack, unpack, stored, get kept() { return kept; } };
  document.documentElement.dataset.arenaParts = 'v13';
})();
