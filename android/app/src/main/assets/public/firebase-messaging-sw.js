/* Firebase Cloud Messaging dedicated background worker for AEHS PWA */
self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {};
  }
  const notif = payload.notification || {};
  if (!notif.title && !payload.title) return;
  event.waitUntil(
    self.registration.showNotification(notif.title || payload.title || 'Académie AEHS', {
      body: notif.body || payload.body || '',
      icon: '/pwa-192x192.png',
      badge: '/favicon-64x64.png',
      tag: 'aehs-fcm-reminder',
      data: { url: (payload.fcmOptions && payload.fcmOptions.link) || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsList) => {
      for (const c of clientsList) {
        if ('focus' in c) return c.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
