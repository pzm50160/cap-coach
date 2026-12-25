/* 會考搶分教練：怪物強度和裝備（畫面在 index.html 的 gamePre、gameGear）
 * 為什麼有這個檔：學生說等級、星塵沒有用。做成網路遊戲的循環：升級 → 打得到更強的怪 → 掉更好的裝備 → 變強 → 再升級。
 * 不放在 game.js：那個檔也貼在老師的試算表裡，分開才不用重貼。
 * 公平原則：裝備只用來跟上更強的怪；不管裝備多好，亂猜都很難贏（tests/gear.test.js 會算）。
 * 網頁用全域 GearCore；測試用 require('../gear.js')。 */
(function (root) {
  'use strict';
  // 怪物強度。lv 是幾級開始打得到；d 是題目最少多難（1 基礎、2 進階、3 挑戰）
  const TIERS = [
    { name: '普通', lv: 1, d: 1 }, { name: '兇猛', lv: 4, d: 1 }, { name: '狂暴', lv: 8, d: 2 },
    { name: '暗影', lv: 12, d: 2 }, { name: '烈焰', lv: 17, d: 3 }, { name: '傳說', lv: 22, d: 3 },
  ];
  // 裝備等階：第 t 種強度的怪掉第 t+1 階，剛好拿來打下一種
  const RANKS = ['', '木製', '鐵製', '白銀', '黃金', '鑽石', '傳說'];
  const PRICE = [0, 8, 18, 32, 50, 75, 110]; // 在裝備鋪直接買，要幾個星塵
  const SLOTS = [
    { id: 'pen', name: '筆', does: '攻擊力' },
    { id: 'armor', name: '護具', does: '擋住強怪的攻擊', top: 5 }, // 第 5 階就擋得住最強的怪，再高沒有用，所以不做
    { id: 'charm', name: '飾品', does: '打贏多拿星塵' },
  ];
  const ATK = [10, 15, 20, 25, 30, 35, 45]; // 筆第幾階的攻擊力（0 是沒有筆）。第 t 種怪的血也照 ATK[t] 變多
  const HURT_MAX = 3;             // 護具不夠時，最多少幾顆愛心
  const CHANCE = { stage: .4, elite: .6, boss: 1 }; // 掉裝備的機率；從來沒拿過裝備的第一次一定掉
  const BOXES = ['wood', 'silver', 'gold'];

  // 怪物的招式：用 modes.js 的玩法作答，所以一樣是從全部選項裡選，不會變好猜
  const MOVES = {
    flip: { name: '隱身術', say: '把答案藏起來了！' }, duel: { name: '分身術', say: '讓答案兩個兩個跑出來！' },
    mark: { name: '騙人術', say: '假裝成同學，寫了一個答案！' }, think: { name: '迷霧', say: '把選項遮住了，先自己想！' },
  };
  const GLOW = 2, STEP = 10, BIG = 5; // 抓到稀有的多幾分；圖鑑每幾分送銀寶箱，每第幾個改送金寶箱

  const topOf = slot => SLOTS.find(s => s.id === slot).top || RANKS.length - 1;
  const gearOf = g => Object.assign({ pen: 0, armor: 0, charm: 0 }, g.gear);
  const nameOf = (slot, rank) => (rank ? RANKS[rank] + SLOTS.find(s => s.id === slot).name : '還沒有' + SLOTS.find(s => s.id === slot).name);
  // 這個等級最強打得到第幾種
  const open = lv => TIERS.filter(t => lv >= t.lv).length - 1;
  // 建議打哪一種：等級夠，而且筆和護具都跟得上
  const best = (g, lv) => { const e = gearOf(g); return Math.min(open(lv), e.pen, e.armor); };
  // 打比自己弱的怪，最多用到高一階的力氣，不然隨便答兩三題就贏了
  const atkOf = (g, t) => ATK[Math.min(gearOf(g).pen, t + 1)];
  // 把 GameCore.start 排好的戰鬥換成第 t 種強度。hp 的單位還是「要打中幾次」，畫面上再乘攻擊力
  function power(b, g, t) {
    if (b.kind === 'wrong') return Object.assign(b, { t: 0, atk: 0 });
    const full = b.max * ATK[t], atk = atkOf(g, t);
    b.max = b.hp = Math.ceil(full / atk);
    b.hearts = b.maxHearts = b.hearts - Math.min(HURT_MAX, Math.max(0, t - gearOf(g).armor));
    return Object.assign(b, { t, atk, full });
  }
  // 畫面上的血量：還沒倒下至少剩 1
  const hpOf = b => (!b.atk ? b.hp : b.hp ? Math.max(1, b.full - (b.max - b.hp) * b.atk) : 0);

  const winDust = t => 1 + t * 2;
  // 打贏的戰利品。跟著寶箱走：同一關一天一次、一天最多幾個（game.js 的 drop），所以不能一直刷同一隻
  // rare 是今日稀有怪：一定掉裝備、星塵兩倍，今天的寶箱拿滿了也有（一天只有一次，看 isRare）
  function loot(g, b, rnd, rare) {
    if (b.kind === 'wrong' || b.over !== 'win' || !b.box && !rare) return null;
    const e = gearOf(g), out = { dust: (winDust(b.t) + e.charm) * (rare ? 2 : 1), box: b.box, rank: 0, slot: '', dup: 0 };
    const up = !b.box ? '' : BOXES[Math.min(BOXES.length - 1, BOXES.indexOf(b.box) + Math.floor(b.t / 2))];
    if (up !== b.box) { g.box[b.box]--; g.box[up]++; out.box = up; }
    if (rare || !(e.pen + e.armor + e.charm) || rnd() < CHANCE[b.kind]) {
      const rank = b.t + 1, can = SLOTS.filter(s => topOf(s.id) >= rank), want = can.filter(s => e[s.id] < rank), all = want.length ? want : can;
      out.rank = rank; out.slot = all[Math.min(all.length - 1, Math.floor(rnd() * all.length))].id;
      if (want.length) e[out.slot] = rank; else { out.dup = rank * 2; out.dust += out.dup; }
    }
    g.gear = e; g.dust += out.dust;
    return out;
  }
  // 裝備鋪：只能買下一階；要等級到得了那種怪才買得到
  const canBuy = (g, slot, lv) => { const n = gearOf(g)[slot] + 1; return n <= topOf(slot) ? { rank: n, price: PRICE[n], lv: TIERS[n - 1].lv, ok: lv >= TIERS[n - 1].lv } : null; };
  function buy(g, slot, lv) {
    const x = canBuy(g, slot, lv);
    if (!x || !x.ok || g.dust < x.price) return false;
    g.dust -= x.price; g.gear = Object.assign(gearOf(g), { [slot]: x.rank });
    return true;
  }
  const unlock = lv => TIERS.map((t, i) => (i && t.lv === lv ? '打得到「' + t.name + '」的怪，會掉' + RANKS[i + 1] + '裝備' : '')).filter(Boolean);
  const next = lv => { const t = TIERS.find(x => x.lv > lv); return t ? { lv: t.lv, what: unlock(t.lv) } : null; };

  /* 新鮮感：怪會出招、每天一隻稀有怪、圖鑑 */
  const minLv = t => TIERS[t || 0].d;
  const dayNo = d => Math.floor(Date.parse(d) / 864e5);
  const movesAt = ids => ids.filter(k => MOVES[k]);
  // 第 n 題（1 開始）怪物用哪一招，'' 是照平常。單數題照平常；一隻怪一天一招，魔王輪流用
  function moveOf(b, day, n, ids) {
    if (b.kind === 'wrong' || n % 2 || !ids.length) return '';
    const seed = [...String(b.cid || '')].reduce((a, c) => a + c.charCodeAt(0), 0);
    return ids[(dayNo(day) + (b.kind === 'boss' ? n / 2 : seed)) % ids.length];
  }
  // 今日稀有怪：lists 是每一科的怪。每天換一科，每一科照順序輪
  function rareOf(day, lists) { const n = dayNo(day), i = n % lists.length, xs = lists[i]; return { i, cid: xs[Math.floor(n / lists.length) % xs.length] }; }
  // 這一場打贏的是不是今天還沒抓到的稀有怪
  const isRare = (g, b, cid, day) => b.over === 'win' && (b.kind === 'stage' || b.kind === 'elite') && b.cid === cid && g.rareD !== day;
  // 圖鑑：g.dex 記每隻怪打贏過最強的是第幾種（1 開始），g.glow 是抓過的稀有怪。以前只有星星的，算打贏普通的
  const dexKey = b => (b.kind === 'boss' ? 'boss-' + b.sid : b.cid);
  const dexOf = (g, k) => Math.max((g.dex || {})[k] || 0, (g.stars || {})[k] ? 1 : 0);
  const points = g => [...new Set([...Object.keys(g.dex || {}), ...Object.keys(g.stars || {}).filter(k => !k.endsWith('-elite'))])].reduce((a, k) => a + dexOf(g, k), 0) + GLOW * Object.keys(g.glow || {}).length;
  // 打贏後記進圖鑑：gain 多幾分，boxes 滿了分數送的寶箱。只會往上加，重打一樣的沒有分，所以不能刷
  function record(g, b, rare, day) {
    if (b.over !== 'win' || b.kind === 'wrong') return null;
    const k = dexKey(b), was = points(g), boxes = [], isNew = dexOf(g, k) < b.t + 1;
    g.dex = Object.assign({}, g.dex, { [k]: Math.max(dexOf(g, k), b.t + 1) });
    if (rare) { g.glow = Object.assign({}, g.glow, { [k]: 1 }); g.rareD = day; }
    const now = points(g);
    while ((g.dexGot || 0) < Math.floor(now / STEP)) { g.dexGot = (g.dexGot || 0) + 1; const box = g.dexGot % BIG ? 'silver' : 'gold'; g.box[box]++; boxes.push(box); }
    return { gain: now - was, now, boxes, isNew };
  }
  const dexNext = g => { const p = points(g), n = Math.max(g.dexGot || 0, Math.floor(p / STEP)) + 1; return { left: n * STEP - p, box: n % BIG ? 'silver' : 'gold' }; };

  const GearCore = { MOVES, GLOW, STEP, minLv, movesAt, moveOf, rareOf, isRare, dexOf, points, record, dexNext, TIERS, RANKS, PRICE, SLOTS, CHANCE, gearOf, nameOf, open, best, atkOf, power, hpOf, winDust, loot, canBuy, buy, unlock, next };
  if (typeof module !== 'undefined' && module.exports) module.exports = GearCore;
  else root.GearCore = GearCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
