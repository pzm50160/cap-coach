/* 會考搶分教練：學習紀錄跨裝置（存在老師的試算表，換裝置登入就接著用）
 * 兩台裝置都有新進度時，拿「上次兩邊一樣的樣子」（base）比對，把兩邊各自多做的加在一起；不是誰晚存就蓋掉誰。
 * 網頁用全域 SyncCore；測試用 require('./sync.js')。 */
(function (root) {
  const Game = typeof require === 'function' ? require('./game.js') : root.GameCore;
  // 只留在這台裝置：作文和素材是私人的內容，不傳給老師；金幣由試算表自己算；其他是這台裝置自己的狀態
  const LOCAL = ['essays', 'drafts', 'materials', 'coin', 'aiUse', 'backupAt', 'savedAt', 'diagNow', 'learnAt', 'talk'];
  const MOCKS_MAX = 30, DONE_MAX = 200;   // 和 index.html 存檔時留的筆數一樣

  const canon = v => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v);
  const text = v => JSON.stringify(canon(v));       // 欄位順序不同也算一樣
  const eq = (a, b) => a === b || text(a) === text(b);
  const copy = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
  const kind = v => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
  const uniq = xs => [...new Set(xs)];

  /* 每條規則：(b 共同起點, m 這台, t 另一台, c) → 合併後。c.base 是有沒有共同起點 */
  const changed = clash => (b, m, t, c) => (eq(m, t) || eq(t, b) ? m : eq(m, b) ? t : clash(m, t));   // 只有一邊改過就用那一邊
  const pick = changed(m => m);                      // 兩邊都改過設定：以正在用的這台為準
  const max = (b, m, t) => Math.max(m || 0, t || 0);
  // 各自多做的加起來；不知道共同起點時取大的，才不會把同一份進度加兩次
  const sum = (b, m, t, c) => (c.base ? Math.max(0, (m || 0) + (t || 0) - (b || 0)) : max(b, m, t));
  const union = (b, m, t) => uniq([...(m || []), ...(t || [])]);
  const early = (b, m, t) => (!m ? t : !t ? m : m < t ? m : t);
  // 物件的每個欄位都用同一條規則；某一邊刪掉、另一邊沒動過，就是刪掉
  const each = rule => (b, m, t, c) => {
    const out = {}; b = b || {}; m = m || {}; t = t || {};
    for (const k of uniq([...Object.keys(m), ...Object.keys(t)])) {
      if (k in b && (!(k in m) && eq(t[k], b[k]) || !(k in t) && eq(m[k], b[k]))) continue;
      const v = !(k in m) && !(k in b) ? t[k] : !(k in t) && !(k in b) ? m[k] : rule(b[k], m[k], t[k], c);
      if (v !== undefined) out[k] = v;
    }
    return out;
  };
  const fields = rules => (b, m, t, c) => {
    const out = {};
    for (const k of uniq([...Object.keys(m || {}), ...Object.keys(t || {})])) { const v = (rules[k] || pick)((b || {})[k], (m || {})[k], (t || {})[k], c); if (v !== undefined) out[k] = v; }
    return out;
  };
  // 有「哪一天」的紀錄：不同天用比較新的那天，同一天才合併
  const daily = rules => (b, m, t, c) => (!m || !t ? m || t : m.d !== t.d ? (m.d > t.d ? m : t) : fields(rules)(b && b.d === m.d ? b : {}, m, t, c));
  const list = (key, clash, order, most) => (b, m, t, c) => {
    const by = xs => Object.fromEntries((xs || []).map(x => ['k' + key(x), x])), r = Object.values(each(changed(clash))(by(b), by(m), by(t), c));
    if (order) r.sort(order);
    return most ? r.slice(0, most) : r;
  };
  const weaker = (m, t) => (m.box !== t.box ? (m.box < t.box ? m : t) : m.due <= t.due ? m : t);     // 兩台都複習過：留比較不熟的，多練一次不吃虧
  const newest = f => (x, y) => (f(x) < f(y) ? 1 : f(x) > f(y) ? -1 : 0);
  const less = k => !!(Game.MINI[k] && Game.MINI[k].less);

  const counts = each(sum);
  const RULES = {
    mocks: list(text, m => m, newest(x => x.d), MOCKS_MAX),
    targets: each(pick), mastery: each(counts), seen: counts, done: counts, days: each(each(counts)),
    wrong: list(w => w.q.id || w.q.q, weaker),
    wrongDone: list(w => w.id + '/' + w.doneDate, m => m, newest(x => x.doneDate), DONE_MAX), graduated: sum,
    streak: max, last: (b, m, t) => (m > t ? m : t),
    cards: each(changed(weaker)), badges: each(early), recent: each(pick), diagLast: each(pick), okAt: each(pick), went: each((b, m, t) => (m > t ? m : t)), tbox: each((b, m, t) => (m > t ? m : t)), heard: each((b, m, t) => (m > t ? m : t)), check: each(pick),
    dailyGoal: pick, essayTarget: pick, examDate: pick, mockOpt: pick, plan: pick,
    planDone: daily({ ids: union }),
    best: each(changed((m, t) => (m.r !== t.r ? (m.r > t.r ? m : t) : m.w <= t.w ? m : t))),
    got: daily({ by: each(counts), keys: each(union) }),
    game: fields({
      xp: sum, dust: sum, box: counts, tix: (b, m, t, c) => Math.min(Game.TIX_MAX, sum(b, m, t, c)), lvGot: max,
      stars: each(max), own: union, pets: union, shiny: union, plv: each(max), wear: each(pick), day: daily({ r: sum, drop: union }),
      gear: each(max), dex: each(max), glow: each(max), dexGot: max, rareD: (b, m, t) => ((m || '') > (t || '') ? m : t),
      best: (b, m, t) => { const out = Object.assign({}, m, t); for (const k in out) if (m && t && k in m && k in t) out[k] = less(k) ? Math.min(m[k], t[k]) : Math.max(m[k], t[k]); return out; },
    }),
  };
  const FIELDS = Object.keys(RULES);

  // 網站題庫裡的題目（歷屆題、微課程題）只存題號，接回來時再補完整；整題都存的話，錯題 60 題就有 9 萬字，關掉網頁時送不出去
  const BANK = /^past-|^[a-z]+\d+-(\d+|h|p\d+(-h)?)$/, WITH_Q = ['wrong', 'wrongDone'];
  const onlyId = list => list.map(w => (w.q && BANK.test(w.q.id || '') ? Object.assign({}, w, { q: { id: w.q.id } }) : w));
  const pickState = st => Object.fromEntries(FIELDS.filter(k => st[k] !== undefined).map(k => [k, copy(WITH_Q.includes(k) ? onlyId(st[k]) : st[k])]));
  // 補回完整的題目：find(題號) 回傳題目。題庫已經拿掉的題目就略過
  function fill(s, find) {
    const out = Object.assign({}, s);
    for (const k of WITH_Q) out[k] = s[k].map(w => (BANK.test(w.q.id || '') ? Object.assign({}, w, { q: find(w.q.id) }) : w)).filter(w => w.q);
    return out;
  }

  // 連續天數：兩台合起來才是真的天數，所以照每天的做題紀錄往回數
  function streakOf(done, last) {
    let n = 0;
    for (let t = Date.parse(last); done[new Date(t).toISOString().slice(0, 10)] > 0; t -= 864e5) n++;
    return n;
  }

  // def：預設的空紀錄。不知道共同起點時，和預設一樣就當作還沒改過，新裝置才不會用預設值蓋掉原本的設定
  function merge(base, mine, theirs, def) {
    const c = { base: !!base }, from = base || def || {}, out = {};
    for (const k of FIELDS) { const v = RULES[k](from[k], mine[k], theirs[k], c); if (v !== undefined) out[k] = copy(v); }
    if (out.last) out.streak = Math.max(streakOf(out.done || {}, out.last), ...[mine, theirs].map(s => (s.last === out.last && s.streak) || 0));
    return out;
  }

  /* 送出前壓縮，再換成英數字（試算表一格放不下太長的字，也不能放可能被當成公式的字） */
  const through = async (bytes, s) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer());
  const canPack = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
  async function pack(s, by) {
    const z = await through(new TextEncoder().encode(JSON.stringify({ by: by || {}, s })), new CompressionStream('gzip'));
    let t = '';
    for (let i = 0; i < z.length; i += 8192) t += String.fromCharCode(...z.subarray(i, i + 8192));
    return btoa(t);
  }
  // 打開別台存的紀錄；讀不到回傳 null。每個欄位的型別要和 def 一樣，不對就用預設值
  async function unpack(z, def) {
    try {
      const x = JSON.parse(new TextDecoder().decode(await through(Uint8Array.from(atob(z), ch => ch.charCodeAt(0)), new DecompressionStream('gzip'))));
      const s = {};
      for (const k of FIELDS) s[k] = kind(x.s[k]) === kind(def[k]) ? x.s[k] : copy(def[k]);
      return { by: kind(x.by) === 'object' ? x.by : {}, s: pickState(s) };
    } catch (e) { return null; }
  }

  /* 共同起點：通常是上次存好的樣子（rec.base）。如果上次送出後沒收到回覆（rec.sent 還在），
   * 看那份紀錄有沒有我的記號（by[這台裝置]），有就代表其實送到了，要從送出的那份算起，才不會重複加 */
  function baseOf(rec, theirs, dev) {
    if (rec.sent && theirs.by[dev] === rec.sent.n) return pickState(JSON.parse(rec.sent.t));
    return rec.base ? pickState(JSON.parse(rec.base)) : null;
  }

  const SyncCore = { FIELDS, LOCAL, pick: pickState, fill, text, merge, canPack, pack, unpack, baseOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = SyncCore;
  else root.SyncCore = SyncCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
