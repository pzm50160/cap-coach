/* 會考搶分教練：金幣（給學生的獎勵）規則
 * 原則：拿到幾個只看「真的學會幾題」。每一題一輩子只算一次；答錯的要等從錯題本畢業才算；
 * 當天題數不夠或答對率太低就沒有；最近一直用猜的也沒有；答得很快沒關係，但是答得快又常常錯，那些快答的就不算；隔天才用整天的結果結算。答錯不倒扣，學生才敢做題。
 * 網頁用全域 CoinCore；測試用 require('../coin.js')。 */
(function (root) {
  'use strict';
  /* 預設規則，老師可以在「金幣」頁改。per 每題幾個、min 當天至少做幾題、p0 答對率至少幾 %，
     p1／b1 答對率滿 p1 % 加 b1 個，滿 p2 % 再加 b2 個，cap 每天滿幾個之後變慢，變慢後每 ex 個才算 1 個（0 是滿了就停）：完全停掉的話，學生就不想再學了；
     crit 冒險模式隨機爆擊的機率 %、gp 出現禮物的機率 %、gx 禮物最多幾個金幣，gd 是不是越多越少出現（1 是，0 是每個數字機會一樣）；
     fast 幾秒以內作答算快答（題目長的會再多幾秒）、fp 快答的答對率至少幾 %，不到的話快答的題目都不算、low 最近 NEAR 題的答對率至少幾 %（這三個防猜，設 0 就關掉）；
     學習的金幣（不用先做滿 min 題，也不會變慢，因為只有做題才有金幣的話，學生就不去看講解了）：
     ls 聽完一課、連續做對那一課的新題目多給幾個；sq 答錯後看完講解、做對另一題，賺回來幾個（不能比 per 多，不然學生會故意先做錯）；
     sb 看完老師講一題、做對另一題，多給幾個（答對、答錯的題目一樣多，先做錯才不會比較賺）；lm 一天最多算幾次；
     做滿 m1 題多給 c1 個，做滿 m2 題再多給 c2 個（預設不給，老師要用再填）；
     任務（隔天入帳，不佔每天的額度）：t1～t3 每日任務三件、w1～w3 每週任務三件，各給幾個（0 是不給金幣）。老師的試算表還是舊版時會少後面幾項，也當成關掉 */
  const RULE = { per: 1, min: 10, p0: 40, p1: 60, b1: 5, p2: 80, b2: 5, cap: 50, ex: 3, ls: 3, sq: 1, sb: 1, lm: 30, crit: 10, gp: 10, gx: 5, gd: 1, fast: 3, low: 35, fp: 60, m1: 20, c1: 0, m2: 40, c2: 0, t1: 5, t2: 5, t3: 5, w1: 10, w2: 10, w3: 15 };
  /* 任務的目標：DAY_WON 一天贏回幾題錯題，沒有錯題要複習就改成答對 DAY_NEW 題新題；一週聽懂 WEEK_LES 課、贏回 WEEK_WON 題、有 WEEK_DAYS 天三件都做完 */
  const DAY_WON = 3, DAY_NEW = 5, WEEK_LES = 5, WEEK_WON = 15, WEEK_DAYS = 5;
  const NEAR = 60; // 四選一亂猜 60 題，答對率碰巧滿 35% 的機會很小；認真做的學生就算只有四成五也過得了
  const QUICK_NEAR = 20, QUICK_MIN = 5; // 快答看最近 20 題的答對率；不到 5 題還看不出來，先當作真的會
  const QUICK_MAX = 10, SKIM = 20;      // 再長的題目，超過 10 秒就不算快答；一秒看 20 個中文字已經是很快地掃過去了
  const LOG_MAX = 100;
  /* 老師的試算表和網站的試算共用這一份說明 */
  const RULE_TEXT = {
    per: '每學會一題給幾個金幣', min: '當天至少要做幾題', p0: '答對率至少幾 % 才有金幣', p1: '加成一：答對率滿幾 %', b1: '加成一：多給幾個',
    p2: '加成二：答對率滿幾 %', b2: '加成二：再多給幾個', cap: '每天滿幾個之後，給得比較慢', ex: '變慢以後，每幾個才算 1 個（0 是滿了就不再給）',
    ls: '學習獎勵：聽完老師上課，再連續做對那一課的 2 題新題目，多給幾個', sq: '學習獎勵：答錯後看完老師講解，再做對另一題，賺回幾個（最多和「每學會一題」一樣多）', sb: '學習獎勵：看完老師講一題（答對、答錯的都可以），再做對另一題新題目，多給幾個', lm: '學習獎勵一天最多算幾次', crit: '冒險模式隨機爆擊：機率 %', gp: '隨機禮物：出現機率 %', gx: '隨機禮物：最多幾個金幣（不算在每天滿幾個裡面）', gd: '隨機禮物：金幣越多，越少出現（1 是；0 是每個數字機會一樣）',
    fast: '幾秒以內作答算快答（題目長的會自動多幾秒；0 是關掉）', low: '最近 ' + NEAR + ' 題答對率至少幾 %，防止一直用猜的（0 是關掉）',
    fp: '最近 ' + QUICK_NEAR + ' 題快答的答對率至少幾 %，不到的話快答的題目不給金幣（0 是關掉）',
    m1: '做題獎勵一：當天做滿幾題', c1: '做題獎勵一：多給幾個（0 是不給）', m2: '做題獎勵二：當天做滿幾題', c2: '做題獎勵二：再多給幾個（0 是不給）',
    t1: '每日任務（簡單）聽懂一課：聽完老師上課，再連續做對 2 題新題目，給幾個', t2: '每日任務（普通）贏回 ' + DAY_WON + ' 題錯題，沒有錯題要複習就答對 ' + DAY_NEW + ' 題新題，給幾個', t3: '每日任務（困難）做滿當天至少要做的題數，答對率也達到，給幾個',
    w1: '每週任務（普通）一週聽懂 ' + WEEK_LES + ' 課，給幾個', w2: '每週任務（普通）一週贏回 ' + WEEK_WON + ' 題錯題，給幾個', w3: '每週任務（困難）一週有 ' + WEEK_DAYS + ' 天做完三件每日任務，給幾個',
  };

  /* id：這份金幣紀錄的代號，還原備份時用來認是不是同一個人。
     paid 算過的題目；days[日期]={n 做幾題, r 對幾題, k 幾題可以換金幣, g 禮物裡的金幣, s 結算拿到幾個（還沒結算就沒有）,
     u 學習拿到的金幣, un 今天算了幾次, l 聽完的課連續對了幾題,
     fn 快答幾題, fk 快答對幾題, fg 快答拿到的禮物, x 結算時因為答得快又常常錯、沒有算的題數；
     任務：ld 今天聽懂的課、w 贏回幾題錯題、nr 答對幾題新題、t2 贏回錯題那一件完成了、a 結算時三件是不是都做完、tk 結算時任務給了幾個} */
  const fresh = id => ({ id: id || '', earned: 0, spent: 0, paid: {}, days: {}, rule: Object.assign({}, RULE), lock: '', log: [] });
  const balance = c => Math.max(0, c.earned - c.spent);

  /* 達標的那一天，金幣是怎麼來的：學會的題目、禮物、答對率的兩個加成、做滿幾題多給的；超過 cap 的部分打折後剩 more 個，cut 是沒有算到的 */
  function parts(rule, { n, r, k, g }) {
    const pct = n ? r / n * 100 : 0, x = { learn: k * rule.per, gift: g || 0, b1: pct >= rule.p1 ? rule.b1 : 0, b2: pct >= rule.p2 ? rule.b2 : 0, c1: n >= rule.m1 ? rule.c1 : 0, c2: n >= rule.m2 ? rule.c2 : 0 };
    const over = Math.max(0, x.learn + x.b1 + x.b2 + x.c1 + x.c2 + (rule.ex === undefined ? x.gift : 0) - rule.cap); // 禮物不算在內：抽到的驚喜不能佔掉做題的額度。沒有 ex 是老師還沒更新的試算表，照舊算在內
    x.more = rule.ex ? Math.floor(over / rule.ex) : 0; x.cut = over - x.more;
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
    return !d.n || d.n < R.min ? 'n' : low(c, day);
  }
  /* 不管題數，只看答對率：p、guess 或空字串 */
  function low(c, day) {
    const R = c.rule, d = c.days[day];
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
    const r = Math.round(n * pct / 100), g = Math.round(r * rule.gp / 100 * giftAvg(rule)), d = { n, r, k: r, g };
    return { r, gift: g, sum: calc(rule, d) };
  }

  /* 用文字算出 0～1 的固定數字（FNV-1a）。不用亂數：同一個學生同一題的結果永遠一樣，重新整理或還原備份都不能重抽 */
  function luck(s) {
    let x = 2166136261;
    for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
    x = Math.imul(x ^ (x >>> 16), 2246822507); x = Math.imul(x ^ (x >>> 13), 3266489909);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }
  /* 禮物大小：把 1～gx 平均切成 5 段，每往上一段機會減半（52%、26%、13%、6%、3%），平常是小禮物，偶爾才有大獎。
     沒有 gd 是老師還沒更新的試算表，照舊每個數字機會一樣，網站顯示的才會和試算表一樣 */
  const BAND = 5, REST = 1 / 2 ** BAND;
  const giftSize = (rule, u) => 1 + Math.min(rule.gx - 1, Math.floor(rule.gx * (rule.gd ? -Math.log2(1 - u * (1 - REST)) / BAND : u)));
  /* 平均一個禮物有幾個金幣：把「超過 i 個」的機會加起來 */
  function giftAvg(rule) {
    let sum = 0;
    for (let i = 0; i < rule.gx; i++) sum += rule.gd ? (2 ** (-BAND * i / rule.gx) - REST) / (1 - REST) : 1 - i / rule.gx;
    return sum;
  }
  /* 這一題有沒有禮物，裡面幾個金幣（0 是沒有）。金幣和做題的一起在隔天結算，一樣要達標，但不算在每天的額度裡 */
  const gift = (c, id) => (luck(c.id + '|禮物|' + id) * 100 < c.rule.gp ? giftSize(c.rule, luck(c.id + '|大小|' + id)) : 0);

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

  /* 學習的金幣：key 一輩子只算一次，一天最多 lm 次。回傳拿到幾個 */
  function study(c, key, n, today) {
    const d = c.days[today];
    if (!n || c.paid[key] || (d.un || 0) >= c.rule.lm) return 0;
    d.un = (d.un || 0) + 1; d.u = (d.u || 0) + n; c.paid[key] = 1;
    return n;
  }
  /* 答完一題以後叫：看懂講解的證據是「做對另一題新題目」。光是看完、按完都不算，亂按的也不算。
     a.win 是 answer() 的結果（新題目而且答對）；a.l 是今天聽完的那一課；a.w 是今天看完講解的那一題，inBook 是它現在在錯題本裡。
     聽課：連續 LES_OK 題才算，答錯就重來，不能一直猜到對。
     講解：看懂一題多給 sb 個；那一題是答錯的，再把它的金幣賺回來，記成領過，以後從錯題本畢業不再給——先做錯永遠不會拿得比直接做對多 */
  const LES_OK = 2;
  /* 看懂 id 這一題的講解可以拿幾個。要真的做過這一題：在錯題本裡，或是已經算過金幣。網站也用這個先告訴學生 */
  function look(c, id, inBook) {
    const R = c.rule, had = c.paid[id] === 1;
    if (!id || /^(les|see)-/.test(id) || c.paid['see-' + id] || !(inBook || had)) return 0;
    return (had ? 0 : Math.min(R.sq, R.per) || 0) + (R.sb || 0); // sq 設得比 per 多也不給，不然學生會故意先做錯
  }
  function learned(c, a, today) {
    const d = c.days[today], id = typeof a.l === 'string' && /^[a-z][\w-]{0,30}$/i.test(a.l) ? a.l : '', sure = a.ok && a.win; // 會的題目答得快沒關係；快又常常錯的，answer() 已經不算
    let got = 0;
    if (!d || a.blank) return 0;
    if (id && !a.ok && d.l) delete d.l[id];
    if (id && sure && !(d.ld || []).includes(id)) { // 以前聽過的課再聽一次，今天的任務也算；聽課獎勵還是一課只給一次
      d.l = d.l || {}; d.l[id] = (d.l[id] || 0) + 1;
      if (d.l[id] >= LES_OK) { delete d.l[id]; d.ld = [...(d.ld || []), id]; got += study(c, 'les-' + id, c.rule.ls, today); }
    }
    if (sure && typeof a.w === 'string' && a.w !== a.id) {
      const n = study(c, 'see-' + a.w, look(c, a.w, a.inBook), today);
      if (n && a.inBook && c.rule.sq) c.paid[a.w] = 1;
      got += n;
    }
    return got;
  }
  /* ===== 任務：每天三件、每週三件。只看 days 裡的紀錄，老師的試算表用同一份規則自己算 =====
     答完一題，在 answer、learned 之後叫。a 和 answer 的一樣，a.win 是 answer() 的結果；left 是錯題本裡今天還有幾題要複習 */
  function task(c, a, today, left) {
    if (a.blank || !a.id || /^(bank|ai)-/.test(a.id)) return;
    const won = a.was && a.due && a.ok;
    if (!won && !c.days[today]) return;
    const d = c.days[today] || (c.days[today] = { n: 0, r: 0, k: 0 });
    if (won) d.w = (d.w || 0) + 1;
    if (a.win && !a.was) d.nr = (d.nr || 0) + 1;
    const x = wrongTask(d, left);
    if (x.ok && (x.k === 'wrong' || !low(c, today))) d.t2 = 1; // 記下來：完成以後不會又變成沒完成
  }
  /* 做滿題數那一件：要達標。快答又常常錯的時候，快答的題目不算，不然刪一個選項再亂按也會偶爾達標 */
  function fullTask(c, day) {
    const R = c.rule, d = c.days[day];
    if (why(c, day)) return false;
    if (!d.fn || !rushed(c, day)) return true;
    const n = d.n - d.fn;
    return n >= R.min && (d.r - (d.fk || 0)) / n * 100 >= R.p0;
  }
  function wrongTask(d, left) {
    const w = d.w || 0, goal = Math.min(DAY_WON, w + left), k = goal ? 'wrong' : 'new', max = goal || DAY_NEW, now = goal ? w : d.nr || 0;
    return { k, now: Math.min(now, max), goal: max, ok: now >= max };
  }
  /* 今天的三件。rule 沒有 t1 是老師的試算表還沒更新：照樣打勾，但金幣寫 0，不能先答應學生 */
  function daily(c, day, left) {
    const R = c.rule, d = c.days[day] || { n: 0 };
    return [{ id: 't1', k: 'les', now: Math.min(1, (d.ld || []).length), goal: 1, ok: !!(d.ld || []).length }, Object.assign({ id: 't2' }, wrongTask(d, left), { ok: !!d.t2 }), { id: 't3', k: 'n', now: Math.min(d.n, R.min), goal: R.min, ok: fullTask(c, day) }]
      .map(x => Object.assign(x, { coin: R[x.id] || 0 }));
  }
  /* 三件都做完了沒。結算過的看當時記下來的：老師後來改門檻，以前的日子不會變 */
  const allDone = (c, k) => { const d = c.days[k]; return d.s !== undefined ? !!d.a : !!(d.ld || []).length && !!d.t2 && fullTask(c, k); };
  /* 一週從星期一開始。weekLeft 是連今天在內還有幾天 */
  const dow = day => (new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7, weekLeft = day => 7 - dow(day);
  const monday = day => new Date(Date.parse(day + 'T00:00:00Z') - dow(day) * 864e5).toISOString().slice(0, 10);
  /* 這一週做到哪裡。before 是只算到前一天 */
  function weekly(c, day, before) {
    const R = c.rule, from = monday(day), ks = Object.keys(c.days).filter(k => k >= from && (before ? k < day : k <= day));
    const x = [['w1', 'les', new Set(ks.flatMap(k => c.days[k].ld || [])).size, WEEK_LES], ['w2', 'wrong', ks.reduce((n, k) => n + (c.days[k].w || 0), 0), WEEK_WON], ['w3', 'days', ks.filter(k => allDone(c, k)).length, WEEK_DAYS]];
    return x.map(([id, k, n, goal]) => ({ id, k, now: Math.min(n, goal), goal, ok: n >= goal, coin: R[id] || 0 }));
  }
  /* 這一天任務給幾個：今天做完的每日任務，加上今天才達到的每週任務 */
  function taskCoins(c, day) {
    const d = c.days[day], R = c.rule, was = weekly(c, day, true);
    if (!d) return 0;
    return ((d.ld || []).length ? R.t1 || 0 : 0) + (d.t2 ? R.t2 || 0 : 0) + (fullTask(c, day) ? R.t3 || 0 : 0) + weekly(c, day).reduce((n, x, i) => n + (x.ok && !was[i].ok ? x.coin : 0), 0);
  }
  /* 舊的試算表傳回來的紀錄沒有任務：把這台裝置記的接上去，勾才不會不見 */
  function keepTasks(c, old) {
    for (const k in old.days) if (c.days[k]) for (const x of ['ld', 'w', 'nr', 't2', 'a']) if (c.days[k][x] === undefined) { const v = x === 'a' && c.days[k].s !== undefined ? +allDone(old, k) : old.days[k][x]; if (v !== undefined) c.days[k][x] = v; }
  }
  /* 這一天一共拿到幾個：做題的要達標，學習的和任務的另外算 */
  const total = (c, day) => (why(c, day) ? 0 : calc(c.rule, eff(c, day))) + (c.days[day].u || 0) + taskCoins(c, day);

  /* 結算今天以前還沒結算的日子，回傳這次拿到幾個 */
  function settle(c, today) {
    let sum = 0;
    for (const k of Object.keys(c.days).sort()) {
      const d = c.days[k];
      if (k >= today || d.s !== undefined) continue;
      const s = total(c, k), tk = taskCoins(c, k), a = allDone(c, k) ? 1 : 0; // 先算好再改 d：改完再算，快答的會被扣兩次
      Object.assign(d, eff(c, k), { s, tk, a }); sum += d.s;
    }
    c.earned += sum;
    return sum;
  }
  const pending = (c, today) => { const d = c.days[today]; return d && d.s === undefined ? total(c, today) : 0; };

  /* 今天已經滿了：再學會幾題會多 1 個。還沒滿、沒達標、老師設成滿了就停，都是 0 */
  function more(c, today) {
    const R = c.rule, d = c.days[today];
    if (!d || !R.ex || !R.per || why(c, today)) return 0;
    const x = parts(R, eff(c, today)), over = x.more + x.cut;
    return calc(R, eff(c, today)) - x.gift < R.cap ? 0 : Math.ceil((R.ex - over % R.ex) / R.per);
  }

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

  const CoinCore = { RULE, RULE_TEXT, guess, NEAR, QUICK_NEAR, QUICK_MIN, QUICK_MAX, fresh, balance, calc, parts, lowOf, why, rushed, eff, quickAt, hurry, sample, gift, answer, look, learned, LES_OK, DAY_WON, DAY_NEW, task, daily, weekly, weekLeft, monday, taskCoins, keepTasks, settle, pending, more, setRule, spend, blank, restore, adopt };
  if (typeof module !== 'undefined' && module.exports) module.exports = CoinCore;
  else root.CoinCore = CoinCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
