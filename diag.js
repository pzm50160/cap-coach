// 程度診斷出題：每個觀念從題池隨機抽一題，避開上次診斷出過的那一題。
// 題池 = 內建基礎題（不含 id 結尾 -h 的進階題）＋標了這個觀念的歷屆基礎原題（d = 1，全國通過率七成以上）。
(function () {
  const N = 8;/* 一次考幾題：觀念變多也不變長，多做幾次會輪完 */

  /* 這次考哪些觀念：沒診斷過的先考，都診斷過就考練最少的；一樣的照課程順序 */
  function choose(cs, mastery, last, n) {
    const done = c => { const m = mastery[c.id]; return m ? m.r + m.w : 0; };
    return [...cs].sort((a, b) => !!last[a.id] - !!last[b.id] || (last[a.id] ? done(a) - done(b) : 0)).slice(0, n);
  }

  function pool(builtin, pastQs, cid) {
    const basic = builtin.filter(q => !String(q.id).endsWith('-h'));
    const past = pastQs.filter(q => q.cid === cid && +q.d === 1);
    return [...basic, ...past];
  }

  function pick(list, lastId, rnd) {
    if (!list.length) return null;
    const cand = list.length > 1 ? list.filter(q => q.id !== lastId) : list;
    return cand[Math.min(cand.length - 1, Math.floor((rnd || Math.random)() * cand.length))];
  }

  const api = { N, choose, pool, pick };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.DiagCore = api;
})();
