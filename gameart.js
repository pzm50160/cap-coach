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
  const HDEF = '<defs>' + lin('hskin', '#ffe6cf', '#ffc79c') + lin('hhair', '#7a4b2e', '#3f2416') + lin('hcoat', '#5b8cff', '#2a4fd0') + lin('hpant', '#4a4470', '#2c2850') + lin('hgold', '#fff0a0', '#f2a900') + lin('hred', '#ff6b5e', '#b81f2b') + lin('hnight', '#3a4bb0', '#151b4d') + lin('hwiz', '#a47bff', '#5527b8') + lin('hmint', '#b5f5e4', '#4fbfa5') + lin('hwood', '#ffc873', '#f08a2c') + '</defs>';
  const CAPE = 'M46 76Q24 88 17 112Q30 106 42 113Q52 107 60 112Q68 107 78 113Q90 106 103 112Q96 88 74 76Z';
  const arm = (x, tip) => '<g transform="rotate(24 95 88)">' + x + '</g>' + (tip || '');
  const WEAR = {
    band: '<path d="M33 40Q60 29 87 40L87 48Q60 38 33 48Z" fill="#fff" ' + T + '/><circle cx="60" cy="38.500" r="4" fill="#e5342b"/><path class="gwave" d="M87 41L103 35M87 46L101 51" ' + L + ' fill="none"/>',
    cap: '<path d="M32 42Q32 13 60 13Q88 13 88 42Q60 34 32 42Z" fill="url(#hred)" ' + L + '/><path d="M56 39Q86 28 108 42Q88 41 58 45Z" fill="#8f1722" ' + L + '/><circle cx="60" cy="13" r="3.500" fill="#fff" ' + T + '/><path d="M40 28Q44 20 53 18" stroke="#fff" stroke-width="3" opacity=".6" fill="none" stroke-linecap="round"/>',
    wizard: '<path d="M35 38Q52 26 60 -2Q72 2 86 38Z" fill="url(#hwiz)" ' + L + '/><path d="M35 35Q60 26 85 35L86 41Q60 33 34 41Z" fill="url(#hgold)" ' + T + '/><ellipse cx="60" cy="42" rx="40" ry="7" fill="url(#hwiz)" ' + L + '/><path d="M62 12l2.400 5.400 5.800.6-4.400 3.900 1.300 5.700-5.100-3-5.100 3 1.300-5.700-4.400-3.900 5.800-.6z" fill="url(#hgold)"/>',
    crown: '<path d="M35 40L30 12L46 25L60 6L74 25L90 12L85 40Q60 33 35 40Z" fill="url(#hgold)" ' + L + '/><circle cx="60" cy="27" r="4.500" fill="#e5342b" ' + T + '/><circle cx="45" cy="31" r="3" fill="#3a6bff"/><circle cx="75" cy="31" r="3" fill="#3a6bff"/><circle cx="30" cy="11" r="3" fill="#fff"/><circle cx="60" cy="5" r="3" fill="#fff"/><circle cx="90" cy="11" r="3" fill="#fff"/>',
    redcape: '<path class="gwave" d="' + CAPE + '" fill="url(#hred)" ' + L + '/>',
    starcape: '<g class="gwave"><path d="' + CAPE + '" fill="url(#hnight)" ' + L + '/><g fill="#ffe66b"><circle cx="30" cy="98" r="2.200"/><circle cx="24" cy="106" r="1.500"/><circle cx="37" cy="90" r="1.500"/><circle cx="90" cy="98" r="2.200"/><circle cx="96" cy="106" r="1.500"/><circle cx="84" cy="90" r="1.500"/></g></g>',
    ruler: arm('<rect x="88" y="32" width="14" height="58" rx="3" fill="url(#hmint)" ' + L + '/><path d="M102 42H96M102 51H93M102 60H96M102 69H93" stroke="' + K + '" stroke-width="2"/><path d="M91 37V84" stroke="#fff" stroke-width="2" opacity=".8"/>'),
    gold: arm('<path d="M88 46L95 28L102 46V90H88Z" fill="url(#hgold)" ' + L + '/><path d="M92.600 34L95 28L97.400 34Z" fill="' + K + '"/><path d="M95 48V86" stroke="#c98a00" stroke-width="2.500"/><path d="M91 50V84" stroke="#fff" stroke-width="2" opacity=".8"/>', '<path class="gtwink" d="M112 28l2 5.500 5.500 2-5.500 2-2 5.500-2-5.500-5.500-2 5.500-2z" fill="#fff3a0"/>'),
  };
  const PENCIL = arm('<path d="M90 48L95 34L100 48V90H90Z" fill="url(#hwood)" ' + L + '/><path d="M93.300 38.500L95 34L96.700 38.500Z" fill="' + K + '"/><path d="M90 84H100" ' + T + '/>');
  const eye = (x, y) => '<ellipse cx="' + x + '" cy="' + y + '" rx="4.200" ry="5.600" fill="' + K + '"/><circle cx="' + (x + 1.500) + '" cy="' + (y - 2) + '" r="1.700" fill="#fff"/>';
  function hero(wear) {
    const w = wear || {}, part = k => WEAR[w[k]] || '';
    return svg('你的角色', HDEF + shadow(30) + part('cape')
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
  /* 數學八關的名字和符號；其他科還沒取名字時，用觀念名稱當怪物名稱 */
  const NAMES = {
    m1: ['負負獸', '−'], m2: ['藏 X 怪', 'x'], m3: ['打折精', '%'], m4: ['直角龍', '⊿'],
    m5: ['雙胞胎 XY', 'xy'], m6: ['平均大叔', 'avg'], m7: ['骰子鬼', '?'], m8: ['函數蟲', 'f(x)'],
  };
  const nameOf = (cid, title) => (NAMES[cid] ? NAMES[cid][0] : title + '怪');
  function monster(cid, i, title) {
    const k = i % COLOR.length, c = COLOR[k];
    return svg(nameOf(cid, title), '<defs>' + rad('mon' + k, c[0], c[1], c[2]) + '</defs>' + shadow(40) + BODY[i % BODY.length]('url(#mon' + k + ')', NAMES[cid] ? NAMES[cid][1] : '?'));
  }
  /* 魔王：一張會考考卷 */
  const boss = () => svg('考卷魔王', '<defs>' + lin('bpaper', '#fffef6', '#efe0b8') + lin('bcape', '#8e2bd0', '#2d0d52') + lin('bhorn', '#ff7a5c', '#a3142a') + '</defs>' + shadow(46)
    + '<path class="gwave" d="M24 46Q2 76 4 112Q18 104 28 112L92 112Q102 104 116 112Q118 76 96 46Z" fill="url(#bcape)" ' + L + '/><path d="M32 30Q12 24 10 2Q28 4 46 20M88 30Q108 24 110 2Q92 4 74 20" fill="url(#bhorn)" ' + L + '/>'
    + '<path d="M22 18Q60 12 98 18V104L88 97L78 107L68 98L60 108L51 98L42 107L32 97L22 104Z" fill="url(#bpaper)" ' + L + '/><path d="M31 27H60M31 34H52" stroke="#a99f84" stroke-width="2.500" stroke-linecap="round"/><g transform="rotate(-9 80 32)">' + '<ellipse cx="80" cy="31" rx="15" ry="9.500" fill="none" stroke="#e5342b" stroke-width="2.200"/><text x="80" y="36.500" text-anchor="middle" font-size="14" font-weight="900" font-family="sans-serif" fill="#e5342b">0分</text></g>'
    + eyes(45, 75, 59, 9) + '<path d="M36 78Q60 70 84 78Q80 95 60 95Q40 95 36 78Z" fill="#5a1230" ' + L + '/><path d="M42 77l4 7 4-8.500zM56 74l4 8 4-8zM70 75.500l4 8.500 4-7zM50 93.500l3.500-6 3.500 7zM63 94.500l3.500-7 3.500 6z" fill="#fff"/>');
  /* 錯題怪：身上有叉叉的幽靈 */
  const wrong = () => svg('錯題怪', '<defs>' + lin('wgh', '#ffffff', '#b9b0ef') + '</defs>' + shadow(30) + '<path d="M22 100V56Q22 14 60 14Q98 14 98 56V100Q90 110 80 100Q70 112 60 101Q50 112 40 100Q30 110 22 100Z" fill="url(#wgh)" ' + L + '/>' + '<path d="M22 66Q10 66 8 78M98 66Q110 66 112 78" ' + L + ' fill="none"/>' + shine(40, 30) + eyes(45, 75, 50, 8.500) + '<ellipse cx="60" cy="66" rx="5" ry="6" fill="#5a1230" ' + T + '/><path d="M51 78L69 94M69 78L51 94" stroke="#e5342b" stroke-width="6.500" stroke-linecap="round"/>');

  /* 禮物盒 */
  const gift = () => svg('禮物', '<defs>' + lin('gbox', '#ff8cc0', '#d63a7c') + lin('glid', '#ffb3d6', '#f0559a') + lin('grib', '#fff0a0', '#f2a900') + '</defs>' + shadow(38) + '<path d="M22 56H98V108H22Z" fill="url(#gbox)" ' + L + '/><path d="M15 38H105V58H15Z" fill="url(#glid)" ' + L + '/><path d="M52 38H68V108H52Z" fill="url(#grib)" ' + L + '/><path d="M60 38Q34 34 32 20Q34 6 48 14Q58 22 60 38Q62 22 72 14Q86 6 88 20Q86 34 60 38Z" fill="url(#grib)" ' + L + '/><path class="gtwink" d="M104 8l2.500 7 7 2.500-7 2.500-2.500 7-2.500-7-7-2.500 7-2.500z" fill="#ffe66b" ' + T + '/>');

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
    hit: [[520, 0, .07, 'square'], [780, .06, .1, 'square']], crit: [[520, 0, .06, 'square'], [780, .06, .06, 'square'], [1040, .12, .16, 'square']], hurt: [[220, 0, .12, 'sawtooth'], [150, .1, .18, 'sawtooth']],
    gift: [[784, 0, .08, 'triangle'], [988, .08, .08, 'triangle'], [1319, .16, .3, 'triangle']],
    win: [[523, 0, .12, 'triangle'], [659, .12, .12, 'triangle'], [784, .24, .12, 'triangle'], [1047, .36, .34, 'triangle']], lose: [[392, 0, .18, 'triangle'], [330, .18, .18, 'triangle'], [262, .36, .34, 'triangle']], buy: [[988, 0, .07, 'square'], [1319, .07, .22, 'square']],
  };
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

  const GameArt = { hero, monster, boss, wrong, gift, nameOf, scene, road, sound, SOUND, WEAR };
  if (typeof module !== 'undefined' && module.exports) module.exports = GameArt;
  else root.GameArt = GameArt;
})(typeof globalThis !== 'undefined' ? globalThis : this);
