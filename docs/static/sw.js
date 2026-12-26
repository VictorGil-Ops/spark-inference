// Minimal service worker for Spark Inference.
//
// Its only job today is to exist so the page can show OS-level notifications
// via registration.showNotification() - on mobile Chrome the plain
// `new Notification()` constructor throws, and only the service-worker path
// works. No caching/offline behaviour on purpose (the app is a live control
// plane for a real box; stale cached pages would be worse than useless).
//
// Operator 2026-12-16: "que avise cuando se termine una task, como system notice".

self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });

// Focus (or open) the app when a task-finished notification is tapped.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/spark-inference/hermes/';
  event.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.includes('/spark-inference/hermes/') && 'focus' in c) return c.focus();
    }
    if (clients.openWindow) return clients.openWindow(url);
  })());
});
