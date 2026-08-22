// Minimal Service Worker for Web Push (Feature 12, Tablon de anuncios).
// Only handles receiving a push event and opening the app when the
// notification is tapped. No offline caching, no Workbox: this feature
// doesn't need any of that, adding it would be scope creep.

self.addEventListener('push', (event) => {
  if (!event.data) return

  const payload = event.data.json()
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icons/icon-192.png'
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(self.clients.openWindow('/participant'))
})
