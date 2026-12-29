/* Bonds V19 — the ten tops of tops-v19.js make friends: two to four bonds for each of them, among themselves and with
   those who were there before. The joint moves are the twenty kinds of bonds-v14.js and bonds-v16.js. */
(() => {
  const BD = window.ArenaBonds; if (!BD || !metaPresets.bouncyPudding) return;
  for (const d of BD.LIST) d.fresh = 0;                                                                  // these are the new ones now
  BD.add([
    ['bouncyPudding', 'moonRabbit', '中秋甜點', 'vault', 'gold', '把布丁當彈床，月兔越跳越高，一次比一次重。'],
    ['bouncyPudding', 'springBoxer', '彈力加倍', 'pinball', 'gold', '布丁和拳套當彈柱，對手被彈來彈去停不下來。'],
    ['bouncyPudding', 'grumpyPuffer', '軟綿綿陷阱', 'cradle', 'petal', '軟的接住、鼓的頂回去，夾在中間最難受。'],
    ['grumpyPuffer', 'whaleT1', '海底氣泡', 'vortex', 'water', '巨鯨捲起水渦，河豚往裡面吹滿泡泡。'],
    ['grumpyPuffer', 'festivalRockets', '一觸即發', 'rally', 'fire', '一個鼓到極限、一個點著引信，碰到就炸。'],
    ['grumpyPuffer', 'enchantressSiren', '泡泡搖籃曲', 'guard', 'water', '一個唱歌、一個吐泡泡，受的傷慢慢就好了。'],

    ['inkOctopus', 'mirageChameleon', '墨影分身', 'decoy', 'shadow', '墨汁一噴，哪一顆是真的誰也看不清。'],
    ['inkOctopus', 'corsairHelm', '海怪與船長', 'sweep', 'water', '觸手拉網、船長掌舵，整片海都是他們的。'],
    ['inkOctopus', 'thunderDrum', '八爪鼓手', 'quake', 'thunder', '八隻手一起擂鼓，地面連震不停。'],
    ['moonRabbit', 'moonGate', '月宮來客', 'seesaw', 'light', '月兔從月門跳下來，翹板另一頭的對手就飛上月亮。'],
    ['moonRabbit', 'starSaucer', '登月計畫', 'yoyo', 'star', '飛碟放下光索，抓著月兔一收一放，像太空溜溜球。'],
    ['moonRabbit', 'woodenSage', '童謠跳繩', 'rope', 'wood', '小白兔跳啊跳，一、二、三……換你跳。'],

    ['steamExpress', 'chronoClockEmperor', '準點列車', 'cannon', 'gear', '秒針指到整點，列車一秒不差地衝出去。'],
    ['steamExpress', 'burrowDrill', '隧道工程', 'tower', 'earth', '鑽頭架在車頭上，前面是山也直接開過去。'],
    ['steamExpress', 'polarMagnet', '磁浮特快', 'curling', 'magnet', '磁軌一鋪完全沒有摩擦，推一下就滑到底。'],
    ['lionDance', 'festivalRockets', '開春大吉', 'pincer', 'fire', '獅頭從前、鞭炮從後，熱熱鬧鬧夾著打。'],
    ['lionDance', 'dran', '龍獅獻瑞', 'binary', 'gold', '龍在外、獅在內，繞著彼此舞成一團。'],
    ['lionDance', 'thunderDrum', '鑼鼓點陣', 'vault', 'beast', '跟著鼓點一躍再躍，每一拍都踩在對手頭上。'],
    ['festivalRockets', 'meteor', '流星煙火', 'sling', 'star', '把煙火綁在流星上甩一圈，放手就是滿天花火。'],

    ['shadowNinja', 'sevenfoldSwordSovereign', '影舞七曜', 'rally', 'steel', '影子一刀、劍光一刀，看不清是誰出的手。'],
    ['shadowNinja', 'skyPouncer', '鷹隼忍法', 'rodeo', 'shadow', '從天上落到對手背上，抓緊了就往牆上衝。'],
    ['shadowNinja', 'silkMatron', '蛛絲絆索', 'rope', 'silk', '蛛絲拉成絆繩，忍者在暗處收緊，誰經過誰跌倒。'],
    ['starSaucer', 'omniObserver', '外星訊號', 'vortex', 'light', '算好軌道、打開光束，把對手吸到正中央。'],
    ['starSaucer', 'twinNova', '星際碰碰', 'binary', 'star', '雙星拉著飛碟打轉，轉一圈就是一光年。'],
    ['springBoxer', 'bloodrageBerserker', '街頭拳王', 'cradle', 'beast', '一個用拳、一個用斧，把對手當沙包來回打。'],
    ['springBoxer', 'knightT1', '鐵拳騎士', 'flail', 'steel', '拳套拴上鎖鏈掄起來，比流星錘還重。']
  ]);
  document.documentElement.dataset.bondsMore = 'v19';
})();
