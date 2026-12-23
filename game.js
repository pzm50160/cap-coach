/* 會考搶分教練：冒險模式的規則（畫面在 index.html 的 VIEWS.game）
 * 設計原則：獎勵跟著「真的學會」走。錯題答對拿最多，重複做看過的題目拿很少；輸了不扣任何東西。
 * 網頁用全域 GameCore；測試用 require('../game.js')。 */
(function (root) {
  'use strict';
  const OPEN = ['math'];          // 目前開放試玩的科目；其他科做好後加進來
  const BOSS_NEED = 0.5;          // 打贏幾成的關卡，魔王就會開
  const WRONG_MAX = 5;            // 錯題怪一次最多幾題
  const CRIT_EVERY = 3;           // 每連續答對幾題爆擊一次
  const STAR_COINS = 10;          // 每一顆新拿到的星星給多少金幣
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

  const fresh = () => ({ xp: 0, coins: 0, stars: {}, own: [], wear: {} });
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
    if (!ok) return { xp: 0, coins: 0 };
    if (how === 'back') return { xp: 40, coins: 5 };
    if (how === 'new') return { xp: 10 * (d || 1), coins: 1 };
    return { xp: 5, coins: 0 };
  }

  // 一場戰鬥。kind：stage 一般關卡、boss 魔王、wrong 錯題怪（n 是有幾題）
  function start({ kind, sid, cid, lv, n }) {
    const max = kind === 'wrong' ? Math.min(n, WRONG_MAX) : HP[kind];
    const hearts = kind === 'wrong' ? max : heartsAt(lv) + (kind === 'boss' ? BOSS_EXTRA : 0);
    return { kind, sid, cid, hp: max, max, hearts, maxHearts: hearts, combo: 0, r: 0, w: 0, xp: 0, coins: 0, over: '', paid: false };
  }
  // 答一題。over：'' 還沒結束、win 打贏、lose 愛心用完、end 錯題怪問完了但有逃走的
  function hit(b, ok) {
    if (b.over) return { dmg: 0, crit: false };
    let dmg = 0, crit = false;
    if (ok) {
      b.r++; b.combo++;
      crit = b.kind !== 'wrong' && b.combo % CRIT_EVERY === 0;
      dmg = crit ? 2 : 1;
      b.hp = Math.max(0, b.hp - dmg);
    } else { b.w++; b.combo = 0; b.hearts--; }
    if (b.hp === 0) b.over = 'win';
    else if (b.hearts <= 0) b.over = 'lose';
    else if (b.kind === 'wrong' && b.r + b.w >= b.max) b.over = 'end';
    return { dmg, crit };
  }
  const starsOf = b => (b.over === 'win' ? Math.max(1, 3 - b.w) : 0);

  // 結算：星星留最好的一次，金幣只給新拿到的星星。錯題怪沒有星星（獎勵在每一題）
  function finish(g, b) {
    const stars = starsOf(b);
    if (b.paid || b.kind === 'wrong') return { stars, newStars: 0, coins: 0 };
    b.paid = true;
    const k = b.kind === 'boss' ? bossKey(b.sid) : b.cid, newStars = Math.max(0, stars - (g.stars[k] || 0)), coins = newStars * STAR_COINS;
    if (newStars) { g.stars[k] = stars; g.coins += coins; }
    return { stars, newStars, coins };
  }

  const bossNeed = cids => Math.ceil(cids.length * BOSS_NEED);
  const cleared = (stars, cids) => cids.filter(c => stars[c]).length;
  const bossOpen = (stars, cids) => cleared(stars, cids) >= bossNeed(cids);

  function buy(g, id) {
    const it = ITEMS.find(x => x.id === id);
    if (!it || g.own.includes(id) || g.coins < it.price) return false;
    g.coins -= it.price; g.own.push(id); g.wear[it.slot] = id;
    return true;
  }
  function wear(g, id) {
    const it = ITEMS.find(x => x.id === id);
    if (!it || !g.own.includes(id)) return;
    if (g.wear[it.slot] === id) delete g.wear[it.slot]; else g.wear[it.slot] = id;
  }

  const GameCore = { OPEN, WRONG_MAX, STAR_COINS, LV_HEARTS, ITEMS, fresh, bossKey, levelOf, heartsAt, howOf, reward, start, hit, starsOf, finish, bossNeed, cleared, bossOpen, buy, wear };
  if (typeof module !== 'undefined' && module.exports) module.exports = GameCore;
  else root.GameCore = GameCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
