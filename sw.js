// 沒網路時也打得開：有網路一律拿最新的（和沒有這支程式時一樣），連不上才用上次存在手機裡的那一份。
// 只管首頁和帶版本碼（?v=）的程式、題庫；聲音、原卷圖片檔案太大不存，班級試算表和 AI 不經手。
'use strict';
const HOME = self.registration.scope, BOX = 'cap-coach';

self.addEventListener('install', e => e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function keep(key, res) {
  const box = await caches.open(BOX), path = new URL(key).pathname;
  await box.put(key, res);
  for (const r of await box.keys()) if (r.url !== key && new URL(r.url).pathname === path) await box.delete(r); // 同一個檔案的舊版本
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(HOME) || u.href.startsWith(HOME + 'sound/')) return;
  const page = e.request.mode === 'navigate' && (u.pathname === new URL(HOME).pathname || u.pathname === new URL(HOME).pathname + 'index.html');
  if (!page && !u.searchParams.has('v')) return;
  const key = page ? HOME : u.href;
  e.respondWith((async () => {
    let res;
    try { res = await fetch(e.request); } catch (err) {
      const old = await (await caches.open(BOX)).match(key);
      if (old) return old;
      throw err;
    }
    if (res.ok) e.waitUntil(keep(key, res.clone()).catch(() => {})); // 手機空間滿了就不存，不影響使用
    return res;
  })());
});
