/* 會考搶分教練：每天的玩法（畫面在 index.html 的 playUI）
 * 為什麼有這個檔：學生說每天都是同一種四選一，沒有新鮮感；等級和星塵也不知道有什麼用。
 * 公平原則：不管哪一種玩法，最後都是從全部選項裡選出一個答案，不能變成二選一好猜；計分照原本的規則，這裡不算分。
 * 網頁用全域 ModeCore；測試用 require('../modes.js')。 */
(function (root) {
  'use strict';
  // lv 是幾級開始有；tip 是第一次看到時的說明
  const MODES = {
    mark: { name: '當小老師', lv: 1, tip: '同學寫好答案了，換你來改。他可能對，也可能錯。' },
    flip: { name: '一張一張翻', lv: 1, tip: '答案一張一張翻開，不可能的就劃掉，剩下的就是答案。' },
    duel: { name: '淘汰賽', lv: 1, tip: '答案兩個兩個比，每次留下比較對的，選出冠軍。' },
    boss: { name: '今日魔王', lv: 1, tip: '答對就打中魔王。答錯沒關係，看懂再選對，一樣打得中。' },
    think: { name: '先想再看', lv: 5, tip: '先自己想答案，想好了才翻開選項。最像高手的做法！' },
  };
  const PICK_LV = 3, PICK_DUST = 3, BOSS_DUST = 2;   // 幾級開始可以自己選玩法、選一次要幾個星塵、打倒今日魔王送幾個

  const open = lv => Object.keys(MODES).filter(k => lv >= MODES[k].lv);
  // 照日期輪：main 是今天第一課的玩法，mix 是第二課的。turn 是今天第幾輪（0 開始），再走一輪也會換
  function today(d, lv, turn) {
    const xs = open(lv), i = Math.floor(Date.parse(d) / 864e5) + (turn || 0);
    return { main: xs[i % xs.length], mix: xs[(i + 2) % xs.length] };
  }
  // 自己選第一課的玩法；第二課如果一樣，就換成原本第一課的。成功才扣星塵
  function choose(g, play, id, lv) {
    if (lv < PICK_LV || id === play.main || !open(lv).includes(id) || !(g.dust >= PICK_DUST)) return false;
    g.dust -= PICK_DUST;
    if (play.mix === id) play.mix = play.main;
    play.main = id;
    return true;
  }
  // 路線上的這一步用哪一種玩法。錯題、會考原題照平常作答（考試就長那樣）；魔王只是多了血條，原題也打得到
  function of(r, x) {
    if (!r.play || !x.f) return '';
    const m = x.f === r.fs[0] ? r.play.main : r.play.mix;
    return x.real && m !== 'boss' ? '' : m;
  }
  // 選項都有字、而且不重複才換玩法；選項在圖裡的照平常作答
  const fits = q => q.o.length > 2 && new Set(q.o).size === q.o.length;
  // 當小老師：同學選了哪一個。每個選項機會一樣，有時候他是對的
  const claim = (q, rnd) => Math.floor(rnd() * q.o.length);
  // 淘汰賽：a、b 是現在比的兩個，wait 是還沒比的。b 是 null 時，a 就是冠軍
  function take(wait, no, total) { const [a, b = null, ...rest] = wait; return { a, b, wait: rest, no, total }; }
  const duel = order => take(order, 1, order.length - 1);
  const duelNext = (s, win) => take([...s.wait, win], s.no + 1, s.total);
  // 翻完了：keep 是沒劃掉的
  const flipEnd = keep => (!keep.length ? { again: true } : keep.length === 1 ? { pick: keep[0] } : { left: keep });
  // 魔王的血＝這一課有幾題；hit 是答對，或答錯但看懂了
  function boss(r, f) {
    const xs = r.steps.filter(x => x.f === f && !x.read);
    return { max: xs.length, hp: xs.length - xs.filter(x => x.hit).length };
  }
  // 升到這一級，多了什麼
  const unlock = lv => [...(lv === PICK_LV ? ['可以自己選玩法'] : []), ...Object.values(MODES).filter(m => lv > 1 && m.lv === lv).map(m => '新玩法「' + m.name + '」')];
  // 接下來哪一級會多東西；都有了就是 null
  function next(lv) {
    const at = [PICK_LV, ...Object.values(MODES).map(m => m.lv)].filter(n => n > lv).sort((a, b) => a - b)[0];
    return at ? { lv: at, what: unlock(at) } : null;
  }

  const ModeCore = { MODES, PICK_LV, PICK_DUST, BOSS_DUST, fits, open, today, choose, of, claim, duel, duelNext, flipEnd, boss, unlock, next };
  if (typeof module !== 'undefined' && module.exports) module.exports = ModeCore;
  else root.ModeCore = ModeCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
