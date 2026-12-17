/* 會考搶分教練：刪去法
 * 作答時學生可以把覺得不對的選項「刪去」。答錯時，說明刪掉的選項為什麼錯；
 * 如果把正確答案刪掉了，特別提醒並說明它為什麼對。
 * 題目的 w 是「每個選項一句說明」，順序和 o 一樣（正確答案那句說明為什麼對）。
 * 瀏覽器：<script src="elim.js"> 之後用 window.ElimCore；Node 測試：require('./elim.js')。
 */
(function (root) {
  const NO_NOTE = '這題沒有逐項說明，請看上面的解析。';

  // 逐項說明要剛好 n 句、每句都有字，才使用；否則整組不用，避免說明對錯位置。
  function normW(w, n) {
    if (!Array.isArray(w) || w.length !== n) return null;
    const r = w.map(x => (typeof x === 'string' ? x.trim() : ''));
    return r.every(Boolean) ? r : null;
  }

  // 答錯才說明；沒刪任何選項就不顯示。pick 是學生選的選項索引（沒作答是 null）。
  function elimNotes(q, cut, pick) {
    if (pick === q.a) return null;
    const list = [...new Set(cut || [])].filter(i => Number.isInteger(i) && i >= 0 && i < q.o.length);
    if (!list.length) return null;
    const w = normW(q.w, q.o.length);
    const note = i => (w && w[i]) || (i === q.a ? q.e || '' : '') || NO_NOTE;
    return {
      right: list.includes(q.a) ? { i: q.a, o: q.o[q.a], text: note(q.a) } : null,
      wrong: list.filter(i => i !== q.a).map(i => ({ i, o: q.o[i], text: note(i) })),
    };
  }

  // 答錯時的逐項教學：自己選的為什麼錯、正確答案為什麼對、其他選項錯在哪。
  // cut 是學生刪掉的選項，用來標註。答對或沒有逐項說明時回傳 null。
  function answerNotes(q, pick, cut) {
    if (pick === q.a) return null;
    const w = normW(q.w, q.o.length);
    if (!w) return null;
    const cs = new Set(cut || []);
    const one = i => ({ i, text: w[i].replace(/^對：/, ''), cut: cs.has(i) });
    const mine = pick != null && pick >= 0 && pick < q.o.length ? one(pick) : null;
    const others = q.o.map((_, i) => i).filter(i => i !== q.a && i !== pick).map(one);
    return { mine, right: one(q.a), others };
  }

  const ElimCore = { elimNotes, normW, answerNotes, NO_NOTE };
  if (typeof module !== 'undefined' && module.exports) module.exports = ElimCore;
  else root.ElimCore = ElimCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
