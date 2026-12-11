import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode,
} from 'react'
import { loadApi, type Api } from '../data/api'
import type { Incident, LatLng, Profile } from '../types'
import { t } from '../lib/i18n'
import { STATUS } from '../lib/categories'
import {
  loadFollow, markAllRead, saveFollow, syncFollow, toggleFollowState, type FollowState, type Notif,
} from '../lib/follow'
import { systemNotify } from '../lib/pwa'

interface AppCtx {
  api: Api
  user: Profile | null
  incidents: Incident[]
  position: LatLng | null
  toastMsg: string | null
  /** True quan es mostren dades guardades perquè no hi ha connexió */
  offline: boolean
  notifs: Notif[]
  unread: number
  follows: Set<string>
  toast: (m: string) => void
  refresh: () => Promise<void>
  /** Ejecuta una acción, refresca los datos y muestra el error/éxito como aviso. */
  act: <T>(fn: () => Promise<T>, ok?: string) => Promise<T | undefined>
  locate: () => Promise<LatLng | null>
  toggleFollow: (i: Incident) => void
  readAllNotifs: () => void
}

const Ctx = createContext<AppCtx>(null as unknown as AppCtx)
export const useApp = () => useContext(Ctx)

const CACHE_KEY = 'carmel-alerta:cache:incidents'
const POLL_MS = 60_000

function readCache(): Incident[] | null {
  try {
    const v = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null')
    return Array.isArray(v) ? v : null
  } catch { return null }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [api, setApi] = useState<Api | null>(null)
  const [user, setUser] = useState<Profile | null>(null)
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [position, setPosition] = useState<LatLng | null>(null)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [offline, setOffline] = useState(false)
  const [follow, setFollow] = useState<FollowState | null>(null)
  const followRef = useRef<FollowState | null>(null)
  const timer = useRef<number>()

  const toast = useCallback((m: string) => {
    setToastMsg(m)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToastMsg(null), 4200)
  }, [])

  const applyFollow = useCallback((u: Profile | null, list: Incident[]) => {
    if (!u) { followRef.current = null; setFollow(null); return }
    const prev = followRef.current ?? loadFollow(u.id)
    const { state, fresh } = syncFollow(u.id, list, prev)
    followRef.current = state
    saveFollow(u.id, state)
    setFollow(state)
    for (const n of fresh) {
      systemNotify(
        n.mine ? t('La teva incidència ha canviat') : t('Una incidència que segueixes ha canviat'),
        `${n.title} → ${STATUS[n.status].label}`,
        `/?inc=${n.incidentId}`,
      )
    }
  }, [])

  const refreshWith = useCallback(async (a: Api) => {
    const u = await a.getUser()
    let list: Incident[]
    try {
      list = await a.listIncidents()
      setOffline(false)
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(list)) } catch { /* sense espai */ }
    } catch (e) {
      const cached = readCache()
      if (!cached) throw e
      list = cached
      setOffline(true)
    }
    setUser(u)
    setIncidents(list)
    applyFollow(u, list)
  }, [applyFollow])

  useEffect(() => {
    loadApi()
      .then(async (a) => {
        await refreshWith(a)
        setApi(a)
      })
      .catch((e) => setError(e?.message ?? t("No s'ha pogut carregar l'app")))
  }, [refreshWith])

  const refresh = useCallback(async () => { if (api) await refreshWith(api) }, [api, refreshWith])

  // Actualització periòdica silenciosa: així els canvis d'estat arriben a la bústia d'avisos.
  useEffect(() => {
    if (!api) return
    const tick = () => { if (document.visibilityState === 'visible') refreshWith(api).catch(() => setOffline(true)) }
    const id = window.setInterval(tick, POLL_MS)
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('online', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('online', tick)
    }
  }, [api, refreshWith])

  const act = useCallback(
    async <T,>(fn: () => Promise<T>, ok?: string): Promise<T | undefined> => {
      try {
        const r = await fn()
        if (api) await refreshWith(api)
        if (ok) toast(ok)
        return r
      } catch (e) {
        toast((e as { message?: string })?.message ?? t('Alguna cosa ha fallat'))
        return undefined
      }
    },
    [api, refreshWith, toast],
  )

  const locate = useCallback(
    () =>
      new Promise<LatLng | null>((resolve) => {
        if (!navigator.geolocation) {
          toast(t('El teu dispositiu no té geolocalització'))
          return resolve(null)
        }
        navigator.geolocation.getCurrentPosition(
          (p) => {
            const l = { lat: p.coords.latitude, lng: p.coords.longitude }
            setPosition(l)
            resolve(l)
          },
          () => {
            toast(t('No hem pogut obtenir la teva ubicació. Revisa els permisos del navegador.'))
            resolve(null)
          },
          { enableHighAccuracy: true, timeout: 10000 },
        )
      }),
    [toast],
  )

  const userId = user?.id
  const toggleFollow = useCallback(
    (i: Incident) => {
      if (!userId || !followRef.current) { toast(t('Entra per seguir incidències')); return }
      const was = followRef.current.follows.includes(i.id)
      const next = toggleFollowState(userId, followRef.current, i)
      followRef.current = next
      setFollow(next)
      toast(was ? t('Has deixat de seguir aquesta incidència') : t("T'avisarem quan canviï d'estat"))
    },
    [userId, toast],
  )

  const readAllNotifs = useCallback(() => {
    if (!userId || !followRef.current) return
    const next = markAllRead(userId, followRef.current)
    followRef.current = next
    setFollow(next)
  }, [userId])

  const follows = useMemo(() => new Set(follow?.follows ?? []), [follow])
  const notifs = follow?.notifs ?? []
  const unread = notifs.filter((n) => !n.read).length

  if (error) return <div className="p-6 text-error">{error}</div>
  if (!api) {
    return (
      <div className="flex h-full items-center justify-center bg-surface" role="status" aria-label={t('Carregant')}>
        <span className="material-symbols-outlined animate-pulse text-5xl text-primary">location_on</span>
      </div>
    )
  }

  return (
    <Ctx.Provider
      value={{
        api, user, incidents, position, toastMsg, offline, notifs, unread, follows,
        toast, refresh, act, locate, toggleFollow, readAllNotifs,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}
