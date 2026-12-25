/* 會考搶分教練：冒險模式的圖和音效（圖全部用 SVG 畫、音效用程式合成，不用下載檔案，也沒有版權問題）
 * 網頁用全域 GameArt；測試用 require('../gameart.js')。 */
(function (root) {
  'use strict';
  const K = '#33204a'; // 描邊色
  const L = 'stroke="' + K + '" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"', T = L.replace('3.2', '2.4');
  const svg = (label, body) => '<svg viewBox="0 0 120 124" width="100%" height="100%" role="img" aria-label="' + label + '">' + body + '</svg>';
  const shadow = w => '<ellipse cx="60" cy="116" rx="' + w + '" ry="5.5" fill="#1b1030" opacity=".22"/>';
  /* 漸層：同一種顏色共用一個代號，重複定義內容相同，不會互相影響 */
  const lin = (id, a, b) => '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>';
  const rad = (id, a, b, c) => '<radialGradient id="' + id + '" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="' + a + '"/><stop offset=".5" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/></radialGradient>';

  /* ---- 主角與裝扮（代號對應 game.js 的 ITEMS） ---- */
  const HDEF = '<defs>' + lin('hskin', '#ffe6cf', '#ffc79c') + lin('hhair', '#7a4b2e', '#3f2416') + lin('hcoat', '#5b8cff', '#2a4fd0') + lin('hpant', '#4a4470', '#2c2850') + lin('hgold', '#fff0a0', '#f2a900') + lin('hred', '#ff6b5e', '#b81f2b') + lin('hnight', '#3a4bb0', '#151b4d') + lin('hwiz', '#a47bff', '#5527b8') + lin('hmint', '#b5f5e4', '#4fbfa5') + lin('hwood', '#ffc873', '#f08a2c') + lin('hfire', '#fff27a', '#f0341f') + lin('hsteel', '#f4f7ff', '#8f9bbd') + lin('hwing', '#ffffff', '#c3d3ff') + '<linearGradient id="hrain" x1="0" x2="1"><stop offset="0" stop-color="#ff6b6b"/><stop offset=".25" stop-color="#ffc24d"/><stop offset=".5" stop-color="#6fdc7c"/><stop offset=".75" stop-color="#56b4ff"/><stop offset="1" stop-color="#b07bff"/></linearGradient></defs>';
  const CAPE = 'M46 76Q24 88 17 112Q30 106 42 113Q52 107 60 112Q68 107 78 113Q90 106 103 112Q96 88 74 76Z';
  const arm = (x, tip) => '<g transform="rotate(24 95 88)">' + x + '</g>' + (tip || '');
  const WEAR = {
    band: '<path d="M33 40Q60 29 87 40L87 48Q60 38 33 48Z" fill="#fff" ' + T + '/><circle cx="60" cy="38.500" r="4" fill="#e5342b"/><path class="gwave" d="M87 41L103 35M87 46L101 51" ' + L + ' fill="none"/>',
    cap: '<path d="M32 42Q32 13 60 13Q88 13 88 42Q60 34 32 42Z" fill="url(#hred)" ' + L + '/><path d="M56 39Q86 28 108 42Q88 41 58 45Z" fill="#8f1722" ' + L + '/><circle cx="60" cy="13" r="3.500" fill="#fff" ' + T + '/><path d="M40 28Q44 20 53 18" stroke="#fff" stroke-width="3" opacity=".6" fill="none" stroke-linecap="round"/>',
    wizard: '<path d="M35 38Q52 26 60 -2Q72 2 86 38Z" fill="url(#hwiz)" ' + L + '/><path d="M35 35Q60 26 85 35L86 41Q60 33 34 41Z" fill="url(#hgold)" ' + T + '/><ellipse cx="60" cy="42" rx="40" ry="7" fill="url(#hwiz)" ' + L + '/><path d="M62 12l2.400 5.400 5.800.6-4.400 3.900 1.300 5.700-5.100-3-5.100 3 1.300-5.700-4.400-3.900 5.800-.6z" fill="url(#hgold)"/>',
    crown: '<path d="M35 40L30 12L46 25L60 6L74 25L90 12L85 40Q60 33 35 40Z" fill="url(#hgold)" ' + L + '/><circle cx="60" cy="27" r="4.500" fill="#e5342b" ' + T + '/><circle cx="45" cy="31" r="3" fill="#3a6bff"/><circle cx="75" cy="31" r="3" fill="#3a6bff"/><circle cx="30" cy="11" r="3" fill="#fff"/><circle cx="60" cy="5" r="3" fill="#fff"/><circle cx="90" cy="11" r="3" fill="#fff"/>',
    /* 等級裝扮 */
    scholar: '<path d="M36 32Q60 24 84 32V44Q60 36 36 44Z" fill="url(#hnight)" ' + L + '/><path d="M60 4L104 20L60 36L16 20Z" fill="url(#hnight)" ' + L + '/><path d="M60 20Q84 22 97 27V42" stroke="#ffd34d" stroke-width="3" fill="none"/><path class="gwave" d="M93 40H101L102 54H92Z" fill="url(#hgold)" ' + T + '/><circle cx="60" cy="19" r="3" fill="#ffd34d"/>',
    horn: '<path d="M38 34Q16 32 12 6Q30 8 48 24M82 34Q104 32 108 6Q90 8 72 24" fill="url(#hgold)" ' + L + '/><path d="M32 43Q31 12 60 11Q89 12 88 43Q74 34 60 36Q46 34 32 43Z" fill="url(#hsteel)" ' + L + '/><path d="M60 8L67 20L60 34L53 20Z" fill="#4fc3ff" ' + T + '/><path d="M40 30Q42 20 50 17" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
    wings: '<g class="gwave"><path d="M46 80Q30 54 4 52Q2 66 12 72Q4 76 8 86Q14 92 20 90Q20 100 32 100Q44 98 48 90Z" fill="url(#hwing)" ' + L + '/><path d="M74 80Q90 54 116 52Q118 66 108 72Q116 76 112 86Q106 92 100 90Q100 100 88 100Q76 98 72 90Z" fill="url(#hwing)" ' + L + '/><path d="M12 72Q24 72 34 80M20 90Q28 88 36 88M108 72Q96 72 86 80M100 90Q92 88 84 88" stroke="#8fa4d8" stroke-width="2" fill="none"/></g>',
    rainbow: '<path class="gwave" d="M44 74Q12 84 3 112Q18 104 28 113Q44 106 60 113Q76 106 92 113Q102 104 117 112Q108 84 76 74Z" fill="url(#hrain)" ' + L + '/><path class="gtwink" d="M22 86l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM98 84l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff"/>',
    flame: arm('<g transform="translate(95 92) scale(.76) translate(-95 -92)"><path class="gwave" d="M95 18Q108 34 103 48Q110 54 104 74H86Q80 56 87 48Q82 36 95 18Z" fill="url(#hfire)" ' + L + '/><path d="M95 34Q101 50 98 72H92Q89 50 95 34Z" fill="#fff8c4"/><path d="M82 74H108V80H82Z" fill="url(#hgold)" ' + T + '/><path d="M92 80H98V94H92Z" fill="#7a4a24" ' + T + '/></g>'),
    staff: arm('<g transform="translate(95 92) scale(.76) translate(-95 -92)"><path d="M92 44H98V98H92Z" fill="url(#hwiz)" ' + T + '/><circle cx="95" cy="32" r="15" fill="#fff6c9" opacity=".55"/><path d="M95 14L100 26L113 27L103 35L107 48L95 41L83 48L87 35L77 27L90 26Z" fill="url(#hgold)" ' + L + '/></g>', '<path class="gtwink" d="M110 42l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" fill="#ffe66b"/>'),
    redcape: '<path class="gwave" d="' + CAPE + '" fill="url(#hred)" ' + L + '/>',
    starcape: '<g class="gwave"><path d="' + CAPE + '" fill="url(#hnight)" ' + L + '/><g fill="#ffe66b"><circle cx="30" cy="98" r="2.200"/><circle cx="24" cy="106" r="1.500"/><circle cx="37" cy="90" r="1.500"/><circle cx="90" cy="98" r="2.200"/><circle cx="96" cy="106" r="1.500"/><circle cx="84" cy="90" r="1.500"/></g></g>',
    ruler: arm('<rect x="88" y="32" width="14" height="58" rx="3" fill="url(#hmint)" ' + L + '/><path d="M102 42H96M102 51H93M102 60H96M102 69H93" stroke="' + K + '" stroke-width="2"/><path d="M91 37V84" stroke="#fff" stroke-width="2" opacity=".8"/>'),
    gold: arm('<path d="M88 46L95 28L102 46V90H88Z" fill="url(#hgold)" ' + L + '/><path d="M92.600 34L95 28L97.400 34Z" fill="' + K + '"/><path d="M95 48V86" stroke="#c98a00" stroke-width="2.500"/><path d="M91 50V84" stroke="#fff" stroke-width="2" opacity=".8"/>', '<path class="gtwink" d="M112 28l2 5.500 5.500 2-5.500 2-2 5.500-2-5.500-5.500-2 5.500-2z" fill="#fff3a0"/>'),
  };
  /* 光環：畫在角色最後面 */
  const ring = (n, f) => Array.from({ length: n }, (_, i) => '<g transform="rotate(' + i * 360 / n + ' 60 62)">' + f(i) + '</g>').join('');
  WEAR['a-star'] = '<circle cx="60" cy="62" r="50" fill="#ffe66b" opacity=".22"/><circle cx="60" cy="62" r="50" fill="none" stroke="#ffd400" stroke-width="2.500" stroke-dasharray="3 7" stroke-linecap="round"/>' + ring(6, i => '<path class="gtwink" style="animation-delay:' + i * .25 + 's" d="M60 3l2.600 6.400 6.900.500-5.300 4.400 1.700 6.700L60 17.400l-5.900 3.600 1.700-6.700-5.300-4.400 6.900-.500z" fill="#ffd400" stroke="#c98a00" stroke-width="1.200"/>');
  WEAR['a-bubble'] = '<circle cx="60" cy="62" r="50" fill="#8fdcff" opacity=".28"/>' + ring(9, i => '<circle cx="60" cy="' + (12 + i % 3 * 3) + '" r="' + [7, 4.500, 5.800][i % 3] + '" fill="#d8f4ff" stroke="#4aa8dd" stroke-width="1.600"/><circle cx="58" cy="' + (10 + i % 3 * 3) + '" r="1.600" fill="#fff"/>');
  WEAR['a-flame'] = '<circle cx="60" cy="62" r="46" fill="#ff8a3c" opacity=".28"/>' + ring(12, i => '<path d="M52 20Q50 11 60 ' + (i % 2 ? 5 : 1) + 'Q59 9 66 12Q70 18 66 22Z" fill="' + (i % 2 ? '#ffb52e' : '#ff6b3d') + '" stroke="#c9401b" stroke-width="1.200" stroke-linejoin="round"/>');
  WEAR['a-rainbow'] = ['#ff6b6b', '#ffb52e', '#ffe66b', '#74d168', '#5cb4ff', '#b184ff'].map((c, i) => '<circle cx="60" cy="62" r="' + (56 - i * 3.500) + '" fill="none" stroke="' + c + '" stroke-width="3.500"/>').join('') + '<circle cx="60" cy="62" r="37" fill="#fff" opacity=".45"/>' + ring(4, i => '<path class="gtwink" style="animation-delay:' + i * .3 + 's" d="M60 2l1.800 4.700 4.700 1.800-4.700 1.800-1.800 4.700-1.800-4.700-4.700-1.800 4.700-1.800z" fill="#fff" stroke="#b184ff" stroke-width=".800"/>');
  const PENCIL = arm('<path d="M90 48L95 34L100 48V90H90Z" fill="url(#hwood)" ' + L + '/><path d="M93.300 38.500L95 34L96.700 38.500Z" fill="' + K + '"/><path d="M90 84H100" ' + T + '/>');
  const eye = (x, y) => '<ellipse cx="' + x + '" cy="' + y + '" rx="4.200" ry="5.600" fill="' + K + '"/><circle cx="' + (x + 1.500) + '" cy="' + (y - 2) + '" r="1.700" fill="#fff"/>';
  function hero(wear) {
    const w = wear || {}, part = k => WEAR[w[k]] || '';
    return svg('你的角色', HDEF + part('aura') + shadow(30) + part('cape')
      + '<path d="M48 98V110M72 98V110" stroke="#2c2850" stroke-width="10" stroke-linecap="round"/><path d="M41 113Q41 106 48 106Q55 106 55 113ZM65 113Q65 106 72 106Q79 106 79 113Z" fill="#fff" ' + T + '/>'
      + '<path d="M41 80Q60 70 79 80L82 102Q60 108 38 102Z" fill="url(#hcoat)" ' + L + '/><path d="M53 76L60 86L67 76Z" fill="#fff"/><path d="M60 84L56 90L60 100L64 90Z" fill="url(#hred)" ' + T + '/><path d="M44 84Q43 93 43 99" stroke="#fff" stroke-width="2.500" opacity=".45" fill="none" stroke-linecap="round"/>'
      + (part('arm') || PENCIL) + '<path d="M42 83Q34 88 33 95M78 83Q86 85 90 89" stroke="#2a4fd0" stroke-width="8" stroke-linecap="round" fill="none"/><circle cx="33" cy="97" r="4.500" fill="url(#hskin)" ' + T + '/><circle cx="92" cy="90" r="5" fill="url(#hskin)" ' + T + '/>'
      + '<ellipse cx="60" cy="50" rx="29" ry="27" fill="url(#hskin)" ' + L + '/><path d="M31 54Q25 17 60 16Q95 17 89 54Q87 42 80 36Q72 44 58 40Q62 36 62 33Q48 42 38 42Q33 46 31 54Z" fill="url(#hhair)" ' + L + '/><path d="M42 27Q50 20 62 21" stroke="#c98d62" stroke-width="3.500" opacity=".8" fill="none" stroke-linecap="round"/>'
      + eye(49, 55) + eye(71, 55) + '<path d="M54 65Q60 72 66 65Q60 67 54 65Z" fill="#a3303a" ' + T + '/><ellipse cx="41" cy="63" rx="4.500" ry="3" fill="#ff8f7d" opacity=".65"/><ellipse cx="79" cy="63" rx="4.500" ry="3" fill="#ff8f7d" opacity=".65"/>'
      + part('hat'));
  }

  /* ---- 怪物：八種身體輪流用，符號表示在考什麼 ---- */
  const COLOR = [['#ffb3a8', '#ff7466', '#c93a3f'], ['#b9e4ff', '#5cb4ff', '#2468c4'], ['#ffe39a', '#ffbe3d', '#d9811a'], ['#c5f5b5', '#74d168', '#2f8f45'], ['#e5cfff', '#b184ff', '#6b3cc4'], ['#ffd0e6', '#ff8cc0', '#c8427f'], ['#c0f5ea', '#5fd0bb', '#23877a'], ['#ffd5ac', '#ff9d55', '#cf5b1f']];
  const eyes = (x1, x2, y, r) => { r = r || 8; const one = x => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" ' + T + '/><circle cx="' + (x - 2) + '" cy="' + (y + 1) + '" r="' + r * .48 + '" fill="' + K + '"/><circle cx="' + (x - .5) + '" cy="' + (y - 1) + '" r="' + r * .18 + '" fill="#fff"/>'; return one(x1) + one(x2) + '<path d="M' + (x1 - r - 2) + ' ' + (y - r - 4) + 'L' + (x1 + r) + ' ' + (y - r + 1) + 'M' + (x2 + r + 2) + ' ' + (y - r - 4) + 'L' + (x2 - r) + ' ' + (y - r + 1) + '" ' + L + '/>'; };
  const grin = (y, w) => '<path d="M' + (60 - w) + ' ' + y + 'Q60 ' + (y + 13) + ' ' + (60 + w) + ' ' + y + 'Z" fill="#5a1230" ' + T + '/><path d="M' + (60 - w + 5) + ' ' + (y + 1.200) + 'l3 5 3-4.500zM' + (60 + w - 5) + ' ' + (y + 1.200) + 'l-3 5-3-4.500z" fill="#fff"/>';
  const shine = (x, y) => '<ellipse cx="' + x + '" cy="' + y + '" rx="9" ry="5" fill="#fff" opacity=".45" transform="rotate(-32 ' + x + ' ' + y + ')"/>';
  const mark = (s, x, y, z) => '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + (z || 20) + '" font-weight="900" font-family="sans-serif" fill="' + K + '" stroke="#fff" stroke-width="3.500" paint-order="stroke" stroke-linejoin="round">' + s + '</text>';
  const BODY = [
    /* 史萊姆 */ (f, s) => '<path d="M60 26Q58 14 68 8" ' + L + ' fill="none"/><circle cx="69" cy="7" r="4.500" fill="#fff" ' + T + '/><path d="M14 104Q8 40 60 25Q112 40 106 104Q98 114 88 106Q78 116 68 107Q60 115 50 107Q40 116 31 106Q21 113 14 104Z" fill="' + f + '" ' + L + '/>' + shine(38, 44) + eyes(44, 76, 60) + grin(74, 13) + mark(s, 60, 103),
    /* 小惡魔 */ (f, s) => '<path d="M31 44Q14 34 17 10Q34 16 46 32M89 44Q106 34 103 10Q86 16 74 32" fill="#fff4dc" ' + L + '/><path d="M98 88Q116 86 112 68L118 74M112 68L106 73" ' + L + ' fill="none"/><path d="M40 104V112M80 104V112" stroke="' + K + '" stroke-width="9" stroke-linecap="round"/><circle cx="60" cy="67" r="42" fill="' + f + '" ' + L + '/>' + shine(38, 44) + eyes(44, 76, 60) + grin(73, 14) + mark(s, 60, 103),
    /* 機器人 */ (f, s) => '<path d="M60 26V13" ' + L + '/><circle class="gtwink" cx="60" cy="10" r="5.500" fill="#ff5a4e" ' + T + '/><path d="M20 72H8V88M100 72H112V88" ' + L + ' fill="none"/><circle cx="8" cy="91" r="5" fill="#d7dbe8" ' + T + '/><circle cx="112" cy="91" r="5" fill="#d7dbe8" ' + T + '/><path d="M34 104H50V113H34ZM70 104H86V113H70Z" fill="#8790a8" ' + L + '/><rect x="19" y="26" width="82" height="79" rx="16" fill="' + f + '" ' + L + '/><rect x="28" y="38" width="64" height="38" rx="10" fill="#2d2b52" ' + T + '/>' + shine(34, 33) + eyes(46, 74, 58, 7) + '<path d="M46 71H74" stroke="#7fffd4" stroke-width="2.500" stroke-dasharray="4 3"/>' + mark(s, 60, 98, 19),
    /* 小龍 */ (f, s) => '<path d="M28 74Q4 66 6 42Q20 46 38 62M92 74Q116 66 114 42Q100 46 82 62" fill="#fff4dc" ' + L + '/><path d="M60 11L106 100Q110 110 98 110H22Q10 110 14 100Z" fill="' + f + '" ' + L + '/><path d="M54 21L60 6L66 21M45 38L42 27L52 28M75 38L78 27L68 28" fill="#fff4dc" ' + T + '/>' + shine(46, 48) + eyes(48, 72, 60, 7) + grin(71, 12) + mark(s, 60, 103, 21),
    /* 雙頭 */ (f, s) => '<path d="M18 104Q10 74 26 60Q14 50 18 36Q24 20 40 22Q56 24 58 40H62Q64 24 80 22Q96 20 102 36Q106 50 94 60Q110 74 102 104Q92 114 82 106Q72 115 60 107Q48 115 38 106Q28 114 18 104Z" fill="' + f + '" ' + L + '/><path d="M32 22L28 10M88 22L92 10" ' + L + '/><circle cx="27" cy="9" r="4" fill="#ffe66b" ' + T + '/><circle cx="93" cy="9" r="4" fill="#ffe66b" ' + T + '/>' + shine(28, 36) + eyes(31, 47, 44, 6) + eyes(73, 89, 44, 6) + '<path d="M32 57Q39 63 46 57M74 57Q81 51 88 57" ' + T + ' fill="none"/>' + mark(s, 60, 94, 24),
    /* 鬍子大叔 */ (f, s) => '<path d="M40 106V113M80 106V113" stroke="' + K + '" stroke-width="10" stroke-linecap="round"/><path d="M22 60Q22 22 60 22Q98 22 98 60V92Q98 108 82 108H38Q22 108 22 92Z" fill="' + f + '" ' + L + '/><path d="M34 26L37 6H83L86 26Q60 18 34 26Z" fill="#3a2f63" ' + L + '/><path d="M24 28Q60 14 96 28" ' + L + ' stroke-width="6" fill="none"/>' + eyes(46, 74, 52, 8.500) + '<path d="M55 53H65" ' + T + '/><path d="M60 69Q50 62 34 74Q48 80 60 74Q72 80 86 74Q70 62 60 69Z" fill="#6b3a24" ' + T + '/>' + mark(s, 60, 101),
    /* 骰子 */ (f, s) => '<path d="M60 14L104 34V84L60 108L16 84V34Z" fill="' + f + '" ' + L + '/><path d="M16 34L60 14L104 34L60 54Z" fill="#fff" opacity=".45"/><path d="M16 34L60 54L104 34M60 54V60" ' + T + ' fill="none"/><ellipse cx="60" cy="34" rx="7" ry="4" fill="#d6304a"/>' + eyes(44, 76, 66, 8) + grin(79, 12) + '<circle cx="24" cy="52" r="3" fill="' + K + '"/><circle cx="24" cy="76" r="3" fill="' + K + '"/><circle cx="96" cy="52" r="3" fill="' + K + '"/><circle cx="96" cy="76" r="3" fill="' + K + '"/>' + mark(s, 60, 111, 18),
    /* 毛毛蟲 */ (f, s) => '<circle cx="100" cy="66" r="13" fill="' + f + '" ' + L + '/><circle cx="92" cy="86" r="16" fill="' + f + '" ' + L + '/><circle cx="74" cy="95" r="18" fill="' + f + '" ' + L + '/><path d="M70 112V116M86 110V115M98 101L102 105" ' + L + '/><path d="M32 30Q24 16 14 14M56 27Q58 12 68 8" ' + L + ' fill="none"/><circle cx="13" cy="13" r="4.500" fill="#ffe66b" ' + T + '/><circle cx="69" cy="7" r="4.500" fill="#ffe66b" ' + T + '/><circle cx="45" cy="62" r="36" fill="' + f + '" ' + L + '/>' + shine(28, 42) + '<g transform="translate(-15 -2)">' + eyes(47, 73, 58, 8) + grin(71, 12) + '</g>' + mark(s, 80, 103, 22),
  ];
  /* 六科每一關的名字和身上的符號 */
  const NAMES = {
    chi1: ['主旨獸', '旨'], chi2: ['成語惡魔', '成'], chi3: ['修辭機', '喻'], chi4: ['之乎者也龍', '之'],
    chi5: ['錯字雙頭怪', '字'], chi6: ['病句大叔', '句'], chi7: ['絕對骰子', '必'], chi8: ['古今蟲', '古'],
    eng1: ['時態獸', '-ed'], eng2: ['關鍵字怪', 'key'], eng3: ['連接詞機器人', 'but'], eng4: ['比比龍', '-er'],
    eng5: ['代名詞雙頭怪', 'he'], eng6: ['Do Does 大叔', 'do'], eng7: ['可數骰子', 'a/an'], eng8: ['告示蟲', 'NO'],
    lis1: ['報時怪', '7:45'], lis2: ['疑問惡魔', 'Wh'], lis3: ['反悔機', 'OK'], lis4: ['地點龍', 'at'],
    lis5: ['留言雙頭怪', 'Hi'], lis6: ['天氣大叔', '°C'], lis7: ['算錢怪', '$'], lis8: ['方向蟲', '←→'],
    m1: ['負負獸', '−'], m2: ['藏 X 怪', 'x'], m3: ['打折精', '%'], m4: ['直角龍', '⊿'],
    m5: ['雙胞胎 XY', 'xy'], m6: ['平均大叔', 'avg'], m7: ['骰子鬼', '?'], m8: ['函數蟲', 'f(x)'],
    s1: ['時差怪', '經'], s2: ['五院惡魔', '院'], s3: ['歷史機', '史'], s4: ['供需龍', '價'],
    s5: ['季風雙頭怪', '風'], s6: ['權利大叔', '權'], s7: ['蒸汽怪', '工'], s8: ['機會蟲', '選'],
    n1: ['光合獸', 'CO₂'], n2: ['飆速惡魔', 'v'], n3: ['酸鹼機', 'pH'], n4: ['遺傳龍', 'Aa'],
    n5: ['浮沉雙頭怪', 'D'], n6: ['歐姆大叔', 'Ω'], n7: ['食物鏈怪', '吃'], n8: ['四季蟲', '夏'],
    m9: ['量角怪', '∠'], m10: ['縮放怪', '∽'], m11: ['圓圈怪', '⌒'], m12: ['根號怪', '√'],
    m13: ['次方怪', '10ⁿ'], m14: ['拆解怪', 'x²'], m15: ['拋物線怪', '∪'], m16: ['質數怪', '質'],
    m17: ['排隊怪', '＋d'], m18: ['座標怪', '(x,y)'], m19: ['大小怪', '≧'], m20: ['圖表怪', '▊'],
    n9: ['身體總管', '♥'], n10: ['分類怪', '科'], n11: ['原子怪', 'p⁺'], n12: ['電池怪', 'e⁻'],
    n13: ['板塊怪', '震'], n14: ['鋒面怪', '▲'], n15: ['推推怪', 'N'], n16: ['折射怪', '光'],
    n17: ['月亮怪', '☾'], n18: ['電磁怪', '⚡'], n19: ['酒精怪', 'OH'], s9: ['氣候怪', '☀'],
    s10: ['黃河怪', '河'], s11: ['法律怪', '§'], s12: ['皇帝怪', '帝'], s13: ['時光怪', '西'],
    s14: ['總督怪', '日'], s15: ['人口怪', '老'], s16: ['地圖怪', '北'], s17: ['匯率怪', '匯'],
    s18: ['轉傳怪', '讚'], s19: ['戒嚴怪', '禁'], s20: ['信仰怪', '禱'], s21: ['開墾怪', '墾'],
    s22: ['地名怪', '坑'], s23: ['誘因怪', '賞'], chi9: ['詩仙怪', '月'], chi10: ['對聯怪', '聯'],
    chi11: ['倉頡怪', '象'], eng9: ['變身怪', 'to V'], eng10: ['單字怪', 'abc'], eng11: ['空格怪', '___'],
    lis9: ['看圖怪', '▣'], lis10: ['弦外怪', '？！'],
    m21: ['積木怪', '▱'], m22: ['平衡怪', '△'], m23: ['倍數怪', '：'], n20: ['實驗怪', '試'],
    n21: ['數據怪', '∿'], n22: ['細胞怪', '◎'], n23: ['氣泡怪', 'O₂'], n24: ['星空怪', '★'],
    n25: ['搬運怪', '力'], n26: ['冰塊怪', '冰'], s24: ['親戚怪', '家'], s25: ['投票怪', '票'],
    s26: ['守護怪', '護'], s27: ['憲法怪', '憲'], s28: ['暖化怪', '暖'], s29: ['環遊怪', '洲'],
    s30: ['工廠怪', '廠'], s31: ['海盜怪', '船'], s32: ['圖圖怪', '圖'], chi12: ['標點怪', '；'],
    chi13: ['文筆怪', '筆'], eng12: ['指認怪', 'who'], eng13: ['標題怪', 'T'],
  };
  const SID = ['m', 'chi', 'eng', 'lis', 's', 'n'];
  const nameOf = (cid, title) => (NAMES[cid] ? NAMES[cid][0] : title + '怪');
  /* 每一科從不同的顏色開始輪，換科目時才不會長得一樣 */
  function monster(cid, i, title) {
    const j = Math.max(0, SID.indexOf(cid.replace(/\d+$/, ''))), k = (i + j * 3) % COLOR.length, c = COLOR[k];
    return svg(nameOf(cid, title), '<defs>' + rad('mon' + k, c[0], c[1], c[2]) + '</defs>' + shadow(40) + BODY[i % BODY.length]('url(#mon' + k + ')', NAMES[cid] ? NAMES[cid][1] : '?'));
  }
  /* 魔王：一張會考考卷 */
  const BOSS = { math: ['考卷魔王', '#8e2bd0', '#2d0d52', '0分'], chi: ['文言魔王', '#d0452b', '#520d18', '之乎'], eng: ['字母魔王', '#2b74d0', '#0d2352', 'ABC'], lis: ['回音魔王', '#d02b93', '#4d0d3c', '♪♫'], soc: ['時空魔王', '#c98a1c', '#4f2a08', '史地'], sci: ['元素魔王', '#1ca68a', '#083f3c', 'H₂O'] };
  const bossName = sid => (BOSS[sid] || BOSS.math)[0];
  const boss = sid => { const x = BOSS[sid] ? sid : 'math', B = BOSS[x]; return svg(B[0], '<defs>' + lin('bpaper', '#fffef6', '#efe0b8') + lin('bcape' + x, B[1], B[2]) + lin('bhorn', '#ff7a5c', '#a3142a') + '</defs>' + shadow(46)
    + '<path class="gwave" d="M24 46Q2 76 4 112Q18 104 28 112L92 112Q102 104 116 112Q118 76 96 46Z" fill="url(#bcape' + x + ')" ' + L + '/><path d="M32 30Q12 24 10 2Q28 4 46 20M88 30Q108 24 110 2Q92 4 74 20" fill="url(#bhorn)" ' + L + '/>'
    + '<path d="M22 18Q60 12 98 18V104L88 97L78 107L68 98L60 108L51 98L42 107L32 97L22 104Z" fill="url(#bpaper)" ' + L + '/><path d="M31 27H60M31 34H52" stroke="#a99f84" stroke-width="2.500" stroke-linecap="round"/><g transform="rotate(-9 80 32)">' + '<ellipse cx="80" cy="31" rx="15" ry="9.500" fill="none" stroke="#e5342b" stroke-width="2.200"/><text x="80" y="36.500" text-anchor="middle" font-size="14" font-weight="900" font-family="sans-serif" fill="#e5342b">' + B[3] + '</text></g>'
    + eyes(45, 75, 59, 9) + '<path d="M36 78Q60 70 84 78Q80 95 60 95Q40 95 36 78Z" fill="#5a1230" ' + L + '/><path d="M42 77l4 7 4-8.500zM56 74l4 8 4-8zM70 75.500l4 8.500 4-7zM50 93.500l3.500-6 3.500 7zzM63 94.500l3.500-7 3.500 6z" fill="#fff"/>'); };
  /* 錯題怪：身上有叉叉的幽靈 */
  const wrong = () => svg('錯題怪', '<defs>' + lin('wgh', '#ffffff', '#b9b0ef') + '</defs>' + shadow(30) + '<path d="M22 100V56Q22 14 60 14Q98 14 98 56V100Q90 110 80 100Q70 112 60 101Q50 112 40 100Q30 110 22 100Z" fill="url(#wgh)" ' + L + '/>' + '<path d="M22 66Q10 66 8 78M98 66Q110 66 112 78" ' + L + ' fill="none"/>' + shine(40, 30) + eyes(45, 75, 50, 8.500) + '<ellipse cx="60" cy="66" rx="5" ry="6" fill="#5a1230" ' + T + '/><path d="M51 78L69 94M69 78L51 94" stroke="#e5342b" stroke-width="6.500" stroke-linecap="round"/>');

  /* 禮物盒 */
  const gift = () => svg('禮物', '<defs>' + lin('gbox', '#ff8cc0', '#d63a7c') + lin('glid', '#ffb3d6', '#f0559a') + lin('grib', '#fff0a0', '#f2a900') + '</defs>' + shadow(38) + '<path d="M22 56H98V108H22Z" fill="url(#gbox)" ' + L + '/><path d="M15 38H105V58H15Z" fill="url(#glid)" ' + L + '/><path d="M52 38H68V108H52Z" fill="url(#grib)" ' + L + '/><path d="M60 38Q34 34 32 20Q34 6 48 14Q58 22 60 38Q62 22 72 14Q86 6 88 20Q86 34 60 38Z" fill="url(#grib)" ' + L + '/><path class="gtwink" d="M104 8l2.500 7 7 2.500-7 2.500-2.500 7-2.500-7-7-2.500 7-2.500z" fill="#ffe66b" ' + T + '/>');

  /* ---- 寵物：同一個圓身體，加上不同的耳朵、嘴巴和配件 ---- */
  const PBODY = 'M22 80Q20 36 60 36Q100 36 98 80Q96 111 60 111Q24 111 22 80Z';
  const feet = c => '<ellipse cx="44" cy="110" rx="11" ry="6" fill="' + c + '" ' + T + '/><ellipse cx="76" cy="110" rx="11" ry="6" fill="' + c + '" ' + T + '/>';
  const pface = (y, mouth) => [43, 77].map(x => '<ellipse cx="' + x + '" cy="' + y + '" rx="7" ry="8.500" fill="' + K + '"/><circle cx="' + (x + 2.500) + '" cy="' + (y - 3) + '" r="2.800" fill="#fff"/><circle cx="' + (x - 2.500) + '" cy="' + (y + 3.500) + '" r="1.400" fill="#fff"/>').join('')
    + '<ellipse cx="31" cy="' + (y + 11) + '" rx="6" ry="3.600" fill="#ff7d8a" opacity=".55"/><ellipse cx="89" cy="' + (y + 11) + '" rx="6" ry="3.600" fill="#ff7d8a" opacity=".55"/>'
    + (mouth || '<path d="M54 ' + (y + 8) + 'Q57 ' + (y + 13) + ' 60 ' + (y + 8) + 'Q63 ' + (y + 13) + ' 66 ' + (y + 8) + '" ' + T + ' fill="none"/>');
  const beak = (y, c) => '<path d="M52 ' + y + 'Q60 ' + (y - 5) + ' 68 ' + y + 'L60 ' + (y + 10) + 'Z" fill="' + c + '" ' + T + '/>';
  const belly = c => '<ellipse cx="60" cy="96" rx="22" ry="13" fill="' + c + '" opacity=".85"/>';
  /* 每隻：[淺、中、深色, 身體後面, 身體前面] */
  const PET = {
    cat: [['#ffffff', '#dfe8ff', '#9fb4ea'], c => '<path class="gwave" d="M94 98Q116 96 110 74" stroke="#9fb4ea" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M26 56L24 18L52 38M94 56L96 18L68 38" fill="' + c + '" ' + L + '/><path d="M31 44L30 27L43 37M89 44L90 27L77 37" fill="#ffb3c4"/>', () => '<path d="M23 88Q60 98 97 88Q95 111 60 111Q25 111 23 88Z" fill="#4f8dff" ' + T + '/><path d="M52 38V48M60 36V49M68 38V48" stroke="#9fb4ea" stroke-width="3" stroke-linecap="round"/><path d="M10 72L24 75M10 82L24 81M110 72L96 75M110 82L96 81" stroke="' + K + '" stroke-width="2" stroke-linecap="round"/>' + pface(68)],
    octo: [['#e9d2ff', '#a877f2', '#5a2fae'], c => '<path d="M28 88Q10 98 14 112Q24 116 30 104M44 98Q34 116 44 118Q54 116 52 102M68 102Q66 116 76 118Q86 116 76 98M92 88Q110 98 106 112Q96 116 90 104" fill="' + c + '" ' + L + '/>', () => '<path d="M60 20Q70 32 66 40Q60 45 54 40Q50 32 60 20Z" fill="#2c1b5a" ' + T + '/><circle cx="36" cy="52" r="4" fill="#fff" opacity=".5"/><circle cx="45" cy="46" r="2.500" fill="#fff" opacity=".5"/>' + pface(72, '<circle cx="60" cy="83" r="4" fill="#5a1230" ' + T + '/>')],
    chick: [['#fffbd0', '#ffe04a', '#f0a51c'], c => '<path d="M56 38Q44 22 52 12Q60 18 60 30Q62 14 74 14Q76 26 64 38Z" fill="#ff8a3c" ' + L + '/><path class="gwave" d="M24 76Q6 78 8 94Q20 98 28 90M96 76Q114 78 112 94Q100 98 92 90" fill="' + c + '" ' + L + '/>' + feet('#ff8a3c'), () => belly('#fffbe6') + pface(66, beak(74, '#ff8a3c'))],
    turtle: [['#e2ffc9', '#8ddb6d', '#3f9a4b'], () => '<path d="M8 88Q10 26 60 24Q110 26 112 88Q60 104 8 88Z" fill="#3a7d5c" ' + L + '/><path d="M30 34V86M60 24V90M90 34V86M12 60H108" stroke="#255640" stroke-width="3"/>' + feet('#8ddb6d'), () => '<rect x="42" y="90" width="36" height="16" rx="4" fill="#22352c" ' + T + '/><text x="60" y="102" text-anchor="middle" font-size="11" font-weight="900" font-family="monospace" fill="#a6ff9c">1+1=2</text>' + pface(66)],
    fox: [['#ffd9a8', '#ff9440', '#cf5413'], c => '<path class="gwave" d="M92 96Q118 100 114 62Q104 58 96 74Q90 84 88 90Z" fill="' + c + '" ' + L + '/><path d="M114 62Q104 58 99 69L112 74Z" fill="' + K + '"/><path d="M24 62L20 14L54 38M96 62L100 14L66 38" fill="' + c + '" ' + L + '/><path d="M20 14L22 30L32 22M100 14L98 30L88 22" fill="' + K + '"/>' + feet('#7a3413'), () => '<path d="M23 78Q40 74 60 92Q80 74 97 78Q95 111 60 111Q25 111 23 78Z" fill="#fff6ea"/>' + pface(66, '<ellipse cx="60" cy="78" rx="5" ry="3.600" fill="' + K + '"/><path d="M60 81V86" ' + T + '/>')],
    bunny: [['#ffffff', '#ffe3ec', '#f0a3bd'], c => '<path d="M40 42Q22 10 34 0Q48 -2 54 38M80 42Q98 10 86 0Q72 -2 66 38" fill="' + c + '" ' + L + '/><path d="M42 34Q34 14 38 8Q46 12 49 34M78 34Q86 14 82 8Q74 12 71 34" fill="#ff9dbb"/>' + feet('#ffe3ec'), () => '<rect x="40" y="88" width="40" height="19" rx="3" fill="#58c7f3" ' + T + '/><path d="M60 88V107M46 94H55M46 100H55M65 94H74M65 100H74" stroke="#fff" stroke-width="2"/>' + pface(66)],
    penguin: [['#7f9cf0', '#33479b', '#161f52'], () => '<path class="gwave" d="M24 70Q4 80 10 98Q22 96 28 86M96 70Q116 80 110 98Q98 96 92 86" fill="#26357c" ' + L + '/>' + feet('#ffb02e'), () => '<path d="M30 74Q30 50 46 50Q56 50 60 58Q64 50 74 50Q90 50 90 74Q90 108 60 108Q30 108 30 74Z" fill="#fff"/><path d="M26 88Q60 102 94 88L93 97Q60 110 27 97Z" fill="#ef4056" ' + T + '/><path d="M74 96L86 112L70 110Z" fill="#ef4056" ' + T + '/>' + pface(68, beak(75, '#ffb02e'))],
    unicorn: [['#ffffff', '#f3e8ff', '#bfa2ec'], c => '<path class="gwave" d="M92 92Q118 88 112 112Q100 116 90 104Z" fill="url(#pmane)" ' + L + '/><path d="M28 54L24 24L48 40M92 54L96 24L72 40" fill="' + c + '" ' + L + '/>' + feet('#bfa2ec'), () => '<path d="M60 -2L69 36H51Z" fill="url(#pgold)" ' + L + '/><path d="M55 22L66 17M53 31L67 25" stroke="#c98a00" stroke-width="2"/><path d="M66 36Q92 34 100 66Q104 84 98 92Q90 74 84 62Q76 48 62 46Z" fill="url(#pmane)" ' + T + '/>' + belly('#fff') + pface(70)],
    owl: [['#e8c79c', '#a9713f', '#5c3517'], () => '<path d="M26 58L20 24L48 40M94 58L100 24L72 40" fill="#7a4a24" ' + L + '/><path class="gwave" d="M22 74Q6 88 16 106Q28 104 30 92M98 74Q114 88 104 106Q92 104 90 92" fill="#7a4a24" ' + L + '/>' + feet('#ffb02e'), () => '<path d="M38 94Q42 100 46 94Q50 100 54 94Q58 100 62 94Q66 100 70 94Q74 100 78 94M44 102Q48 108 52 102Q56 108 60 102Q64 108 68 102Q72 108 76 102" stroke="#f6e2c4" stroke-width="2.500" fill="none"/><circle cx="43" cy="66" r="16" fill="#fff" ' + L + '/><circle cx="77" cy="66" r="16" fill="#fff" ' + L + '/><path d="M59 64H61" ' + L + '/>' + pface(66, beak(78, '#ffb02e'))],
    panda: [['#ffffff', '#f4f4fa', '#b9bdd6'], () => '<circle cx="28" cy="42" r="14" fill="#2a2838" ' + L + '/><circle cx="92" cy="42" r="14" fill="#2a2838" ' + L + '/>' + feet('#2a2838'), () => '<ellipse cx="42" cy="68" rx="13" ry="15" fill="#2a2838" transform="rotate(20 42 68)"/><ellipse cx="78" cy="68" rx="13" ry="15" fill="#2a2838" transform="rotate(-20 78 68)"/><circle cx="43" cy="67" r="7" fill="#fff"/><circle cx="77" cy="67" r="7" fill="#fff"/>' + pface(67) + '<path d="M22 88Q34 84 44 96M98 88Q86 84 76 96" stroke="#2a2838" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M46 104L78 88" stroke="#5fb04c" stroke-width="5" stroke-linecap="round"/><path d="M74 90Q78 78 90 80Q86 90 76 91Z" fill="#7fd36a" ' + T + '/>'],
    dragon: [['#ffe08a', '#ff6a3d', '#a8142e'], c => '<g class="gwave"><path d="M30 74Q2 62 4 34Q20 34 26 46Q34 42 40 56Z" fill="url(#pgold)" ' + L + '/><path d="M90 74Q118 62 116 34Q100 34 94 46Q86 42 80 56Z" fill="url(#pgold)" ' + L + '/></g><path d="M42 40Q30 26 34 8Q48 14 54 36M78 40Q90 26 86 8Q72 14 66 36" fill="#fff3c9" ' + L + '/><path class="gwave" d="M90 100Q116 108 114 90L118 96M114 90L108 95" ' + L + ' stroke-width="6" fill="none"/>' + feet('#a8142e'), () => '<path d="M52 38L60 24L68 38Z" fill="url(#pgold)" ' + T + '/><path d="M40 90Q60 84 80 90Q80 109 60 110Q40 109 40 90Z" fill="#ffe9a8" ' + T + '/><path d="M41 97H79M44 104H76" stroke="#e0a83c" stroke-width="2"/>' + pface(68, '<path d="M50 80Q60 90 70 80" ' + T + ' fill="none"/><path d="M53 82l2.500 5 2.500-3.500zM67 82l-2.500 5-2.500-3.500z" fill="#fff"/>')],
    whale: [['#8fb4ff', '#3a4fc4', '#141a5c'], c => '<path class="gwave" d="M94 92Q104 84 104 70Q92 68 92 58Q106 56 111 64Q118 58 120 66Q120 90 96 104Z" fill="' + c + '" ' + L + '/><path class="gtwink" d="M60 38V24M60 24Q50 8 40 18M60 24Q70 8 80 18" stroke="#9fe3ff" stroke-width="5" stroke-linecap="round" fill="none"/>', () => '<path d="M24 90Q60 102 96 90Q92 111 60 111Q28 111 24 90Z" fill="#dfe8ff"/><path d="M40 98V108M52 101V110M68 101V110M80 98V108" stroke="#a9b8ee" stroke-width="2"/><g class="gtwink" fill="#ffe66b"><path d="M60 46l1.800 4.200 4.200 1.800-4.200 1.800-1.800 4.200-1.800-4.200-4.200-1.800 4.200-1.800z"/><circle cx="36" cy="50" r="1.800"/><circle cx="82" cy="48" r="2.200"/><circle cx="90" cy="60" r="1.500"/></g>' + pface(74)],
  };
  PET.mole = [['#e0b48a', '#9a6238', '#5a3216'], () => '', () => '<path d="M40 44Q60 26 80 44Q82 52 60 50Q38 52 40 44Z" fill="#ffd34d" ' + T + '/><circle cx="60" cy="38" r="5" fill="#fff" ' + T + '/>' + belly('#f0d3b0') + pface(68, '<ellipse cx="60" cy="78" rx="9" ry="6" fill="#ff8fa0" ' + T + '/><path d="M55 86H65V93H55ZM60 86V93" fill="#fff" ' + T + '/>') + '<path d="M16 96Q22 84 32 92M104 96Q98 84 88 92" stroke="#ff8fa0" stroke-width="9" stroke-linecap="round" fill="none"/>'];
  const PNAME = { mole: '地鼠', cat: '橡皮擦貓', octo: '墨水章魚', chick: '便條小雞', turtle: '計算機龜', fox: '鉛筆狐狸', bunny: '筆記本兔', penguin: '圓規企鵝', unicorn: '彩虹獨角獸', owl: '貓頭鷹博士', panda: '早自習熊貓', dragon: '金榜小龍', whale: '星空鯨魚' };
  function pet(id, shiny) {
    const [c, back, front] = PET[id], f = 'url(#pet' + id + ')';
    return svg(PNAME[id] + (shiny ? '（閃亮版）' : ''), '<defs>' + rad('pet' + id, c[0], c[1], c[2]) + lin('pgold', '#fff0a0', '#f2a900') + lin('pmane', '#ff9ad5', '#6ab8ff') + '<radialGradient id="pglow"><stop offset="0" stop-color="#fff3a0"/><stop offset=".6" stop-color="#ffd84d" stop-opacity=".5"/><stop offset="1" stop-color="#ffd84d" stop-opacity="0"/></radialGradient></defs>'
      + (shiny ? '<circle cx="60" cy="68" r="62" fill="url(#pglow)"/>' : '') + shadow(32) + back(f) + '<path d="' + PBODY + '" fill="' + f + '" ' + L + '/>' + front(f)
      + (shiny ? '<g class="gtwink" fill="#ffe66b" ' + T + '><path d="M14 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM106 20l2.500 6 6 2.500-6 2.500-2.500 6-2.500-6-6-2.500 6-2.500z"/></g>' : ''));
  }

  /* 寶箱：木、銀、金，open 是打開的樣子 */
  const CHEST = { wood: ['木寶箱', '#d99a5b', '#8a4f22', '#c9d0de', '#7d879e'], silver: ['銀寶箱', '#eef3ff', '#93a3c9', '#5f8dff', '#2a4bb8'], gold: ['金寶箱', '#fff0a0', '#e99a00', '#ff6f7d', '#b81f4b'] };
  function box(kind, open) {
    const c = CHEST[kind], b = 'url(#cx' + kind + ')', m = 'url(#cm' + kind + ')';
    return svg(c[0] + (open ? '（打開了）' : ''), '<defs>' + lin('cx' + kind, c[1], c[2]) + lin('cm' + kind, c[3], c[4]) + '<radialGradient id="cglow"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffe066" stop-opacity=".75"/><stop offset="1" stop-color="#ffd84d" stop-opacity="0"/></radialGradient></defs>' + shadow(46)
      + (open ? '<path d="M18 40Q18 6 60 6Q102 6 102 40L98 48H22Z" fill="' + b + '" ' + L + '/><path d="M26 42Q28 16 60 16Q92 16 94 42Z" fill="#33204a" opacity=".55"/><ellipse cx="60" cy="48" rx="56" ry="38" fill="url(#cglow)"/><path class="gtwink" d="M60 14l4 11 11 4-11 4-4 11-4-11-11-4 11-4zM30 24l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM92 20l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff" ' + T + '/>'
        : '<path d="M14 62Q14 22 60 22Q106 22 106 62Z" fill="' + b + '" ' + L + '/><path d="M24 50Q30 32 48 29" stroke="#fff" stroke-width="5" opacity=".6" fill="none" stroke-linecap="round"/><path d="M30 28V62M90 28V62" stroke="' + K + '" stroke-width="14"/><path d="M30 28V62M90 28V62" stroke="' + m + '" stroke-width="9"/><path d="M30 28V62M90 28V62" stroke="' + c[3] + '" stroke-width="8"/>')
      + '<path d="M12 60H108V104Q108 112 100 112H20Q12 112 12 104Z" fill="' + b + '" ' + L + '/><path d="M12 76H108" stroke="' + K + '" stroke-width="2" opacity=".35"/><rect x="24" y="60" width="12" height="52" fill="' + m + '" ' + T + '/><rect x="84" y="60" width="12" height="52" fill="' + m + '" ' + T + '/><rect x="47" y="' + (open ? 62 : 52) + '" width="26" height="28" rx="6" fill="' + m + '" ' + L + '/><circle cx="60" cy="' + (open ? 73 : 63) + '" r="4" fill="' + K + '"/><path d="M60 ' + (open ? 73 : 63) + 'V' + (open ? 82 : 72) + '" ' + L + '/>');
  }
  /* 小圖示：金幣、星塵、遊戲券、經驗值 */
  const ICON = {
    coin: ['金幣', '<circle cx="60" cy="62" r="46" fill="url(#ihgold)" ' + L + ' stroke-width="6"/><circle cx="60" cy="62" r="33" fill="none" stroke="#c98a00" stroke-width="5"/><path d="M60 40L66 55L82 56L70 66L74 82L60 73L46 82L50 66L38 56L54 55Z" fill="#fff8d0"/>'],
    dust: ['星塵', '<path d="M60 6L74 46L114 60L74 74L60 116L46 74L6 60L46 46Z" fill="url(#ihdust)" ' + L + ' stroke-width="6"/><path d="M60 34L66 54L84 60L66 66L60 86L54 66L36 60L54 54Z" fill="#fff" opacity=".8"/>'],
    more: ['更多', [[14, 16, '#ff9a8a'], [64, 16, '#ffd34d'], [14, 66, '#8edb74'], [64, 66, '#8fb8ff']].map(([x, y, c]) => '<rect x="' + x + '" y="' + y + '" width="42" height="42" rx="13" fill="' + c + '" ' + L + ' stroke-width="6"/>').join('')],
    find: ['診斷', '<path d="M76 78L106 108" stroke="' + K + '" stroke-width="19" stroke-linecap="round"/><path d="M80 82L104 106" stroke="#ff9a8a" stroke-width="9" stroke-linecap="round"/><circle cx="50" cy="52" r="37" fill="#dff3ff" ' + L + ' stroke-width="6"/><path d="M33 53L46 66L69 38" fill="none" stroke="#2f9e55" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>'],
    pen: ['作文', '<rect x="14" y="14" width="78" height="98" rx="12" fill="#fff" ' + L + ' stroke-width="6"/><path d="M30 40H74M30 58H74M30 76H54" stroke="#b9c4e8" stroke-width="6" stroke-linecap="round"/><path d="M96 32L112 48L66 96L46 102L51 81Z" fill="url(#ihgold)" ' + L + ' stroke-width="5"/>'],
    chart: ['報告', '<path d="M12 110H110" ' + L + ' stroke-width="7"/><rect x="20" y="70" width="22" height="38" rx="6" fill="#8fb8ff" ' + L + ' stroke-width="5"/><rect x="50" y="46" width="22" height="62" rx="6" fill="#ffd34d" ' + L + ' stroke-width="5"/><rect x="80" y="18" width="22" height="90" rx="6" fill="#8edb74" ' + L + ' stroke-width="5"/>'],
    plan: ['計畫', '<rect x="12" y="22" width="96" height="88" rx="14" fill="#fff" ' + L + ' stroke-width="6"/><path d="M12 48V36Q12 22 26 22H94Q108 22 108 36V48Z" fill="url(#ihtix)" ' + L + ' stroke-width="6"/><path d="M36 12V30M84 12V30" ' + L + ' stroke-width="8"/><path d="M36 78L52 92L84 62" fill="none" stroke="#2f9e55" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>'],
    flag: ['目標', '<path d="M12 110Q60 82 108 110Z" fill="#8edb74" ' + L + ' stroke-width="6"/><path d="M50 98V12" ' + L + ' stroke-width="8"/><path d="M54 14H102L88 34L102 54H54Z" fill="url(#ihtix)" ' + L + ' stroke-width="6"/>'],
    talk: ['AI 家教', '<path d="M12 18H108V84H62L38 108V84H12Z" fill="#c9b0ff" ' + L + ' stroke-width="6"/><circle cx="38" cy="52" r="7" fill="' + K + '"/><circle cx="60" cy="52" r="7" fill="' + K + '"/><circle cx="82" cy="52" r="7" fill="' + K + '"/>'],
    book: ['說明', '<path d="M60 26Q38 12 10 20V100Q38 92 60 106Q82 92 110 100V20Q82 12 60 26Z" fill="#fff" ' + L + ' stroke-width="6"/><path d="M60 26V106" ' + L + '/><path d="M22 40Q38 37 50 43M22 56Q38 53 50 59M22 72Q38 69 50 75M98 40Q82 37 70 43M98 56Q82 53 70 59" stroke="#5b8cff" stroke-width="5" stroke-linecap="round" fill="none"/>'],
    cards: ['卡片', '<g transform="rotate(-12 44 62)"><rect x="14" y="22" width="52" height="74" rx="8" fill="url(#ihdust)" ' + L + ' stroke-width="5"/><text x="40" y="70" text-anchor="middle" font-size="34" font-weight="900" font-family="sans-serif" fill="#fff">?</text></g><g transform="rotate(10 80 64)"><rect x="54" y="26" width="52" height="74" rx="8" fill="#fff" ' + L + ' stroke-width="5"/><text x="80" y="72" text-anchor="middle" font-size="24" font-weight="900" font-family="sans-serif" fill="#2343ff">Aa</text></g>'],
    calc: ['計算', '<rect x="22" y="8" width="76" height="106" rx="12" fill="url(#ihtix)" ' + L + ' stroke-width="5"/><rect x="33" y="20" width="54" height="24" rx="4" fill="#d9ffe9" ' + T + '/><text x="82" y="39" text-anchor="end" font-size="18" font-weight="900" font-family="monospace" fill="#1c4a34">−3×4</text>' + [0, 1, 2].map(y => [0, 1, 2].map(x => '<rect x="' + (33 + x * 19) + '" y="' + (54 + y * 18) + '" width="15" height="13" rx="3" fill="' + (x === 2 ? '#ffd34d' : '#fff') + '" ' + T + '/>').join('')).join('')],
    tix: ['遊戲券', '<g transform="rotate(-14 60 62)"><path d="M8 34H112V52Q100 54 100 62Q100 70 112 72V92H8V72Q20 70 20 62Q20 54 8 52Z" fill="url(#ihtix)" ' + L + ' stroke-width="6"/><path d="M82 38V88" stroke="#fff" stroke-width="4" stroke-dasharray="6 6"/><path d="M50 44L55 56L68 57L58 65L61 78L50 71L39 78L42 65L32 57L45 56Z" fill="#fff"/></g>'],
  };
  const icon = k => svg(ICON[k][0], '<defs>' + lin('ihgold', '#fff0a0', '#f2a900') + lin('ihdust', '#c9b0ff', '#6a4bff') + lin('ihtix', '#ff9a8a', '#e0364f') + '</defs>' + ICON[k][1]);

  /* 裝備：形狀看是哪一種，顏色看第幾階（gear.js 的 RANKS）；0 是還沒有，只畫灰色輪廓 */
  const METAL = [['#e9e6df', '#cfcabd'], ['#d9a066', '#8a5a34'], ['#c3ccd8', '#76859a'], ['#ffffff', '#b9c6da'], ['#fff0a0', '#f2a900'], ['#d8fbff', '#3fbfe8'], ['#ffb3f0', '#a13bff']];
  const EQUIP = {
    pen: f => '<g transform="rotate(38 60 62)"><path d="M46 14H74V84L60 114L46 84Z" fill="' + f + '" ' + L + '/><path d="M46 14Q46 4 60 4Q74 4 74 14V24H46Z" fill="#ff8a7a" ' + L + '/><path d="M46 84H74L60 114Z" fill="#ffe6cf" ' + L + '/><path d="M55 103L60 114L65 103Z" fill="' + K + '"/><path d="M55 28V80" stroke="#fff" stroke-width="4" opacity=".6" stroke-linecap="round"/></g>',
    armor: f => '<path d="M60 8Q82 22 104 22Q106 82 60 114Q14 82 16 22Q38 22 60 8Z" fill="' + f + '" ' + L + ' stroke-width="5"/><path d="M60 24Q75 33 90 34Q90 76 60 98Z" fill="#fff" opacity=".35"/><path d="M60 40L66 55L82 56L70 66L74 82L60 73L46 82L50 66L38 56L54 55Z" fill="#fff" ' + T + '/>',
    charm: f => '<path d="M28 8Q60 62 92 8" fill="none" ' + L + ' stroke-width="6"/><circle cx="60" cy="74" r="37" fill="' + f + '" ' + L + ' stroke-width="5"/><path d="M60 50L67 67L84 74L67 81L60 98L53 81L36 74L53 67Z" fill="#fff" ' + T + '/>',
  };
  const equip = (slot, rank) => { const id = 'ieq' + rank; return svg('', '<defs>' + lin(id, ...METAL[rank]) + '</defs><g' + (rank ? '' : ' opacity=".55"') + '>' + EQUIP[slot]('url(#' + id + ')') + '</g>').replace('role="img" aria-label=""', 'aria-hidden="true"'); };

  /* 地圖旁邊的裝飾：每一科不同 */
  const PROP = {
    math: '<rect x="54" y="78" width="12" height="34" fill="#7a4d2e" ' + T + '/><circle cx="40" cy="62" r="24" fill="#4fae55" ' + T + '/><circle cx="80" cy="62" r="24" fill="#4fae55" ' + T + '/><circle cx="60" cy="42" r="28" fill="#74cf6a" ' + T + '/>',
    chi: '<path d="M44 112V20M66 112V6M86 112V34" stroke="' + K + '" stroke-width="13"/><path d="M44 111V21M66 111V7M86 111V35" stroke="#6fbf5a" stroke-width="8"/><path d="M39 50H49M39 80H49M61 36H71M61 68H71M61 96H71M81 60H91M81 88H91" stroke="#3f8a3c" stroke-width="3"/><path d="M66 24Q84 10 100 20Q86 32 66 26ZM44 40Q26 26 12 36Q26 48 44 42ZM86 50Q104 42 114 52Q102 62 86 54Z" fill="#8edb74" ' + T + '/>',
    eng: '<path d="M56 112V40H64V112Z" fill="#8a5a34" ' + T + '/><path d="M24 26H92L106 40L92 54H24Z" fill="#fff" ' + L + '/><path d="M96 62H36L24 74L36 86H96Z" fill="#ffd34d" ' + L + '/><text x="60" y="46" text-anchor="middle" font-size="17" font-weight="900" font-family="sans-serif" fill="' + K + '">ABC</text><text x="64" y="80" text-anchor="middle" font-size="15" font-weight="900" font-family="sans-serif" fill="' + K + '">GO!</text>',
    lis: '<path d="M50 112Q54 84 50 66H70Q66 84 72 112Z" fill="#fff3e0" ' + L + '/><path d="M14 68Q14 22 60 20Q106 22 106 68Q60 80 14 68Z" fill="#ff7fb2" ' + L + '/><circle cx="40" cy="44" r="8" fill="#fff"/><circle cx="72" cy="38" r="10" fill="#fff"/><circle cx="86" cy="58" r="6" fill="#fff"/><circle cx="54" cy="62" r="5" fill="#fff"/>',
    soc: '<path d="M26 100H94V112H26ZM32 26H88V38H32Z" fill="#efe0c0" ' + L + '/><path d="M38 38H82V100H38Z" fill="#fff6e0" ' + L + '/><path d="M49 40V98M60 40V98M71 40V98" stroke="#cdb98c" stroke-width="4"/>',
    sci: '<path d="M36 112L22 74L38 50L54 76L50 112Z" fill="#7fe8e0" ' + L + '/><path d="M54 112L46 48L64 12L84 48L76 112Z" fill="#4fc3d9" ' + L + '/><path d="M80 112L82 78L96 62L108 84L98 112Z" fill="#a3f0d8" ' + L + '/><path d="M64 12L62 112M38 50L38 112" stroke="#fff" stroke-width="3" opacity=".7"/>',
  };
  const prop = sid => svg('', PROP[sid] || PROP.math).replace('role="img" aria-label=""', 'aria-hidden="true"');

  /* ---- 場景：草原、沙漠、雪山、夜森林輪流，魔王在城堡 ---- */
  const tree = (x, y, z, a, b) => '<g transform="translate(' + x + ' ' + y + ') scale(' + z + ')"><rect x="-4" y="-14" width="8" height="16" fill="#7a4d2e"/><circle cx="-12" cy="-24" r="14" fill="' + b + '"/><circle cx="12" cy="-24" r="14" fill="' + b + '"/><circle cx="0" cy="-34" r="17" fill="' + a + '"/></g>';
  const pine = (x, y, z, a, b) => '<g transform="translate(' + x + ' ' + y + ') scale(' + z + ')"><rect x="-4" y="-8" width="8" height="10" fill="#5a3b2a"/><path d="M0 -64L20 -30H-20Z" fill="' + a + '"/><path d="M0 -46L26 -8H-26Z" fill="' + b + '"/></g>';
  const cloud = (x, y, z) => '<g class="gcloud" fill="#fff" opacity=".85"><g transform="translate(' + x + ' ' + y + ') scale(' + z + ')"><ellipse rx="30" ry="11"/><circle cx="-10" cy="-8" r="12"/><circle cx="9" cy="-10" r="15"/></g></g>';
  const stars = n => Array.from({ length: n }, (_, i) => '<circle cx="' + (i * 97 % 600) + '" cy="' + (i * 53 % 105 + 6) + '" r="' + (i % 3 ? 1.1 : 1.900) + '" fill="#fff" opacity="' + (i % 2 ? .55 : .9) + '"/>').join('');
  const SCENE = [
    ['#7fd0ff', '#e3f7ff', '<circle cx="500" cy="42" r="24" fill="#fff3b0"/><circle cx="500" cy="42" r="36" fill="#fff3b0" opacity=".35"/>' + cloud(130, 46, 1) + cloud(350, 34, .75) + '<path d="M0 134Q90 74 200 126Q310 70 420 122Q520 84 600 126V200H0Z" fill="#a6dd8a"/><path d="M0 152Q150 118 300 146T600 144V200H0Z" fill="#7cc567"/>' + tree(70, 146, .85, '#5fb653', '#3f9443') + tree(250, 142, .6, '#5fb653', '#3f9443') + tree(545, 146, .95, '#5fb653', '#3f9443'), '#6ab856', '#3f8a40'],
    ['#ffb26b', '#fff0c4', '<circle cx="110" cy="56" r="28" fill="#fff6cf"/><path d="M330 142L420 58L510 142Z" fill="#e3a95c"/><path d="M420 58L510 142H440Z" fill="#c0803d"/><path d="M450 142L520 84L590 142Z" fill="#d99a4e"/><path d="M0 138Q120 104 260 138T600 134V200H0Z" fill="#f1c878"/>' + '<g stroke="#3f8f52" stroke-width="11" stroke-linecap="round" fill="none"><path d="M205 146V98M205 126H187V110M205 120H223V104"/></g>', '#e6b562', '#b97a35'],
    ['#8fb8f0', '#eef6ff', '<path d="M-20 146L110 38L230 146Z" fill="#9db7dc"/><path d="M110 38L146 70L128 78L110 66L92 80L76 66Z" fill="#fff"/><path d="M330 146L460 28L620 146Z" fill="#86a4d0"/><path d="M460 28L504 60L482 74L460 58L438 76L420 64Z" fill="#fff"/><path d="M0 146Q150 122 300 142T600 138V200H0Z" fill="#dcebfb"/>' + pine(270, 148, .85, '#e8f4ff', '#4f8f8a') + pine(330, 150, .6, '#e8f4ff', '#4f8f8a') + pine(40, 150, .75, '#e8f4ff', '#4f8f8a'), '#f3f9ff', '#a9c4e4'],
    ['#1d2560', '#6a5cb0', stars(34) + '<circle cx="470" cy="44" r="24" fill="#fff4c9"/><circle cx="480" cy="38" r="21" fill="#2b3070"/><path d="M0 140Q160 104 320 138T600 130V200H0Z" fill="#2f4a66"/>' + pine(60, 148, 1.050, '#2f6b62', '#1f4c4a') + pine(120, 150, .7, '#2f6b62', '#1f4c4a') + pine(540, 148, 1.100, '#2f6b62', '#1f4c4a') + pine(250, 146, .6, '#2f6b62', '#1f4c4a'), '#3f7a5c', '#1d4238'],
    ['#2a0f3d', '#c2425a', stars(20) + '<circle cx="120" cy="50" r="28" fill="#ffcf9a"/><g fill="#22102f"><path d="M350 150V78H372V64H384V78H396V64H408V78H430V150Z"/><path d="M438 150V48H452V34H464V48H478V34H490V48H504V150Z"/><path d="M512 150V84H526V72H538V84H556V150Z"/><path d="M436 36L471 4L506 36Z"/></g><g fill="#ffd76b"><rect x="462" y="66" width="16" height="22" rx="8"/><rect x="384" y="94" width="12" height="16" rx="6"/><rect x="528" y="98" width="11" height="15" rx="5"/></g><path d="M0 146Q160 126 320 144T600 142V200H0Z" fill="#4a2444"/>', '#6b3a57', '#38182f'],
  ];
  function scene(i) { // i 是第幾關；-1 是魔王
    const k = i < 0 ? 4 : i % 4, s = SCENE[k];
    return '<svg viewBox="0 0 600 200" width="100%" height="100%" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>' + lin('sky' + k, s[0], s[1]) + lin('gnd' + k, s[3], s[4]) + '</defs><rect width="600" height="200" fill="url(#sky' + k + ')"/>' + s[2] + '<path d="M0 158Q300 146 600 158V200H0Z" fill="url(#gnd' + k + ')"/></svg>';
  }
  /* 地圖的路：跟著三欄的格子左右來回走。n 是總格數，座標是百分比，畫面多寬都對得到 */
  function road(n) {
    const rows = Math.ceil(n / 3), h = 100 / rows, X = i => { const r = Math.floor(i / 3), c = r % 2 ? 2 - i % 3 : i % 3; return (c + .5) * 100 / 3; }, Y = i => Math.floor(i / 3) * h + h * .38;
    let d = 'M' + X(0) + ' ' + Y(0);
    for (let i = 1; i < n; i++) { const side = X(i) > 50 ? 100 : 0; d += i % 3 ? 'L' + X(i) + ' ' + Y(i) : 'C' + side + ' ' + Y(i - 1) + ' ' + side + ' ' + Y(i) + ' ' + X(i) + ' ' + Y(i); }
    const p = (c, w, x) => '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"' + (x || '') + '/>';
    return '<svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true">' + p('#b98a4c', 26) + p('#f3d9a0', 20) + p('#fff6dc', 3, ' stroke-dasharray="2 11"') + '</svg>';
  }

  /* ---- 音效：每個音是 [頻率, 第幾秒開始, 多長, 音色] ---- */
  const SOUND = {
    open: [[392, 0, .1, 'triangle'], [523, .1, .1, 'triangle'], [659, .2, .1, 'triangle'], [784, .3, .1, 'triangle'], [1047, .42, .4, 'triangle']], tap: [[660, 0, .05, 'square']], up: [[523, 0, .1, 'square'], [659, .1, .1, 'square'], [784, .2, .1, 'square'], [1047, .3, .12, 'square'], [1319, .42, .3, 'triangle']],
    hit: [[520, 0, .07, 'square'], [780, .06, .1, 'square']], crit: [[520, 0, .06, 'square'], [780, .06, .06, 'square'], [1040, .12, .16, 'square']], hurt: [[220, 0, .12, 'sawtooth'], [150, .1, .18, 'sawtooth']],
    gift: [[784, 0, .08, 'triangle'], [988, .08, .08, 'triangle'], [1319, .16, .3, 'triangle']],
    win: [[523, 0, .12, 'triangle'], [659, .12, .12, 'triangle'], [784, .24, .12, 'triangle'], [1047, .36, .34, 'triangle']], lose: [[392, 0, .18, 'triangle'], [330, .18, .18, 'triangle'], [262, .36, .34, 'triangle']], buy: [[988, 0, .07, 'square'], [1319, .07, .22, 'square']],
  };
  /* 黑板老師：貓頭鷹。嘴巴（tjaw）、眼皮（tlid）、拿粉筆的翅膀（twing）由 index.html 的樣式控制動作 */
  const teacher = () => svg('貓頭鷹老師', '<defs>' + lin('tbody', '#a9764a', '#6b4326') + lin('tbelly', '#fff1d6', '#f0cf9a') + lin('tcap', '#4a4a7c', '#25254a') + '</defs>' + shadow(30) +
    '<path d="M27 56Q12 70 18 96Q28 100 34 86Z" fill="#7d5030" ' + L + '/>' +
    '<path d="M24 62Q22 24 38 26Q48 30 60 30Q72 30 82 26Q98 24 96 62V84Q96 112 60 112Q24 112 24 84Z" fill="url(#tbody)" ' + L + '/>' +
    '<path d="M38 84Q38 74 60 74Q82 74 82 84Q82 106 60 106Q38 106 38 84Z" fill="url(#tbelly)" ' + T + '/><path d="M48 86q4 4 8 0M64 86q4 4 8 0M56 95q4 4 8 0" fill="none" stroke="#c79a5c" stroke-width="2.4" stroke-linecap="round"/>' +
    '<ellipse cx="46" cy="113" rx="9" ry="4.500" fill="#ffb03a" ' + T + '/><ellipse cx="74" cy="113" rx="9" ry="4.500" fill="#ffb03a" ' + T + '/>' +
    [43, 77].map((x, i) => '<circle cx="' + x + '" cy="54" r="15.500" fill="#fff" ' + L + '/><circle cx="' + (x + (i ? -2 : 2)) + '" cy="55" r="6.500" fill="' + K + '"/><circle cx="' + (x + (i ? 0 : 4)) + '" cy="52" r="2.300" fill="#fff"/><path class="tlid" d="M' + (x - 14) + ' 54A14 14 0 0 1 ' + (x + 14) + ' 54Z" fill="#8a5a36"/>').join('') +
    '<path d="M58.500 53h3" ' + L + '/>' +
    '<path class="tjaw" d="M54 66Q60 78 66 66Z" fill="#e07a12" ' + T + '/><path d="M52 63Q60 58 68 63L60 71Z" fill="#ffc04a" ' + T + '/>' +
    '<path d="M36 27V19Q60 12 84 19V27Q60 20 36 27Z" fill="url(#tcap)" ' + T + '/><path d="M60 2L98 14L60 26L22 14Z" fill="url(#tcap)" ' + L + '/><path d="M60 14L92 18V32" fill="none" stroke="#ffd400" stroke-width="2.600"/><circle cx="92" cy="34" r="3.600" fill="#ffd400" ' + T + '/>' +
    '<g class="twing"><path d="M93 58Q110 62 106 88Q94 96 86 84Z" fill="#7d5030" ' + L + '/><path d="M103 60L112 44" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M103 60L112 44" stroke="' + K + '" stroke-width="8.500" stroke-linecap="round" opacity=".25"/><path d="M103.500 59L111.500 45" stroke="#fffdf2" stroke-width="5" stroke-linecap="round"/></g>');

  let ac = null;
  function sound(name) {
    try {
      ac = ac || new (root.AudioContext || root.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      for (const [f, at, len, type] of SOUND[name]) {
        const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
        o.type = type; o.frequency.value = f; g.gain.setValueAtTime(type === 'triangle' ? .12 : .045, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
        o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + len);
      }
    } catch (e) { /* 不支援音效的瀏覽器就安靜地玩 */ }
  }

  const GameArt = { hero, monster, boss, bossName, wrong, gift, pet, box, icon, equip, prop, nameOf, scene, road, sound, SOUND, WEAR, teacher };
  if (typeof module !== 'undefined' && module.exports) module.exports = GameArt;
  else root.GameArt = GameArt;
})(typeof globalThis !== 'undefined' ? globalThis : this);
