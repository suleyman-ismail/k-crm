// K CRM (Kadnar Group) Service Worker v1.3.16
// Cache-first for immutable Vite hashed assets + network-first (no-cache) HTML navigation (offline fallback) + SWR icons/manifest + payloadless VAPID Web Push receiver
const CACHE_NAME = 'k-crm-v1.3.16';
const CORE_SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'kadnar-logo-dark.png',
  'kadnar-logo-light.png',
  'kadnar-mark.png',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          CORE_SHELL.map((asset) =>
            fetch(new Request(asset, { cache: 'reload', credentials: 'same-origin' })).then(
              (res) => {
                if (res && res.ok) {
                  return cache.put(asset, res);
                }
                return undefined;
              },
            ),
          ),
        ),
      )
      .catch(() => undefined),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('k-crm-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  // Immutable Vite hashed bundles (/assets/*) load instantaneously from cache
  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(event.request).then(
          (cached) =>
            cached ||
            fetch(event.request).then((response) => {
              if (response && response.ok) {
                cache.put(event.request, response.clone());
              }
              return response;
            }),
        ),
      ),
    );
    return;
  }

  // Always fetch version.json directly from network (never cached) so version checks stay accurate
  if (url.pathname.endsWith('/version.json')) {
    event.respondWith(fetch(url.href, { cache: 'no-store', credentials: 'same-origin' }));
    return;
  }

  // Keep HTML navigation network-first with HTTP revalidation (no-cache) so GitHub Pages max-age=600 never serves stale HTML
  const isHtmlNav =
    event.request.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('/index.html');

  if (isHtmlNav) {
    event.respondWith(
      fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' })
        .then((response) => {
          if (response && response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('index.html', clone));
          }
          return response;
        })
        .catch(() =>
          caches
            .open(CACHE_NAME)
            .then((cache) =>
              cache
                .match('index.html')
                .then((hit) => hit || cache.match(event.request, { ignoreSearch: true })),
            ),
        ),
    );
    return;
  }

  // Cache-first for versioned static icons, logos & manifest (CACHE_NAME rotates on every release; avoids concurrent cache.put stream race while <img> decodes)
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(url.href, { ignoreSearch: true }).then((cached) => {
        if (cached) {
          return cached;
        }
        return fetch(new Request(url.href, { cache: 'reload', credentials: 'same-origin' })).then(
          (response) => {
            if (response && response.ok) {
              cache.put(url.href, response.clone());
            }
            return response;
          },
        );
      }),
    ),
  );
});

function readKv(key) {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open('k-crm-meta', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('kv')) {
          db.createObjectStore('kv');
        }
      };
      req.onsuccess = () => {
        try {
          const tx = req.result.transaction('kv', 'readonly');
          const getReq = tx.objectStore('kv').get(key);
          getReq.onsuccess = () => resolve(typeof getReq.result === 'string' ? getReq.result : '');
          getReq.onerror = () => resolve('');
        } catch {
          resolve('');
        }
      };
      req.onerror = () => resolve('');
    } catch {
      resolve('');
    }
  });
}

self.addEventListener('push', (event) => {
  event.waitUntil(
    (async () => {
      let notifications = [];
      try {
        const [apiUrl, token] = await Promise.all([readKv('apiUrl'), readKv('sessionToken')]);
        const sub = await self.registration.pushManager.getSubscription();
        if (apiUrl && token) {
          const res = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
              action: 'getPendingPushNotifications',
              token,
              payload: { endpoint: sub ? sub.endpoint : '' },
            }),
          });
          const data = await res.json();
          if (data && data.ok && Array.isArray(data.data)) {
            notifications = data.data;
          }
        }
      } catch {
        // Fallback generic notification below when offline or transient failure
      }

      const baseOpts = {
        icon: 'icon-192.png',
        badge: 'icon-192.png',
        vibrate: [120, 60, 120],
      };

      if (notifications.length === 0) {
        await self.registration.showNotification('K CRM — Kadnar Group', {
          ...baseOpts,
          body: 'Yeni bir müşteri, mesaj veya takvim bildiriminiz var.',
          tag: 'k-crm-general',
          data: { route: '/' },
        });
        return;
      }

      for (const item of notifications) {
        await self.registration.showNotification(item.title || 'K CRM', {
          ...baseOpts,
          body: item.body || '',
          tag: item.id || 'k-crm-item',
          data: { route: item.linkPath || '/' },
        });
      }
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const route = (event.notification.data && event.notification.data.route) || './';
  const targetUrl = new URL(route.startsWith('./') || route.startsWith('http') ? route : `./#${route}`, self.location.href).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({ type: 'NAVIGATE', route });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    }),
  );
});
