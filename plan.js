/* 會考搶分教練：讀書計畫、考前階段、錯題原因、限時闖關、歷屆整份考卷的規則（畫面在 index.html）
 * 網頁用全域 PlanCore；測試用 require('../plan.js')。 */
(function (root) {
  /* 考前階段：left 是距離會考幾天。先補觀念，再練整份的時間分配，最後只顧錯題。
   * lesson：今日任務要不要排新課；paper：要不要排整份考卷。要和 tip 說的一致 */
  const PHASES = [
    { id: 'wrong', max: 30, name: '最後衝刺：只顧錯題', tip: '不要再開新的難題。每天清完錯題本和學習卡，每科最多再寫一份整份考卷，保持手感、早點睡。', go: 'review', btn: '去錯題本', paper: true },
    { id: 'paper', max: 90, name: '第二階段：練整份考卷', tip: '每週挑 1～2 科，用正式時間寫一份歷屆考卷，練時間分配；寫完一定要看錯的題目。', go: 'mock', btn: '寫整份考卷', lesson: true, paper: true },
    { id: 'fill', max: Infinity, name: '第一階段：先補洞', tip: '現在最划算的是把不會的觀念補起來。每天一個微課程，加上清錯題，先不用急著寫整份考卷。', go: 'learn', btn: '去微課程', lesson: true },
  ];
  const phase = left => (left < 0 ? null : PHASES.find(p => left <= p.max));

  /* 讀書計畫：每一格 { id, w 星期幾（0 是星期日）, t 'HH:MM', m 分鐘, k 要做什麼 } */
  const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const dayPlan = (plan, w) => plan.filter(x => x.w === w).sort((a, b) => mins(a.t) - mins(b.t));
  const clash = (plan, n) => plan.find(x => x.w === n.w && mins(x.t) < mins(n.t) + n.m && mins(n.t) < mins(x.t) + x.m) || null;

  /* 自動排一週：星期一到六每科排一次（離目標最遠的先排），星期日休息 */
  const DAYS = [1, 2, 3, 4, 5, 6];
  function autoWeek(subjects, t, m) {
    const by = subjects.slice().sort((a, b) => b.gap - a.gap);
    const slots = [];
    const add = (w, k) => { const same = slots.filter(x => x.w === w).length; slots.push({ id: 'auto' + w + '-' + same, w, t: addMin(t, same * m), m, k }); };
    by.forEach((s, i) => add(DAYS[i % DAYS.length], s.id));
    // 最弱的兩科各多練一次，和第一次隔開幾天，隔幾天再碰一次比較記得住
    if (by.length > 1) { add(DAYS[4], by[0].id); if (by[1].gap > 0) add(DAYS[5], by[1].id); }
    return slots;
  }
  const addMin = (t, n) => { const x = (mins(t) + n) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };

  /* 今天做完的勾；換一天就重新開始 */
  const isDone = (d, today, id) => !!d && d.d === today && d.ids.includes(id);
  function toggleDone(d, today, id) {
    const ids = d && d.d === today ? d.ids : [];
    return { d: today, ids: ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id] };
  }

  /* 錯題原因 */
  const WHYS = [
    { id: 'idea', name: '觀念不會', tip: '先回微課程把那個觀念看懂，再做題。一直刷題不會變會。' },
    { id: 'slip', name: '算錯或漏寫', tip: '你其實會！做題時把每一步寫在計算紙上，寫完用答案代回去檢查一次。' },
    { id: 'read', name: '看錯題目', tip: '圈出題目問什麼，特別是「不」「最」「何者正確」，選答案前再看一次題目。' },
    { id: 'hear', name: '沒聽清楚', tip: '打開「看聽力原文」，找出沒聽懂的那一句，再重聽兩次。' },
    { id: 'word', name: '有字看不懂', tip: '把看不懂的字圈起來，查一次意思。英文單字可以到「更多」的學習卡複習。' },
  ];
  /* 錯因的選項照題目給三個以內：hear 聽力、calc 要計算、text 其他。had＝以前標過的，要留著才能改 */
  const WHY_FOR = { hear: ['idea', 'hear', 'word'], calc: ['idea', 'slip', 'read'], text: ['idea', 'read', 'word'] };
  const whysFor = (kind, had) => WHYS.filter(y => WHY_FOR[kind].includes(y.id) || y.id === had);
  const whyStats = list => WHYS.map(y => Object.assign({ n: list.filter(w => w.why === y.id).length }, y)).filter(x => x.n).sort((a, b) => b.n - a.n);

  /* 限時闖關：只出不用看圖、不用聽、不用讀長文的短題 */
  const SPRINT_SEC = 180, SPRINT_LEN = 110;
  const sprintPool = items => items.filter(({ q }) => !(q.pics || []).length && !(q.pimg || []).length && !q.p && !q.grp && !q.say && !q.img && (q.d || 1) < 3 && (q.q + q.o.join('')).length <= SPRINT_LEN);
  /* 英文單字卡變成四選一：錯的選項優先用同詞性的字，不能一看詞性就猜到 */
  function vocabQs(cards, shuffle) {
    const pos = c => c.b.split('：')[0], mean = c => c.b.slice(c.b.indexOf('：') + 1);
    return cards.map(c => {
      const others = shuffle(cards.filter(x => x !== c && mean(x) !== mean(c)));
      const wrong = [...others.filter(x => pos(x) === pos(c)), ...others.filter(x => pos(x) !== pos(c))].slice(0, 3);
      return { id: 'vocab-' + c.id, d: 1, q: '「' + c.f + '」是什麼意思？', o: [mean(c), ...wrong.map(mean)], a: 0, e: c.f + '（' + pos(c) + '）：' + mean(c) + '。例句：' + c.ex + '（' + c.exzh + '）' + (c.note || ''), p: '', say: '', src: '英文單字卡' };
    });
  }
  const isBest = (old, now) => now.r > 0 && (!old || now.r > old.r || (now.r === old.r && now.w < old.w));

  /* 會考各科正式考試時間（分鐘），依 115 年考程 */
  const PAPER_MIN = { chi: 70, eng: 60, lis: 25, math: 80, soc: 70, sci: 70 };

  /* 今天要不要寫一份整份考卷、寫哪一科：PAPER_GAP 天內寫過就不用（回傳 null）。
   * sids 照重要性排；先挑沒寫過的，再挑最久沒寫的 */
  const PAPER_GAP = 7;
  function paperNext(sids, mocks, today, diff) {
    const ps = mocks.filter(m => String(m.k || '').endsWith('整份'));
    if (ps.some(m => diff(m.d, today) < PAPER_GAP)) return null;
    const last = sid => ps.filter(m => m.sid === sid).map(m => m.d).sort().pop() || '';
    return sids.slice().sort((a, b) => (last(a) < last(b) ? -1 : last(a) > last(b) ? 1 : 0))[0] || null;
  }

  /* 沒寫完的整份考卷：只存題號、選項順序和作答，題目內容回題庫拿 */
  const packRun = r => ({ sid: r.sid, key: r.key, k: r.k, diff: r.diff, weak: r.weak, g: r.g, i: r.i, left: r.left, all: r.all, items: r.items.map(x => ({ id: x.q.id, order: x.order, pick: x.pick, guess: !!x.guess, again: !!x.again })) });
  function unpackRun(s, find) {
    if (!s || !Array.isArray(s.items) || !s.items.length) return null;
    const items = [];
    for (const x of s.items) { const f = find(x.id); if (!f) return null; items.push(Object.assign({}, f, { order: x.order, pick: x.pick, guess: x.guess, again: x.again })); }
    return { sid: s.sid, key: s.key, k: s.k, diff: s.diff, weak: s.weak, g: s.g, i: s.i, left: s.left, all: s.all || 0, items }; // all 開考時有幾秒；以前存的沒有，0 是不知道
  }

  /* 每一課近五年會考考幾題（past 是歷屆題庫，c 是對應到的課） */
  const RECENT = 5;
  function lessonCount(past) {
    const ys = [...new Set(past.map(q => +q.year))].sort((a, b) => b - a).slice(0, RECENT), out = {};
    for (const q of past) if (q.c && ys.includes(+q.year)) out[q.c] = (out[q.c] || 0) + 1;
    return out;
  }
  /* 建議先學哪一課：練過但還不熟的 → 沒練過的 → 已經比較熟的；前兩種都是常考的優先 */
  function lessonOrder(cs, score, count) {
    const n = c => count[c.id] || 0, rank = c => { const s = score(c.id); return s == null ? 1 : s <= 0.5 ? 0 : 2; };
    return cs.slice().sort((a, b) => rank(a) - rank(b) || (rank(a) === 2 ? score(a.id) - score(b.id) : 0) || n(b) - n(a));
  }

  /* 今天練哪幾科，排前面的先練。只看離目標多遠的話，各科都到 B 之後會天天排同兩科，所以要輪流：
   * 超過 ROUTE_WAIT 天沒練的先排（沒練過的最優先）→ 離目標遠的 → 比較久沒練的；今天練過的放最後。
   * gap(科目) 離目標幾級；last(科目) 上次在路線上練是哪一天，沒有就給空字串 */
  const ROUTE_WAIT = 5, REST_DAYS = 7;
  const daysTo = (from, to) => (from ? Math.round((Date.parse(to) - Date.parse(from)) / 864e5) : Infinity);
  function routeSubs(subs, gap, last, today) {
    const xs = subs.map((s, i) => { const wait = daysTo(last(s), today); return { s, i, wait, late: wait >= ROUTE_WAIT ? wait : 0, done: wait <= 0 ? 1 : 0, gap: gap(s) }; });
    const down = (a, b) => (a === b ? 0 : a > b ? -1 : 1); // 大的排前面；兩個都是 Infinity 時不能用減的
    return xs.sort((a, b) => down(a.late, b.late) || a.done - b.done || down(a.gap, b.gap) || down(a.wait, b.wait) || a.i - b.i).map(x => x.s);
  }
  /* 同一課練過之後休息 REST_DAYS 天再回來，中間先練別課（答錯的題目錯題本會考）。went：課→上次在路線上練是哪一天 */
  function restLessons(cs, went, today) {
    const wait = c => daysTo(went[c.id], today), rest = c => wait(c) < REST_DAYS;
    return [...cs.filter(c => !rest(c)), ...cs.filter(rest).sort((a, b) => wait(b) - wait(a))];
  }
  const DUE_SHOW = 10; // 到期錯題超過這個數就不寫幾題，看到一大串會不想開始
  /* 首頁角色說的話。wrong 今天路線上有幾題錯題、due 一共幾題到期、alive 連續幾天、away 隔幾天沒來 */
  function homeLine({ over, mid, left, wrong, due, alive, away, todo }) {
    if (over && todo) return '路走完了，好棒！今天的任務還差 ' + todo + ' 件，一件一件來。';
    if (over) return due ? '今天的份做完了！還有' + (due > DUE_SHOW ? '' : ' ' + due + ' 題') + '錯題，想練就再走一輪。' : '今天的份做完了，做得好！';
    if (mid && left === 0) return '今天的題目都做完了，來看成果！';
    if (mid) return '路走到一半，我們接著把它走完！';
    if (away > 1) return '歡迎回來！' + (wrong ? '先贏回 ' + wrong + ' 題錯題暖身。' : '今天做 ' + RUN_N + ' 題就好。');
    if (wrong) return (alive > 1 ? '連續 ' + alive + ' 天了！先去贏回 ' : '有 ') + wrong + ' 題錯題' + (alive > 1 ? '。' : '跑出來了，先去贏回來！');
    return alive > 1 ? '已經連續 ' + alive + ' 天了，今天也一起出發！' : '不用全部都會。先把最容易拿的分拿到！';
  }

  /* 任務寫給學生看的字。做到哪裡、完成了沒，由 coin.js 的 daily、weekly 算，老師的試算表用同一份規則。
   * o：lesson 建議聽哪一課；left 這一課聽完了、還要連續做對幾題（還沒聽就不給）；p0 老師設的答對率 */
  function taskText(x, o = {}) {
    const full = x.now >= x.goal, T = {
      les: ['聽懂' + (x.goal > 1 ? ' ' + x.goal + ' 課' : '一課'), o.left ? '聽完了！再連續做對 ' + o.left + ' 題新題目' : o.lesson ? '聽老師上完「' + o.lesson + '」，再連續做對 2 題' : ''],
      wrong: ['贏回 ' + x.goal + ' 題錯題', ''], new: ['答對 ' + x.goal + ' 題新題目', full ? '題數夠了，答對率還不夠。慢慢想' : '現在沒有要複習的錯題，改做新的'],
      n: ['做滿 ' + x.goal + ' 題', full ? '題數夠了，答對率要到 ' + o.p0 + '%。慢慢想，不要急著按' : '答對率也要到 ' + o.p0 + '%'], days: [x.goal + ' 天做完每日任務', ''],
    }[x.k];
    return { t: T[0], s: x.ok ? '' : T[1] };
  }

  /* 今天的 20 分鐘：一共 RUN_N 題。先贏回錯題，再學主要的一課，最後換一科。
   * due 是今天該複習的錯題數；lesson 是這個階段要不要學新課（考前 30 天錯題多排一點）。
   * 錯題積到超過 BACK_N 題就多清 2 題，超過兩倍再多清 1 題：不這樣，程度弱的學生會越積越多 */
  const RUN_N = 10, BACK_N = 15;
  function runParts(due, lesson) {
    const wrong = Math.min(due, !lesson ? 6 : due > BACK_N * 2 ? 6 : due > BACK_N ? 5 : 3), rest = RUN_N - wrong, main = Math.ceil(rest * 0.6);
    return { wrong, main, mix: rest - main };
  }
  /* 熱身：這個觀念還沒答對 WARM_N 題之前，先出自編題（有基礎題就先出基礎題）；歷屆原題（fixed）留到後面 */
  /* 答對 STEP_N 題之前：難度剛好（want）又還沒看過（seen：題號→看過幾次）的自編題優先，走完中間的台階再碰原題 */
  const WARM_N = 2, STEP_N = 5;
  /* 答對滿 STEP_N 題之前不出挑戰題（3）；只剩挑戰題才出 */
  const gentle = xs => { const ys = xs.filter(q => (q.d || 1) < 3); return ys.length ? ys : xs; };
  function warmUp(left, right, want, seen) {
    if (right >= STEP_N) return left;
    if (right >= WARM_N) {
      const step = left.filter(q => !q.fixed && (q.d || 1) === want && !(seen && seen[q.id]));
      return step.length ? step : gentle(left);
    }
    const own = left.filter(q => !q.fixed), easy = own.filter(q => (q.d || 1) === 1);
    return easy.length ? easy : own.length ? own : gentle(left);
  }

  /* 每一課的最後一題（步驟標 real）出會考原題：這一課答對滿 REAL_N 題、還有沒看過的原題才出，不然回傳 null 照平常的規則 */
  const REAL_N = 3;
  function realOnes(left, right, seen) {
    const xs = right >= REAL_N ? left.filter(q => q.fixed && !(seen && seen[q.id])) : [];
    return xs.length ? (right < STEP_N ? gentle(xs) : xs) : null;
  }

  /* 今天的路線：一段一段的步驟。used 先放進要贏回的錯題，主課才不會馬上又出同一題 */
  function routeNew({ d, wrong, fs, parts, was, play, turn }) {
    const steps = wrong.slice(0, parts.wrong).map(w => ({ w }));
    fs.forEach((f, i) => { steps.push({ f, read: true }); const n = i ? parts.mix : parts.main; for (let k = 1; k <= n; k++) steps.push(k === n ? { f, real: true } : { f }); });
    return { d, steps, i: 0, n: 0, total: RUN_N, right: 0, combo: 0, best: 0, xp: 0, k: 0, want: {}, used: new Set(steps.filter(x => x.w).map(x => x.w.q.id)), fs, was, play, turn };
  }
  /* 走到一半的路線存在瀏覽器：只存題號，題目內容回題庫拿 */
  const ROUTE_KEYS = ['d', 'i', 'n', 'total', 'right', 'combo', 'best', 'xp', 'k', 'want', 'was', 'play', 'turn'];
  const packRoute = r => Object.assign(Object.fromEntries(ROUTE_KEYS.map(k => [k, r[k]])), {
    over: !!r.over, used: [...r.used], fs: r.fs.map(f => f.c.id),
    steps: r.steps.map(x => ({ w: x.w && { sid: x.w.sid, cid: x.w.cid, id: x.w.q.id }, f: x.f && r.fs.indexOf(x.f), read: x.read, real: x.real, ans: x.ans, hit: x.hit, qid: x.q ? x.q.id : x.qid })),
  });
  /* 接著走。隔天、走完了、或那一課已經不在了就回傳 null（重新排） */
  function unpackRoute(s, today, findLesson) {
    if (!s || s.over || s.d !== today || !Array.isArray(s.steps) || !Array.isArray(s.fs) || !(s.i < s.steps.length)) return null;
    const fs = s.fs.map(findLesson);
    if (fs.some(f => !f)) return null;
    return Object.assign(Object.fromEntries(ROUTE_KEYS.map(k => [k, s[k]])), {
      fs, used: new Set(s.used),
      steps: s.steps.map(x => ({ w: x.w && { sid: x.w.sid, cid: x.w.cid, q: { id: x.w.id } }, f: x.f == null ? undefined : fs[x.f], read: x.read, real: x.real, ans: x.ans, hit: x.hit, qid: x.qid })),
    });
  }
  /* 跳過已經答完的；全部答完就是走完了 */
  function skipDone(r) {
    while (r.i < r.steps.length && r.steps[r.i].ans) r.i++;
    if (r.i >= r.steps.length) r.over = true;
  }
  /* 路線圖上的站：錯題一站（有才放），每一課一站。n 幾題、ok 走完了沒 */
  function routeStops(r) {
    const stop = (f, xs) => ({ f, n: xs.length, ok: xs.every(x => x.ans) }), wrong = r.steps.filter(x => x.w);
    return [...(wrong.length ? [stop(null, wrong)] : []), ...r.fs.map(f => stop(f, r.steps.filter(x => x.f === f && !x.read)))];
  }

  /* 冒險地圖的下一隻：還沒打贏的先；都打贏了、魔王也開了，就打魔王；最後回來把星星補滿。
     stars 每一關幾顆星、keys 照地圖順序的關卡、open 魔王開了沒、boss 魔王的代號 */
  function nextStage(stars, keys, open, boss) {
    const n = k => stars[k] || 0, fresh = keys.find(k => !n(k));
    if (fresh) return fresh;
    if (open && !n(boss)) return boss;
    const low = Math.min(...keys.map(n));
    return low < 3 || !open ? keys.find(k => n(k) === low) : boss;
  }

  /* 錯題清單的順序：複習日近的先；同一天的，剛答錯的先。編號開頭是答錯的時間（前 10 碼到秒），一份考卷同一秒寫入，維持題號順序 */
  const wrongAt = w => +String(w.id || '').slice(0, 10) || 0;
  const wrongOrder = list => list.slice().sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : wrongAt(b) - wrongAt(a));

  /* 今天要複習的先做哪些：挑戰題排最後（先拿得到分的），再來拉分題、快畢業的、等最久的。fresh(q) 拿題目最新的難度和鑑別度 */
  function reviewOrder(list, fresh) {
    const key = w => { const q = fresh(w.q); return [q.d === 3 ? 1 : 0, q.pull ? 0 : 1, -(w.box || 0), w.due]; };
    return list.map(w => [key(w), w]).sort(([a], [b]) => { const i = a.findIndex((x, k) => x !== b[k]); return i < 0 ? 0 : a[i] < b[i] ? -1 : 1; }).map(x => x[1]);
  }

  /* 答錯要學會才能往下：read 看解析（倒數）→ ready 可以再選 → pick 再選一次 → done。
   * 又選錯就再看一次，第 LEARN_TRY 次還是錯先放行（won 是 false），明天錯題本會再考 */
  const LEARN_MIN = 5, LEARN_MAX = 12, LEARN_TRY = 2, READ_CPS = 12; // 一秒看 12 個字：只看重點就夠
  const learnStart = (q, pick) => ({ st: 'read', miss: 0, won: false, left: Math.max(LEARN_MIN, Math.min(LEARN_MAX, Math.round([q.e, (q.w || [])[q.a], (q.w || [])[pick]].join('').length / READ_CPS))) });
  const learnTick = L => { if (L.st === 'read' && --L.left <= 0) L.st = 'ready'; };
  const learnTry = L => { if (L.st === 'ready') L.st = 'pick'; };
  function learnPick(L, ok) {
    if (L.st !== 'pick') return;
    if (ok || ++L.miss >= LEARN_TRY) { L.st = 'done'; L.won = ok; } else { L.st = 'read'; L.left = LEARN_MIN; }
  }
  /* 考卷交卷後要先弄懂哪幾題（題目的位置）：全國多數人會、自己卻沒對的（wins）排前面，太多題會看不完 */
  const FIX_N = 5;
  const fixList = (items, wins) => [...new Set([...wins.map(x => items.indexOf(x)), ...items.map((x, i) => (x.pick === x.q.a ? -1 : i)).filter(i => i >= 0)])].slice(0, FIX_N);

  /* 難度（1 基礎、2 進階、3 挑戰）：連對 2 題升一級，答錯降一級；.5 是「這一級已經答對一題」，出題用 lvOf */
  const lvStep = (w, ok, min) => (ok ? Math.min(3, w + .5) : Math.max(min || 1, Math.ceil(w) - 1));
  const lvOf = w => Math.floor(w);

  /* 日期：會考只在台灣考，一律用台灣時間換日（和老師的試算表一樣）。手機的日期可以自己調，所以拿網站回應的時間來校正 */
  const TW = 8 * 36e5, CLOCK_GAP = 15 * 60000; // 差 15 分鐘以內當作正常
  const dayAt = ms => new Date(ms + TW).toISOString().slice(0, 10);
  function clockOff(header, now) { const d = Date.parse(header || '') - now; return Math.abs(d) > CLOCK_GAP ? d : 0; }

  /* 以前答對、這次做錯的同一題。okAt：題號→上一次答對是哪一天，做錯就改成空的（提醒過一次就不再唸，重新答對才又算）。
   * paid：這個紀錄開始以前就學會的題目（領過金幣），不知道日期，用 'old'。要提醒就回傳上次答對的日期，不用提醒是空字串 */
  function slip(okAt, paid, id, ok, today) {
    if (!id) return '';
    const was = id in okAt ? okAt[id] : paid[id] ? 'old' : '';
    if (ok) okAt[id] = today; else if (was) okAt[id] = '';
    return ok ? '' : was;
  }
  function slipText(was, today) {
    const [y, m, d] = was.split('-');
    return '這題你' + (was === 'old' ? '以前' : was === today ? '今天' : (y === today.slice(0, 4) ? ' ' : ' ' + y + ' 年 ') + +m + ' 月 ' + +d + ' 日') + '答對過，這次做錯了。';
  }

  /* 做題時告訴學生：今天答對率多少、接下來會怎樣。照真正的金幣規則往下試算幾題，不另外寫一套規則；不會動到 coin。
     回傳 null（今天還沒做題）或 {pct, all 做幾題, right 對幾題, kind}：
     need 再做 n 題才開始算、start 還沒做滿而且答對率不夠（再做 n 題、其中對 must 題就夠；must 是 0 代表要連對 n 題）、low／guess 答對率太低（再連對 n 題會回來，0 是差太多就不寫）、rushed 有 x 題太快又常常錯先不算（快答再連對 n 題會算回來）、
     quick 下一題太快又答錯會少 lose 個、drop 再錯 n 題會少 lose 個、up 再連對 n 題到 to %，多 gain 個、safe 再錯 n 題也不會少 */
  const RATE_WARN = 2, RATE_UP = 3, RATE_BACK = 10; // 太遠的事先不說：再錯 2 題內才提醒、再對 3 題內才鼓勵、10 題內回得來才寫數字
  function rate(C, coin, day) {
    const d = coin.days[day], R = coin.rule; if (!d || !d.n) return null;
    const out = { pct: Math.floor(d.r / d.n * 100), all: d.n, right: d.r, p0: R.p0, near: C.NEAR }, now = C.pending(coin, day);
    const go = (ok, f, max, hit) => { // 接下來連續答對或答錯，第幾題會發生 hit；都沒有就是 0
      const c = Object.assign({}, coin, { rule: Object.assign({}, R, { gp: 0 }), paid: Object.create(coin.paid), days: Object.assign({}, coin.days, { [day]: Object.assign({}, d) }) }); let was = now;
      for (let i = 1; i <= max; i++) { C.answer(c, { id: 'next' + i, ok, f }, day); const p = C.pending(c, day); if (hit(p, was, c)) return { n: i, p, was, c }; was = p; }
      return { n: 0 };
    };
    if (d.n < R.min) {
      const n = R.min - d.n, must = Math.ceil(R.p0 * R.min / 100) - d.r; // 做滿那時還要對 must 題
      if (d.r / d.n * 100 >= R.p0) return Object.assign(out, { kind: 'need', n });
      if (must <= n) return Object.assign(out, { kind: 'start', n, must });
      let k = n; while (k <= RATE_BACK && (d.r + k) / (d.n + k) * 100 < R.p0) k++; // 剩下的全對也不夠：再連對幾題才夠
      return Object.assign(out, { kind: 'start', n: k <= RATE_BACK ? k : 0, must: 0 });
    }
    const why = C.why(coin, day); if (why) return Object.assign(out, { kind: why === 'p' ? 'low' : 'guess', n: go(true, false, RATE_BACK, (p, w, c) => !C.why(c, day)).n });
    const x = C.eff(coin, day).x; if (x) return Object.assign(out, { kind: 'rushed', x, n: go(true, true, RATE_BACK, (p, w, c) => !C.eff(c, day).x).n });
    const fall = f => go(false, f, RATE_WARN + 1, p => p < now), slow = fall(false), fast = fall(true);
    if (fast.n === 1 && (slow.n !== 1 || fast.p < slow.p)) return Object.assign(out, { kind: 'quick', lose: now - fast.p });
    if (slow.n && slow.n <= RATE_WARN) return Object.assign(out, { kind: 'drop', n: slow.n, lose: now - slow.p });
    const up = go(true, false, RATE_UP, (p, w) => p - w > R.per + 1); // 多出來的不只是那一題的金幣，才是加成
    if (up.n) return Object.assign(out, { kind: 'up', n: up.n, to: (d.r + up.n) / (d.n + up.n) * 100 >= R.p2 ? R.p2 : R.p1, gain: up.p - up.was - R.per });
    return Object.assign(out, { kind: 'safe', n: Math.min(slow.n || RATE_WARN + 2, fast.n || RATE_WARN + 2) - 1 });
  }
  function rateText(x) {
    if (!x) return '';
    // 才剛開始就答錯的，不寫「答對率 0%」和「答對 0 題」：每一題都看到會想放棄
    if (x.kind === 'start') return (x.right ? '今天答對 ' + x.right + ' 題。' : '') + (x.must ? '再做 ' + x.n + ' 題，其中對 ' + x.must + ' 題，就開始算金幣。' : x.n ? '再連對 ' + x.n + ' 題，就開始算金幣。' : '看完題目慢慢選，答對率會升上來。');
    const back = x.n ? '再連對 ' + x.n + ' 題就回來了。' : '看完題目慢慢選，會升上來。';
    return '今天答對率 ' + x.pct + '%。' + {
      need: () => '再做 ' + x.n + ' 題，就開始算金幣。',
      low: () => '要滿 ' + x.p0 + '% 才有金幣，' + back,
      guess: () => '最近 ' + x.near + ' 題錯太多，先沒有金幣，' + back,
      rushed: () => '有 ' + x.x + ' 題答太快又常常錯，先不算。' + (x.n ? '會的題目快快答，再連對 ' + x.n + ' 題，就全部算回來。' : '看完題目再選，不要用猜的。'),
      quick: () => '這題如果太快又答錯，會少 ' + x.lose + ' 個金幣。看完再選。',
      drop: () => '再錯 ' + x.n + ' 題，會少 ' + x.lose + ' 個金幣。這題慢慢想。',
      up: () => '再連對 ' + x.n + ' 題，答對率到 ' + x.to + '%，多 ' + x.gain + ' 個金幣！',
      safe: () => '再錯 ' + x.n + ' 題，金幣也不會少，放心做。',
    }[x.kind]();
  }

  const PlanCore = { rate, rateText, taskText, slip, slipText, lvStep, lvOf, LEARN_MIN, LEARN_MAX, learnStart, learnTick, learnTry, learnPick, FIX_N, fixList, dayAt, clockOff, wrongOrder, reviewOrder, nextStage, RUN_N, BACK_N, runParts, routeNew, packRoute, unpackRoute, skipDone, routeStops, WARM_N, STEP_N, warmUp, REAL_N, realOnes, RECENT, lessonCount, lessonOrder, routeSubs, restLessons, homeLine, phase, dayPlan, clash, autoWeek, isDone, toggleDone, WHYS, whysFor, whyStats, SPRINT_SEC, sprintPool, vocabQs, isBest, PAPER_MIN, paperNext, packRun, unpackRun };
  if (typeof module !== 'undefined' && module.exports) module.exports = PlanCore;
  else root.PlanCore = PlanCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
