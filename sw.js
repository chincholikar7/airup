// AirUP service worker.
//  • The app page and its runtime: the saved copy opens at once; the network copy is
//    fetched alongside and, when a new deploy has landed, the app offers to reload.
//    No saved copy yet (first visit): network, with the saved copy as fallback.
//  • Book pages, covers, icons and the React/Supabase/font libraries: cache first,
//    so they download once and the app opens fast and offline after that.
// Bump VERSION whenever you want every installed copy to drop its old cache.
const VERSION = 'airup-v39-1';
const SHELL = ['./', './index.html', './support.js', './cutlist.dc.html', './vendor.html', './site-desk.dc.html', './manifest.webmanifest', './logo.png', './icon-192.png', './icon-512.png', './vendor/react.production.min.js', './vendor/react-dom.production.min.js', './vendor/supabase.js'];
const LIBS = ['unpkg.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

// The new files come from the site itself: the host lets a browser keep its own copy for 10 minutes, and with that
// copy "Refresh" brought the old version back. All of them or none: when the signal drops half way, this version is
// not taken, the saved copy stays as it is and the browser tries again later.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => {
    self.skipWaiting();
    // when the app is opened in this very moment, the browser can forget that and keep the new version waiting for as long as the page is open: ask again
    [1000, 3000, 8000].forEach(ms => setTimeout(() => self.skipWaiting(), ms));
  }));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
      // every open page hears which version is here now, also one that was opened while the download was already under way
      .then(() => self.clients.matchAll({ type: 'window' })).then(list => list.forEach(c => c.postMessage({ type: 'airup-new-version', id: VERSION })))
  );
});

const cacheFirst = req => caches.match(req).then(hit => hit || fetch(req).then(res => {
  if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
  return res;
}));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin !== self.location.origin) {
    // Supabase, Google sign-in, Razorpay and Meta stay live; only static libraries are kept
    if (LIBS.indexOf(url.hostname) > -1) e.respondWith(cacheFirst(req));
    return;
  }

  if (/\.(png|jpe?g|webp|svg|ico|woff2?)$/i.test(url.pathname)) { e.respondWith(cacheFirst(req)); return; }

  if (/\/vendor\//.test(url.pathname)) { e.respondWith(cacheFirst(req)); return; }
  // only the app's own page is served from the saved copy: tools opened in a frame (Contract Desk) and the client portal load themselves
  const nav = req.mode === 'navigate' && req.destination !== 'iframe' && !/\/tools\//.test(url.pathname) && !/\/(portal|vendor)\.html$/.test(url.pathname);
  const key = nav ? './index.html' : req;
  // the app page and support.js: saved copy now, fresh copy in the background
  if ((nav && !url.search) || /\/support\.js$/.test(url.pathname)) {
    e.respondWith(caches.open(VERSION).then(c => c.match(key, { ignoreSearch: true }).then(hit => {
      const fresh = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          if (hit) Promise.all([hit.clone().text(), res.clone().text()]).then(([a, b]) => {
            if (a !== b) self.clients.matchAll({ type: 'window' }).then(list => list.forEach(cl => cl.postMessage({ type: 'airup-new-version' })));
          }).catch(() => {});
          c.put(key, copy);
        }
        return res;
      });
      if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
      return fresh.catch(() => caches.match(key, { ignoreSearch: true }));
    })));
    return;
  }
  const live = fetch(req).then(res => {
    // never cache a sign-in return (?code=…) as the app page
    if (res && res.ok && !url.search) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(key, copy)); }
    return res;
  });
  const timed = nav ? Promise.race([live, new Promise((_, no) => setTimeout(no, 8000))]) : live;
  e.respondWith(timed.catch(() => caches.match(key, { ignoreSearch: true }).then(hit => hit || live)));
});

// tapping the daily reminder opens (or focuses) the app
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
