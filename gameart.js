/* 會考搶分教練：冒險模式的圖（全部用 SVG 畫，不用下載圖片，也沒有版權問題）
 * 網頁用全域 GameArt；測試用 require('../gameart.js')。 */
(function (root) {
  'use strict';
  const L = 'stroke="#141414" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  const svg = (label, body) => '<svg viewBox="0 0 120 120" width="100%" height="100%" role="img" aria-label="' + label + '">' + body + '</svg>';

  /* 每件裝扮的樣子；代號對應 game.js 的 ITEMS */
  const WEAR = {
    band: '<path d="M34 36Q60 27 86 36L86 44Q60 35 34 44Z" fill="#fff" ' + L + '/><circle cx="60" cy="36" r="4" fill="#e5342b"/><path d="M86 38L100 32M86 42L99 46" ' + L + ' fill="none"/>',
    cap: '<path d="M33 38Q34 12 60 12Q86 12 87 38Z" fill="#2343ff" ' + L + '/><path d="M58 38H104Q100 29 84 30" fill="#2343ff" ' + L + '/><circle cx="60" cy="12" r="3" fill="#141414"/>',
    wizard: '<path d="M36 34L66 -2L84 34Z" fill="#6d3fd1" ' + L + '/><ellipse cx="60" cy="35" rx="37" ry="7" fill="#6d3fd1" ' + L + '/><path d="M62 14l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z" fill="#ffd400"/>',
    crown: '<path d="M36 36L32 10L47 22L60 5L73 22L88 10L84 36Z" fill="#ffd400" ' + L + '/><circle cx="60" cy="26" r="4" fill="#e5342b"/><circle cx="45" cy="29" r="3" fill="#2343ff"/><circle cx="75" cy="29" r="3" fill="#2343ff"/>',
    redcape: '<path d="M44 74Q20 92 18 114Q34 108 46 114Q60 106 76 114Q80 92 74 74Z" fill="#e5342b" ' + L + '/>',
    starcape: '<path d="M44 74Q20 92 18 114Q34 108 46 114Q60 106 76 114Q80 92 74 74Z" fill="#1d2a6b" ' + L + '/><g fill="#ffd400"><circle cx="30" cy="100" r="2.5"/><circle cx="38" cy="90" r="2"/><circle cx="26" cy="108" r="1.5"/><circle cx="40" cy="104" r="1.8"/></g>',
    ruler: '<g transform="rotate(28 92 86)"><rect x="86" y="34" width="13" height="54" rx="2" fill="#7fd6c2" ' + L + '/><path d="M99 44H93M99 54H90M99 64H93M99 74H90" stroke="#141414" stroke-width="2.5"/></g>',
    gold: '<g transform="rotate(28 92 86)"><path d="M86 48L92.5 30L99 48V88H86Z" fill="#ffd400" ' + L + '/><path d="M89.500 38L92.500 30L95.500 38Z" fill="#141414"/><path d="M92.500 50V84" stroke="#b98a00" stroke-width="3"/><path d="M106 34l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" fill="#ffd400"/></g>',
  };
  const PENCIL = '<g transform="rotate(28 92 86)"><path d="M88 52L92.500 40L97 52V88H88Z" fill="#ff9d3c" ' + L + '/></g>';
  function hero(wear) {
    const w = wear || {}, part = k => WEAR[w[k]] || '';
    return svg('你的角色', part('cape')
      + '<path d="M48 100V113M70 100V113" ' + L + '/><path d="M42 76Q59 68 76 76L79 103H39Z" fill="#fff" ' + L + '/><path d="M59 74L53 84L59 96L65 84Z" fill="#2343ff" ' + L + ' stroke-width="3"/>'
      + (part('arm') || PENCIL) + '<path d="M42 80L32 92M76 80L89 86" ' + L + ' fill="none"/><circle cx="89" cy="86" r="4.500" fill="#ffd9b8" ' + L + ' stroke-width="3"/>'
      + '<circle cx="60" cy="48" r="28" fill="#ffd9b8" ' + L + '/><path d="M32 48Q30 18 60 18Q90 18 88 48Q80 40 76 32Q62 42 46 34Q38 38 32 48Z" fill="#3b2a20" ' + L + '/>'
      + '<circle cx="50" cy="52" r="3.500"/><circle cx="71" cy="52" r="3.500"/><path d="M54 62Q60 68 67 62" fill="none" ' + L + ' stroke-width="3"/><circle cx="43" cy="60" r="4" fill="#ff9d8a" opacity=".7"/><circle cx="78" cy="60" r="4" fill="#ff9d8a" opacity=".7"/>'
      + part('hat'));
  }

  /* 怪物：身體形狀輪流用，肚子上的符號表示在考什麼 */
  const BODY = [
    c => '<path d="M18 104Q10 40 60 26Q110 40 102 104Q88 94 74 104Q60 94 46 104Q32 94 18 104Z" fill="' + c + '" ' + L + '/>',
    c => '<path d="M30 40L20 14L44 28M90 40L100 14L76 28" fill="#fff" ' + L + '/><circle cx="60" cy="66" r="42" fill="' + c + '" ' + L + '/>',
    c => '<path d="M60 26V10" ' + L + '/><circle cx="60" cy="9" r="5" fill="#ffd400" ' + L + '/><rect x="18" y="26" width="84" height="78" rx="14" fill="' + c + '" ' + L + '/>',
    c => '<path d="M60 10L110 102Q60 114 10 102Z" fill="' + c + '" ' + L + '/>',
  ];
  const COLOR = ['#ff8a80', '#7fc8ff', '#ffc857', '#8fdc8a', '#c9a2ff', '#ffa3d1', '#7fd6c2', '#ffab6b'];
  /* 數學八關的名字和符號；其他科還沒取名字時，用觀念名稱當怪物名稱 */
  const NAMES = {
    m1: ['負負獸', '−'], m2: ['藏 X 怪', 'x'], m3: ['打折精', '%'], m4: ['直角龍', '△'],
    m5: ['雙胞胎 XY', 'xy'], m6: ['平均大叔', 'ā'], m7: ['骰子鬼', '?'], m8: ['函數蟲', 'f'],
  };
  const FACE = y => '<circle cx="45" cy="' + y + '" r="8" fill="#fff" ' + L + ' stroke-width="3"/><circle cx="75" cy="' + y + '" r="8" fill="#fff" ' + L + ' stroke-width="3"/><circle cx="43" cy="' + (y + 1) + '" r="3.500"/><circle cx="73" cy="' + (y + 1) + '" r="3.500"/><path d="M34 ' + (y - 13) + 'L51 ' + (y - 8) + 'M86 ' + (y - 13) + 'L69 ' + (y - 8) + '" ' + L + '/>';
  const nameOf = (cid, title) => (NAMES[cid] ? NAMES[cid][0] : title + '怪');
  function monster(cid, i, title) {
    const sign = NAMES[cid] ? NAMES[cid][1] : '?';
    return svg(nameOf(cid, title), BODY[i % BODY.length](COLOR[i % COLOR.length]) + FACE(60) + '<text x="60" y="95" text-anchor="middle" font-size="26" font-weight="900" font-family="sans-serif" fill="#141414">' + sign + '</text>');
  }
  /* 魔王：一張會考考卷 */
  const boss = () => svg('考卷魔王', '<path d="M30 26L14 2L42 16M90 26L106 2L78 16" fill="#e5342b" ' + L + '/><path d="M20 18H100V108L88 100L76 110L64 100L52 110L40 100L28 110L20 104Z" fill="#fffdf2" ' + L + '/><path d="M30 30H64M30 38H54" stroke="#9a9a90" stroke-width="3"/><text x="82" y="42" text-anchor="middle" font-size="19" font-weight="900" font-family="sans-serif" fill="#e5342b">0分</text>' + FACE(64) + '<path d="M40 84L47 78L54 86L61 78L68 86L75 78L80 84" fill="none" stroke="#e5342b" stroke-width="4" stroke-linejoin="round"/>');
  /* 錯題怪：身上有叉叉的幽靈 */
  const wrong = () => svg('錯題怪', '<path d="M22 106V56Q22 16 60 16Q98 16 98 56V106L85 95L72 106L60 95L48 106L35 95Z" fill="#e9e6ff" ' + L + '/>' + FACE(52) + '<path d="M50 72L70 90M70 72L50 90" stroke="#e5342b" stroke-width="7" stroke-linecap="round"/>');

  const GameArt = { hero, monster, boss, wrong, nameOf, WEAR };
  if (typeof module !== 'undefined' && module.exports) module.exports = GameArt;
  else root.GameArt = GameArt;
})(typeof globalThis !== 'undefined' ? globalThis : this);
