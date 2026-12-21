// PB Tourney service worker.
// DESIGN RULE: never trap users on an old version. The page itself (and version.json)
// is always fetched network-first, so deploys land exactly like before — this worker
// only adds installability and an offline fallback. Static assets are cache-first.
const SHELL = 'pbt-shell-v2';
const STATIC = ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'manifest.webmanifest', 'legal-style.css'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(STATIC).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;             // Firebase, fonts, CDNs: untouched
  if (url.pathname.endsWith('/tournaments.json') || url.pathname.endsWith('/news.json')) {
    // the tournament and league list and the news are refreshed daily: always ask the network, keep ONE copy of each for offline
    e.respondWith(fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(SHELL).then(c => c.put(url.pathname, copy)).catch(() => {}); }
      return r;
    }).catch(() => caches.match(url.pathname).then(hit => hit || Response.error())));
    return;
  }
  const isPage = e.request.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('version.json');
  if (isPage) {
    // network first, cache as offline fallback
    e.respondWith(fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(SHELL).then(c => c.put(e.request, copy)).catch(() => {});
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: url.pathname.endsWith('version.json') ? false : true })));
    return;
  }
  // static: cache first
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
    const copy = r.clone();
    caches.open(SHELL).then(c => c.put(e.request, copy)).catch(() => {});
    return r;
  })));
});

// ── Lock-screen notifications (game alerts). The worker sends {title, body, url, tag}. ──
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'PB Tourney', {
    body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || 'pbt', renotify: true,
    data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.location.href).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if (c.url.startsWith(self.registration.scope) && 'focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
// a phone can rotate its subscription; the app re-saves it on the next open
self.addEventListener('pushsubscriptionchange', () => {});
