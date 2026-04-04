/// <reference lib="webworker" />
import { precacheAndRoute } from 'workbox-precaching';

// @ts-ignore - injected by workbox
precacheAndRoute(self.__WB_MANIFEST);

const sw = self as unknown as ServiceWorkerGlobalScope;

// Push notification handler
sw.addEventListener('push', (event) => {
  if (!event.data) return;

  const data = event.data.json();

  event.waitUntil(
    sw.registration.showNotification(data.title || 'Mesai Takip', {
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
sw.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/';

  event.waitUntil(
    sw.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(sw.location.origin) && 'focus' in client) {
          return (client as WindowClient).focus();
        }
      }
      return sw.clients.openWindow(url);
    })
  );
});
