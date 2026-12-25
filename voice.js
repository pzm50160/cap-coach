/* 試聽老師的聲音：跟 Gemini 要「有哪些聲音」和「把一段字唸出來」。只負責連線和看懂回傳；畫面在 index.html。
 * 官方說明：https://ai.google.dev/gemini-api/docs/speech-generation */
(function (g) {
  const MODEL = 'gemini-3.8-flash-tts', BASE = 'https://generativelanguage.googleapis.com/v1beta';
  /* 官方的 30 個內建聲音裡，形容詞比較像老師的幾個。找不到台灣的聲音時也聽得到 */
  const BUILTIN = [['Sulafat', '溫暖'], ['Achird', '親切'], ['Vindemiatrix', '溫柔'], ['Leda', '年輕'], ['Sadaltager', '博學'], ['Puck', '活潑']].map(([id, t]) => ({ id, name: id, tags: [t] }));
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
    const d = await call(fetch, key, BASE + '/interactions', { model: MODEL, store: false, input: [{ type: 'user_input', content: [c] }], response_format: { type: 'audio', mime_type: 'audio/wav' }, generation_config: { speech_config: [{ voice }] } });
    const a = (d.steps || []).filter(s => s.type === 'model_output').flatMap(s => s.content || []).filter(x => x.type === 'audio' && x.data).pop();
    if (!a) throw new Error('這次沒有聲音傳回來，再按一次試試。');
    return { mime: a.mime_type || 'audio/wav', data: a.data };
  }
  const VoiceCore = { MODEL, BUILTIN, list, say };
  if (typeof module !== 'undefined' && module.exports) module.exports = VoiceCore; else g.VoiceCore = VoiceCore;
})(typeof window !== 'undefined' ? window : globalThis);
