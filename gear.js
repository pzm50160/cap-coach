/* 會考搶分教練：怪物強度和裝備（畫面在 index.html 的 gamePre、gameGear）
 * 為什麼有這個檔：學生說等級、星塵沒有用。做成網路遊戲的循環：升級 → 打得到更強的怪 → 掉更好的裝備 → 變強 → 再升級。
 * 不放在 game.js：那個檔也貼在老師的試算表裡，分開才不用重貼。
 * 公平原則：裝備只用來跟上更強的怪；不管裝備多好，亂猜都很難贏（tests/gear.test.js 會算）。
 * 網頁用全域 GearCore；測試用 require('../gear.js')。 */
(function (root) {
  'use strict';
  // 怪物強度。lv 是幾級開始打得到
  const TIERS = [
    { name: '普通', lv: 1 }, { name: '兇猛', lv: 4 }, { name: '狂暴', lv: 8 },
    { name: '暗影', lv: 12 }, { name: '烈焰', lv: 17 }, { name: '傳說', lv: 22 },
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
  function loot(g, b, rnd) {
    if (b.kind === 'wrong' || b.over !== 'win' || !b.box) return null;
    const e = gearOf(g), out = { dust: winDust(b.t) + e.charm, box: b.box, rank: 0, slot: '', dup: 0 };
    const up = BOXES[Math.min(BOXES.length - 1, BOXES.indexOf(b.box) + Math.floor(b.t / 2))];
    if (up !== b.box) { g.box[b.box]--; g.box[up]++; out.box = up; }
    if (!(e.pen + e.armor + e.charm) || rnd() < CHANCE[b.kind]) {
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

  const GearCore = { TIERS, RANKS, PRICE, SLOTS, CHANCE, gearOf, nameOf, open, best, atkOf, power, hpOf, winDust, loot, canBuy, buy, unlock, next };
  if (typeof module !== 'undefined' && module.exports) module.exports = GearCore;
  else root.GearCore = GearCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
