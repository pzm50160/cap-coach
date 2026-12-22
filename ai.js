/* 會考搶分教練：多家 AI 呼叫層
 * - 學生自己填各家金鑰、排順序；金鑰只存在這台電腦的瀏覽器（localStorage），不會送到 AI 服務以外的地方。
 * - 額度用完自動換下一家；每分鐘限制被擋時自動等幾秒再送。
 * - 每一次呼叫都記錄 token 用量與估計花費。
 * 瀏覽器：<script src="ai.js"> 之後用 window.AICore；Node 測試：require('./ai.js')。
 */
(function (root) {
  'use strict';

  /* ===== 各家設定 =====
   * 模型名稱、價格、免費上限都是 2026-12-16 查到的資料，各家常會調整。
   * 這裡只是預設值，學生可在設定頁改成自己帳號頁面上的數字。
   * tier：quick（簡單說明）、default（講解、出題）、complex（作文批改、驗算），對應原程式的 modelTier。
   */
  const PROVIDERS = {
    gemini: {
      name: 'Gemini', kind: 'openai', base: 'https://generativelanguage.googleapis.com/v1beta/openai',
      images: true, freePlan: true, resetTZ: 'America/Los_Angeles', keyUrl: 'https://aistudio.google.com/apikey',
      // 用「-latest」別名：Google 換新一代模型時不用改程式。免費方案 Flash-Lite 的每日次數比 Flash 多很多。
      models: { quick: 'gemini-flash-lite-latest', default: 'gemini-flash-lite-latest', complex: 'gemini-flash-latest' },
      extra: { reasoning_effort: 'low' },
    },
    groq: {
      name: 'Groq', kind: 'openai', base: 'https://api.groq.com/openai/v1',
      images: false, freePlan: true, resetTZ: 'UTC', keyUrl: 'https://console.groq.com/keys',
      models: { quick: 'openai/gpt-oss-120b', default: 'openai/gpt-oss-120b', complex: 'openai/gpt-oss-120b' },
      extra: { reasoning_effort: 'low' },
    },
    openrouter: {
      name: 'OpenRouter', kind: 'openai', base: 'https://openrouter.ai/api/v1',
      images: true, freePlan: true, resetTZ: 'UTC', keyUrl: 'https://openrouter.ai/keys',
      balanceUrl: 'https://openrouter.ai/api/v1/key',
      // openrouter/free：由 OpenRouter 自動挑一個目前可用的免費模型。
      models: { quick: 'openrouter/free', default: 'openrouter/free', complex: 'openrouter/free' },
    },
    deepseek: {
      name: 'DeepSeek', kind: 'openai', base: 'https://api.deepseek.com',
      images: false, freePlan: false, resetTZ: 'UTC', keyUrl: 'https://platform.deepseek.com/api_keys',
      balanceUrl: 'https://api.deepseek.com/user/balance',
      models: { quick: 'deepseek-chat', default: 'deepseek-chat', complex: 'deepseek-chat' },
    },
    openai: {
      name: 'ChatGPT（OpenAI）', kind: 'openai', base: 'https://api.openai.com/v1',
      images: true, freePlan: false, resetTZ: 'UTC', keyUrl: 'https://platform.openai.com/api-keys',
      models: { quick: 'gpt-5-nano', default: 'gpt-5-nano', complex: 'gpt-5-mini' },
      maxField: 'max_completion_tokens', extra: { reasoning_effort: 'low' },
    },
    claude: {
      name: 'Claude', kind: 'anthropic', base: 'https://api.anthropic.com/v1',
      images: true, freePlan: false, resetTZ: 'UTC', keyUrl: 'https://platform.claude.com/settings/keys',
      models: { quick: 'claude-haiku-5-5', default: 'claude-haiku-5-5', complex: 'claude-sonnet-5-5' },
      effort: { quick: 'low', default: 'low', complex: 'medium' },
    },
  };

  /* 價格：美元／每百萬 token（in 輸入、out 輸出）。查不到的不寫，花費會顯示「未知」，不當成 0。 */
  const PRICES = {
    'claude-haiku-5-5': { in: 0.10, out: 0.50 },
    'claude-sonnet-5-5': { in: 2, out: 10 },
    'gpt-5-nano': { in: 0.05, out: 0.40 },
    'gpt-5-mini': { in: 0.25, out: 2 },
  };

  /* 免費方案的預設上限（只用來估算「今天大約還能用幾次」，不影響自動換家）。0 或空白代表沒有這項限制或不知道。 */
  const FREE_LIMITS = {
    gemini: { rpm: 15, rpd: 500, tpm: 250000, tpd: 0 },
    groq: { rpm: 30, rpd: 1000, tpm: 8000, tpd: 200000 },
    openrouter: { rpm: 20, rpd: 50, tpm: 0, tpd: 0 },
  };

  const MAX_TOKENS = 4000;        // 含模型的思考 token；太小會讓 JSON 回答被截斷
  const MAX_WAIT_MS = 20000;      // 每分鐘限制最多等 20 秒，超過就先換下一家
  const MAX_RETRIES = 2;          // 同一家被速率限制擋，最多重送 2 次
  const LOW_FREE = 10;            // 免費剩餘低於幾次要提醒（AI 設定頁可以改，0 代表不提醒）
  const FOREVER = 8.64e15;        // 「直到學生修改金鑰」（JSON 存不了 Infinity）
  const LOG_MAX = 3000;           // 用量紀錄最多保留筆數，避免瀏覽器儲存空間爆掉
  const K = { settings: 'cap-ai-settings', state: 'cap-ai-state', log: 'cap-ai-log', low: 'cap-ai-low' };

  /* ===== 錯誤分類（確定性規則，不交給 AI 判斷） =====
   * 回傳 type：
   *   retry       等 waitMs 後重送同一家
   *   cooldown    要等很久，先換下一家，這家暫停 waitMs
   *   quota       額度用完（當天或儲值），換下一家，到歸零時間前不再試
   *   auth        金鑰錯誤，換下一家，直到學生修改金鑰
   *   temporary   伺服器忙碌，重試 1 次再換
   *   unreachable 網頁讀不到回應（斷線或跨網域被擋），換下一家
   *   bad_request 其他（例如模型名稱錯），換下一家
   */
  function classifyError({ status, headers = {}, body }) {
    const msg = JSON.stringify(body == null ? '' : body).toLowerCase();
    if (!status) return { type: 'unreachable' };
    if (status === 401 || status === 403) return { type: 'auth' };
    if (status === 400 && /api key not valid|pass a valid api key|invalid api key|invalid x-api-key|api_key_invalid/.test(msg)) return { type: 'auth' };
    if (status === 402) return { type: 'quota' };
    // 注意：Gemini 的每分鐘限制訊息也會出現「billing」字樣，所以不能用 billing 判斷額度用完。
    if (/insufficient_quota|credit balance is too low|insufficient balance|insufficient credits/.test(msg)) return { type: 'quota' };
    if (status === 429 || /resource_exhausted/.test(msg)) {
      if (/perday|per day|\(tpd\)|\(rpd\)|free-models-per-day/.test(msg)) return { type: 'quota' };
      let wait = null;
      const ra = headers['retry-after'];
      if (ra != null && ra !== '' && !isNaN(+ra)) wait = Math.round(+ra * 1000);
      if (wait == null) { const m = msg.match(/"retrydelay":"(\d+(?:\.\d+)?)s"/); if (m) wait = Math.round(+m[1] * 1000); }
      if (wait == null) return { type: 'retry', waitMs: 5000 };
      return wait <= MAX_WAIT_MS ? { type: 'retry', waitMs: wait } : { type: 'cooldown', waitMs: wait };
    }
    if (status >= 500) return { type: 'temporary' };
    return { type: 'bad_request' };
  }

  /* ===== 額度歸零時間：某時區的下一個半夜 0 點（回傳毫秒時間戳） ===== */
  function wallParts(tz, t) {
    const p = {};
    for (const x of new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(t))) p[x.type] = +x.value;
    return p;
  }
  function tzOffset(tz, t) { const p = wallParts(tz, t); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(t / 1000) * 1000; }
  function nextResetTime(tz, now) {
    const p = wallParts(tz, now);
    const wall = Date.UTC(p.year, p.month - 1, p.day + 1, 0, 0, 0);
    let t = wall - tzOffset(tz, wall);
    t = wall - tzOffset(tz, t); // 跨日光節約時間時再校正一次
    return t;
  }

  function costOf(price, inT, outT) {
    if (!price) return null;
    return Math.round(((inT || 0) * price.in + (outT || 0) * price.out) / 1e6 * 1e10) / 1e10;
  }

  /* ===== 用量統計（交接說明 3.4～3.6） ===== */
  const DAY = 864e5;
  const AVG_TOKENS_GUESS = 1500; // 今天還沒用過時，估算「每次大約用多少 token」的預設值（AI 講解一次約 1.5～3 千 token）
  const r10 = x => Math.round(x * 1e10) / 1e10;

  function emptyBucket() { return { calls: 0, in: 0, out: 0, tokens: 0, cost: 0, costUnknown: 0 }; }
  function addTo(b, r) { b.calls++; b.in += r.in || 0; b.out += r.out || 0; b.tokens += (r.in || 0) + (r.out || 0); if (r.cost == null) b.costUnknown++; else b.cost = r10(b.cost + r.cost); }

  // 有免費方案的：「今天」從該家上一次額度歸零時開始算（例如 Gemini 是太平洋時間半夜）
  // 預付的：沒有每日額度，「今天」照這台電腦的日期算
  function usageSummary(log, now) {
    const out = {};
    for (const id of Object.keys(PROVIDERS)) {
      const p = PROVIDERS[id], midnight = new Date(now).setHours(0, 0, 0, 0);
      const start = p.freePlan ? nextResetTime(p.resetTZ, now - DAY) : midnight;
      const s = { today: emptyBucket(), week: emptyBucket(), resetAt: p.freePlan ? nextResetTime(p.resetTZ, now) : null };
      for (const r of log) {
        if (r.provider !== id) continue;
        if (r.t >= start) addTo(s.today, r);
        if (r.t >= now - 7 * DAY) addTo(s.week, r);
      }
      out[id] = s;
    }
    return out;
  }

  // 免費方案今天大約還能用幾次：用剩餘次數、剩餘 token 各估一次，取較小值
  function freeEstimate(today, limits) {
    const l = limits || {}, calls = today.calls || 0, tokens = today.tokens || 0;
    const avg = calls > 0 && tokens > 0 ? tokens / calls : AVG_TOKENS_GUESS;
    const byCalls = l.rpd > 0 ? Math.max(0, l.rpd - calls) : null;
    const byTokens = l.tpd > 0 ? Math.floor(Math.max(0, l.tpd - tokens) / avg) : null;
    const known = [byCalls, byTokens].filter(x => x != null);
    return { byCalls, byTokens, estimate: known.length ? Math.min(...known) : null };
  }

  // 預付但沒有查詢功能的：學生填的儲值金額 − 儲值之後的累計花費
  function depositRemaining(deposit, log, id) {
    if (!deposit || !(deposit.usd > 0)) return null;
    let spent = 0, unknown = 0;
    for (const r of log) if (r.provider === id && r.t >= (deposit.since || 0)) { if (r.cost == null) unknown++; else spent = r10(spent + r.cost); }
    return { remaining: r10(deposit.usd - spent), spent, unknown };
  }

  function rankings(log) {
    const by = (keyOf) => {
      const m = {};
      for (const r of log) { const k = keyOf(r); if (!k) continue; const x = m[k] || (m[k] = { key: k, tokens: 0, calls: 0 }); x.tokens += (r.in || 0) + (r.out || 0); x.calls++; }
      return Object.values(m).sort((a, b) => b.tokens - a.tokens);
    };
    return { byFeature: by(r => r.feature), byLabel: by(r => r.label).slice(0, 10) };
  }

  // 照官方文件格式解析餘額查詢結果（2026-12-16 查的文件）
  function parseBalance(id, body) {
    if (id === 'openrouter') {
      const d = (body && body.data) || {}, f = d.free_model_daily_requests;
      return { freeUsed: f ? f.used : null, freeLimit: f ? f.limit : null, freeRemaining: f ? f.remaining : null, keyRemaining: d.limit_remaining == null ? null : d.limit_remaining, usage: d.usage || 0 };
    }
    if (id === 'deepseek') {
      return { available: !!(body && body.is_available), balances: ((body && body.balance_infos) || []).map(b => ({ currency: b.currency, amount: Number(b.total_balance) })) };
    }
    return null;
  }

  function localDay(t) { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  async function toImage(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return { mediaType: file.type || 'image/jpeg', data: btoa(bin) };
  }

  function aiError(code, message, extra) { const e = new Error(message); e.code = code; return Object.assign(e, extra || {}); }

  const REASON = {
    quota: '額度用完了', auth: '金鑰有問題，請到設定頁檢查', cooldown: '使用太頻繁，暫停一下', retry: '使用太頻繁，暫停一下',
    temporary: '伺服器忙碌', unreachable: '連不上', bad_request: '設定可能有誤（例如模型名稱）', empty: 'AI 沒有回答',
  };

  /* ===== 建立 AI 呼叫器 ===== */
  function createAI({ store, fetch, now = () => Date.now(), sleep = ms => new Promise(r => setTimeout(r, ms)), onNotice = () => {}, onPaid = null }) {
    const settings = () => Object.assign({ keys: {}, order: [], models: {}, prices: {}, paid: {}, limits: {}, deposits: {}, dailyMaxCalls: null, dailyMaxUSD: null, lowFree: LOW_FREE, askPaid: true }, store.get(K.settings) || {});
    const state = () => store.get(K.state) || {};
    const log = () => store.get(K.log) || [];

    function setBlock(id, until, reason) { const s = state(); s[id] = { until, reason }; store.set(K.state, s); }

    function saveSettings(next) {
      const prev = settings(), s = state();
      for (const id of Object.keys(PROVIDERS)) if ((prev.keys[id] || '') !== (next.keys && next.keys[id] || '')) delete s[id]; // 改了金鑰就重新嘗試
      store.set(K.state, s);
      store.set(K.settings, next);
    }

    function modelFor(id, tier, s) { const p = PROVIDERS[id], m = (s.models[id] || {})[tier]; return m || p.models[tier] || p.models.default; }
    function priceFor(id, model, s) {
      if (s.prices[model]) return s.prices[model];
      if (PROVIDERS[id].freePlan && !s.paid[id]) return { in: 0, out: 0 };
      return PRICES[model] || null;
    }

    function today() {
      const d = localDay(now()); let calls = 0, cost = 0, tokens = 0;
      for (const r of log()) if (localDay(r.t) === d) { calls++; cost += r.cost || 0; tokens += (r.in || 0) + (r.out || 0); }
      return { calls, cost, tokens };
    }

    const isFree = (id, s) => PROVIDERS[id].freePlan && !s.paid[id];
    // 有金鑰的那幾家：免費的一定排在要付費的前面，同一類照學生排的順序
    function configured(s) {
      const ids = (s.order || []).filter(id => PROVIDERS[id] && s.keys[id]);
      return [...ids.filter(id => isFree(id, s)), ...ids.filter(id => !isFree(id, s))];
    }

    // 現在按下 AI 按鈕會用到哪一家、要不要付費、免費的大約還剩幾次（目前能用的免費家加總；沒有上限資料就是 null）
    function next() {
      const s = settings(), usable = status().usable;
      if (!usable.length) return null;
      const id = usable[0], paid = !isFree(id, s), sum = usageSummary(log(), now());
      const lefts = usable.filter(x => isFree(x, s)).map(x => freeEstimate(sum[x].today, Object.assign({}, FREE_LIMITS[x], s.limits[x])).estimate).filter(x => x != null);
      return { id, name: PROVIDERS[id].name, paid, left: paid || !lefts.length ? null : lefts.reduce((a, b) => a + b, 0) };
    }

    // 免費的快用完了：一天提醒一次
    function warnLow() {
      const s = settings(), n = next(), d = localDay(now());
      if (!(s.lowFree > 0) || !n || n.left == null || n.left >= s.lowFree || store.get(K.low) === d) return;
      store.set(K.low, d);
      onNotice('提醒：免費 AI 今天大約只剩 ' + n.left + ' 次');
    }

    function status() {
      const s = settings(), st = state(), t = now();
      const providers = Object.keys(PROVIDERS).map(id => {
        const b = st[id] && st[id].until > t ? st[id] : null;
        return { id, name: PROVIDERS[id].name, hasKey: !!s.keys[id], problem: b ? b.reason : '', until: b ? b.until : 0 };
      });
      const usable = configured(s).filter(id => !(st[id] && st[id].until > t));
      return { available: usable.length > 0, usable, providers };
    }

    function buildRequest(id, key, model, tier, messages, images) {
      const p = PROVIDERS[id];
      if (p.kind === 'anthropic') {
        const msgs = messages.map(m => ({ role: m.role, content: m.content }));
        if (images.length) {
          const last = msgs[msgs.length - 1];
          last.content = [...images.map(im => ({ type: 'image', source: { type: 'base64', media_type: im.mediaType, data: im.data } })), { type: 'text', text: last.content }];
        }
        const body = { model, max_tokens: MAX_TOKENS, messages: msgs };
        if (p.effort && p.effort[tier]) body.output_config = { effort: p.effort[tier] };
        return {
          url: p.base + '/messages',
          init: { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify(body) },
        };
      }
      const msgs = messages.map(m => ({ role: m.role, content: m.content }));
      if (images.length) {
        const last = msgs[msgs.length - 1];
        last.content = [{ type: 'text', text: last.content }, ...images.map(im => ({ type: 'image_url', image_url: { url: 'data:' + im.mediaType + ';base64,' + im.data } }))];
      }
      const body = Object.assign({ model, messages: msgs, [p.maxField || 'max_tokens']: MAX_TOKENS }, p.extra || {});
      return {
        url: p.base + '/chat/completions',
        init: { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key }, body: JSON.stringify(body) },
      };
    }

    function parseResponse(id, body) {
      if (PROVIDERS[id].kind === 'anthropic') {
        const text = (body.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
        const u = body.usage || {};
        return { text, in: u.input_tokens || 0, out: u.output_tokens || 0 };
      }
      const c = body.choices && body.choices[0] && body.choices[0].message && body.choices[0].message.content;
      const text = Array.isArray(c) ? c.map(x => x.text || '').join('') : (c || '');
      const u = body.usage || {};
      return { text, in: u.prompt_tokens || 0, out: u.completion_tokens || 0 };
    }

    async function tryProvider(id, key, model, tier, messages, images) {
      const { url, init } = buildRequest(id, key, model, tier, messages, images);
      let retries = 0, temps = 0;
      for (;;) {
        let r;
        try {
          const res = await fetch(url, init);
          let body = null; try { body = await res.json(); } catch (e) { body = null; }
          r = { status: res.status, headers: { 'retry-after': res.headers.get('retry-after') }, body };
        } catch (e) { r = { status: 0, headers: {}, body: null }; }
        if (r.status >= 200 && r.status < 300 && r.body) {
          const out = parseResponse(id, r.body);
          if (out.text.trim()) return { ok: true, ...out };
          return { ok: false, type: 'empty' };
        }
        const c = classifyError(r);
        if (c.type === 'retry' && retries < MAX_RETRIES) { retries++; await sleep(c.waitMs); continue; }
        if (c.type === 'temporary' && temps < 1) { temps++; await sleep(2000); continue; }
        return { ok: false, type: c.type, waitMs: c.waitMs };
      }
    }

    async function sample(prompt, opts = {}) {
      const s = settings();
      const list = configured(s);
      if (!list.length) throw aiError('no_keys', '還沒有設定任何 AI 金鑰');
      const t0 = today();
      if (s.dailyMaxCalls && t0.calls >= s.dailyMaxCalls) throw aiError('daily_cap', '今天的 AI 使用次數已達上限');
      if (s.dailyMaxUSD && t0.cost >= s.dailyMaxUSD) throw aiError('daily_cap', '今天的 AI 花費已達上限');

      const tier = opts.modelTier || 'default';
      const messages = typeof prompt === 'string' ? [{ role: 'user', content: prompt }] : prompt.map(m => ({ role: m.role, content: m.content }));
      const hasImg = !!(opts.images && opts.images.length);
      if (hasImg && !list.some(id => PROVIDERS[id].images)) throw aiError('no_image_provider', '你設定的 AI 都不能看照片');
      const images = hasImg ? await Promise.all(opts.images.map(toImage)) : [];

      const reasons = [];
      let lastFail = null;
      for (const id of list) {
        const p = PROVIDERS[id];
        if (hasImg && !p.images) continue;
        const b = state()[id];
        if (b && b.until > now()) { reasons.push({ provider: id, name: p.name, reason: b.reason }); continue; }
        const model = modelFor(id, tier, s);
        if (!isFree(id, s) && s.askPaid && onPaid && !(await onPaid({ id, name: p.name, price: priceFor(id, model, s), reasons: reasons.slice() }))) throw aiError('paid_declined', '你選擇不使用付費 AI');
        if (lastFail) onNotice(lastFail.name + '：' + lastFail.reason + '，改用 ' + p.name);
        const r = await tryProvider(id, s.keys[id], model, tier, messages, images);
        if (r.ok) {
          const rec = { t: now(), provider: id, model, feature: opts.feature || '', label: opts.label || '', in: r.in, out: r.out, cost: costOf(priceFor(id, model, s), r.in, r.out) };
          const l = log(); l.push(rec); if (l.length > LOG_MAX) l.splice(0, l.length - LOG_MAX); store.set(K.log, l);
          warnLow();
          return { text: r.text, provider: id, model, usage: { in: r.in, out: r.out } };
        }
        const reason = REASON[r.type] || '失敗';
        if (r.type === 'quota') setBlock(id, nextResetTime(p.resetTZ, now()), reason);
        else if (r.type === 'auth') setBlock(id, FOREVER, reason);
        else if (r.type === 'cooldown') setBlock(id, now() + r.waitMs, reason);
        else if (r.type === 'retry') setBlock(id, now() + 60000, reason);
        else if (r.type === 'unreachable') setBlock(id, now() + 5 * 60000, reason);
        reasons.push({ provider: id, name: p.name, reason });
        lastFail = { name: p.name, reason };
      }
      throw aiError('all_exhausted', '所有 AI 目前都不能用', { reasons });
    }

    // 「測試金鑰」按鈕：只測指定那一家（不管排第幾）。成功就記用量、恢復可用；失敗只回報原因，不改設定。
    async function testProvider(id) {
      const s = settings(), key = s.keys[id];
      if (!PROVIDERS[id] || !key) throw aiError('no_key', '還沒有填這一家的金鑰');
      const model = modelFor(id, 'default', s), t0 = now();
      const r = await tryProvider(id, key, model, 'default', [{ role: 'user', content: '這是連線測試，請只回答「OK」。' }], []);
      if (!r.ok) return { ok: false, type: r.type, reason: REASON[r.type] || '失敗' };
      const l = log(); l.push({ t: now(), provider: id, model, feature: 'test', label: '測試連線', in: r.in, out: r.out, cost: costOf(priceFor(id, model, s), r.in, r.out) });
      if (l.length > LOG_MAX) l.splice(0, l.length - LOG_MAX); store.set(K.log, l);
      const st = state(); delete st[id]; store.set(K.state, st);
      return { ok: true, model, ms: now() - t0 };
    }

    function supportsImages() { const s = settings(); return configured(s).some(id => PROVIDERS[id].images); }

    async function fetchBalance(id) {
      const key = settings().keys[id], url = PROVIDERS[id] && PROVIDERS[id].balanceUrl;
      if (!key) throw aiError('no_key', '還沒有填這一家的金鑰');
      if (!url) throw aiError('no_balance_api', '這一家沒有查詢餘額的功能');
      let res;
      try { res = await fetch(url, { method: 'GET', headers: { authorization: 'Bearer ' + key } }); } catch (e) { throw aiError('balance_failed', '查詢失敗（連不上）'); }
      if (res.status === 401 || res.status === 403) throw aiError('balance_failed', '查詢失敗：金鑰有問題，請到 AI 設定重新貼上（' + res.status + '）');
      if (res.status !== 200) throw aiError('balance_failed', '查詢失敗（' + res.status + '），等一下再試');
      return parseBalance(id, await res.json());
    }

    return { sample, settings, saveSettings, status, next, log, today, supportsImages, fetchBalance, testProvider, summary: () => usageSummary(log(), now()) };
  }

  const AICore = { PROVIDERS, PRICES, FREE_LIMITS, classifyError, nextResetTime, costOf, createAI, usageSummary, freeEstimate, depositRemaining, rankings, parseBalance };
  if (typeof module !== 'undefined' && module.exports) module.exports = AICore;
  else root.AICore = AICore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
