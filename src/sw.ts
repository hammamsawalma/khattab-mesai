import { precacheAndRoute } from 'workbox-precaching';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: any[] };

// Precache all assets
precacheAndRoute(self.__WB_MANIFEST);

// Push notification handler
self.addEventListener('push', (event: any) => {
  if (!event.data) return;

  const data = event.data.json();

  event.waitUntil(
    (self as any).registration.showNotification(data.title || 'Mesai Takip', {
      body: data.body || 'Mesai kaydınızı girmeyi unutmayın!',
      icon: data.icon || '/icon-192.png',
      badge: '/icon-192.png',
      data: { url: data.url || '/' },
      vibrate: [200, 100, 200],
      tag: 'mesai-reminder',
      renotify: true,
    })
  );
});

// Notification click handler
self.addEventListener('notificationclick', (event: any) => {
  event.notification.close();
  const url = event.notification.data?.url || '/';

  event.waitUntil(
    (self as any).clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList: any[]) => {
      for (const client of clientList) {
        if (client.url.includes((self as any).location.origin) && 'focus' in client) {
          return client.focus();
        }
      }
      return (self as any).clients.openWindow(url);
    })
  );
});
