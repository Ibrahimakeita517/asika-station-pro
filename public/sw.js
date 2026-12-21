importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.4.1/workbox-sw.js');

if (workbox) {
  console.log('🚀 Workbox est chargé pour ASIKA STATIONS');

  // Force la mise à jour immédiate du Service Worker
  workbox.core.skipWaiting();
  workbox.core.clientsClaim();

  // Nom du cache principal
  const CACHE_VERSION = 'v921';

  // 1. Stratégie pour les Images
  workbox.routing.registerRoute(
    ({ request }) => request.destination === 'image',
    new workbox.strategies.CacheFirst({
      cacheName: `asika-images-${CACHE_VERSION}`,
      plugins: [
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 50,
          maxAgeSeconds: 30 * 24 * 60 * 60,
        }),
      ],
    })
  );

  // 2. Stratégie pour les Scripts et Styles
  workbox.routing.registerRoute(
    ({ request }) => request.destination === 'script' || request.destination === 'style',
    new workbox.strategies.StaleWhileRevalidate({
      cacheName: `asika-static-${CACHE_VERSION}`,
    })
  );

  // 3. Cas particulier : La page d'expiration
  // On veut qu'elle soit toujours accessible, même avec des paramètres changeants.
  workbox.routing.registerRoute(
    ({ url }) => url.pathname.startsWith('/expired'),
    new workbox.strategies.NetworkFirst({
      cacheName: `asika-expired-${CACHE_VERSION}`,
      networkTimeoutSeconds: 10, // Plus généreux pour les redirections
      plugins: [
        {
          // S'assurer qu'on ignore les paramètres de recherche pour le cache si le réseau échoue
          cachedResponseWillBeUsed: async ({ cachedResponse }) => {
            if (cachedResponse) return cachedResponse;
            return caches.match('/expired');
          },
        },
      ],
    })
  );

  // 4. Stratégie pour la Navigation générale
  workbox.routing.registerRoute(
    ({ event }) => event.request.mode === 'navigate',
    new workbox.strategies.NetworkFirst({
      cacheName: `asika-pages-${CACHE_VERSION}`,
      networkTimeoutSeconds: 10, // Augmenté de 3s à 10s pour éviter les status 0
    })
  );

  // 5. Stratégie par défaut (Runtime)
  workbox.routing.registerRoute(
    ({ request }) => request.method === 'GET' && !request.url.includes('/api/'),
    new workbox.strategies.NetworkFirst({
      cacheName: `asika-runtime-${CACHE_VERSION}`,
    })
  );

  // 6. Gestion des Notifications Push
  self.addEventListener('push', (event) => {
    try {
      const data = event.data ? event.data.json() : {};
      const options = {
        body: data.body || 'Nouvelle alerte de sécurité',
        icon: data.icon || '/img/logo.png',
        badge: data.badge || '/img/logo.png',
        vibrate: [200, 100, 200],
        tag: data.tag || 'security-alert',
        renotify: true,
        data: {
          url: data.url || (data.data && data.data.url) || '/'
        },
        actions: [
          { action: 'open', title: 'Voir les détails' },
          { action: 'close', title: 'Ignorer' }
        ]
      };
      event.waitUntil(self.registration.showNotification(data.title || 'ALERTE ASIKA', options));
    } catch (error) {
      console.error('Erreur push:', error);
    }
  });

  self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    event.waitUntil(clients.openWindow(event.notification.data.url));
  });

} else {
  console.error('❌ Workbox non chargé.');
}
