/* 黑板老師：把微課程和「核對過的解析」變成一步一步的講課。只決定要寫什麼、說什麼；畫面和聲音在 index.html。
 * 每一步：k 種類、show 寫在黑板上的字、say 老師說的話、i 第幾個選項（cut 劃掉、ring 圈起來）、is 和 why 一次劃掉好幾個、stay 說完多停幾毫秒 */
(function (g) {
  const CHUNK = 60, CHUNK_EN = 160; // 一次最多唸幾個字（英文算字母）：手機唸太長的句子會中斷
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
    t = t.replace(new RegExp('(\\d|幾|每|的|平方|立方)( ?)(' + UN + ')([²³]?)(?![A-Za-z²³])', 'g'), (m, n, sp, x, p) => (x.length < 2 && (!sp || n === '的') ? m : n + cube(p) + UNIT[x])); // 4 g 是公克；22h 是變數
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
    const out = [], max = lang === 'en' ? CHUNK_EN : CHUNK; let rest = t;
    while (rest.length > max) {
      const head = rest.slice(0, max), last = cs => Math.max(...cs.map(c => { const i = head.lastIndexOf(c); return i < 0 ? -1 : i + c.length; }));
      let at = last(['。', '！', '？', '；', '. ', '? ', '! ']); if (at < 12) at = last(['，', '、', ', ', '; ']); // 先在句子結束的地方切，才不會唸到一半斷掉
      if (at < 12) at = lang === 'en' && head.lastIndexOf(' ') > 12 ? head.lastIndexOf(' ') + 1 : max;
      out.push(rest.slice(0, at)); rest = rest.slice(at);
    }
    return [...out, rest].map(x => ({ lang, t: x }));
  }
  /* 聽力對話拆成一人一句：who 是 f 女生、m 男生，name 是角色名（不唸出來） */
  const WHO = { f: /^(girl|woman|mom|mother|w|a|女.*|主播|甲)$/i, m: /^(boy|man|dad|father|m|b|男.*|老先生|年輕男生|乙)$/i };
  const whoOf = n => (WHO.f.test(n) ? 'f' : WHO.m.test(n) ? 'm' : '');
  function roles(text) {
    const s = String(text || '').replace(/\s+/g, ' ').trim(), cn = s.match(/^([\u3400-\u9fff]{1,5})[：:] ?(.*)$/);
    if (cn) return [{ who: whoOf(cn[1]), name: cn[1], t: cn[2] }];
    if (!/^[A-Z][a-z]*: ?\S/.test(s)) return [{ who: '', name: '', t: s }];
    return s.split(/(?:^| )(?=[A-Z][a-z]*: )/).filter(Boolean).map(x => { const k = x.indexOf(':'), name = x.slice(0, k); return { who: whoOf(name), name, t: x.slice(k + 1).trim() }; });
  }
  const hasWord = s => /[\u3400-\u9fffA-Za-z0-9\u3105-\u3129]/.test(s);
  /* 整行都是英文（公告、對話）：整行交給英文聲音，不然數字和橫線會夾著中文的「減、負」 */
  const enLine = s => !/[\u3400-\u9fff\u3105-\u3129＝=×÷＋√²³]/.test(s) && (s.match(/[A-Za-z’']+/g) || []).length > 1 && isEn(s);
  const enRead = s => s.replace(/ ?[－–—−] ?(?=[A-Z\d$])/g, ' to ').replace(/[－–—−]+/g, ', ').replace(/[_＿]{2,}/g, 'blank').replace(/[「」『』“”"．・●◆【】{}|｜]/g, ' ').replace(/\s+/g, ' ').trim();
  function voice(text, o) {
    const rows = []; // 連續的中文行一起唸，英文行自己一段
    for (const s of String(text || '').split('\n')) { const en = enLine(s), p = rows[rows.length - 1]; if (!en && p && !p.en) p.s += '\n' + s; else rows.push({ en, s }); }
    return rows.flatMap(r => (r.en ? pieces(enRead(r.s), 'en') : mixed(r.s, o)));
  }
  /* 一句一句分開唸，中間才有停頓 */
  const cutSay = x => (x.lang === 'en' ? [x] : (x.t.match(/[^。！？]+[。！？]*|[。！？]+/g) || []).map(t => ({ lang: x.lang, t })));
  function mixed(text, o) {
    const t = readable(text, o), out = []; let at = 0;
    const put = (s, lang) => { if (!s) return; if (lang === 'zh') s = s.replace(/(\d{1,2}):(\d{2})/g, (_, h, m) => h + '點' + (+m ? +m + '分' : '')); const p = out[out.length - 1]; if (p && (p.lang === lang || !hasWord(s))) p.t += s; else if (hasWord(s)) out.push({ lang, t: s }); };
    const cn = /[\u3400-\u9fff]/.test(t);
    for (const m of t.matchAll(EN)) {
      const s = /^[加減乘除等]/.test(t.slice(m.index + m[0].length)) ? m[0].replace(/ [\d ]+$/, '') : m[0]; // 後面接算式的數字用中文唸
      if (!isEn(s) || (cn && /^[A-Z][a-z]+$/.test(s))) continue; // 只有一個人名就不換聲音
      put(t.slice(at, m.index), 'zh'); put(s, 'en'); at = m.index + s.length;
    }
    put(t.slice(at), 'zh');
    return out.flatMap(cutSay).flatMap(x => pieces(x.t, x.lang)).filter(x => hasWord(x.t));
  }
  /* 語氣：問句往上、停久一點讓學生想；答案和重點放慢。gap 是唸完停幾毫秒 */
  function tone(p, k) {
    const q = /[？?]\s*$/.test(p.t), wow = /！\s*$/.test(p.t);
    return { rate: k === 'tip' || k === 'ring' ? .92 : k === 'hi' || k === 'end' ? 1.05 : 1, pitch: q ? 1.1 : wow ? 1.08 : k === 'tip' ? .97 : 1, gap: q ? 550 : /[。！.]\s*$/.test(p.t) ? 220 : 40 };
  }
  /* 沒有聲音的時候，字幕要停多久（毫秒） */
  const lasts = (text, rate = 1) => Math.max(900, voice(text).reduce((n, x) => n + x.t.length * (x.lang === 'en' ? 75 : 215) + tone(x).gap, 200) / rate);

  const L = i => 'ABCD'[i];
  /* 老師的口頭禪：同一種話準備好幾句，照題號挑，每次聽同一題都一樣。X 是選項代號 */
  const TALK = {
    bad: ['這題我們重看一次。', '錯了沒關係，重點是下次會。', '來，看看是卡在哪裡。', '先別急，我帶你看。'], good: ['答對了！看看你跟我想的一不一樣。', '你答對了！我講一下我怎麼想的。', '答對了，那我們快快看過去。'], none: ['來看這一題。', '這題我帶你看。', '好，這一題。'],
    look: ['先看題目，它要你找什麼？', '題目先看一遍，問的是什麼？', '先不要看選項。題目在問什麼？'], ask: ['題目問：', '它問的是：', '先看問題：'], askEn: ['先聽一次題目。', '題目我唸一次。', '先聽題目。'],
    mine: ['先看你選的 X，問題在這裡。', '你選了 X，我們看看哪裡怪怪的。', 'X 是你選的，來看它錯在哪。'], one: ['先看 X。', '從 X 開始看。', 'X 可以嗎？'], two: ['X 呢？', '那 X 為什麼不行？', '再來是 X。'], three: ['X 也不對。', '還有 X。', '最後看 X。'],
    rest: ['其他選項為什麼錯，我寫在黑板上，你看一下。', '剩下的我不唸了，寫在旁邊，自己看一眼。', '另外幾個錯在哪，看黑板。'],
    ring: ['答案是 X。', '所以選 X。', '就是 X 了。', '那答案就出來了，X。'], tip: ['下次遇到，記得：', '這題教我們的是：', '重點在這裡：', '這個要帶走：'], again: ['黑板上這句，記起來。', '這句抄下來，考試會用到。', '重點就是剛剛講的，看一下黑板。'],
    miss: ['換你，再選一次。', '好，這次自己選選看。', '回去再選一次，我等你。'], done: ['好，這題就這樣。', '大概就是這樣，有沒有比較清楚？', '講完了，換你試試看。'],
    open: ['這一課講「X」。', '今天來講「X」。', '來，我們看「X」。'], demo: ['直接看一題。', '光聽不夠，來看一題。', '我們用一題試試看。'], bye: ['好，這一課就到這裡，換你做做看。', '就這樣，換你試試看。', '講完了，做幾題看看你會了沒。'],
  };
  const pickOf = (xs, id) => xs[[...String(id || '')].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0) % xs.length];
  /* 這句話大部分剛剛都講過了：看兩個字兩個字有多少重複 */
  const told = (t, said) => { const two = s => { const c = s.replace(/[^\u3400-\u9fffA-Za-z0-9]/g, ''); return Array.from({ length: Math.max(0, c.length - 1) }, (_, i) => c.slice(i, i + 2)); }, a = two(t), b = new Set(two(said)); return a.length > 0 && a.filter(x => b.has(x)).length / a.length >= .6; };
  const lines = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
  const right = t => String(t || '').replace(/^對[：:，]?\s*/, '');

  /* 講一題。o：pick 學生選的、order 畫面上選項的順序、steps 計算步驟、hear 聽力原文、gist 中文大意、tr 中文意思、ask 題目的文字（原卷的字抽不乾淨時不給）、date 有日期（社會科）、askDate 只有題目裡的 8/11 是日期（自然科原卷） */
  function question(q, o = {}) {
    const order = o.order || q.o.map((_, i) => i), nm = i => L(order.indexOf(i)), miss = o.pick != null && o.pick !== q.a, w = Array.isArray(q.w) && q.w.length === q.o.length ? q.w : [], own = !(q.pics || []).length && !q.audio, out = [];
    const add = (k, say, show, more) => out.push(Object.assign({ k, say, show: show || '' }, o.date ? { date: true } : null, more));
    const talk = (k, x) => pickOf(TALK[k], q.id + k).replace('X', x || '');
    add('hi', o.hi || talk(miss ? 'bad' : o.pick === q.a ? 'good' : 'none'));
    const ask = own ? q.q : o.ask;
    if (own && q.p && q.p.length <= 200) add('passage', q.p, q.p);
    add('ask', ask ? (ask.split('\n').some(enLine) && !/[\u3400-\u9fff]/.test(ask) ? talk('askEn') + '\n' : talk('ask')) + ask : q.audio ? '這是聽力題。' : talk('look'), own ? q.q : '', o.askDate ? { date: true } : null);
    for (const x of lines(o.hear)) for (const r of roles(x)) add('hear', r.t, r.name ? r.name + (/[a-z]/i.test(r.name) ? ': ' : '：') + r.t : r.t, { who: r.who });
    if (o.gist) add('mean', '意思是：' + o.gist, o.gist);
    if (o.tr) { const t = lines(o.tr), n = t.findIndex(x => /^文章[：:]?/.test(x)), xs = (n < 0 ? t : t.slice(0, n)).filter(x => !/^答案[：:]/.test(x)); if (xs.length) add('mean', '意思是：' + xs.join('。').replace(/題目[：:]/g, ''), xs.join('\n')); }
    for (const x of lines(o.steps)) add('step', x, x);
    const calc = lines(o.steps), wrong = order.filter(i => i !== q.a), first = miss ? [o.pick, ...wrong.filter(i => i !== o.pick)] : wrong, said = () => out.map(x => x.say).join('\n');
    const cut = (i, k) => add('cut', w[i] ? talk(k, nm(i)) + w[i] : (k === 'mine' ? '你選的 ' : '') + nm(i) + ' 不是答案。', w[i] || '', { i });
    const ring = () => { const t = right(w[q.a]); add('ring', talk('ring', nm(q.a)) + (told(t, calc.join('\n')) ? '' : t), t, { i: q.a }); };
    if (calc.length) { // 算完就有答案了：先圈，再講你選的錯在哪，其他的寫著就好
      ring(); if (miss) cut(o.pick, 'mine');
      const is = miss ? first.slice(1) : first, why = is.map(i => w[i] || ''); if (is.length) add('cut', talk('rest'), '', { i: is[0], is, why, stay: Math.min(6000, 2000 + why.join('').length * 60) });
    } else { first.forEach((i, n) => cut(i, miss && !n ? 'mine' : ['one', 'two', 'three'][Math.min(n, 2)])); ring(); }
    if (q.e) { const before = said(), left = (q.e.match(/[^。！？]+[。！？]*/g) || []).filter(x => !told(x, before)).join(''); add('tip', left ? talk('tip') + left : talk('again'), q.e); }
    add('end', talk(miss ? 'miss' : 'done'));
    return out;
  }
  /* 講一課：講解一行一行寫上黑板，再用一題示範怎麼想 */
  function lesson(c, demo, o = {}) {
    const out = [{ k: 'title', show: c.t, say: pickOf(TALK.open, c.t).replace('X', c.t) }];
    for (const x of lines(c.l)) out.push({ k: 'line', show: x, say: x });
    if (demo) out.push(...question(demo, Object.assign({}, o, { pick: null, hi: pickOf(TALK.demo, c.t) })).slice(0, -1));
    out.push({ k: 'end', show: '', say: pickOf(TALK.bye, c.t) });
    return out;
  }
  /* 老師和學生的對話：一句一步。講到哪一句，黑板就寫那一句要寫的重點（at 是課文第幾行，eg 是例子）。rec 是聲音檔和每一句從第幾秒開始 */
  function talk(c, turns, rec, plain) {
    const xs = lines(c.l);
    return turns.map(([by, x, at, eg], i) => Object.assign({ k: 'say', by, say: plain(x), shows: [...(at || []).map(j => ({ t: xs[j] })), ...(eg ? [{ t: eg, eg: 1 }] : [])], seg: { f: rec.f, a: rec.t[i], z: i + 1 < turns.length ? rec.t[i + 1] : rec.d }, stay: 0 }, i ? null : { k: 'title', show: c.t }));
  }
  /* 一題的對話（需求 164）。turns 的第三格是這一句講到哪幾個選項：正確答案就圈起來，其他的劃掉；第四格是寫上黑板的算式。
   * 沒講到的選項，最後一句把原因寫在黑板上，學生選的那個排最前面 */
  function talkQ(q, turns, rec, plain, pick) {
    const said = turns.flatMap(t => t[2] || []), rest = q.o.map((_, i) => i).filter(i => i !== q.a && !said.includes(i)).sort((a, b) => (b === pick) - (a === pick));
    return turns.map(([by, x, at, eg], i) => {
      const is = [...(at || []), ...(i === turns.length - 1 ? rest : [])];
      return { k: !is.length ? 'say' : is[0] === q.a ? 'ring' : 'cut', by, say: plain(x), show: '', is, why: is.map(j => right((q.w || [])[j])), eg: eg || '', seg: { f: rec.f, a: rec.t[i], z: i + 1 < turns.length ? rec.t[i + 1] : rec.d }, stay: 0 };
    });
  }
  const secs = (script, rate) => Math.round(script.reduce((n, x) => n + lasts(x.say, rate) + (x.stay || 400), 0) / 1000);

  const TeachCore = { CHUNK, CHUNK_EN, readable, voice, pieces, roles, tone, lasts, question, lesson, talk, talkQ, secs };
  if (typeof module !== 'undefined' && module.exports) module.exports = TeachCore; else g.TeachCore = TeachCore;
})(typeof window !== 'undefined' ? window : globalThis);
