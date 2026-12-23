// 歷屆會考試題：把 data/past.json 的一題轉成網站作答用的題目。
// 每題用原卷裁切圖顯示（圖表、算式和考卷一樣），圖上印著 (A)(B)(C)(D)，
// 所以這類題目 fixed=true，選項順序不能打亂。
(function () {
  const NO_TEXT = '（見上圖）';

  // 題組代號：同一份考卷（年份＋是否參考題本＋科目，取自 id）的同一組題號範圍；不是題組回傳空字串
  function groupKey(b) {
    return b && b.grp ? String(b.id).replace(/-\d+$/, '') + '|' + b.grp : '';
  }

  function fromPast(b) {
    const n = Array.isArray(b.o) ? b.o.length : 0;
    const q = {
      p: String(b.p || ''),                 // 題組文章文字：給 AI 講解用，畫面上顯示 pimg
      q: String(b.q || ''),
      o: Array.from({ length: n }, (_, i) => b.oText === false ? NO_TEXT : String(b.o[i] || NO_TEXT)),
      a: +b.a,
      e: String(b.e || ''),                 // 一句話解析（data/past_expl.json，沒寫的題目是空白）
      d: [1, 2, 3].includes(+b.d) ? +b.d : 2,
      src: '出處：' + String(b.src || ''),
      id: 'past-' + b.id,
      cid: b.c ? String(b.c) : '',          // 對應的微課程觀念（沒有對應就空白）
      pics: Array.isArray(b.img) ? b.img.map(String) : [],
      pimg: Array.isArray(b.pimg) ? b.pimg.map(String) : [],
      audio: b.audio ? String(b.audio) : '',
      fixed: true,
      grp: groupKey(b),                     // 題組代號（同一份考卷同一組相同）；不是題組是空字串
      no: +b.no || 0,
      u: b.u ? String(b.u) : '',            // 單元（例如「歷史（臺灣）」）
    };
    // 逐項說明：句數要和選項數相同才帶出，答錯時才能一個一個選項講
    if (Array.isArray(b.w) && b.w.length === n) q.w = b.w.map(String);
    // 心測中心試題分析：評量目標、全體與待加強組考生選各選項的百分比（數量和選項數對得上才帶出）
    q.goal = b.goal ? String(b.goal) : '';
    const okArr = v => Array.isArray(v) && v.length === n && v.every(x => typeof x === 'number' && isFinite(x));
    if (b.stat && okArr(b.stat.all) && okArr(b.stat.low)) q.stat = { all: b.stat.all.slice(), low: b.stat.low.slice() };
    // 心測中心各題鑑別度；拉分題＝同一科鑑別度前四分之一（tools/apply_tags.py 算好），沒有鑑別度就不算
    if (typeof b.disc === 'number' && isFinite(b.disc)) q.disc = b.disc;
    q.pull = q.disc !== undefined && b.pull === true;
    if (typeof b.rate === 'number' && isFinite(b.rate)) q.rate = b.rate; // 全國答對率（0～1）
    return q;
  }

  // 題組整組一起練：回傳同組全部小題（照題號）；不是題組就只有它自己
  function groupOf(pastRaw, q) {
    if (!q.grp) return [q];
    const m = pastRaw.filter(b => groupKey(b) === q.grp).sort((x, y) => x.no - y.no).map(fromPast);
    return m.length ? m : [q];
  }

  // 模擬考一頁放一整組：第 i 題所在的題組範圍 [起, 迄]（items 每個有 q；連在一起的同組題）
  function groupSpan(items, i) {
    const g = items[i].q.grp;
    let s = i, e = i;
    if (!g) return [i, i];
    while (s > 0 && items[s - 1].q.grp === g) s--;
    while (e < items.length - 1 && items[e + 1].q.grp === g) e++;
    return [s, e];
  }

  // 看過幾次：seen＝{題號: 次數}。出題時先出看過次數最少的，全部看過一輪才會重複
  const timesSeen = (seen, q) => (seen && seen[q.id]) || 0;
  function markSeen(seen, qs) { for (const q of qs) seen[q.id] = timesSeen(seen, q) + 1; }
  function freshest(list, seen, qOf) {
    const n = x => timesSeen(seen, qOf ? qOf(x) : x), min = Math.min(...list.map(n));
    return list.filter(x => n(x) === min);
  }

  // 是不是同一題：有代號就比代號。題目文字不能當依據，每年聽力都有「第1 題」；舊紀錄沒有代號才比文字
  const sameQ = (a, b) => (a.id && b.id ? a.id === b.id : a.q === b.q);

  // 作答後更新錯題本 list（不管在哪裡作答都用同一套規則）：
  // 答錯：放進去，或把進度歸零，明天複習。到期答對：3 天、7 天後再出現，連續第三次答對就移出並回傳那一筆（畢業）。
  // 還沒到期就答對：不算進度，要隔一段時間還會才算真的會。
  const WRONG_GAPS = [1, 3, 7];
  function settleWrong(list, { sid, cid, q }, ok, today, addDays) {
    const i = list.findIndex(w => sameQ(w.q, q)), w = list[i];
    if (!w) {
      if (!ok) list.push({ id: Date.now() + '' + Math.random(), sid, cid, q, box: 0, due: addDays(today, WRONG_GAPS[0]), d: today });
      return null;
    }
    if (!ok) { w.box = 0; w.due = addDays(today, WRONG_GAPS[0]); return null; }
    if (w.due > today) return null;
    w.box++;
    if (w.box >= WRONG_GAPS.length) { list.splice(i, 1); return w; }
    w.due = addDays(today, WRONG_GAPS[w.box]);
    return null;
  }

  // 「我是猜的」：剛剛答對但其實是猜的，當成答錯處理。如果剛剛因此畢業，先取消畢業。
  // done 是已畢業清單（有 doneDate）。回傳是不是取消了畢業
  function guessWrong(list, done, item, today, addDays) {
    const g = done.findIndex(w => w.doneDate === today && sameQ(w.q, item.q));
    if (g >= 0) done.splice(g, 1);
    settleWrong(list, item, false, today, addDays);
    return g >= 0;
  }

  // 把題目分成一份一份：單題自己一份，題組整組一份（不能拆開）
  function toUnits(all) {
    const units = [], byG = {};
    for (const x of all) {
      const g = x.q.grp;
      if (!g) { units.push([x]); continue; }
      if (!byG[g]) units.push(byG[g] = []);
      byG[g].push(x);
    }
    units.forEach(u => u.sort((a, b) => (a.q.no || 0) - (b.q.no || 0)));
    return units;
  }

  // 要讀多少字：題組的文章只算一次，再加各小題的題目與選項
  function unitLength(u) {
    const t = q => String(q.q || '').length + (q.o || []).join('').length;
    return String(u[0].q.p || '').length + u.reduce((n, x) => n + t(x.q), 0);
  }

  // 字少（short）＝比較短的那一半，字多（long）＝比較長的那一半；分界用這一科自己的題目算，不寫死字數
  function lengthOk(units, len) {
    if (len !== 'short' && len !== 'long') return () => true;
    const ns = units.map(unitLength).sort((a, b) => a - b);
    return len === 'short' ? u => unitLength(u) <= ns[Math.floor((ns.length - 1) / 2)] : u => unitLength(u) >= ns[Math.floor(ns.length / 2)];
  }
  function byLength(all, len) { const us = toUnits(all); return us.filter(lengthOk(us, len)).flat(); }

  // 難度比例（基礎、進階、挑戰）；沒選就是接近會考的 4：4：2
  const MIX = { '': [0.4, 0.4, 0.2], easy: [1, 0, 0], hard: [0, 0.5, 0.5] };

  // 模擬考抽題：基礎、進階各約 4 成，其餘挑戰；不夠的從剩下的補。題組整組算一個單位（難度看第一小題），
  // 放得下才放、整組連在一起照題號，總數不超過 n。shuffle 是打亂函式（回傳新陣列）。沒看過的先出（題組看最常看到的那一小題）
  // opts.again：錯題本今天該複習的題目代號，固定留 AGAIN_SHARE 的題數重考（至少 1 題），其他一律先出沒看過的。
  // opts.diff：''／'easy'／'hard'；opts.len：''／'short'／'long'。
  // 不夠時放寬的順序：沒看過的先放寬長短、再換成差一級的難度；都沒有了才出看過最少次的；差兩級的難度最後才用。
  const AGAIN_SHARE = 0.2;
  function mockPick(all, n, shuffle, seen, opts = {}) {
    const units = toUnits(all), mix = MIX[opts.diff] || MIX[''], ok = lengthOk(units, opts.len);
    const dOf = u => u[0].q.d || 1;
    const want = { 1: Math.round(n * mix[0]), 2: Math.round(n * mix[1]) };
    want[3] = n - want[1] - want[2];
    const used = u => Math.max(...u.map(x => timesSeen(seen, x.q)));
    const far = u => Math.min(...[1, 2, 3].filter(d => mix[d - 1] > 0).map(d => Math.abs(d - dOf(u))));
    const out = [];
    let total = 0;
    const take = (pool, cap) => {
      let c = 0;
      for (const u of shuffle(pool)) {
        if (!out.includes(u) && c + u.length <= cap && total + u.length <= n) { out.push(u); c += u.length; total += u.length; }
      }
    };
    const again = new Set(opts.again || []);
    if (again.size) take(units.filter(u => far(u) < 2 && u.some(x => again.has(x.q.id))), Math.max(1, Math.round(n * AGAIN_SHARE)));
    const have = d => out.filter(u => dOf(u) === d).reduce((a, u) => a + u.length, 0);
    for (const lv of [...new Set(units.map(used))].sort((a, b) => a - b)) {
      if (total >= n) break;
      const us = units.filter(u => used(u) === lv);
      for (const d of [1, 2, 3]) take(us.filter(u => ok(u) && dOf(u) === d), want[d] - have(d));
      for (const k of [0, 1]) for (const inLen of [true, false]) take(us.filter(u => far(u) === k && ok(u) === inLen), n - total);
    }
    take(units, n - total);
    return shuffle(out).flat();
  }

  // 最划算的題目：這次沒答對，但全國過半數考生都答對的，從最多人會的開始補，最快拿到分數
  function easyWins(items, max) {
    return items.filter(x => x.pick !== x.q.a && x.q.rate > 0.5).sort((a, b) => b.q.rate - a.q.rate).slice(0, max);
  }

  // 弱點衝刺的題目：答錯過、正確率最低的 max 個觀念或單元（keyOf 決定一題算哪一個）。完全沒做過或全對的不算弱點
  function weakPool(all, mastery, max, keyOf) {
    const score = c => mastery[c].r / (mastery[c].r + mastery[c].w);
    const cids = [...new Set(all.map(keyOf))].filter(c => mastery[c] && mastery[c].w > 0).sort((a, b) => score(a) - score(b)).slice(0, max);
    return all.filter(x => cids.includes(keyOf(x)));
  }

  // 程度診斷用的歷屆題：一個觀念一題，所以只收有標觀念、不是題組的題目
  function diagSource(pastRaw, sid) {
    return pastRaw.filter(b => b.sid === sid && b.c && !b.grp).map(fromPast);
  }

  // 作答後的試題分析：全國答對率、待加強組最常誤選的選項（陷阱），以及學生是不是剛好選了它。
  // pick 是學生選的選項索引。沒有選項分析就回傳 null。
  function statNote(q, pick) {
    const s = q && q.stat;
    if (!s || !Array.isArray(s.all) || !Array.isArray(s.low) || !Array.isArray(q.o)) return null;
    let trap = null;
    s.low.forEach((v, i) => { if (i !== q.a && (!trap || v > trap.low)) trap = { i, low: v }; });
    return { rate: s.all[q.a], trap, mine: !!trap && pick !== q.a && pick === trap.i };
  }

  // 隨機練一題：先挑難度和學生程度相近的題目（最多差一級），看過的寧可換成差一級的新題，
  // again 是錯題本今天該複習的題目代號，約五分之一的機會從裡面挑。
  // 再讓拉分題被抽到的機會是其他題的 PULL_WEIGHT 倍。items 每個要有 q.d、q.pull；rnd 是 0～1 的亂數函式。
  const PULL_WEIGHT = 3;
  function pickPractice(items, want, rnd, seen, again = []) {
    const back = items.filter(x => again.includes(x.q.id));
    if (back.length && rnd() < AGAIN_SHARE) return back[Math.floor(rnd() * back.length)];
    const gap = x => Math.abs(x.q.d - want) + SEEN_GAP * timesSeen(seen, x.q), near = items.filter(x => Math.abs(x.q.d - want) <= 1);
    const cand = near.length ? near : items, best = Math.min(...cand.map(gap)), pool = cand.filter(x => gap(x) === best); // 最多差一級，不會跳到挑戰題
    const w = pool.map(x => (x.q.pull ? PULL_WEIGHT : 1));
    let r = rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r < 0) return pool[i]; }
    return pool[pool.length - 1];
  }

  // 錯題本今天要複習的題目：拉分題排前面，其他照原本順序
  function pullFirst(list, isPull) {
    return [...list.filter(x => isPull(x)), ...list.filter(x => !isPull(x))];
  }

  // 微課程「馬上練習」的題池：內建題＋標了這個觀念（c）的歷屆原題
  function conceptPool(builtin, pastRaw, cid) {
    return [...builtin, ...pastRaw.filter(b => b.c === cid).map(fromPast)];
  }

  // 下一題：挑和目標難度最接近的（沒標難度當基礎題），一樣接近的隨機挑一題；沒有題目回傳 null。
  // 每看過一次算「差 1.5 級」：看過的題目寧可換成差一級的新題，但不會一下跳兩級
  const SEEN_GAP = 1.5;
  function conceptNext(left, want, rnd, seen) {
    if (!left.length) return null;
    const gap = q => Math.abs((q.d || 1) - want) + SEEN_GAP * timesSeen(seen, q), best = Math.min(...left.map(gap));
    const cand = left.filter(q => gap(q) === best);
    return cand[Math.min(cand.length - 1, Math.floor(rnd() * cand.length))];
  }

  // 逐題檢查頁的順序：掃描判定嚴重的 → 可能有問題的 → 其他；同一群裡新年份、正式會考、科目（opt.subjects 的順序）、題號
  // opt.sid：只看這一科；opt.todo：只看 marks 裡還沒有紀錄的。回傳題號（id）清單
  function reviewOrder(raw, scan, marks, opt) {
    const subjects = opt.subjects || [];
    const level = id => { const rs = scan[id] || []; return rs.some(r => r.lv === 'high') ? 0 : rs.length ? 1 : 2; };
    const key = b => [level(b.id), -b.year, b.ref ? 1 : 0, subjects.indexOf(b.sid), b.no];
    const cmp = (x, y) => { for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
    return raw.filter(b => (!opt.sid || b.sid === opt.sid) && (!opt.todo || !marks[b.id]))
      .map(b => ({ id: b.id, k: key(b) })).sort((x, y) => cmp(x.k, y.k)).map(x => x.id);
  }

  // 作答結果要記到哪個觀念：有標觀念的記到該觀念的熟練度；沒標的歸到該科的「歷屆試題」
  function cidOf(b) {
    return b.c ? String(b.c) : 'past-' + b.sid;
  }

  // 選項的出現順序：有原卷圖的題目照 (A)(B)(C)(D)；其他題目用傳進來的打亂函式
  function optionOrder(q, shuffle) {
    const idx = q.o.map((_, i) => i);
    return q.fixed ? idx : shuffle(idx);
  }

  // 講解時怎麼稱呼某個選項：原卷題順序固定，用 (A)(B)；一般題會打亂，字母沒意義，用選項文字
  function optName(q, i) {
    if (!q.fixed) return q.o[i];
    const L = '(' + 'ABCD'[i] + ')';
    return q.o[i] && q.o[i] !== NO_TEXT ? L + ' ' + q.o[i] : L;
  }

  // 錯題本列表的標題：原卷題的題目文字常是整段原卷文字，用出處比較好認
  function listTitle(q) {
    return (q.pics || []).length && q.src ? String(q.src).replace(/^出處：/, '') : String(q.q);
  }

  // 歷屆整份考卷：key 是年度，參考試題本另外算一份（'111ref'）。papers 列出這一科有哪些、各幾題，新的在前面
  const paperKey = b => b.year + (b.ref ? 'ref' : '');
  function papers(past, sid) {
    const by = {};
    for (const b of past) if (b.sid === sid) (by[paperKey(b)] = by[paperKey(b)] || { key: paperKey(b), year: b.year, ref: !!b.ref, n: 0 }).n++;
    return Object.values(by).sort((a, b) => b.year - a.year || a.ref - b.ref);
  }
  const paperOf = (past, sid, key) => past.filter(b => b.sid === sid && paperKey(b) === key).sort((a, b) => a.no - b.no);

  const api = { papers, paperOf, fromPast, markSeen, freshest, groupOf, groupSpan, mockPick, sameQ, settleWrong, guessWrong, byLength, easyWins, weakPool, diagSource, statNote, pickPractice, pullFirst, conceptPool, conceptNext, reviewOrder, optionOrder, optName, listTitle, cidOf, NO_TEXT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.PastCore = api;
})();
