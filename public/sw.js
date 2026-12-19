// LifeLine AI Service Worker — Handles Background & Scheduled Device-Clock Notifications

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;

  if (data.type === 'SHOW_NOTIFICATION') {
    event.waitUntil(
      self.registration.showNotification(data.title || 'LifeLine AI Reminder', {
        body: data.body || 'Time to take your scheduled medication.',
        icon: '/vite.svg',
        badge: '/vite.svg',
        tag: data.tag || 'lifeline-reminder',
        renotify: true,
        requireInteraction: true,
        data: { slotId: data.slotId },
      })
    );
  }

  if (data.type === 'SYNC_SCHEDULE' && Array.isArray(data.items)) {
    // Use Notification Triggers API (TimestampTrigger) when supported by browser (Chrome/Android/Edge)
    if (typeof self.TimestampTrigger !== 'undefined') {
      event.waitUntil(
        (async () => {
          try {
            const existing = await self.registration.getNotifications({ includeTriggered: true });
            for (const n of existing) {
              if (n.tag && n.tag.startsWith('scheduled-')) {
                n.close();
              }
            }
            for (const item of data.items) {
              if (item.triggerAtMs && item.triggerAtMs > Date.now()) {
                await self.registration.showNotification(`⏰ Medicine Time: ${item.medicationName}`, {
                  body: `Take ${item.dosage} (${item.strength}) scheduled at ${item.scheduledTime}.`,
                  icon: '/vite.svg',
                  badge: '/vite.svg',
                  tag: `scheduled-${item.id}`,
                  requireInteraction: true,
                  showTrigger: new self.TimestampTrigger(item.triggerAtMs),
                  data: { slotId: item.id },
                });
              }
            }
          } catch {
            // TimestampTrigger not enabled on this browser; in-page + SW fallback handles it
          }
        })()
      );
    }
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
      return undefined;
    })
  );
});
