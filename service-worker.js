/* SkinMatch service worker: caches the app shell and the CSV so the app works offline.
   App files are network-first (so updates show up straight away) with the cache as fallback;
   fonts and PapaParse from CDNs are cache-first. */

const CACHE = 'skinmatch-v1.1.0';

const SHELL = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'config.js',
  'ui.js',
  'data.js',
  'quiz.js',
  'matching.js',
  'model.js',
  'storage.js',
  'content.js',
  'webhook.js',
  'ai.js',
  'assistant.js',
  'share.js',
  'screens/start.js',
  'screens/welcome.js',
  'screens/onboarding.js',
  'screens/quiz.js',
  'screens/result.js',
  'screens/home.js',
  'screens/routine.js',
  'screens/explore.js',
  'screens/product.js',
  'screens/glossary.js',
  'screens/progress.js',
  'screens/profile.js',
  'screens/shopping.js',
  'screens/settings.js',
  'screens/about.js',
  'screens/chat.js',
  'skinmatch_products.csv',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.4.1/papaparse.min.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(SHELL.map((url) => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    // Network first, cache fallback (and refresh the cache on success).
    event.respondWith(
      // no-cache: always revalidate with the server instead of trusting the HTTP cache.
      fetch(request, { cache: 'no-cache' })
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request, { ignoreSearch: true })
          .then((hit) => hit || (request.mode === 'navigate' ? caches.match('index.html') : undefined))),
    );
    return;
  }

  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) || url.hostname === 'cdnjs.cloudflare.com') {
    // Cache first for fonts and PapaParse.
    event.respondWith(
      caches.match(request).then((hit) => hit || fetch(request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
        return response;
      })),
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => 'focus' in c);
      return open ? open.focus() : self.clients.openWindow('./#home');
    }),
  );
});
