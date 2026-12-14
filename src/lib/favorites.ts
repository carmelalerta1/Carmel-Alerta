import type { Place } from './services'

/** Llocs preferits, desats només en aquest dispositiu. Es guarda el lloc sencer perquè es vegi sense connexió. */
const KEY = 'carmel-alerta:favorites'

export function readFavorites(): Place[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((p) => p?.id && Number.isFinite(p.lat) && Number.isFinite(p.lng)) : []
  } catch { return [] }
}

export function toggleFavorite(list: Place[], p: Place): Place[] {
  const next = list.some((x) => x.id === p.id) ? list.filter((x) => x.id !== p.id) : [...list, p]
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* sense espai */ }
  return next
}
