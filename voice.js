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
      : status === 400 || status === 401 || status === 403 ? 'Gemini 不接受這次的要求。請到 AI 設定，按 Gemini 的測試看看有沒有過。' : status === 404 ? '找不到這個語音服務，可能改版了。' : 'Google 現在很忙，等一下再試。';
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
  const talk = (fetch, key, { voices, turns }) => speech(fetch, key, turns.map(([w, text]) => ({ type: 'text', text, annotations: [{ type: 'speech_metadata', speaker: NAME[w] }] })), { speakers: ['t', 's'].map(w => ({ speaker: NAME[w], voice: voices[w] })) });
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
  /* 照停頓切成一句一句。只要有一點不確定就回傳 null，讓外面拆小重來：
   * 句子之間的停頓要明顯比句子裡面的長，而且每一段的長度要跟字數對得起來 */
  function cut(x, rate, units) {
    const F = Math.round(rate / 100), n = Math.floor(x.length / F), lv = new Float64Array(n); let top = 0;
    for (let i = 0; i < n; i++) { let s = 0; for (let j = i * F; j < (i + 1) * F; j++) s += x[j] * x[j]; lv[i] = Math.sqrt(s / F); }
    top = [...lv].sort((a, b) => b - a)[Math.floor(n * .1)] || 0; if (top < 100) return null;
    const on = i => lv[i] > top * .04, gaps = []; let a = 0, z = n - 1; while (a < n && !on(a)) a++; while (z > a && !on(z)) z--;
    for (let i = a, g = 0; i <= z; i++) if (on(i)) { if (g) gaps.push([i - g, g]); g = 0; } else g++;
    gaps.sort((p, q) => q[1] - p[1]); const k = units.length - 1; if (gaps.length < k) return null;
    if (k && (gaps[k - 1][1] < 45 || (gaps[k] && gaps[k - 1][1] < gaps[k][1] * 1.3))) return null;
    const cuts = gaps.slice(0, k).sort((p, q) => p[0] - q[0]), segs = units.map((u, i) => [i ? cuts[i - 1][0] + cuts[i - 1][1] : a, i < k ? cuts[i][0] - 1 : z]);
    const r = segs.map((s, i) => (s[1] - s[0] + 1) * 10 / (300 + size(units[i].text) * 215)), mid = r.slice().sort((p, q) => p - q)[r.length >> 1];
    if (r.some(v => v < mid / 2.6 || v > mid * 2.6 || v < .25 || v > 4)) return null;
    return segs.map(s => level(x.slice(Math.max(0, s[0] - 6) * F, Math.min(n, s[1] + 13) * F), top));
  }
  /* 每一批的音量調成一樣大聲，最大也不會破音 */
  function level(x, top) { let m = 1; for (const v of x) m = Math.max(m, Math.abs(v)); const g = Math.min(5500 / top, 31000 / m); return x.map(v => Math.round(v * g)); }
  /* 一批一批產生。put(這一句, 波形, 取樣率) 存起來；step 回報進度。回傳 why：done 做完、paused 按了暫停、stop 出問題（message 說原因） */
  async function record({ fetch, key, voices, style, units, put, sleep, stopped, step = () => {} }) {
    const todo = batches(units), skipped = [], tried = new Set(); let calls = 0;
    while (todo.length) {
      if (stopped()) return { why: 'paused', skipped, calls };
      const b = todo[0]; let got = null, wait = 0;
      for (;;) {
        try { calls++; const s = await say(fetch, key, { voice: voices[b[0].who], text: b.map(u => u.text).join(PAUSE), style }), w = pcm(Uint8Array.from(atob(s.data), c => c.charCodeAt(0))); got = w && cut(w.x, w.rate, b); if (got) for (let i = 0; i < b.length; i++) await put(b[i], got[i], w.rate); break; }
        catch (e) { if (e.status === undefined && /沒有聲音/.test(e.message)) break; const again = e.status === 429 ? 2 : e.status === 0 || e.status >= 500 ? 3 : 0; if (wait >= again || stopped()) return { why: stopped() ? 'paused' : 'stop', message: e.message, skipped, calls }; wait++; step({ wait: e.message, calls }); await sleep(e.status === 429 ? 65000 : 8000 * wait); }
      }
      todo.shift();
      if (!got) { const id = b[0].id; if (b.length > 1) { const h = Math.ceil(b.length / 2); todo.unshift(b.slice(0, h), b.slice(h)); } else if (!tried.has(id)) { tried.add(id); todo.unshift(b); } else skipped.push(b[0]); }
      step({ calls, skipped: skipped.length });
    }
    return { why: 'done', skipped, calls };
  }
  /* 官方價格：每秒聲音多少美元（2026-12-25 查到，2027 年起加倍） */
  const usd = (secs, now) => secs * (new Date(now) < new Date('2027-01-01T00:00:00-08:00') ? .000225 : .00045);
  const secsOf = units => units.reduce((n, u) => n + .3 + size(u.text) * .215, 0);
  const VoiceCore = { MODEL, BUILTIN, STUDENTS, SOUNDS, TEACHER, PARTNER, PAUSE, MAX_UNITS, list, say, talk, plain, unit, batches, cut, record, usd, secsOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = VoiceCore; else g.VoiceCore = VoiceCore;
})(typeof window !== 'undefined' ? window : globalThis);
