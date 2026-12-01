/* GS TRANS service worker: Web Push notifications.
 *
 * Shows the push on the phone / desktop with sound and vibration even when
 * the app is closed, and opens the right page when it is tapped. It caches
 * nothing: the app always loads fresh from the server.
 */

const DEFAULT_LOCALE = 'ar'
let locale = DEFAULT_LOCALE

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

// The app tells the worker its language, for links opened from a notification.
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'locale' && (event.data.locale === 'ar' || event.data.locale === 'en')) {
    locale = event.data.locale
  }
})

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { title: 'GS TRANS UNITED', body: event.data ? event.data.text() : '' }
  }

  const urgent = Boolean(data.urgent)
  const options = {
    body: data.body || '',
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-96.png',
    tag: data.id || undefined,
    // A repeat of the same alert rings again instead of replacing silently.
    renotify: Boolean(data.id),
    // Driver alerts stay until the driver acts on them.
    requireInteraction: urgent,
    silent: false,
    vibrate: urgent ? [400, 150, 400, 150, 800] : [200, 100, 200],
    dir: 'rtl',
    lang: 'ar',
    timestamp: Date.now(),
    data: { url: data.url || '/' },
  }

  event.waitUntil(self.registration.showNotification(data.title || 'GS TRANS UNITED', options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const path = (event.notification.data && event.notification.data.url) || '/'

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const open = windows.find((client) => new URL(client.url).origin === self.location.origin)

      if (open) {
        // The app routes it (keeps the language and the signed-in session).
        open.postMessage({ type: 'navigate', url: path })
        return open.focus()
      }

      const prefixed = /^\/(ar|en)(\/|$)/.test(path) ? path : `/${locale}${path === '/' ? '' : path}`
      return self.clients.openWindow(prefixed)
    })()
  )
})
