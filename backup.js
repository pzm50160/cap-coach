/* 會考搶分教練：學習紀錄的備份與還原
 * 紀錄只存在瀏覽器（localStorage），換裝置或清除瀏覽資料就會不見，所以可以存成一個檔案再還原。
 * AI 金鑰存在別的地方，備份檔只收「學習紀錄本來就有的欄位」，不會把金鑰帶出去。
 * 網頁用全域 BackupCore；測試用 require('../backup.js')。 */
(function (root) {
  const APP = 'cap-coach';
  const MIN_TOTAL = 50;   // 做滿幾題才開始提醒備份（剛開始用的人不吵）
  const EVERY_DAYS = 14;  // 距離上次備份幾天再提醒

  const kind = v => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
  // 只留 base 有的欄位，而且型別要對；壞掉或缺少的用預設值
  function clean(state, base) {
    const out = {};
    for (const k of Object.keys(base)) out[k] = kind(state[k]) === kind(base[k]) ? state[k] : base[k];
    return out;
  }

  function makeBackup(state, date, def) { return JSON.stringify({ app: APP, at: date, state: clean(state, def()) }); }

  // 讀備份檔；不是這個網站的備份檔就丟出錯誤，由呼叫的地方顯示，不會動到現有紀錄
  function readBackup(text, def) {
    let b = null;
    try { b = JSON.parse(text); } catch (e) { b = null; }
    if (kind(b) !== 'object' || b.app !== APP || kind(b.state) !== 'object') throw new Error('這不是這個網站的備份檔');
    const state = clean(b.state, def());
    return { state, info: Object.assign({ at: String(b.at || '') }, summary(state)) };
  }

  function summary(state) {
    const ns = Object.values(state.done || {}).filter(n => n > 0);
    return { days: ns.length, total: ns.reduce((a, n) => a + n, 0), wrong: (state.wrong || []).length };
  }

  // 要不要提醒備份：從沒備份過看總題數；備份過就看隔了幾天、之後有沒有再做題
  function needBackup(state, today) {
    const done = state.done || {}, at = state.backupAt || '';
    if (!at) return summary(state).total >= MIN_TOTAL;
    return (Date.parse(today) - Date.parse(at)) / 864e5 >= EVERY_DAYS && Object.keys(done).some(d => d > at && done[d] > 0);
  }

  const BackupCore = { makeBackup, readBackup, summary, needBackup };
  if (typeof module !== 'undefined' && module.exports) module.exports = BackupCore;
  else root.BackupCore = BackupCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
