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

  const LevelCore = { capLevel, LEVEL_YEAR, TABLE };
  if (typeof module !== 'undefined' && module.exports) module.exports = LevelCore;
  else root.LevelCore = LevelCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
