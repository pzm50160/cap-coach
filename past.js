// 歷屆會考試題：把 data/past.json 的一題轉成網站作答用的題目。
// 每題用原卷裁切圖顯示（圖表、算式和考卷一樣），圖上印著 (A)(B)(C)(D)，
// 所以這類題目 fixed=true，選項順序不能打亂。
(function () {
  const NO_TEXT = '（見上圖）';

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
    };
    // 逐項說明：句數要和選項數相同才帶出，答錯時才能一個一個選項講
    if (Array.isArray(b.w) && b.w.length === n) q.w = b.w.map(String);
    // 心測中心試題分析：評量目標、全體與待加強組考生選各選項的百分比（數量和選項數對得上才帶出）
    q.goal = b.goal ? String(b.goal) : '';
    const okArr = v => Array.isArray(v) && v.length === n && v.every(x => typeof x === 'number' && isFinite(x));
    if (b.stat && okArr(b.stat.all) && okArr(b.stat.low)) q.stat = { all: b.stat.all.slice(), low: b.stat.low.slice() };
    return q;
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

  const api = { fromPast, statNote, optionOrder, optName, listTitle, cidOf, NO_TEXT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.PastCore = api;
})();
