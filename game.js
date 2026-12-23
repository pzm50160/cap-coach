/* 會考搶分教練：冒險模式的規則（畫面在 index.html 的 VIEWS.game）
 * 設計原則：獎勵跟著「真的學會」走。錯題答對拿最多，重複做看過的題目拿很少；輸了不扣任何東西。
 * 金幣不在這裡算（coin.js），過關不送金幣。
 * 網頁用全域 GameCore；測試用 require('../game.js')。 */
(function (root) {
  'use strict';
  const OPEN = ['math'];          // 目前開放試玩的科目；其他科做好後加進來
  const BOSS_NEED = 0.5;          // 打贏幾成的關卡，魔王就會開
  const WRONG_MAX = 5;            // 錯題怪一次最多幾題
  const CRIT_EVERY = 3;           // 每連續答對幾題爆擊一次
  const HP = { stage: 5, boss: 8 };
  const HEARTS = 5, BOSS_EXTRA = 3; // 調到答對一半的學生過半機會能贏、亂猜很難贏（tests/game.test.js 會算）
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

  const fresh = () => ({ xp: 0, stars: {}, own: [], wear: {} });
  const bossKey = sid => 'boss-' + sid;

  // 從第 n 級升到下一級要 50×n 經驗值
  function levelOf(xp) {
    let lv = 1, into = xp;
    while (into >= 50 * lv) { into -= 50 * lv; lv++; }
    return { lv, into, need: 50 * lv };
  }
  const heartsAt = lv => HEARTS + LV_HEARTS.filter(x => lv >= x).length;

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

  // 一場戰鬥。kind：stage 一般關卡、boss 魔王、wrong 錯題怪（n 是有幾題）
  function start({ kind, sid, cid, lv, n }) {
    const max = kind === 'wrong' ? Math.min(n, WRONG_MAX) : HP[kind];
    const hearts = kind === 'wrong' ? max : heartsAt(lv) + (kind === 'boss' ? BOSS_EXTRA : 0);
    return { kind, sid, cid, hp: max, max, hearts, maxHearts: hearts, combo: 0, r: 0, w: 0, xp: 0, k: 0, over: '' };
  }
  // 答一題。over：'' 還沒結束、win 打贏、lose 愛心用完、end 錯題怪問完了但有逃走的
  // lucky：這題運氣好爆擊（機率由老師設定，網頁抽好傳進來）；和連續答對的爆擊不疊加
  function hit(b, ok, lucky) {
    if (b.over) return { dmg: 0, crit: false };
    let dmg = 0, crit = false;
    if (ok) {
      b.r++; b.combo++;
      crit = b.kind !== 'wrong' && (!!lucky || b.combo % CRIT_EVERY === 0);
      dmg = crit ? 2 : 1;
      b.hp = Math.max(0, b.hp - dmg);
    } else { b.w++; b.combo = 0; b.hearts--; }
    if (b.hp === 0) b.over = 'win';
    else if (b.hearts <= 0) b.over = 'lose';
    else if (b.kind === 'wrong' && b.r + b.w >= b.max) b.over = 'end';
    return { dmg, crit };
  }
  const starsOf = b => (b.over === 'win' ? Math.max(1, 3 - b.w) : 0);

  // 結算：星星留最好的一次。錯題怪沒有星星（獎勵在每一題的經驗值）
  function finish(g, b) {
    const stars = starsOf(b);
    if (b.kind === 'wrong') return { stars, newStars: 0 };
    const k = b.kind === 'boss' ? bossKey(b.sid) : b.cid, newStars = Math.max(0, stars - (g.stars[k] || 0));
    if (newStars) g.stars[k] = stars;
    return { stars, newStars };
  }

  const bossNeed = cids => Math.ceil(cids.length * BOSS_NEED);
  const cleared = (stars, cids) => cids.filter(c => stars[c]).length;
  const bossOpen = (stars, cids) => cleared(stars, cids) >= bossNeed(cids);

  // pay(金額, 名稱)：扣金幣，扣成功才回傳 true
  function buy(g, id, pay) {
    const it = ITEMS.find(x => x.id === id);
    if (!it || g.own.includes(id) || !pay(it.price, it.name)) return false;
    g.own.push(id); g.wear[it.slot] = id;
    return true;
  }
  function wear(g, id) {
    const it = ITEMS.find(x => x.id === id);
    if (!it || !g.own.includes(id)) return;
    if (g.wear[it.slot] === id) delete g.wear[it.slot]; else g.wear[it.slot] = id;
  }

  const GameCore = { OPEN, WRONG_MAX, CRIT_EVERY, LV_HEARTS, ITEMS, fresh, bossKey, levelOf, heartsAt, howOf, reward, READ_SEC, EFFORT, earn, start, hit, starsOf, finish, bossNeed, cleared, bossOpen, buy, wear };
  if (typeof module !== 'undefined' && module.exports) module.exports = GameCore;
  else root.GameCore = GameCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
