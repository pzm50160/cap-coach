/* 會考搶分教練：每日目標與成就徽章
 * 「題數」沿用 index.html 的 st.done（每天做題、複習、模擬考、作文都會加 1）。
 * 徽章拿到就存起來（st.badges），之後連續天數斷掉也不會被收回。
 * 瀏覽器：<script src="badges.js"> 之後用 window.BadgeCore；Node 測試：require('./badges.js')。
 */
(function (root) {
  'use strict';
  const DEFAULT_GOAL = 10; // 預設每天 10 題：對象是程度較弱的學生，先求每天做得到；學生可在首頁改成 5／10／20／30

  // 徽章門檻（學習設計用的常數，集中在這裡）
  const BADGES = [
    { id: 'first', name: '起步了', how: '做完第 1 題', test: s => s.total >= 1 },
    { id: 'q50', name: '50 題', how: '累計做 50 題', test: s => s.total >= 50 },
    { id: 'q100', name: '百題勇者', how: '累計做 100 題', test: s => s.total >= 100 },
    { id: 'q500', name: '五百題達人', how: '累計做 500 題', test: s => s.total >= 500 },
    { id: 's3', name: '連續 3 天', how: '連續 3 天都有練習', test: s => s.streak >= 3 },
    { id: 's7', name: '連續一週', how: '連續 7 天都有練習', test: s => s.streak >= 7 },
    { id: 's30', name: '連續一個月', how: '連續 30 天都有練習', test: s => s.streak >= 30 },
    { id: 'g1', name: '第一次達標', how: '第一次達成每日目標', test: s => s.goalDays >= 1 },
    { id: 'g7', name: '達標 7 天', how: '累計 7 天達成每日目標', test: s => s.goalDays >= 7 },
    { id: 'c20', name: '卡片收集家', how: '學習卡熟練 20 張', test: s => s.cardsMastered >= 20 },
    { id: 'c100', name: '卡片大師', how: '學習卡熟練 100 張', test: s => s.cardsMastered >= 100 },
    { id: 'w10', name: '錯題剋星', how: '錯題本有 10 題畢業', test: s => s.graduated >= 10 },
    { id: 'mock1', name: '上考場', how: '完成第 1 次模擬考', test: s => s.mocks >= 1 },
    { id: 'essay1', name: '動筆了', how: '寫完第 1 篇作文並批改', test: s => s.essays >= 1 },
    { id: 'diag6', name: '全科體檢', how: '六科都做過程度診斷', test: s => !!s.diagAll },
  ];

  function goalStatus(done, goal) {
    const g = goal > 0 ? goal : DEFAULT_GOAL, d = done > 0 ? done : 0;
    return { done: d, goal: g, pct: Math.min(100, Math.round(d / g * 100)), reached: d >= g };
  }

  // 每天的作答紀錄：days[日期][科目] = {n 做幾題, r 對幾題}
  function logDay(days, date, sid, ok) {
    const d = days[date] || (days[date] = {}), x = d[sid] || (d[sid] = { n: 0, r: 0 });
    x.n++; if (ok) x.r++;
  }

  // 查某段日期（含頭尾），新的在前面。done 是當天總題數；沒有記對錯的部分（作文、這個功能上線前做的）放在 extra，
  // 整天都沒有對錯紀錄時 r 是 null（不知道），不能當成 0
  function dayRows(days, done, from, to) {
    const dates = [...new Set([...Object.keys(days), ...Object.keys(done)])].filter(d => d >= from && d <= to).sort().reverse();
    return dates.map(date => {
      const by = days[date] || {}, xs = Object.values(by), n = xs.reduce((a, x) => a + x.n, 0);
      return { date, n, r: xs.length ? xs.reduce((a, x) => a + x.r, 0) : null, extra: Math.max(0, (done[date] || 0) - n), by };
    }).filter(x => x.n + x.extra > 0);
  }

  function collectStats(st, goal, diagAll) {
    const g = goal > 0 ? goal : DEFAULT_GOAL, days = Object.values(st.done || {});
    return {
      total: days.reduce((a, n) => a + (n || 0), 0),
      streak: st.streak || 0,
      goalDays: days.filter(n => n >= g).length,
      cardsMastered: Object.values(st.cards || {}).filter(c => c && c.done).length,
      graduated: st.graduated || 0,
      mocks: (st.mocks || []).length,
      essays: (st.essays || []).length,
      diagAll: !!diagAll,
    };
  }

  function newBadges(stats, earned) { return BADGES.filter(b => !(earned && earned[b.id]) && b.test(stats)).map(b => b.id); }

  const BadgeCore = { goalStatus, logDay, dayRows, collectStats, newBadges, BADGES, DEFAULT_GOAL };
  if (typeof module !== 'undefined' && module.exports) module.exports = BadgeCore;
  else root.BadgeCore = BadgeCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
