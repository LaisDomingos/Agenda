// Carregado pelo service worker gerado pelo Workbox (importScripts).
// - Toque numa notificação: foca a agenda aberta (ou abre uma nova) no lugar certo.
// - Push: já preparado para quando o backend (Supabase + Web Push) mandar os avisos com o app fechado.

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const client of clients) {
        if ('focus' in client) {
          client.postMessage({ type: 'agenda:abrir', url })
          return client.focus()
        }
      }
      return self.clients.openWindow(url)
    })(),
  )
})

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : '' }
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Agenda', {
      body: data.body || '',
      tag: data.tag,
      icon: '/pwa-192x192.png',
      badge: '/pwa-64x64.png',
      data: { url: data.url || '/' },
    }),
  )
})
