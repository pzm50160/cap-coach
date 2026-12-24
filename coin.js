/* 會考搶分教練：金幣（給學生的獎勵）規則
 * 原則：拿到幾個只看「真的學會幾題」。每一題一輩子只算一次；答錯的要等從錯題本畢業才算；
 * 當天題數不夠或答對率太低就沒有；還沒看完題目就作答、最近一直用猜的也沒有；隔天才用整天的結果結算。答錯不倒扣，學生才敢做題。
 * 網頁用全域 CoinCore；測試用 require('../coin.js')。 */
(function (root) {
  'use strict';
  /* 預設規則，老師可以在「金幣」頁改。per 每題幾個、min 當天至少做幾題、p0 答對率至少幾 %，
     p1／b1 答對率滿 p1 % 加 b1 個，滿 p2 % 再加 b2 個，cap 每天上限；
     crit 冒險模式隨機爆擊的機率 %、gp 出現禮物的機率 %、gx 禮物最多幾個金幣；
     fast 幾秒以內作答算太快、low 最近 NEAR 題的答對率至少幾 %（這兩個防猜，設 0 就關掉；老師的試算表還是舊版時沒有這兩項，也當成關掉） */
  const RULE = { per: 1, min: 10, p0: 40, p1: 60, b1: 5, p2: 80, b2: 5, cap: 50, crit: 10, gp: 10, gx: 5, fast: 3, low: 35 };
  const NEAR = 60; // 四選一亂猜 60 題，答對率碰巧滿 35% 的機會很小；認真做的學生就算只有四成五也過得了
  const LOG_MAX = 100;

  /* id：這份金幣紀錄的代號，還原備份時用來認是不是同一個人。
     paid 算過的題目；days[日期]={n 做幾題, r 對幾題, k 幾題可以換金幣, g 禮物裡的金幣, s 結算拿到幾個（還沒結算就沒有）} */
  const fresh = id => ({ id: id || '', earned: 0, spent: 0, paid: {}, days: {}, rule: Object.assign({}, RULE), lock: '', log: [] });
  const balance = c => Math.max(0, c.earned - c.spent);

  /* 達標的那一天，金幣是怎麼來的：學會的題目、禮物、兩個加成，扣掉超過上限的 cut */
  function parts(rule, { n, r, k, g }) {
    const pct = n ? r / n * 100 : 0, x = { learn: k * rule.per, gift: g || 0, b1: pct >= rule.p1 ? rule.b1 : 0, b2: pct >= rule.p2 ? rule.b2 : 0 };
    x.cut = Math.max(0, x.learn + x.gift + x.b1 + x.b2 - rule.cap);
    return x;
  }
  function calc(rule, d) {
    if (d.n < rule.min || (d.n ? d.r / d.n * 100 : 0) < rule.p0) return 0;
    const x = parts(rule, d);
    return x.learn + x.gift + x.b1 + x.b2 - x.cut;
  }
  /* 最近 NEAR 題至少要對幾 %：不會比老師定的當天門檻還嚴 */
  const lowOf = rule => Math.min(rule.low || 0, rule.p0);
  /* 這一天為什麼沒有金幣：n 題數不夠、p 答對率太低、guess 最近一直用猜的；空字串是有達標。
     guess 從這一天往前看，看滿 NEAR 題為止；只靠一天運氣好猜中，不算會 */
  function why(c, day) {
    const R = c.rule, d = c.days[day] || { n: 0, r: 0 };
    if (!d.n || d.n < R.min) return 'n';
    if (d.r / d.n * 100 < R.p0) return 'p';
    let n = 0, r = 0;
    for (const k of Object.keys(c.days).filter(k => k <= day).sort().reverse()) { n += c.days[k].n; r += c.days[k].r; if (n >= NEAR) break; }
    return r / n * 100 < lowOf(R) ? 'guess' : '';
  }
  const sample = (rule, n, r) => calc(rule, { n, r, k: r });

  /* 用文字算出 0～1 的固定數字（FNV-1a）。不用亂數：同一個學生同一題的結果永遠一樣，重新整理或還原備份都不能重抽 */
  function luck(s) {
    let x = 2166136261;
    for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
    x = Math.imul(x ^ (x >>> 16), 2246822507); x = Math.imul(x ^ (x >>> 13), 3266489909);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }
  /* 這一題有沒有禮物，裡面幾個金幣（0 是沒有）。金幣和做題的一起在隔天結算，一樣要達標、一樣算在上限內 */
  const gift = (c, id) => (luck(c.id + '|禮物|' + id) * 100 < c.rule.gp ? 1 + Math.floor(luck(c.id + '|大小|' + id) * c.rule.gx) : 0);

  /* 題目還沒看完就作答。複習錯題不算：記得住本來就會答得快。沒有記到時間的（t 不是數字）也不算 */
  const hurry = (c, a) => !a.was && typeof a.t === 'number' && a.t < (c.rule.fast || 0);

  /* 答完一題。a：id 題號、ok 對不對、t 花幾秒、blank 沒作答、was／due 答之前在不在錯題本／是不是該複習了、still 答完還在不在錯題本。
     剛看過答案（在錯題本裡、還沒到複習日）和算過的題目都不計。回傳這題有沒有換到金幣 */
  function answer(c, a, today) {
    if (a.blank || !a.id || /^(bank|ai)-/.test(a.id) || c.paid[a.id] || (a.was && !a.due)) return false;
    const d = c.days[today] || (c.days[today] = { n: 0, r: 0, k: 0 }), quick = hurry(c, a), win = a.ok && !a.still && !quick;
    d.n++;
    if (a.ok) d.r++;
    if (a.ok && quick) c.paid[a.id] = 1; // 已經看過答案，不能再慢慢做一次補領
    if (win) { d.k++; d.g = (d.g || 0) + gift(c, a.id); c.paid[a.id] = 1; }
    return win;
  }

  /* 結算今天以前還沒結算的日子，回傳這次拿到幾個 */
  function settle(c, today) {
    let sum = 0;
    for (const k of Object.keys(c.days)) {
      const d = c.days[k];
      if (k >= today || d.s !== undefined) continue;
      d.s = why(c, k) ? 0 : calc(c.rule, d); sum += d.s;
    }
    c.earned += sum;
    return sum;
  }
  const pending = (c, today) => { const d = c.days[today]; return d && d.s === undefined && !why(c, today) ? calc(c.rule, d) : 0; };

  /* 改規則；有問題就回傳原因，規則不變。沒有給的項目（舊的試算表沒有那一列）用預設值 */
  function setRule(c, v) {
    const ks = Object.keys(RULE), r = Object.fromEntries(ks.map(k => [k, v[k] === undefined ? RULE[k] : v[k]]));
    if (ks.some(k => !Number.isInteger(r[k]) || r[k] < 0 || r[k] > 999)) return '每一格都要填 0～999 的整數。';
    if (r.min < 1 || r.cap < 1) return '「至少做幾題」和「每天上限」至少要 1。';
    if (r.p2 > 100 || r.p1 > r.p2 || r.p0 > r.p1) return '答對率要由低到高，而且不能超過 100。';
    if (r.crit > 100 || r.gp > 100) return '爆擊和禮物的機率不能超過 100。';
    if (r.low > 100) return '最近的答對率不能超過 100。';
    if (r.gp && !r.gx) return '要送禮物的話，「禮物最多幾個金幣」至少要 1。';
    c.rule = Object.fromEntries(ks.map(k => [k, r[k]]));
    return '';
  }

  function spend(c, n, what, today) {
    if (!Number.isInteger(n) || n < 1 || n > balance(c)) return false;
    c.spent += n;
    c.log = [{ d: today, n, t: String(what) }, ...c.log].slice(0, LOG_MAX);
    return true;
  }

  /* 還原備份：last 是這台裝置上同一個代號最後的金幣狀態（沒有就 null），b 是備份檔裡的。
     花掉的、算過的題目、結算過的日子一律以多的為準，舊備份才不能把花掉的金幣變回來 */
  const blank = c => !c.earned && !Object.keys(c.paid).length && !Object.keys(c.days).length;
  /* now 是還原前這台裝置的狀態：舊備份沒有金幣紀錄時就維持現在的，不然清掉領過的紀錄又能再領 */
  function restore(last, b, now) {
    if (now && blank(b.coin)) return { coin: now.coin, own: [...new Set([...now.own, ...b.own])] };
    if (!last || last.coin.id !== b.coin.id) return b;
    const x = last.coin, y = b.coin, days = Object.assign({}, y.days);
    for (const k in x.days) if (!days[k] || x.days[k].s !== undefined || (days[k].s === undefined && x.days[k].n > days[k].n)) days[k] = x.days[k];
    return {
      own: [...new Set([...last.own, ...b.own])],
      coin: Object.assign({}, x, { earned: Math.max(x.earned, y.earned), spent: Math.max(x.spent, y.spent), paid: Object.assign({}, y.paid, x.paid), days, log: x.spent >= y.spent ? x.log : y.log }),
    };
  }

  /* 以前存的紀錄：金幣在 game.coins 的搬過來，規則少了後來新增的項目就補預設值 */
  function adopt(st) {
    st.coin.rule = Object.assign({}, RULE, st.coin.rule);
    if (st.game && st.game.coins !== undefined) { st.coin.earned += Math.max(0, +st.game.coins || 0); delete st.game.coins; }
  }

  const CoinCore = { RULE, NEAR, fresh, balance, calc, parts, lowOf, why, hurry, sample, gift, answer, settle, pending, setRule, spend, blank, restore, adopt };
  if (typeof module !== 'undefined' && module.exports) module.exports = CoinCore;
  else root.CoinCore = CoinCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
