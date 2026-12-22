/* 會考搶分教練：學習卡複習規則
 * 規則和錯題本一致（index.html 錯題本：[1,3,7] 天、連續 3 次就畢業）：
 *   「會了」：第 1 次 3 天後、第 2 次 7 天後再複習，連續第 3 次就算熟練，不再排複習。
 *   「還不會」：歸零，明天再來。
 * 紀錄格式：state[卡片 id] = { box: 連續會了的次數, due: 'YYYY-MM-DD' 下次複習日, done: 已熟練 }
 * 瀏覽器：<script src="cards.js"> 之後用 window.CardCore；Node 測試：require('./cards.js')。
 */
(function (root) {
  'use strict';
  const INTERVALS = [1, 3, 7]; // 與錯題本相同
  const MASTER = 3;

  // 和 index.html 的 addDays 同樣的寫法（用本地日期，避免時區造成差一天）
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return ymd(new Date(y, m - 1, d + n)); };

  function rate(prev, knew, today) {
    if (!knew) return { box: 0, due: addDays(today, 1) };
    const box = (prev ? prev.box : 0) + 1;
    if (box >= MASTER) return { box, due: today, done: true };
    return { box, due: addDays(today, INTERVALS[box]) };
  }

  // shuffle（可不給）：打散新卡的順序，沒看過的卡才不會每次都是同樣那幾張；到期的複習卡照到期日排最前面
  function pickSession(deck, state, today, newLimit, shuffle) {
    const due = [], fresh = [];
    for (const c of deck.cards) {
      const s = state[c.id];
      if (!s) fresh.push(c.id);
      else if (!s.done && s.due <= today) due.push(c.id);
    }
    due.sort((a, b) => (state[a].due < state[b].due ? -1 : state[a].due > state[b].due ? 1 : 0));
    return due.concat((shuffle ? shuffle(fresh) : fresh).slice(0, Math.max(0, newLimit)));
  }

  function deckProgress(deck, state, today) {
    const p = { total: deck.cards.length, mastered: 0, learning: 0, unseen: 0, due: 0 };
    for (const c of deck.cards) {
      const s = state[c.id];
      if (!s) p.unseen++;
      else if (s.done) p.mastered++;
      else { p.learning++; if (s.due <= today) p.due++; }
    }
    return p;
  }

  function dueCount(decks, state, today) { return decks.reduce((n, d) => n + deckProgress(d, state, today).due, 0); }

  const CardCore = { rate, pickSession, deckProgress, dueCount, addDays, INTERVALS, MASTER };
  if (typeof module !== 'undefined' && module.exports) module.exports = CardCore;
  else root.CardCore = CardCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
