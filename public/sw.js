/* CarmelAlerta · service worker
 * - Navegació: xarxa primer; si no hi ha connexió, es serveix l'app guardada.
 * - Fitxers amb hash (/assets/*): primer la memòria cau, són immutables.
 * - Mapes (OpenStreetMap) i tipus de lletra: es mostra el que hi ha i s'actualitza de fons.
 * - Dades (Supabase, Nominatim, Open Data BCN): sempre xarxa, mai es guarden aquí.
 *   (L'app ja desa l'última llista d'incidències al dispositiu.)
 * Si canvies la lògica, puja VERSION perquè es netegin les memòries antigues.
 */
const VERSION = 'v1'
const SHELL = `carmel-shell-${VERSION}`
const TILES = `carmel-tiles-${VERSION}`
const STATIC = `carmel-static-${VERSION}`
const MAX_TILES = 400

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL).then((c) => c.addAll(['/', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png'])).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => ![SHELL, TILES, STATIC].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

async function trim(name, max) {
  const cache = await caches.open(name)
  const keys = await cache.keys()
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i])
}

async function staleWhileRevalidate(request, cacheName, limit) {
  const cache = await caches.open(cacheName)
  const hit = await cache.match(request)
  const net = fetch(request)
    .then((res) => {
      if (res && (res.ok || res.type === 'opaque')) {
        cache.put(request, res.clone()).then(() => limit && trim(cacheName, limit))
      }
      return res
    })
    .catch(() => null)
  return hit || (await net) || Response.error()
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone()
          caches.open(SHELL).then((c) => c.put('/', copy))
          return res
        })
        .catch(async () => (await caches.match('/')) || Response.error()),
    )
    return
  }

  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith('/assets/')) {
      event.respondWith(
        caches.open(STATIC).then(async (cache) => {
          const hit = await cache.match(request)
          if (hit) return hit
          const res = await fetch(request)
          if (res.ok) cache.put(request, res.clone())
          return res
        }),
      )
    } else if (url.pathname !== '/sw.js' && !url.pathname.startsWith('/api/')) {
      // /api/ (notícies del feed) va sempre a la xarxa: si es serveix de la memòria cau, les notícies no s'actualitzen.
      event.respondWith(staleWhileRevalidate(request, STATIC))
    }
    return
  }

  if (url.hostname.endsWith('tile.openstreetmap.org')) {
    event.respondWith(staleWhileRevalidate(request, TILES, MAX_TILES))
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(staleWhileRevalidate(request, STATIC))
  }
  // La resta (dades) va directa a la xarxa.
})

// Avís push del servidor (Edge Function send-push). Si l'app és visible, ja l'avisa ella mateixa.
self.addEventListener('push', (event) => {
  let d = {}
  try { d = event.data ? event.data.json() : {} } catch (e) { d = {} }
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      if (list.some((c) => c.visibilityState === 'visible')) return
      return self.registration.showNotification(d.title || 'CarmelAlerta', {
        body: d.body || '',
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        tag: d.tag,
        data: { url: d.url || '/avisos' },
      })
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = (event.notification.data && event.notification.data.url) || '/avisos'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) { c.navigate(target); return c.focus() }
      }
      return self.clients.openWindow(target)
    }),
  )
})
