/* 會考搶分教練：會考等級換算（法定／官方常數集中在這裡）
 * 資料來源：國中教育會考全國試務會「115 年國中教育會考各科等級加標示與答對題數對照表」（cap.rcpet.edu.tw）。
 * 會考怎麼分等級：
 *   1. 每年由大學教授、國中教師、測驗專家依當年試題，訂出「精熟 A／基礎 B／待加強 C」的切點，所以門檻每年略有不同。
 *   2. 精熟、基礎裡面，前 25% 標 ++、接下來 25% 標 +（同分同標示）。
 * 換算方式：把練習的答對比例「放大到正式考卷」再查表。
 *   - 國文 42 題、社會 54 題、自然 50 題：看答對題數。
 *   - 英語閱讀：用官方「免試聽力」（只考閱讀 43 題）的表。
 *   - 英語聽力：會考聽力本身只分基礎／待加強；這裡用英語整體加權分數表，假設閱讀答對比例一樣。
 *     （官方加權：閱讀答對/43×80＋聽力答對/21×20）
 *   - 數學：用加權分數表，假設非選題得分比例和選擇題一樣。（官方加權：選擇答對/25×85＋非選得分/6×15）
 * 每年更新：把 LEVEL_YEAR 和 TABLE 換成新一年的官方數字即可。
 * 瀏覽器：<script src="levels.js"> 之後用 window.LevelCore；Node 測試：require('./levels.js')。
 */
(function (root) {
  const LEVEL_YEAR = 115;
  // min：C、B、B+、B++、A、A+、A++ 各等級的最低門檻。total 有值＝答對題數；沒有＝加權分數（0～100）。
  const TABLE = {
    chi: { total: 42, min: [0, 17, 28, 32, 36, 39, 40] },
    soc: { total: 54, min: [0, 20, 34, 41, 48, 51, 52] },
    sci: { total: 50, min: [0, 19, 29, 36, 43, 46, 47] },
    eng: { total: 43, min: [0, 14, 26, 33, 38, 41, 42] },
    lis: { min: [0, 38.43, 69.28, 82.30, 90.70, 96.28, 98.14] },
    math: { min: [0, 39.00, 59.40, 68.70, 77.10, 85.70, 91.60] },
  };
  const EPS = 1e-9; // 避免 40/42×42 算成 39.999… 這種小數誤差

  // p：答對比例 0～1。回傳 0（C）～6（A++）；沒有資料或科目不認得回傳 null。
  function capLevel(sid, p) {
    const t = TABLE[sid];
    if (!t || typeof p !== 'number' || !isFinite(p)) return null;
    const x = Math.min(1, Math.max(0, p)) * (t.total || 100);
    let lv = 0;
    for (let i = 0; i < t.min.length; i++) if (x + EPS >= t.min[i]) lv = i;
    return lv;
  }

  /* ---- 從平常做題估程度（學習報告、總覽用） ----
   * 不能直接拿答對率查表：微課程和診斷常出基礎題，基礎題全對不等於會考 A++。
   * 做法：和全國考生比。先看每題難度的全國平均答對率，推出「比全國平均好多少或差多少」，
   * 再換算成「如果寫一份正式考卷，大約會對幾成」，最後用上面的官方級距查等級。
   */
  // 歷屆題各難度（1 基礎、2 進階、3 挑戰）的全國平均答對率，由 data/past.json 算出，tests/report.test.js 會核對
  const NATION = { 1: 0.787, 2: 0.578, 3: 0.378 };
  // 113～115 年正式考卷裡，三種難度各占多少（同樣由 data/past.json 算出）
  const PAPER_MIX = { 1: 0.4, 2: 0.5, 3: 0.1 };
  const MIN_N = 8;      // 至少做幾題才估（剛好是一次程度診斷的題數）
  const RECENT_N = 40;  // 只看最近幾題，才跟得上現在的程度
  const CONCEPT_N = 10; // 單一個觀念會不會，看最近幾題
  const SPREAD = 2.2;   // 學生程度的分散程度；題數少時，讓估計保守一點、靠近全國平均

  const logit = p => Math.log(p / (1 - p));
  const chance = (x, d) => 1 / (1 + Math.exp(-(x + logit(NATION[d] || NATION[1]))));

  // list：[[難度, 1 或 0], …]。回傳寫一份正式考卷的預估答對比例 0～1
  function paperRate(list) {
    let lo = -8, hi = 8;
    for (let i = 0; i < 50; i++) { // 二分法找出最符合作答結果的程度
      const x = (lo + hi) / 2;
      const g = list.reduce((a, [d, ok]) => a + (ok ? 1 : 0) - chance(x, d), 0) - x / SPREAD;
      if (g > 0) lo = x; else hi = x;
    }
    return [1, 2, 3].reduce((a, d) => a + PAPER_MIX[d] * chance(lo, d), 0);
  }

  // 記下一題的結果，每科只留最近 RECENT_N 題（觀念留 CONCEPT_N 題）。回傳這一筆，之後按「我是猜的」要改它
  function addRecent(recent, key, d, ok, max = RECENT_N) {
    const list = recent[key] || (recent[key] = []), one = [NATION[d] ? d : 1, ok ? 1 : 0];
    list.push(one);
    if (list.length > max) list.splice(0, list.length - max);
    return one;
  }

  // 這個觀念「現在」會不會：看最近 CONCEPT_N 題的對錯 {r,w}。一直累加的話，剛開始錯的題目會永遠拖累，練會了還是被說不會。
  // total 是累計對錯；逐題紀錄還不滿時（這個功能上線前做的題），用以前的答對率補滿
  function conceptNow(recent, total) {
    const list = recent || [], t = total || { r: 0, w: 0 }, n = list.length, r = list.reduce((a, x) => a + x[1], 0);
    const old = Math.max(0, t.r + t.w - n), use = Math.min(old, Math.max(0, CONCEPT_N - n));
    const right = use ? use * Math.min(1, Math.max(0, t.r - r) / old) : 0;
    return { r: r + right, w: n - r + use - right };
  }

  // recent：這一科最近的作答；total：累計對錯 {r,w}（這個功能上線前做的題，沒有記難度，只能用答對率粗估）
  function estimate(sid, recent, total) {
    const list = recent || [], n = list.length, r = list.reduce((a, x) => a + x[1], 0);
    if (n >= MIN_N) return { lv: capLevel(sid, paperRate(list)), n, r };
    const all = total ? total.r + total.w : 0;
    if (all >= MIN_N) return { lv: capLevel(sid, (total.r + 1) / (all + 2)), n: all, r: total.r, old: true };
    return { lv: null, n: Math.max(n, all), r: all > n ? total.r : r };
  }

  // 要不要列進「最需要加強」：做過 2 題以上、真的答錯過、而且還不穩
  function isWeak(m) {
    return !!m && m.r + m.w >= 2 && m.w > 0 && (m.r + 1) / (m.r + m.w + 2) < 0.8;
  }

  const LevelCore = { capLevel, LEVEL_YEAR, TABLE, NATION, PAPER_MIX, MIN_N, RECENT_N, CONCEPT_N, paperRate, addRecent, conceptNow, estimate, isWeak };
  if (typeof module !== 'undefined' && module.exports) module.exports = LevelCore;
  else root.LevelCore = LevelCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
