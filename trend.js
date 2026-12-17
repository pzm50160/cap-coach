// 出題趨勢：用歷屆原題的單元標記（data/past.json 的 u），統計每個單元每年考幾題，
// 再依比例決定猜題卷每個單元出幾題。純計算，不用 AI。
(function () {
  // items：歷屆題（要有 year、sid、u）；units：該科單元清單（data/past_tags.json 的 units[sid]）
  // 參考試題本（ref）不是某一年真的考卷，不算進趨勢；九年一貫課綱的舊題（old）考法不同，也不算
  function unitStats(items, sid, units) {
    const mine = items.filter(q => q.sid === sid && q.u && !q.ref && !q.old);
    const years = [...new Set(mine.map(q => +q.year))].sort((a, b) => a - b);
    const list = units.map((u, order) => {
      const perYear = Object.fromEntries(years.map(y => [y, 0]));
      for (const q of mine) if (q.u === u) perYear[+q.year]++;
      const total = Object.values(perYear).reduce((a, b) => a + b, 0);
      return { u, total, avg: years.length ? Math.round(total / years.length * 10) / 10 : 0, perYear, order };
    });
    list.sort((a, b) => b.total - a.total || a.order - b.order);
    return { years, units: list.map(({ order, ...x }) => x) };
  }

  // 最大餘數法：n 題照各單元每份平均題數的比例分，加起來剛好 n；沒考過的單元 0 題
  function plan(stats, n) {
    const sum = stats.units.reduce((a, x) => a + x.avg, 0);
    const out = {}, rest = [];
    for (const [i, x] of stats.units.entries()) {
      const exact = sum ? n * x.avg / sum : 0;
      out[x.u] = Math.floor(exact);
      if (x.avg > 0) rest.push({ u: x.u, r: exact - out[x.u], i });
    }
    let left = n - Object.values(out).reduce((a, b) => a + b, 0);
    rest.sort((a, b) => b.r - a.r || a.i - b.i);
    for (const x of rest) { if (left <= 0) break; out[x.u]++; left--; }
    return out;
  }

  // 給學生看的依據：「111～115 年會考，這個單元每份平均考 1.6 題（依趨勢推測，不保證會考）」
  function basisText(stats, u) {
    const x = stats.units.find(v => v.u === u);
    const ys = stats.years;
    const range = ys.length ? ys[0] + '～' + ys[ys.length - 1] + ' 年' : '';
    return range + '會考，「' + u + '」每份平均考 ' + (x ? x.avg : 0) + ' 題（依趨勢推測，不保證會考）';
  }

  // 依各單元平均題數加權，隨機抽一個單元（給「AI 依趨勢出一題」用）；沒考過的單元不抽
  function pickUnit(stats, rnd) {
    const list = stats.units.filter(x => x.avg > 0);
    const sum = list.reduce((a, x) => a + x.avg, 0);
    if (!sum) return null;
    let r = (rnd || Math.random)() * sum;
    for (const x of list) { if (r < x.avg) return x.u; r -= x.avg; }
    return list[list.length - 1].u;
  }

  // 取出一份猜題卷（照卷子順序），題組後續題的「（同上一題……）」換成上一題的真正文章
  function paper(items, sid, set) {
    let last = '';
    return items.filter(q => q.sid === sid && q.set === set).map(q => {
      let p = q.p || '';
      if (/^（同上一題/.test(p)) p = last; else last = p;
      return Object.assign({}, q, { p });
    });
  }

  const api = { unitStats, plan, basisText, pickUnit, paper };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.TrendCore = api;
})();
