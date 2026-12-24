/* 黑板老師：把微課程和「核對過的解析」變成一步一步的講課。只決定要寫什麼、說什麼；畫面和聲音在 index.html。
 * 每一步：k 種類、show 寫在黑板上的字、say 老師說的話、i 第幾個選項（cut 劃掉、ring 圈起來） */
(function (g) {
  const CHUNK = 60; // 一次最多唸幾個字：手機唸太長的句子會中斷
  const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '−', '⁺': '＋' };
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const UNIT = { cm: '公分', km: '公里', mm: '公釐', m: '公尺', kg: '公斤', mg: '毫克', g: '公克', mL: '毫升', L: '公升', s: '秒', hr: '小時', h: '小時', min: '分鐘', nm: '奈米', 'μm': '微米', dL: '分升', V: '伏特', A: '安培', N: '牛頓', 'gw': '公克重', 'kgw': '公斤重', 'c.c.': '西西' };
  const up = s => [...s].map(c => SUP[c]).join('');
  const power = n => (n === '2' ? '平方' : '的' + n.replace('−', '負').replace('＋', '正') + '次方');

  /* 把畫面上的寫法換成唸得出來的寫法。順序不能換：先看括號，再看次方，再看分數，最後才是加減乘除 */
  const UN = Object.keys(UNIT).sort((a, b) => b.length - a.length).map(x => x.replace(/\./g, '\\.')).join('|');
  const cube = p => (p === '²' ? '平方' : p === '³' ? '立方' : '');
  const SIGN = /[−＋×÷/√＝≤≥＜＞]/;
  const END = '\u0001'; // 括號唸完的地方：後面的減號是「減」不是「負」
  function bracket(m, h, x, at, all) {
    const next = all.slice(at + m.length).replace(/^ /, '')[0] || '', prev = all.slice(0, at).trimEnd().slice(-1);
    if (/^[A-D]$/.test(x)) return h + ' ' + x + ' ';
    if (/第 ?$/.test(all.slice(0, at)) || (!h && /^[\d.]+$/.test(x) && /[\u3400-\u9fff]/.test(prev) && !SIGN.test(next))) return h + '，' + x + '，';
    if (/^[−＋]?[\d.]+[a-z]?$/.test(x)) return h + (/[\d)）]/.test(h) ? '乘' : '') + x; // (−3) 只是一個數，括號不用唸
    const xy = x.match(/^([^,，]+?) ?[,，] ?([^,，]+)$/); if (xy && !/[\u3400-\u9fff]/.test(x) && !/[A-Za-z]{3}/.test(x)) return h + ' ' + xy[1] + '、' + xy[2] + ' ';
    if (/\d$/.test(h || prev) && /^[\u3400-\u9fff]{1,4}$/.test(x)) return h + x; // 9（張）
    const inMath = h || !prev || /[−＋×÷/√＝：:；，。、(（乘以]/.test(prev) || /[²³×÷−＋＝⁴⁵⁶]/.test(next);
    if (SIGN.test(x) && !/^[＝＜＞]/.test(x) && inMath) return (h ? h + '乘' : '') + '括號' + x + END;
    return h + '，' + x + '，';
  }
  function readable(text, o = {}) {
    let t = String(text || '').replace(/[０-９Ａ-Ｚａ-ｚ]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/[{}【】]/g, '');
    // 甲－太陽 是連接號；收入 − 成本 是減；–COOH 的線不用唸
    t = t.replace(/([\u3400-\u9fff]) ?－ ?(?=[\u3400-\u9fff])/g, '$1，').replace(/([\u3400-\u9fff])(?: ?[−–] ?(?=[\u3400-\u9fff])| [−–] (?=[A-Z]))/g, '$1減').replace(/[−–—] ?(?=COOH)/g, '').replace(/—+/g, '，').replace(/µ/g, 'μ');
    t = t.replace(/(^|[^A-Za-z])(kgw|gw|N) ?[·・] ?(cm|m)(?![A-Za-z])/g, (_, h, a, b) => h.trim() + UNIT[a] + UNIT[b]);
    t = t.replace(/[₀-₉]/g, c => SUB.indexOf(c)).replace(/[－–]/g, '−').replace(/\+/g, '＋').replace(/=/g, '＝').replace(/</g, '＜').replace(/>/g, '＞').replace(/≦/g, '≤').replace(/≧/g, '≥').replace(/%/g, '％');
    t = t.replace(/(圖|表) ?[（(]([一二三四五六七八九十]+)[)）]/g, '$1$2'); // 圖(十) 唸圖十
    t = t.replace(/(^|[^\d/])(1[0-2]|0?[1-9])\/0([1-9])(?![\d/])/g, (_, h, a, b) => h + +a + '月' + b + '日');
    if (o.date) t = t.replace(/(^|[^\d/])(1[0-2]|0?[1-9])\/(3[01]|[12]\d|0?[1-9])(?![\d/])/g, (_, h, a, b) => h + +a + '月' + +b + '日');
    t = t.replace(/((?:同乘|同除以|都乘|都加|都減) ?[\dA-Za-z]+) ?[：:] ?/g, '$1，');
    // 比：兩邊都是數，或都是線段名稱；後面接著算式的冒號不是比
    t = t.replace(/((?:\d[²³]?)) ?[：∶] ?(?=√?[\d.]+[²³]?(?! ?[−＋×÷/(（.\dA-Za-z]))/g, '$1比').replace(/(\d) ?: ?(?=\d(?!\d))/g, '$1比').replace(/([A-Z]{2,3}) ?[：:∶] ?([A-Z]{2,3})(?![A-Za-z])/g, (m, a, b) => (a.length === b.length ? a + '比' + b : m));
    t = t.replace(/(\d)-(\d+)-(\d)/g, '$1、$2、$3').replace(/([\d.]+) ?° ?([EWNS])(?![A-Za-z])/g, (_, n, d) => ({ E: '東經', W: '西經', N: '北緯', S: '南緯' })[d] + n + '度');
    t = t.replace(/([A-Z][A-Za-z\d]*)([²³])?([⁺⁻])(?![⁰¹²³⁴⁵⁶⁷⁸⁹])/g, (_, a, n, s) => a + (n === '²' ? '二' : n === '³' ? '三' : '') + (s === '⁺' ? '正' : '負'));
    for (let k = 0; k < 3; k++) t = t.replace(/((?:[\dA-Za-zπ)）])?) ?[（(] ?([^（()）]*?) ?[)）]/g, (m, h, x, at, all) => bracket(m, h, x, at, all));
    // 單位：g/cm³ 是「每」，不是幾分之幾
    t = t.replace(new RegExp('(^|[^A-Za-z])(' + UN + ')([²³]?) ?/ ?(' + UN + ')([²³]?)(?![A-Za-z])', 'g'), (_, h, a, p, b, r) => h.trim() + cube(p) + UNIT[a] + '每' + cube(r) + UNIT[b]).replace(/(元|公尺|公里|公分|公克|次) ?[/／] ?(小時|分鐘|秒|分|時|公斤)/g, '$1每$2').replace(/(\d) (公尺|公里)每/g, '$1$2每');
    t = t.replace(new RegExp('(\\d|幾|每|的|平方|立方)( ?)(' + UN + ')([²³]?)(?![A-Za-z²³])', 'g'), (m, n, sp, x, p) => (x.length < 2 && !sp ? m : n + cube(p) + UNIT[x])); // 4 g 是公克；22h 是變數
    t = t.replace(/([−-]?\d+(?:\.\d+)?) ?％/g, '百分之$1').replace(/％/g, '百分比').replace(/‰/g, '千分之');
    t = t.replace(/ ?(℃|°C|°)/g, '度');
    t = t.replace(/(\d)?([⁻⁰¹²³⁴⁵⁶⁷⁸⁹⁺]+)/g, (_, h, m) => (h || '') + (h && m === '²' ? '的' : '') + power(up(m))).replace(/\u0001(平方|立方)/g, '，的$1');
    // 分數：先唸分母。左右可以是數字、字母或根號
    const atom = '(?:\\d*√\\d+|\\d+(?:\\.\\d+)?[A-Za-zπ]?|[A-Za-zπ]{1,2})';
    t = t.replace(new RegExp('(^|[^A-Za-z\\d/])(' + atom + ') ?[/／] ?(' + atom + ')(?![A-Za-z/])', 'g'), (_, h, a, b) => h + b + '分之' + a);
    t = t.replace(/([\d日度]) ?[～~] ?(?=[−\d])/g, '$1到').replace(/[～~]/g, '到');
    t = t.replace(/√/g, '根號').replace(/∠/g, '角').replace(/△|▲/g, '三角形').replace(/π/g, '派').replace(/Ω/g, '歐姆').replace(/⊥/g, '垂直').replace(/′/g, '撇');
    // 減號：前面有數、字母或算完的東西時是「減」，不然是「負」
    t = t.replace(/([\dA-Za-z方度派\u0001]) ?− ?/g, '$1減').replace(/(\d) ?- ?(?=\d)/g, '$1減').replace(/− ?/g, '負').replace(/(^|[^A-Za-z\d])-(?=\d)/g, '$1負');
    for (const [a, b] of [['＝', '等於'], ['≠', '不等於'], ['×', '乘'], ['÷', '除以'], ['＋', '加'], ['±', '正負'], ['≤', '小於等於'], ['≥', '大於等於'], ['＜', '小於'], ['＞', '大於']]) t = t.replace(new RegExp(' ?' + a + ' ?', 'g'), b);
    t = t.replace(/\u0001/g, '，').replace(/([^ ，])，?\/(?=\d)/g, '$1，除以').replace(/ ?[/／] ?/g, '，').replace(/(\d) ?→ ?(?=[負\d])/g, '$1變成').replace(/ ?(→| [/／] ) ?/g, '，').replace(/_{2,}/g, ' blank ').replace(/＿+/g, '空格').replace(/[（()）]/g, '，');
    t = t.replace(/[．・◆●▲□○｜|《》〈〉\[\]*＊✓✕⭕❌]/g, ' ').replace(/[「」『』“”"]/g, ' ').replace(/\s*\n\s*/g, '。').replace(/…+/g, '，').replace(/，(?=[，。、！？])/g, '').replace(/([。！？；])[，。]+/g, '$1').replace(/^[，。、\s]+/, '');
    return t.replace(/[ \u3000]+/g, ' ').replace(/ (?=[，。、；：！？])/g, '').replace(/([，。、；：！？]) /g, '$1').replace(/，(?=[，。、！？])/g, '');
  }
  /* 切成一段一段：英文句子用英文的聲音，其他用中文的聲音；太長的在標點的地方切開 */
  const EN = /[A-Za-z][A-Za-z’']*(?:(?:[ ,.!?:;’'-]+|, )(?:[A-Za-z][A-Za-z’']*|\d+))*[.!?]?/g;
  const TWO = /^(is|it|to|of|in|on|so|at|as|be|or|me|do|he|my|up|no|we|am|an|go|by|if|us|hi|oh|ok)$/i;
  const isEn = s => { const w = s.match(/[A-Za-z’']+/g) || []; return w.some(x => (x.length > 2 || TWO.test(x)) && /[a-z]/.test(x) && x !== 'pH' && !/^[A-Z][a-z]$/.test(x)) && (w.length > 1 || /^[A-Za-z][a-z’']{1,}$/.test(w[0])); };
  function pieces(t, lang) {
    const out = []; let rest = t;
    while (rest.length > CHUNK) {
      const head = rest.slice(0, CHUNK); let at = Math.max(...['。', '！', '？', '；', '，', '、', '. ', ', ', '? '].map(c => { const i = head.lastIndexOf(c); return i < 0 ? -1 : i + c.length; }));
      if (at < 12) at = lang === 'en' && head.lastIndexOf(' ') > 12 ? head.lastIndexOf(' ') + 1 : CHUNK;
      out.push(rest.slice(0, at)); rest = rest.slice(at);
    }
    return [...out, rest].map(x => ({ lang, t: x }));
  }
  const hasWord = s => /[\u3400-\u9fffA-Za-z0-9\u3105-\u3129]/.test(s);
  function voice(text, o) {
    const t = readable(text, o), out = []; let at = 0;
    const put = (s, lang) => { if (!s) return; if (lang === 'zh') s = s.replace(/(\d{1,2}):(\d{2})/g, (_, h, m) => h + '點' + (+m ? +m + '分' : '')); const p = out[out.length - 1]; if (p && (p.lang === lang || !hasWord(s))) p.t += s; else if (hasWord(s)) out.push({ lang, t: s }); };
    for (const m of t.matchAll(EN)) { if (!isEn(m[0])) continue; put(t.slice(at, m.index), 'zh'); put(m[0], 'en'); at = m.index + m[0].length; }
    put(t.slice(at), 'zh');
    return out.flatMap(x => pieces(x.t, x.lang)).filter(x => hasWord(x.t));
  }
  /* 沒有聲音的時候，字幕要停多久（毫秒） */
  const lasts = (text, rate = 1) => Math.max(900, voice(text).reduce((n, x) => n + x.t.length * (x.lang === 'en' ? 75 : 215), 350) / rate);

  const L = i => 'ABCD'[i];
  const HI = { bad: ['沒關係，我們一起把它弄懂。', '這題很多人會錯，跟我看一次就會了。', '來，我慢慢講給你聽。'], good: ['你答對了！我們看看是不是想的一樣。', '答對了，很棒！再把想法整理一次。'], none: ['我們一起看這一題。', '這一題，我們一步一步來。'] };
  const pickOf = (xs, id) => xs[[...String(id || '')].reduce((n, c) => n + c.charCodeAt(0), 0) % xs.length];
  const lines = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
  const right = t => String(t || '').replace(/^對[：:，]?\s*/, '');

  /* 講一題。o：pick 學生選的、order 畫面上選項的順序、steps 計算步驟、hear 聽力原文、gist 中文大意、tr 中文意思、ask 題目的文字（原卷的字抽不乾淨時不給）、date 有日期（社會科）、askDate 只有題目裡的 8/11 是日期（自然科原卷） */
  function question(q, o = {}) {
    const order = o.order || q.o.map((_, i) => i), nm = i => L(order.indexOf(i)), miss = o.pick != null && o.pick !== q.a, w = Array.isArray(q.w) && q.w.length === q.o.length ? q.w : [], own = !(q.pics || []).length && !q.audio, out = [];
    const add = (k, say, show, more) => out.push(Object.assign({ k, say, show: show || '' }, o.date ? { date: true } : null, more));
    add('hi', o.hi || pickOf(miss ? HI.bad : o.pick === q.a ? HI.good : HI.none, q.id));
    const ask = own ? q.q : o.ask;
    if (own && q.p && q.p.length <= 200) add('passage', q.p, q.p);
    add('ask', ask ? '題目問：' + ask : q.audio ? '這是聽力題。' : '先把題目再看一次，找出它在問什麼。', own ? q.q : '', o.askDate ? { date: true } : null);
    for (const x of lines(o.hear)) add('hear', x.replace(/^[^\x00-\x7f]{1,4}[：:]\s*/, ''), x);
    if (o.gist) add('mean', '意思是：' + o.gist, o.gist);
    if (o.tr) { const t = lines(o.tr), n = t.findIndex(x => /^文章[：:]?/.test(x)), xs = (n < 0 ? t : t.slice(0, n)).filter(x => !/^答案[：:]/.test(x)); if (xs.length) add('mean', '意思是：' + xs.join('。').replace(/題目[：:]/g, ''), xs.join('\n')); }
    for (const x of lines(o.steps)) add('step', x, x);
    const wrong = order.filter(i => i !== q.a), first = miss ? [o.pick, ...wrong.filter(i => i !== o.pick)] : wrong;
    first.forEach((i, n) => add('cut', (miss && !n ? '你選的 ' + nm(i) + ' 不對。' : (n ? pickOf(['再看 ', '接著看 ', '那 '], q.id + n) : '先看 ') + nm(i) + (n && /^那/.test(pickOf(['再看 ', '接著看 ', '那 '], q.id + n)) ? ' 呢？不對。' : '，不對。')) + (w[i] || ''), w[i] || '', { i }));
    add('ring', '所以答案是 ' + nm(q.a) + '。' + right(w[q.a]), right(w[q.a]), { i: q.a });
    if (q.e) add('tip', '記住這個重點：' + q.e, q.e);
    add('end', miss ? '懂了嗎？換你再選一次，一定可以！' : '講完了，換你試試看！');
    return out;
  }
  /* 講一課：講解一行一行寫上黑板，再用一題示範怎麼想 */
  function lesson(c, demo, o = {}) {
    const out = [{ k: 'title', show: c.t, say: '這一課，我們來學「' + c.t + '」。' }];
    for (const x of lines(c.l)) out.push({ k: 'line', show: x, say: x });
    if (demo) out.push(...question(demo, Object.assign({}, o, { pick: null, hi: '光聽不夠，我用一題示範給你看。' })).slice(0, -1));
    out.push({ k: 'end', show: '', say: demo ? '這一課講完了，換你試試看！' : '這一課講完了，很簡單對不對？' });
    return out;
  }
  const secs = (script, rate) => Math.round(script.reduce((n, x) => n + lasts(x.say, rate) + 350, 0) / 1000);

  const TeachCore = { CHUNK, readable, voice, lasts, question, lesson, secs };
  if (typeof module !== 'undefined' && module.exports) module.exports = TeachCore; else g.TeachCore = TeachCore;
})(typeof window !== 'undefined' ? window : globalThis);
