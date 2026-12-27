/* 試聽老師的聲音：跟 Gemini 要「有哪些聲音」和「把一段字唸出來」。只負責連線和看懂回傳；畫面在 index.html。
 * 官方說明：https://ai.google.dev/gemini-api/docs/speech-generation */
(function (g) {
  const MODEL = 'gemini-3.8-flash-tts', BASE = 'https://generativelanguage.googleapis.com/v1beta';
  /* 官方的 30 個內建聲音裡，形容詞比較像老師的幾個。找不到台灣的聲音時也聽得到 */
  const BUILTIN = [['Sulafat', '溫暖'], ['Achird', '親切'], ['Vindemiatrix', '溫柔'], ['Leda', '年輕'], ['Sadaltager', '博學'], ['Puck', '活潑']].map(([id, t]) => ({ id, name: id, tags: [t] }));
  /* 對話裡的學生可以用的聲音 */
  const STUDENTS = [['Leda', '年輕'], ['Aoede', '輕快'], ['Zephyr', '明亮']].map(([id, t]) => ({ id, name: id, tags: [t] }));
  const ZH = [[/warm/i, '溫暖'], [/friendly|approachable/i, '親切'], [/gentle|soft|tender/i, '溫柔'], [/calm|relax|sooth/i, '平穩'], [/clear|articulate|crisp/i, '清楚'], [/young|youth/i, '年輕'], [/energetic|upbeat|lively|cheerful|bright|playful/i, '活潑'], [/teacher|educat|instruct|inform/i, '像老師'], [/profession|news|authorit/i, '專業'], [/deep|low/i, '低沉'], [/matur|elder|old/i, '成熟'], [/casual|conversation|natural/i, '自然']];
  const SEX = { female: '女聲', male: '男聲' };
  const view = v => {
    const s = [v.persona, v.context, v.description].flat().filter(Boolean).join(' ');
    return { id: v.id, name: v.display_name || v.id, tags: [SEX[v.gender], ...ZH.filter(([re]) => re.test(s)).map(x => x[1]).slice(0, 3)].filter(Boolean) };
  };
  /* 不把官方的錯誤原文拿出來：擁有者看不懂英文，裡面也可能夾著設定值 */
  function problem(status) {
    const why = status === 0 ? '連不上 Google，請檢查網路後再試。' : status === 429 ? '按得太快，或今天的額度用完了。等一分鐘再試；還是不行就明天再來。'
      : status === 400 || status === 401 || status === 403 ? 'Gemini 不接受這次的要求。請到 AI 設定，按 Gemini 的測試看看有沒有過。' : status === 402 ? '儲值的錢用完了。請到 Google AI Studio 的「結算」頁儲值，再回來接著做。' : status === 404 ? '找不到這個語音服務，可能改版了。' : 'Google 現在很忙，等一下再試。';
    return Object.assign(new Error(why + (status ? '（代碼 ' + status + '）' : '')), { status });
  }
  async function call(fetch, key, url, body) {
    let r;
    try { r = await fetch(url, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'x-goog-api-key': key }, body ? { 'content-type': 'application/json' } : null), body: body ? JSON.stringify(body) : undefined }); } catch (e) { throw problem(0); }
    if (!r.ok) throw problem(r.status);
    try { return await r.json(); } catch (e) { throw problem(502); }
  }
  /* 先找台灣的聲音，沒有才找其他說中文的 */
  async function list(fetch, key) {
    for (const [from, region] of [['tw', 'TW'], ['cn', 'CN']]) {
      const d = await call(fetch, key, BASE + '/voices?region_code=' + region + '&type=prebuilt&page_size=200');
      const voices = (d.voices || []).filter(v => v.id).map(view); if (voices.length) return { from, voices };
    }
    return { from: 'none', voices: [] };
  }
  /* 把 text 唸出來。style 是英文的語氣說明，空的就照聲音原本的樣子 */
  async function say(fetch, key, { voice, text, style }) {
    const c = { type: 'text', text }; if (style) c.annotations = [{ type: 'speech_metadata', style }];
    return speech(fetch, key, [c], [{ voice }]);
  }
  /* 兩個人對話，放在同一次裡一起唸，語氣才會接得起來。turns：[[t 老師／s 學生, 要說的話]]；<chuckles> 是笑一下，|嗯| 是另一個人在旁邊附和 */
  const SOUNDS = ['<chuckles>', '<laugh>', '<breath>', '<sigh>', '<short pause>'], NAME = { t: 'Teacher', s: 'Student' };
  const talk = (fetch, key, { voices, turns, style }) => speech(fetch, key, turns.map(([w, text]) => ({ type: 'text', text, annotations: [Object.assign({ type: 'speech_metadata', speaker: NAME[w] }, style && w === 't' ? { style } : null)] })), { speakers: ['t', 's'].map(w => ({ speaker: NAME[w], voice: voices[w] })) });
  /* 給人看的字：拿掉語氣標記 */
  const plain = t => t.replace(/<[^>]*>\s*/g, '').replace(/ ?\|[^|]*\| ?/g, '，').trim();
  async function speech(fetch, key, content, speech_config) {
    const d = await call(fetch, key, BASE + '/interactions', { model: MODEL, store: false, input: [{ type: 'user_input', content }], response_format: { type: 'audio', mime_type: 'audio/wav' }, generation_config: { speech_config } });
    const a = (d.steps || []).filter(s => s.type === 'model_output').flatMap(s => s.content || []).filter(x => x.type === 'audio' && x.data).pop();
    if (!a) throw new Error('這次沒有聲音傳回來，再按一次試試。');
    return { mime: a.mime_type || 'audio/wav', data: a.data };
  }

  /* ---- 產生全部聲音（需求 150） ---- */
  const TEACHER = { id: 'Puck', name: 'Puck', style: '', styleName: '自然' }; // 擁有者挑的老師（2026-12-25）；在試聽頁按「選這個」可以改
  const PARTNER = 'Leda'; // 英聽對話裡的女生
  const PAUSE = '\n<long pause>\n', MAX_UNITS = 25, MAX_COST = 420; // 一次最多幾句、多長（一個中文字算 1，三個英文字母算 1）
  /* 一句要唸的話。who：f 女生，其他都是老師。id 由「誰＋唸什麼」算出來，拿來當檔名：字改了就對不到舊的聲音，不會唸錯 */
  function unit(who, text) {
    const w = who === 'f' ? 'f' : 't', t = String(text || '').replace(/\s+/g, ' ').replace(/([\u3400-\u9fff\u3000-\u303f\uff00-\uffef]) (?=[\u3400-\u9fff\u3000-\u303f\uff00-\uffef])/g, '$1').trim();
    let a = 0xdeadbeef, b = 0x41c6ce57; for (const ch of w + '|' + t) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return { id: (b >>> 0).toString(36).padStart(7, '0') + (a >>> 0).toString(36).padStart(7, '0'), who: w, text: t };
  }
  const size = t => (t.match(/[\u3400-\u9fff\d]/g) || []).length + (t.match(/[A-Za-z]/g) || []).length / 3;
  function batches(units) {
    const out = [];
    for (const w of ['t', 'f']) { let b = [], n = 0; for (const u of units.filter(u => u.who === w)) { const c = size(u.text); if (b.length && (b.length >= MAX_UNITS || n + c > MAX_COST)) { out.push(b); b = []; n = 0; } b.push(u); n += c; } if (b.length) out.push(b); }
    return out;
  }
  /* 聲音檔（WAV）裡的波形 */
  function pcm(bytes) {
    const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), tag = p => String.fromCharCode(bytes[p], bytes[p + 1], bytes[p + 2], bytes[p + 3]); let at = 12, rate = 24000;
    if (bytes.byteLength < 44 || tag(0) !== 'RIFF') return null;
    while (at + 8 <= bytes.byteLength) { const n = d.getUint32(at + 4, true), t = tag(at); if (t === 'fmt ') { rate = d.getUint32(at + 12, true); if (d.getUint16(at + 10, true) !== 1 || d.getUint16(at + 22, true) !== 16) return null; }
      if (t === 'data') { const m = Math.min(n, bytes.byteLength - at - 8) >> 1, x = new Int16Array(m); for (let i = 0; i < m; i++) x[i] = d.getInt16(at + 8 + i * 2, true); return { rate, x }; } at += 8 + n + (n & 1); }
    return null;
  }
  /* 每 0.01 秒有多大聲。a、z 是第一個和最後一個有聲音的地方，gaps 是中間的停頓 [從哪裡, 多長]。沒有聲音就回傳 null */
  function loud(x, F) {
    const n = Math.floor(x.length / F), lv = new Float64Array(n);
    for (let i = 0; i < n; i++) { let s = 0; for (let j = i * F; j < (i + 1) * F; j++) s += x[j] * x[j]; lv[i] = Math.sqrt(s / F); }
    const top = [...lv].sort((a, b) => b - a)[Math.floor(n * .1)] || 0; if (top < 100) return null;
    const on = i => lv[i] > top * .04, gaps = []; let a = 0, z = n - 1; while (a < n && !on(a)) a++; while (z > a && !on(z)) z--;
    for (let i = a, g = 0; i <= z; i++) if (on(i)) { if (g) gaps.push([i - g, g]); g = 0; } else g++;
    return { n, top, on, a, z, gaps };
  }
  /* 照停頓切成一句一句。只要有一點不確定就回傳 null，讓外面拆小重來：
   * 句子之間的停頓要明顯比句子裡面的長，而且每一段的長度要跟字數對得起來 */
  function cut(x, rate, units) {
    const F = Math.round(rate / 100), L = loud(x, F); if (!L) return null; const { n, top, a, z, gaps } = L;
    gaps.sort((p, q) => q[1] - p[1]); const k = units.length - 1; if (gaps.length < k) return null;
    if (k && (gaps[k - 1][1] < 45 || (gaps[k] && gaps[k - 1][1] < gaps[k][1] * 1.3))) return null;
    const cuts = gaps.slice(0, k).sort((p, q) => p[0] - q[0]), segs = units.map((u, i) => [i ? cuts[i - 1][0] + cuts[i - 1][1] : a, i < k ? cuts[i][0] - 1 : z]);
    const r = segs.map((s, i) => (s[1] - s[0] + 1) * 10 / (300 + size(units[i].text) * 215)), mid = r.slice().sort((p, q) => p - q)[r.length >> 1];
    if (r.some(v => v < mid / 2.6 || v > mid * 2.6 || v < .25 || v > 4)) return null;
    return segs.map(s => level(x.slice(Math.max(0, s[0] - 6) * F, Math.min(n, s[1] + 13) * F), top));
  }
  /* 每一批的音量調成一樣大聲，最大也不會破音 */
  function level(x, top) { let m = 1; for (const v of x) m = Math.max(m, Math.abs(v)); const g = Math.min(5500 / top, 31000 / m); return x.map(v => Math.round(v * g)); }
  /* 聲音高低：每 0.02 秒是高的（1）還是低的（-1），聽不出來是 0。老師和學生的聲音差不多高時回傳 null */
  function pitch(x, rate, L) {
    const r = Math.max(1, Math.round(rate / 6000)), R = rate / r, y = new Float64Array(Math.floor(x.length / r)); for (let i = 0; i < y.length; i++) { let s = 0; for (let j = 0; j < r; j++) s += x[i * r + j]; y[i] = s / r; }
    const W = Math.round(R * .04), lo = Math.floor(R / 400), hi = Math.ceil(R / 65), m = L.n >> 1, f = new Float64Array(m);
    for (let i = 0; i < m; i++) { const p = Math.round(i * .02 * R); if (!L.on(i * 2) || p + W + hi >= y.length) continue; const c = []; let top = 0;
      for (let g = lo; g <= hi; g++) { let s = 0, e = 0, e2 = 0; for (let j = p; j < p + W; j++) { s += y[j] * y[j + g]; e += y[j] * y[j]; e2 += y[j + g] * y[j + g]; } c.push(s / Math.sqrt(e * e2 + 1)); top = Math.max(top, c[c.length - 1]); }
      if (top < .6) continue; let k = 0; while (c[k] < top * .92) k++; while (c[k + 1] > c[k]) k++; f[i] = Math.log(R / (k + lo)); }
    /* 國語一個字裡高低就會變，所以看前後 0.4 秒的中間值；不跨過停頓，因為停頓後面可能換人了 */
    const run = new Int32Array(m); { let k = 0, j = 0; const s = L.gaps.filter(t => t[1] >= 4); for (let i = 0; i < m; i++) { while (j < s.length && i * 2 >= s[j][0]) { j++; k++; } run[i] = k; } }
    const g = f.map((_, i) => { if (!L.on(i * 2)) return 0; const w = []; for (let j = Math.max(0, i - 20); j < Math.min(m, i + 21); j++) if (f[j] && run[j] === run[i]) w.push(f[j]); w.sort((p, q) => p - q); return w.length > 2 ? w[w.length >> 1] : 0; }), v = Array.from(g).filter(Boolean).sort((p, q) => p - q); if (v.length < 50) return null;
    let p = v[Math.floor(v.length * .1)], q = v[Math.floor(v.length * .9)]; for (let k = 0; k < 12; k++) { const mid = (p + q) / 2, A = v.filter(t => t < mid), B = v.filter(t => t >= mid), avg = a => a.reduce((s, t) => s + t, 0) / a.length; if (!A.length || !B.length) return null; p = avg(A); q = avg(B); }
    return q - p < Math.log(1.3) ? null : g.map(t => t ? t < (p + q) / 2 ? -1 : 1 : 0);
  }
  /* 一整段對話裡，每一句從第幾秒開始。看三件事：這一句大概要唸多久、停頓在哪裡、是誰的聲音，找出整體最合的切法。
   * 聲音太短或太長（少唸、亂唸）就回傳 null。t 是每一句的開始，d 是最後一句的結束，都是秒 */
  function mark(x, rate, turns) {
    const F = Math.round(rate / 100), L = loud(x, F); if (!L) return null; const { a, z, gaps } = L, k = turns.length, w = turns.map(t => .35 + size(plain(t[1])) * .2), sum = w.reduce((p, q) => p + q, 0), T = (z - a + 1) / 100;
    if (T < sum * .5 || T > sum * 2.2) return null;
    const P = [[a, 0], ...gaps.filter(g => g[1] >= 4).map(([s, n]) => [s + n, -Math.min(n, 40) / 40]), [z + 1, 0]]; for (let i = a + 25; i < z; i += 25) P.push([i, 1.2]); P.sort((p, q) => p[0] - q[0]);
    const G = P.length, h = pitch(x, rate, L), sums = [1, -1].map(v => { const s = new Float64Array(L.n + 2); for (let i = 0; i < L.n; i++) s[i + 1] = s[i] + (h && h[i >> 1] === v ? .01 : 0); return s; }); let best = null;
    for (const flip of h ? [0, 1] : [0]) {
      let prev = new Float64Array(G).fill(Infinity); prev[0] = 0; const from = [];
      for (let i = 0; i < k; i++) { const e = w[i] * T / sum, cur = new Float64Array(G).fill(Infinity), fr = new Int32Array(G), other = sums[(turns[i][0] === 's') !== !!flip ? 1 : 0];
        for (let q = i + 1; q < G; q++) for (let p = q - 1; p >= i; p--) { const s = (P[q][0] - P[p][0]) / 100; if (s > e * 4 + 3) break; if (prev[p] === Infinity) continue; const c = prev[p] + ((s - e) / (.3 * e + .4)) ** 2 + 8 * (other[P[q][0]] - other[P[p][0]]) + P[q][1]; if (c < cur[q]) { cur[q] = c; fr[q] = p; } }
        from.push(fr); prev = cur; }
      if (prev[G - 1] < (best ? best.c : Infinity)) { const t = []; for (let i = k - 1, q = G - 1; i >= 0; i--) { q = from[i][q]; t.unshift(P[q][0] / 100); } best = { c: prev[G - 1], t }; }
    }
    return best && { t: best.t, d: (z + 1) / 100 };
  }
  /* 對話的代號，拿來當檔名：稿子改了就對不到舊的聲音 */
  const talkId = turns => unit('t', JSON.stringify(turns.map(t => [t[0], t[1]]))).id;
  /* 向 Google 要一次聲音。太快或連不上就等一下再試；還是不行就丟出錯誤。回傳波形，沒有聲音是 null */
  async function ask(o, make) {
    for (let wait = 0; ;) {
      try { o.calls++; const s = await make(); return pcm(Uint8Array.from(atob(s.data), c => c.charCodeAt(0))); }
      catch (e) { if (e.status === undefined && /沒有聲音/.test(e.message)) return null; const again = e.status === 429 ? 2 : e.status === 0 || e.status >= 500 ? 3 : 0; if (wait >= again || o.stopped()) throw e; wait++; o.step({ wait: e.message, calls: o.calls }); await o.sleep(e.status === 429 ? 65000 : 8000 * wait); }
    }
  }
  /* 好幾題對話連著唸的一長段，切回一題一題。回傳每一題的 {x, t, d}；前後有一邊切不準的那一題是 null，讓外面重錄。
   * 題目裡面也會停超過 1 秒，所以不能只看停頓：先算出每一題大概從哪裡開始，那裡要剛好有一個夠長、又比附近都長的停頓。
   * 數字是用 59 題真的錄音接起來試的：題目裡面最長停 1.21 秒，這樣切 0 錯；放寬會切錯 */
  function split(x, rate, talks) {
    const F = Math.round(rate / 100), L = loud(x, F), all = L && mark(x, rate, talks.flat()); if (!all) return talks.map(() => null);
    const cuts = [[0, L.a]]; let n = 0;
    for (const t of talks.slice(0, -1)) { n += t.length; const e = all.t[n] * 100, end = g => g[0] + g[1], near = L.gaps.filter(g => Math.abs(end(g) - e) < 400).sort((p, q) => q[1] - p[1]), g = near[0]; cuts.push(g && (g[1] >= 130 || g[1] >= 60 && Math.abs(end(g) - e) <= 60) && !(near[1] && g[1] < near[1][1] * 1.25) ? [g[0], end(g)] : null); }
    cuts.push([L.z + 1, L.n]);
    return talks.map((turns, i) => {
      const p = cuts[i], q = cuts[i + 1]; if (!p || !q) return null;
      const s = x.slice(Math.max(0, p[1] - 10) * F, Math.min(L.n, q[0] + 40) * F), m = mark(s, rate, turns); if (!m) return null;
      const a = Math.max(0, m.t[0] - .1), sec = v => Math.round((v - a) * 100) / 100;
      return { x: level(s.slice(Math.round(a * rate), Math.round((m.d + .4) * rate)), loud(s, F).top), t: m.t.map(sec), d: sec(m.d) };
    });
  }
  /* 產生對話。put(這一課或這一題, 波形, {t,d,rate}) 存起來。Google 每天只給一百次，所以單題（q）合起來錄，整課還是一課一次。
   * 切不開的不重錄（錢已經付了，2026-12-27 有四成的錢花在重錄）：raw(這次的每一題, 切不開的那幾題, 整段波形, {rate}) 整段存起來，之後用 tools/cut_voice.py 聽打來切。
   * 太短的是唸到一半斷掉，留著也沒用，要重錄：超過一半這樣就減半，最少一題一次。一題一次還唸壞的重試一次，還是不行就跳過 */
  const MOST = 8, FIRST = 4; // 一次最多 8 題，大約 3 分半
  async function recordTalks({ fetch, key, voices, style, talks, put, raw, sleep, stopped, step = () => {} }) {
    const skipped = [], tried = new Set(), todo = talks.slice(), o = { calls: 0, sleep, stopped, step }; let size = FIRST;
    while (todo.length) {
      if (stopped()) return { why: 'paused', skipped, calls: o.calls };
      let n = 1; if (todo[0].q) while (n < size && n < todo.length && todo[n].q) n++; const b = todo.slice(0, n), redo = [];
      try {
        const turns = b.flatMap((k, i) => i < n - 1 ? [...k.turns.slice(0, -1), [k.turns.at(-1)[0], k.turns.at(-1)[1] + PAUSE.trimEnd()]] : k.turns), w = await ask(o, () => talk(fetch, key, { voices, style, turns })), got = w ? split(w.x, w.rate, b.map(k => k.turns)) : [];
        for (let i = 0; i < n; i++) if (got[i]) await put(b[i], got[i].x, { rate: w.rate, t: got[i].t, d: got[i].d }); else redo.push(b[i]);
        if (n > 1 && w && redo.length && w.x.length / w.rate > .8 * secsOf(turns.map(t => ({ text: plain(t[1]) })))) { await raw(b, redo.slice(), w.x, { rate: w.rate }); redo.length = 0; }
      } catch (e) { return { why: stopped() ? 'paused' : 'stop', message: e.message, skipped, calls: o.calls }; }
      todo.splice(0, n);
      if (n === 1 && redo.length && tried.has(b[0].id)) skipped.push(b[0].id); else if (n === 1 && redo.length) { tried.add(b[0].id); todo.unshift(b[0]); } else todo.push(...redo);
      if (b[0].q) size = redo.length * 2 > n ? Math.max(1, n >> 1) : redo.length ? size : Math.min(MOST, size * 2); step({ calls: o.calls });
    }
    return { why: 'done', skipped, calls: o.calls };
  }
  /* 一批一批產生。put(這一句, 波形, 取樣率) 存起來；step 回報進度。回傳 why：done 做完、paused 按了暫停、stop 出問題（message 說原因） */
  async function record({ fetch, key, voices, style, units, put, sleep, stopped, step = () => {} }) {
    const todo = batches(units), skipped = [], tried = new Set(), o = { calls: 0, sleep, stopped, step };
    while (todo.length) {
      if (stopped()) return { why: 'paused', skipped, calls: o.calls };
      const b = todo[0]; let got = null;
      try { const w = await ask(o, () => say(fetch, key, { voice: voices[b[0].who], text: b.map(u => u.text).join(PAUSE), style })); got = w && cut(w.x, w.rate, b); if (got) for (let i = 0; i < b.length; i++) await put(b[i], got[i], w.rate); }
      catch (e) { return { why: stopped() ? 'paused' : 'stop', message: e.message, skipped, calls: o.calls }; }
      todo.shift();
      if (!got) { const id = b[0].id; if (b.length > 1) { const h = Math.ceil(b.length / 2); todo.unshift(b.slice(0, h), b.slice(h)); } else if (!tried.has(id)) { tried.add(id); todo.unshift(b); } else skipped.push(b[0]); }
      step({ calls: o.calls, skipped: skipped.length });
    }
    return { why: 'done', skipped, calls: o.calls };
  }
  /* 波形前面的檔頭（WAV，單聲道 16 位元）。n 是波形有幾個位元組 */
  function wavHead(n, rate) {
    const d = new DataView(new ArrayBuffer(44)), s = (p, t) => { for (let i = 0; i < t.length; i++) d.setUint8(p + i, t.charCodeAt(i)); };
    s(0, 'RIFF'); d.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, n, true);
    return d.buffer;
  }
  /* 官方價格：每秒聲音多少美元（2026-12-25 查到，2027 年起加倍） */
  const UP = Date.parse('2027-01-01T00:00:00-08:00'), usd = (secs, now) => secs * (new Date(now) < UP ? .000225 : .00045);
  const secsOf = units => units.reduce((n, u) => n + .3 + size(u.text) * .215, 0);
  const REAL = 1.18; // 真的唸出來比估的長：59 題量出來的（2026-12-27）
  const VoiceCore = { REAL, MODEL, BUILTIN, STUDENTS, SOUNDS, TEACHER, PARTNER, PAUSE, MAX_UNITS, list, say, talk, plain, unit, batches, cut, mark, split, talkId, record, recordTalks, wavHead, UP, usd, secsOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = VoiceCore; else g.VoiceCore = VoiceCore;
})(typeof window !== 'undefined' ? window : globalThis);
