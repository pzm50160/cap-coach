/* 會考搶分教練：金幣（給學生的獎勵）規則
 * 原則：拿到幾個只看「真的學會幾題」。每一題一輩子只算一次；答錯的要等從錯題本畢業才算；
 * 當天題數不夠或答對率太低就沒有；最近一直用猜的也沒有；答得很快沒關係，但是答得快又常常錯，那些快答的就不算；隔天才用整天的結果結算。答錯不倒扣，學生才敢做題。
 * 網頁用全域 CoinCore；測試用 require('../coin.js')。 */
(function (root) {
  'use strict';
  /* 預設規則，老師可以在「金幣」頁改。per 每題幾個、min 當天至少做幾題、p0 答對率至少幾 %，
     p1／b1 答對率滿 p1 % 加 b1 個，滿 p2 % 再加 b2 個，cap 每天上限；
     crit 冒險模式隨機爆擊的機率 %、gp 出現禮物的機率 %、gx 禮物最多幾個金幣；
     fast 幾秒以內作答算快答（題目長的會再多幾秒）、fp 快答的答對率至少幾 %，不到的話快答的題目都不算、low 最近 NEAR 題的答對率至少幾 %（這三個防猜，設 0 就關掉）；
     做滿 m1 題多給 c1 個，做滿 m2 題再多給 c2 個（預設不給，老師要用再填）。老師的試算表還是舊版時會少後面幾項，也當成關掉 */
  const RULE = { per: 1, min: 10, p0: 40, p1: 60, b1: 5, p2: 80, b2: 5, cap: 50, crit: 10, gp: 10, gx: 5, fast: 3, low: 35, fp: 60, m1: 20, c1: 0, m2: 40, c2: 0 };
  const NEAR = 60; // 四選一亂猜 60 題，答對率碰巧滿 35% 的機會很小；認真做的學生就算只有四成五也過得了
  const QUICK_NEAR = 20, QUICK_MIN = 5; // 快答看最近 20 題的答對率；不到 5 題還看不出來，先當作真的會
  const QUICK_MAX = 10, SKIM = 20;      // 再長的題目，超過 10 秒就不算快答；一秒看 20 個中文字已經是很快地掃過去了
  const LOG_MAX = 100;
  /* 老師的試算表和網站的試算共用這一份說明 */
  const RULE_TEXT = {
    per: '每學會一題給幾個金幣', min: '當天至少要做幾題', p0: '答對率至少幾 % 才有金幣', p1: '加成一：答對率滿幾 %', b1: '加成一：多給幾個',
    p2: '加成二：答對率滿幾 %', b2: '加成二：再多給幾個', cap: '每天最多幾個', crit: '冒險模式隨機爆擊：機率 %', gp: '隨機禮物：出現機率 %', gx: '隨機禮物：最多幾個金幣',
    fast: '幾秒以內作答算快答（題目長的會自動多幾秒；0 是關掉）', low: '最近 ' + NEAR + ' 題答對率至少幾 %，防止一直用猜的（0 是關掉）',
    fp: '最近 ' + QUICK_NEAR + ' 題快答的答對率至少幾 %，不到的話快答的題目不給金幣（0 是關掉）',
    m1: '做題獎勵一：當天做滿幾題', c1: '做題獎勵一：多給幾個（0 是不給）', m2: '做題獎勵二：當天做滿幾題', c2: '做題獎勵二：再多給幾個（0 是不給）',
  };

  /* id：這份金幣紀錄的代號，還原備份時用來認是不是同一個人。
     paid 算過的題目；days[日期]={n 做幾題, r 對幾題, k 幾題可以換金幣, g 禮物裡的金幣, s 結算拿到幾個（還沒結算就沒有）,
     fn 快答幾題, fk 快答對幾題, fg 快答拿到的禮物, x 結算時因為答得快又常常錯、沒有算的題數} */
  const fresh = id => ({ id: id || '', earned: 0, spent: 0, paid: {}, days: {}, rule: Object.assign({}, RULE), lock: '', log: [] });
  const balance = c => Math.max(0, c.earned - c.spent);

  /* 達標的那一天，金幣是怎麼來的：學會的題目、禮物、答對率的兩個加成、做滿幾題多給的，扣掉超過上限的 cut */
  function parts(rule, { n, r, k, g }) {
    const pct = n ? r / n * 100 : 0, x = { learn: k * rule.per, gift: g || 0, b1: pct >= rule.p1 ? rule.b1 : 0, b2: pct >= rule.p2 ? rule.b2 : 0, c1: n >= rule.m1 ? rule.c1 : 0, c2: n >= rule.m2 ? rule.c2 : 0 };
    x.cut = Math.max(0, x.learn + x.gift + x.b1 + x.b2 + x.c1 + x.c2 - rule.cap);
    return x;
  }
  function calc(rule, d) {
    if (d.n < rule.min || (d.n ? d.r / d.n * 100 : 0) < rule.p0) return 0;
    const x = parts(rule, d);
    return x.learn + x.gift + x.b1 + x.b2 + x.c1 + x.c2 - x.cut;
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
  /* 最近的快答是不是常常錯（從這一天往前看，看滿 QUICK_NEAR 題快答為止）。會的學生快答多半對，不會被算進來 */
  function rushed(c, day) {
    let n = 0, r = 0;
    for (const k of Object.keys(c.days).filter(k => k <= day).sort().reverse()) { n += c.days[k].fn || 0; r += c.days[k].fk || 0; if (n >= QUICK_NEAR) break; }
    return n >= QUICK_MIN && r / n * 100 < (c.rule.fp || 0);
  }
  /* 這一天真正算數的：快答常常錯的話，把快答的題目和禮物拿掉。結算過的就照當時的 */
  function eff(c, day) {
    const d = c.days[day];
    return d.s === undefined && d.fk && rushed(c, day) ? Object.assign({}, d, { k: d.k - d.fk, g: (d.g || 0) - (d.fg || 0), x: d.fk }) : d;
  }
  const sample = (rule, n, r) => calc(rule, { n, r, k: r });

  /* 給老師試算：做 n 題、答對率 pct %，平均會拿到幾個（禮物用平均值算，四捨五入） */
  function guess(rule, n, pct) {
    const r = Math.round(n * pct / 100), g = Math.round(r * rule.gp / 100 * (1 + rule.gx) / 2), d = { n, r, k: r, g };
    return { r, gift: g, sum: calc(rule, d) };
  }

  /* 用文字算出 0～1 的固定數字（FNV-1a）。不用亂數：同一個學生同一題的結果永遠一樣，重新整理或還原備份都不能重抽 */
  function luck(s) {
    let x = 2166136261;
    for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
    x = Math.imul(x ^ (x >>> 16), 2246822507); x = Math.imul(x ^ (x >>> 13), 3266489909);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }
  /* 這一題有沒有禮物，裡面幾個金幣（0 是沒有）。金幣和做題的一起在隔天結算，一樣要達標、一樣算在上限內 */
  const gift = (c, id) => (luck(c.id + '|禮物|' + id) * 100 < c.rule.gp ? 1 + Math.floor(luck(c.id + '|大小|' + id) * c.rule.gx) : 0);

  /* 這一題幾秒以內作答算快答：至少 rule.fast 秒，題目和選項比較長的多幾秒；英文字母看得比中文字快。文章不算進來，題組第二題不用再讀一次 */
  function quickAt(rule, q) {
    if (!rule.fast) return 0;
    const t = [q.q, ...(q.o || [])].join(''), zh = (t.match(/[\u3400-\u9fff]/g) || []).length;
    return Math.max(rule.fast, Math.min(QUICK_MAX, Math.round((zh + (t.length - zh) * .3) / SKIM)));
  }
  /* 是不是快答。f 是網站照題目長短算好的；複習錯題不算：記得住本來就會答得快。沒有記到時間的也不算 */
  const hurry = (c, a) => !a.was && !!c.rule.fast && (a.f === true || typeof a.t === 'number' && a.t < c.rule.fast);

  /* 答完一題。a：id 題號、ok 對不對、t 花幾秒、f 算不算快答、blank 沒作答、was／due 答之前在不在錯題本／是不是該複習了、still 答完還在不在錯題本。
     剛看過答案（在錯題本裡、還沒到複習日）和算過的題目都不計。回傳這題有沒有換到金幣 */
  function answer(c, a, today) {
    if (a.blank || !a.id || /^(bank|ai)-/.test(a.id) || c.paid[a.id] || (a.was && !a.due)) return false;
    const d = c.days[today] || (c.days[today] = { n: 0, r: 0, k: 0 }), quick = hurry(c, a), win = a.ok && !a.still, g = win ? gift(c, a.id) : 0;
    d.n++;
    if (a.ok) d.r++;
    if (quick) d.fn = (d.fn || 0) + 1;
    if (win) { d.k++; d.g = (d.g || 0) + g; c.paid[a.id] = 1; } // 快答後來不算的也記成算過：已經看過答案，不能再慢慢做一次補領
    if (win && quick) { d.fk = (d.fk || 0) + 1; d.fg = (d.fg || 0) + g; }
    return win && !(quick && rushed(c, today));
  }

  /* 結算今天以前還沒結算的日子，回傳這次拿到幾個 */
  function settle(c, today) {
    let sum = 0;
    for (const k of Object.keys(c.days)) {
      const d = c.days[k];
      if (k >= today || d.s !== undefined) continue;
      Object.assign(d, eff(c, k));
      d.s = why(c, k) ? 0 : calc(c.rule, d); sum += d.s;
    }
    c.earned += sum;
    return sum;
  }
  const pending = (c, today) => { const d = c.days[today]; return d && d.s === undefined && !why(c, today) ? calc(c.rule, eff(c, today)) : 0; };

  /* 改規則；有問題就回傳原因，規則不變。沒有給的項目（舊的試算表沒有那一列）用預設值 */
  function setRule(c, v) {
    const ks = Object.keys(RULE), r = Object.fromEntries(ks.map(k => [k, v[k] === undefined ? RULE[k] : v[k]]));
    if (ks.some(k => !Number.isInteger(r[k]) || r[k] < 0 || r[k] > 999)) return '每一格都要填 0～999 的整數。';
    if (r.min < 1 || r.cap < 1) return '「至少做幾題」和「每天上限」至少要 1。';
    if (r.p2 > 100 || r.p1 > r.p2 || r.p0 > r.p1) return '答對率要由低到高，而且不能超過 100。';
    if (r.crit > 100 || r.gp > 100) return '爆擊和禮物的機率不能超過 100。';
    if (r.low > 100 || r.fp > 100) return '最近的答對率、快答的答對率不能超過 100。';
    if (r.m1 > r.m2) return '「做滿幾題」要由少到多。';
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

  const CoinCore = { RULE, RULE_TEXT, guess, NEAR, QUICK_NEAR, QUICK_MIN, QUICK_MAX, fresh, balance, calc, parts, lowOf, why, rushed, eff, quickAt, hurry, sample, gift, answer, settle, pending, setRule, spend, blank, restore, adopt };
  if (typeof module !== 'undefined' && module.exports) module.exports = CoinCore;
  else root.CoinCore = CoinCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
