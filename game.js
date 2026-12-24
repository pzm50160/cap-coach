/* 會考搶分教練：冒險模式的規則（畫面在 index.html 的 VIEWS.game）
 * 設計原則：獎勵跟著「真的學會」走。錯題答對拿最多，重複做看過的題目拿很少；輸了不扣任何東西。
 * 金幣不在這裡算（coin.js），過關不送金幣。
 * 網頁用全域 GameCore；測試用 require('../game.js')。 */
(function (root) {
  'use strict';
  const OPEN = ['chi', 'eng', 'lis', 'math', 'soc', 'sci']; // 有地圖的科目，順序就是畫面上的順序
  const BOSS_NEED = 0.5;          // 打贏幾成的關卡，魔王就會開
  const WRONG_MAX = 5;            // 錯題怪一次最多幾題
  const CRIT_EVERY = 3;           // 每連續答對幾題爆擊一次
  const HP = { stage: 5, elite: 7, boss: 8 };
  const HEARTS = 5, EXTRA = { elite: 1, boss: 3 }; // 調到答對一半的學生過半機會能贏、亂猜很難贏（tests/game.test.js 會算）
  const LV_HEARTS = [5, 10];      // 到這些等級各多一顆愛心

  // 裝扮：slot 是穿在哪裡，同一個位置只能穿一件；樣子畫在 gameart.js 的 hero
  const ITEMS = [
    { id: 'band', slot: 'hat', name: '必勝頭帶', price: 20 },
    { id: 'cap', slot: 'hat', name: '棒球帽', price: 40 },
    { id: 'wizard', slot: 'hat', name: '魔法帽', price: 90 },
    { id: 'crown', slot: 'hat', name: '皇冠', price: 180 },
    { id: 'redcape', slot: 'cape', name: '紅披風', price: 30 },
    { id: 'starcape', slot: 'cape', name: '星空披風', price: 120 },
    { id: 'ruler', slot: 'arm', name: '長尺劍', price: 50 },
    { id: 'gold', slot: 'arm', name: '黃金鉛筆', price: 150 },
  ];

  // 等級裝扮：到等級就有，金幣買不到。不放進 ITEMS，老師的試算表只賣 ITEMS 裡的
  const GEAR = [
    { id: 'scholar', slot: 'hat', name: '學士帽', lv: 5 },
    { id: 'wings', slot: 'cape', name: '天使翅膀', lv: 10 },
    { id: 'flame', slot: 'arm', name: '火焰劍', lv: 15 },
    { id: 'horn', slot: 'hat', name: '龍角盔', lv: 20 },
    { id: 'rainbow', slot: 'cape', name: '彩虹披風', lv: 25 },
    { id: 'staff', slot: 'arm', name: '星光法杖', lv: 30 },
  ];
  // 光環：只能用星塵換，只是好看。和 GEAR 一樣不放進 ITEMS
  const AURAS = [
    { id: 'a-star', slot: 'aura', name: '星星光環', dust: 25 },
    { id: 'a-bubble', slot: 'aura', name: '泡泡光環', dust: 45 },
    { id: 'a-flame', slot: 'aura', name: '烈焰光環', dust: 70 },
    { id: 'a-rainbow', slot: 'aura', name: '彩虹光環', dust: 100 },
  ];
  const TITLES = [[1, '見習生'], [5, '努力家'], [10, '解題好手'], [15, '破關達人'], [20, '會考勇者'], [25, '滿分獵人'], [30, '傳說學霸']];
  const BIG_LV = 5;               // 每幾級給一次金寶箱，其他等級給木寶箱

  // 寵物：can 是能力（CAN）；稀有度只差在外型和多難拿到，傳說的有兩種能力
  const RARE = ['普通', '稀有', '傳說'];
  const CAN = {
    shield: { name: '護盾', text: '每場第一次答錯，不扣愛心' },
    power: { name: '猛擊', text: '每場第一次答對，多扣怪物 1 滴血' },
    luck: { name: '尋寶', text: '每次打贏掉寶箱時，多拿 1 個星塵' },
  };
  const PETS = [
    { id: 'cat', name: '橡皮擦貓', rare: 0, can: ['shield'] },
    { id: 'octo', name: '墨水章魚', rare: 0, can: ['power'] },
    { id: 'chick', name: '便條小雞', rare: 0, can: ['luck'] },
    { id: 'turtle', name: '計算機龜', rare: 0, can: ['shield'] },
    { id: 'fox', name: '鉛筆狐狸', rare: 0, can: ['power'] },
    { id: 'bunny', name: '筆記本兔', rare: 0, can: ['luck'] },
    { id: 'penguin', name: '圓規企鵝', rare: 1, can: ['shield'] },
    { id: 'unicorn', name: '彩虹獨角獸', rare: 1, can: ['power'] },
    { id: 'owl', name: '貓頭鷹博士', rare: 1, can: ['luck'] },
    { id: 'panda', name: '早自習熊貓', rare: 1, can: ['shield'] },
    { id: 'dragon', name: '金榜小龍', rare: 2, can: ['power', 'luck'] },
    { id: 'whale', name: '星空鯨魚', rare: 2, can: ['shield', 'luck'] },
  ];
  // 寶箱：dust 一定有的星塵、pet 開到寵物的機率 %、odds 開到寵物時各稀有度的機率 %
  const BOX = {
    wood: { name: '木寶箱', dust: 1, pet: 25, odds: [90, 10, 0] },
    silver: { name: '銀寶箱', dust: 2, pet: 45, odds: [65, 31, 4] },
    gold: { name: '金寶箱', dust: 5, pet: 100, odds: [45, 42, 13] },
  };
  const DUP = [3, 6, 12];         // 開到重複的寵物，換成幾個星塵（照稀有度）
  const COST = [20, 40, 80];      // 用星塵直接換一隻指定的寵物
  const SHINE = 30;               // 把寵物變成閃亮版（只有外型）
  // 星塵的其他用處。遊戲券的價錢要比玩一次最多拿到的星塵多，不然可以一直換一直玩；愛心一場只能多一顆，亂猜還是很難贏
  const HEART_DUST = 5, TIX_DUST = 10;
  const PET_UP = [20, 40], PET_XP = [0, 5, 10]; // 寵物升到 2、3 級要幾個星塵；帶牠打贏掉寶箱時多拿幾點經驗值
  const DROP_MAX = 5;             // 打怪一天最多掉幾個寶箱
  const DAILY = [[5, 'wood'], [15, 'silver'], [30, 'gold']]; // 當天答對滿幾題送什麼寶箱
  const TIX_PER = 5, TIX_MAX = 9; // 每答對幾題一張遊戲券、最多存幾張

  // 小遊戲：medal 是銅、銀、金的門檻；pair 是翻幾次（越少越好），其他是得分
  const MINI = {
    pair: { name: '翻牌配對', medal: [999, 14, 10], less: true, unit: '次' },
    mole: { name: '單字打地鼠', medal: [5, 12, 18], secs: 45, unit: '分' },
    dash: { name: '算術快跑', medal: [5, 12, 20], secs: 60, unit: '分' },
  };
  const MINI_DUST = [1, 2, 4, 6]; // 沒獎牌、銅、銀、金各拿幾個星塵

  const fresh = () => ({ xp: 0, stars: {}, own: [], wear: {}, lvGot: 1, box: { wood: 0, silver: 0, gold: 0 }, dust: 0, tix: 1, pets: [], pet: '', shiny: [], plv: {}, best: {}, day: { d: '', r: 0, drop: [] } });
  // 以前存的紀錄少了後來新增的欄位，補上
  function adopt(g) { const f = fresh(); for (const k in f) if (g[k] === undefined) g[k] = f[k]; }
  const bossKey = sid => 'boss-' + sid;
  const eliteKey = cid => cid + '-elite';

  // 從第 n 級升到下一級要 50×n 經驗值
  function levelOf(xp) {
    let lv = 1, into = xp;
    while (into >= 50 * lv) { into -= 50 * lv; lv++; }
    return { lv, into, need: 50 * lv };
  }
  const heartsAt = lv => HEARTS + LV_HEARTS.filter(x => lv >= x).length;

  const titleOf = lv => TITLES.filter(x => lv >= x[0]).pop()[1];
  // 把還沒領的升級獎勵發下去，回傳這次升到哪幾級、各拿到什麼
  function levelUp(g) {
    const out = [], now = levelOf(g.xp).lv;
    while (g.lvGot < now) {
      const lv = ++g.lvGot, box = lv % BIG_LV ? 'wood' : 'gold', t = TITLES.find(x => x[0] === lv), gear = GEAR.find(x => x.lv === lv);
      g.box[box]++;
      out.push({ lv, box, title: t ? t[1] : '', gear: gear ? gear.name : '', heart: LV_HEARTS.includes(lv) });
    }
    return out;
  }

  // 這題算哪一種：back 今天該複習的錯題、new 沒看過的新題、again 看過的
  const howOf = (q, seen, dueIds) => (dueIds.includes(q.id) ? 'back' : seen[q.id] ? 'again' : 'new');
  function reward(how, d, ok) {
    if (!ok) return { xp: 2 };    // 答錯也算有練到，但比答對看過的題目還少，亂猜不划算
    if (how === 'back') return { xp: 40 };
    if (how === 'new') return { xp: 10 * (d || 1) };
    return { xp: 5 };
  }

  // 做題以外的付出（需求 61）：每天每件事算一次，max 是一天最多幾次。這些沒辦法對答案，所以只給經驗值，不給金幣
  const READ_SEC = 20;            // 微課程看幾秒才算看完一個觀念
  const EFFORT = {
    read: { name: '看完一個觀念', xp: 10, max: 10 },
    card: { name: '複習一張學習卡', xp: 3, max: 60 },
    diag: { name: '做完一科診斷', xp: 30, max: 6 },
    mock: { name: '寫完一份模擬考', xp: 30, max: 5 },
    fix: { name: '弄懂考卷錯的題目', xp: 20, max: 5 },
    goal: { name: '達成每日目標', xp: 30, max: 1 },
    plan: { name: '完成讀書計畫', xp: 10, max: 5 },
    essay: { name: '寫作文給 AI 批改', xp: 50, max: 3 },
    mat: { name: '整理作文素材卡', xp: 10, max: 5 },
    topic: { name: '拆解作文題目', xp: 10, max: 5 },
    sent: { name: '升級一個句子', xp: 5, max: 5 },
    open: { name: '寫非選擇題過程', xp: 20, max: 5 },
    tutor: { name: '問 AI 家教', xp: 5, max: 5 },
  };
  // 記下一次付出，回傳拿到多少經驗值。got 只留今天的：{ d 日期, by: {種類: {n, xp}}, keys: {種類: [做過的事]} }
  // 做題目（kind 是 q）直接給 xp，沒有上限；其他照 EFFORT
  function earn(got, today, kind, key, xp) {
    if (got.d !== today) { got.d = today; got.by = {}; got.keys = {}; }
    const e = EFFORT[kind];
    if (e) {
      const had = got.keys[kind] || (got.keys[kind] = []);
      if (had.includes(key) || had.length >= e.max) return 0;
      had.push(key); xp = e.xp;
    }
    if (!xp) return 0;
    const b = got.by[kind] || (got.by[kind] = { n: 0, xp: 0 });
    b.n++; b.xp += xp;
    return xp;
  }

  // 今天的寶箱和遊戲券進度；換一天就重新算
  const dayOf = (g, today) => (g.day.d === today ? g.day : (g.day = { d: today, r: 0, drop: [] }));
  // 每答一題（不管在哪個功能）都來這裡。答錯和重做看過的題目不算
  function answered(g, today, ok, how) {
    if (!ok || how === 'again') return { box: '', tix: 0 };
    const d = dayOf(g, today);
    d.r++;
    const hit = DAILY.find(x => x[0] === d.r);
    if (hit) g.box[hit[1]]++;
    const tix = d.r % TIX_PER === 0 && g.tix < TIX_MAX ? 1 : 0;
    g.tix += tix;
    return { box: hit ? hit[1] : '', tix };
  }

  const petOf = id => PETS.find(p => p.id === id);
  // 一場戰鬥。kind：stage 一般關卡、elite 菁英、boss 魔王、wrong 錯題怪（n 是有幾題）；pet 是帶去的寵物
  function start({ kind, sid, cid, lv, n, pet, heart }) {
    const max = kind === 'wrong' ? Math.min(n, WRONG_MAX) : HP[kind];
    const hearts = kind === 'wrong' ? max : heartsAt(lv) + (EXTRA[kind] || 0) + (heart ? 1 : 0), can = kind !== 'wrong' && petOf(pet) ? petOf(pet).can : [];
    return { kind, sid, cid, hp: max, max, hearts, maxHearts: hearts, combo: 0, r: 0, w: 0, xp: 0, k: 0, over: '', shield: can.includes('shield'), power: can.includes('power') };
  }
  // 答一題。over：'' 還沒結束、win 打贏、lose 愛心用完、end 錯題怪問完了但有逃走的
  // lucky：這題運氣好爆擊（機率由老師設定，網頁抽好傳進來）；和連續答對的爆擊不疊加
  function hit(b, ok, lucky) {
    if (b.over) return { dmg: 0, crit: false };
    let dmg = 0, crit = false, saved = false, boost = false;
    if (ok) {
      b.r++; b.combo++;
      crit = b.kind !== 'wrong' && (!!lucky || b.combo % CRIT_EVERY === 0);
      dmg = crit ? 2 : 1;
      if (b.power) { b.power = false; boost = true; dmg++; }
      b.hp = Math.max(0, b.hp - dmg);
    } else {
      b.w++; b.combo = 0;
      if (b.shield) { b.shield = false; saved = true; } else b.hearts--;
    }
    if (b.hp === 0) b.over = 'win';
    else if (b.hearts <= 0) b.over = 'lose';
    else if (b.kind === 'wrong' && b.r + b.w >= b.max) b.over = 'end';
    return Object.assign({ dmg, crit }, boost && { boost }, saved && { saved });
  }
  const starsOf = b => (b.over === 'win' ? Math.max(1, 3 - b.w) : 0);

  const keyOf = b => (b.kind === 'boss' ? bossKey(b.sid) : b.kind === 'elite' ? eliteKey(b.cid) : b.kind === 'wrong' ? 'wrong-' + b.sid : b.cid);
  // 掉寶箱：同一關一天一次，全部加起來一天最多 DROP_MAX 個。回傳掉了哪一種（沒有就是空字串）
  function boxFor(b) {
    if (b.kind === 'wrong') return b.over === 'win' ? 'silver' : b.over === 'end' && b.r ? 'wood' : '';
    if (b.over !== 'win') return '';
    const full = starsOf(b) === 3;
    return b.kind === 'boss' ? 'gold' : b.kind === 'elite' ? (full ? 'gold' : 'silver') : full ? 'silver' : 'wood';
  }
  function drop(g, b, today) {
    const d = dayOf(g, today), box = boxFor(b), k = keyOf(b);
    if (!box || d.drop.includes(k) || d.drop.length >= DROP_MAX) return '';
    d.drop.push(k); g.box[box]++;
    if (petOf(g.pet) && petOf(g.pet).can.includes('luck')) g.dust++;
    return box;
  }
  // 開一個寶箱。rnd 是 0～1 的亂數函式；沒有這種寶箱就回傳 null
  function openBox(g, kind, rnd) {
    if (!g.box[kind]) return null;
    const x = BOX[kind], out = { dust: x.dust };
    g.box[kind]--;
    if (!g.pets.length || rnd() * 100 < x.pet) {
      let n = rnd() * 100, rare = x.odds.findIndex(o => (n -= o) < 0);
      const all = PETS.filter(p => p.rare === rare), p = all[Math.floor(rnd() * all.length)];
      out.pet = p.id; out.dup = g.pets.includes(p.id);
      if (out.dup) out.dust += DUP[rare]; else addPet(g, p.id);
    }
    g.dust += out.dust;
    return out;
  }
  function addPet(g, id) { g.pets.push(id); if (!g.pet) g.pet = id; }
  function trade(g, id) {
    const p = petOf(id);
    if (!p || g.pets.includes(id) || g.dust < COST[p.rare]) return false;
    g.dust -= COST[p.rare]; addPet(g, id);
    return true;
  }
  function shine(g, id) {
    if (!g.pets.includes(id) || g.shiny.includes(id) || g.dust < SHINE) return false;
    g.dust -= SHINE; g.shiny.push(id);
    return true;
  }

  // 用星塵付錢，扣成功才回傳 true
  const payDust = (g, n) => g.dust >= n && ((g.dust -= n), true);
  const payHeart = g => payDust(g, HEART_DUST);
  function buyTix(g) { if (g.tix >= TIX_MAX || !payDust(g, TIX_DUST)) return false; g.tix++; return true; }
  const petLv = (g, id) => g.plv[id] || 1;
  function petUp(g, id) {
    const n = PET_UP[petLv(g, id) - 1];
    if (!g.pets.includes(id) || !n || !payDust(g, n)) return false;
    g.plv[id] = petLv(g, id) + 1;
    return true;
  }
  const petXp = g => (g.pet ? PET_XP[petLv(g, g.pet) - 1] : 0);
  function buyAura(g, id) {
    const x = AURAS.find(a => a.id === id);
    if (!x || g.own.includes(id) || !payDust(g, x.dust)) return false;
    g.own.push(id); g.wear.aura = id;
    return true;
  }

  // 小遊戲：用一張遊戲券換一次；得分答對 +1、答錯 −1，亂按不划算
  function miniStart(g, id) { if (!MINI[id] || g.tix < 1) return false; g.tix--; return true; }
  const miniScore = (s, ok) => (ok ? s + 1 : Math.max(0, s - 1));
  const medalOf = (id, s) => { const m = MINI[id]; return m.medal.filter(x => (m.less ? s <= x : s >= x)).length; };
  function miniEnd(g, id, s) {
    const m = MINI[id], medal = Math.max(m.less ? 1 : 0, medalOf(id, s)), dust = MINI_DUST[medal], old = g.best[id], rec = old === undefined ? s > 0 : m.less ? s < old : s > old;
    if (rec) g.best[id] = s;
    g.dust += dust;
    return { medal, dust, rec };
  }
  // 算術快跑出一題：{ q 題目, o 三個選項, a 正解是第幾個 }。都是會考計算題的基本功
  function dashQ(rnd) {
    const n = (a, b) => a + Math.floor(rnd() * (b - a + 1)), s = x => (x < 0 ? '−' + -x : '' + x), sign = () => (rnd() < .5 ? -1 : 1), p = x => (x < 0 ? '(' + s(x) + ')' : s(x));
    let q, v, near;
    const k = n(0, 4);
    if (k <= 1) { const a = n(2, 15) * sign(), b = n(2, 15) * sign(), plus = rnd() < .5; v = plus ? a + b : a - b; q = s(a) + (plus ? ' + ' : ' − ') + p(b); near = [plus ? a - b : a + b, -v, v + 2, v - 2, v + 10]; }
    else if (k === 2) { const a = n(2, 9) * sign(), b = n(2, 9) * sign(), div = rnd() < .4; v = div ? b : a * b; q = div ? p(a * b) + ' ÷ ' + p(a) : p(a) + ' × ' + p(b); near = [-v, v + Math.abs(a), v - Math.abs(a), v + 1]; }
    else if (k === 3) { const a = n(3, 15) * (rnd() < .3 ? -1 : 1); v = a * a; q = p(a) + '²'; near = [-v, 2 * Math.abs(a), v + 10, v - 2]; }
    else { const c = [10, 20, 25, 50, 75][n(0, 4)], a = n(1, 10) * 20; v = a * c / 100; q = a + ' 的 ' + c + '%'; near = [a - v, v * 2, v + 5, v / 2 + 10]; }
    const o = [v];
    while (o.length < 3) { const x = near.length ? near.splice(n(0, near.length - 1), 1)[0] : v + n(1, 20); if (!o.includes(x) && Number.isInteger(x)) o.push(x); }
    const a = n(0, 2); o[0] = o[a]; o[a] = v;
    return { q, o, a };
  }

  // 結算：星星留最好的一次。錯題怪沒有星星（獎勵在每一題的經驗值）
  function finish(g, b) {
    const stars = starsOf(b);
    if (b.kind === 'wrong') return { stars, newStars: 0 };
    const k = keyOf(b), newStars = Math.max(0, stars - (g.stars[k] || 0));
    if (newStars) g.stars[k] = stars;
    return { stars, newStars };
  }

  const bossNeed = cids => Math.ceil(cids.length * BOSS_NEED);
  const cleared = (stars, cids) => cids.filter(c => stars[c]).length;
  const bossOpen = (stars, cids) => cleared(stars, cids) >= bossNeed(cids);

  const eliteOpen = (stars, cid) => (stars[cid] || 0) >= 2; // 一般怪拿 2 顆星，菁英怪才會出現

  // pay(金額, 名稱)：扣金幣，扣成功才回傳 true
  function buy(g, id, pay) {
    const it = ITEMS.find(x => x.id === id);
    if (!it || g.own.includes(id) || !pay(it.price, it.name)) return false;
    g.own.push(id); g.wear[it.slot] = id;
    return true;
  }
  function wear(g, id) {
    const it = [...ITEMS, ...AURAS].find(x => x.id === id && g.own.includes(id)) || GEAR.find(x => x.id === id && levelOf(g.xp).lv >= x.lv);
    if (!it) return;
    if (g.wear[it.slot] === id) delete g.wear[it.slot]; else g.wear[it.slot] = id;
  }

  const GameCore = {
    OPEN, WRONG_MAX, CRIT_EVERY, LV_HEARTS, HP, BOSS_NEED, ITEMS, GEAR, TITLES, BIG_LV, RARE, CAN, PETS, BOX, DUP, COST, SHINE, AURAS, HEART_DUST, TIX_DUST, PET_UP, PET_XP, payHeart, buyTix, petLv, petUp, petXp, buyAura, DROP_MAX, DAILY, TIX_PER, TIX_MAX, MINI, MINI_DUST,
    fresh, adopt, bossKey, eliteKey, eliteOpen, levelOf, titleOf, levelUp, heartsAt, dayOf, answered, petOf, drop, openBox, trade, shine, miniStart, miniScore, medalOf, miniEnd, dashQ,
    howOf, reward, READ_SEC, EFFORT, earn, start, hit, starsOf, finish, bossNeed, cleared, bossOpen, buy, wear,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = GameCore;
  else root.GameCore = GameCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
