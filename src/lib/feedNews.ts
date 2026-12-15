import { useCallback, useEffect, useRef, useState } from 'react'

/** Notícia del feed de Notícies de Barcelona (la llegeix `api/noticies.ts`). */
export interface FeedItem {
  id: string
  title: string
  url: string
  date: string
  summary: string
  image: string | null
  categories: string[]
  carmel: boolean
}

interface FeedCache { updatedAt: string; items: FeedItem[] }

const KEY = 'carmel-alerta:feednews:v1'
const POLL_MS = 5 * 60 * 1000 // refresc automàtic mentre l'app és oberta
const STALE_MS = 2 * 60 * 1000 // en tornar a la pestanya, refresca si fa més de 2 min

function readCache(): FeedCache | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as FeedCache) : null
  } catch {
    return null
  }
}

function writeCache(c: FeedCache) {
  try { localStorage.setItem(KEY, JSON.stringify(c)) } catch { /* sense espai o mode privat */ }
}

/** Carrega les notícies, les refresca soles i, si no hi ha xarxa, mostra l'última còpia guardada. */
export function useFeedNews() {
  const [data, setData] = useState<FeedCache | null>(() => readCache())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const last = useRef(0)

  const reload = useCallback(async () => {
    try {
      const res = await fetch('/api/noticies', { cache: 'no-store' })
      if (!res.ok) throw new Error(String(res.status))
      const json = (await res.json()) as FeedCache
      if (!Array.isArray(json.items)) throw new Error('format')
      setData(json)
      writeCache(json)
      setError(false)
      last.current = Date.now()
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') reload() }, POLL_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - last.current > STALE_MS) reload()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', reload)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', reload)
    }
  }, [reload])

  return { items: data?.items ?? [], updatedAt: data?.updatedAt ?? null, loading, error, reload }
}
