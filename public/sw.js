importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.4.1/workbox-sw.js');

if (workbox) {
  console.log('🚀 Workbox est chargé pour ASIKA STATIONS');

  // Force la mise à jour immédiate du Service Worker
  workbox.core.skipWaiting();
  workbox.core.clientsClaim();

  // Nom du cache principal
  const CACHE_VERSION = 'v920';

  // 1. Stratégie pour les Images (Logo, Icônes)
  // On les garde en cache car elles changent rarement.
  workbox.routing.registerRoute(
    ({ request }) => request.destination === 'image',
    new workbox.strategies.CacheFirst({
      cacheName: `asika-images-${CACHE_VERSION}`,
      plugins: [
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 50,
          maxAgeSeconds: 30 * 24 * 60 * 60, // 30 jours
        }),
      ],
    })
  );

  // 2. Stratégie pour les Scripts et Styles (Next.js)
  // On charge le cache immédiatement, mais on met à jour en arrière-plan.
  workbox.routing.registerRoute(
    ({ request }) => request.destination === 'script' || request.destination === 'style',
    new workbox.strategies.StaleWhileRevalidate({
      cacheName: `asika-static-${CACHE_VERSION}`,
    })
  );

  // 3. Stratégie pour la Navigation (Pages du logiciel)
  // On veut les données les plus fraîches possibles (Réseau d'abord).
  // Si le réseau met plus de 3 secondes ou échoue, on prend le cache.
  workbox.routing.registerRoute(
    ({ event }) => event.request.mode === 'navigate',
    new workbox.strategies.NetworkFirst({
      cacheName: `asika-pages-${CACHE_VERSION}`,
      networkTimeoutSeconds: 3,
    })
  );

  // 4. Stratégie par défaut pour les autres requêtes GET (hors API)
  workbox.routing.registerRoute(
    ({ request }) => request.method === 'GET' && !request.url.includes('/api/'),
    new workbox.strategies.NetworkFirst({
      cacheName: `asika-runtime-${CACHE_VERSION}`,
    })
  );

  // 5. Gestion des Notifications Push
  self.addEventListener('push', (event) => {
    try {
      const data = event.data ? event.data.json() : { title: 'ASIKA STATIONS', body: 'Nouvelle alerte' };

      const options = {
        body: data.body,
        icon: '/img/logo-dark.png',
        badge: '/img/logo-dark.png',
        vibrate: [100, 50, 100],
        data: {
          url: data.url || '/'
        }
      };

      event.waitUntil(
        self.registration.showNotification(data.title, options)
      );
    } catch (error) {
      console.error('Erreur lors de la réception du push:', error);
    }
  });

  self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    event.waitUntil(
      clients.openWindow(event.notification.data.url)
    );
  });

} else {
  console.error('❌ Workbox n\'a pas pu être chargé.');
}
