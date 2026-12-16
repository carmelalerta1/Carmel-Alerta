import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode,
} from 'react'
import { loadApi, type Api } from '../data/api'
import type { Incident, IncidentEvent, LatLng, Profile } from '../types'
import { t } from '../lib/i18n'
import { STATUS } from '../lib/categories'
import { thanksBody, thanksTitle } from '../lib/thanks'
import {
  loadFollow, markAllRead, saveFollow, syncFollow, toggleFollowState, type FollowState, type Notif,
} from '../lib/follow'
import { systemNotify } from '../lib/pwa'
import { syncPush } from '../lib/push'
import { isNetworkError, outboxAdd, outboxList, outboxRemove, type QueuedReport } from '../lib/outbox'
import { uid } from '../lib/util'
import type { NewIncident } from '../types'

interface AppCtx {
  api: Api
  user: Profile | null
  incidents: Incident[]
  /** Historial de canvis d'estat (per al seguiment i les estadístiques) */
  events: IncidentEvent[]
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
  /** Denúncies guardades al dispositiu a l'espera de connexió */
  queued: QueuedReport[]
  /** Envia la denúncia; si no hi ha connexió la guarda i l'enviarà sola. */
  submitReport: (n: NewIncident, opts?: { publish?: boolean }) => Promise<'sent' | 'queued' | undefined>
  cancelQueued: (id: string) => Promise<void>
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
  const [events, setEvents] = useState<IncidentEvent[]>([])
  const [position, setPosition] = useState<LatLng | null>(null)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [offline, setOffline] = useState(false)
  const [follow, setFollow] = useState<FollowState | null>(null)
  const followRef = useRef<FollowState | null>(null)
  const [queued, setQueued] = useState<QueuedReport[]>([])
  const flushing = useRef(false)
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
      const thanks = n.mine && n.status === 'verified'
      systemNotify(
        thanks ? thanksTitle(u.username) : n.mine ? t('La teva incidència ha canviat') : t('Una incidència que segueixes ha canviat'),
        thanks ? `${n.title}. ${thanksBody()}` : `${n.title} → ${STATUS[n.status].label}`,
        `/mapa?inc=${n.incidentId}`,
        `inc-${n.incidentId}-${n.status}`,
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
    setEvents(await a.listEvents().catch(() => []))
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

  // Envia al servidor la llista de seguiments (només amb compte real) perquè els avisos push també arribin a qui només segueix.
  const followKey = follow ? [...follow.follows].sort().join(',') : null
  useEffect(() => {
    if (!api || !userId || followKey === null) return
    const ids = followKey ? followKey.split(',') : []
    api.syncFollows(ids).catch(() => { /* sense xarxa: es repetirà al proper canvi */ })
  }, [api, userId, followKey])

  const readAllNotifs = useCallback(() => {
    if (!userId || !followRef.current) return
    const next = markAllRead(userId, followRef.current)
    followRef.current = next
    setFollow(next)
  }, [userId])

  // Si l'usuari ja va donar permís, aquest dispositiu es manté subscrit als avisos push del compte.
  useEffect(() => {
    if (api && userId) syncPush(api)
  }, [api, userId])

  const reloadQueue = useCallback(async () => {
    if (!userId) { setQueued([]); return }
    try { setQueued(await outboxList(userId)) } catch { setQueued([]) }
  }, [userId])
  useEffect(() => { reloadQueue() }, [reloadQueue])

  const flushOutbox = useCallback(async () => {
    if (!api || !userId || api.mode !== 'supabase' || flushing.current || !navigator.onLine) return
    flushing.current = true
    let sent = 0
    try {
      for (const r of await outboxList(userId)) {
        const { userId: _u, queuedAt: _q, ...rep } = r
        try {
          await api.createIncident(rep)
          await outboxRemove(r.id)
          sent++
        } catch (e) {
          if (isNetworkError(e)) break
          // Error definitiu (p. ex. compte suspès): es descarta perquè no bloquegi la cua.
          await outboxRemove(r.id)
          toast(t("Una denúncia pendent no s'ha pogut enviar: {m}", { m: (e as Error).message }))
        }
      }
    } finally {
      flushing.current = false
    }
    await reloadQueue()
    if (sent > 0) {
      toast(sent === 1 ? t("S'ha enviat la denúncia que tenies pendent") : t("S'han enviat {n} denúncies pendents", { n: sent }))
      await refreshWith(api).catch(() => undefined)
    }
  }, [api, userId, reloadQueue, refreshWith, toast])

  useEffect(() => {
    flushOutbox()
    window.addEventListener('online', flushOutbox)
    document.addEventListener('visibilitychange', flushOutbox)
    const id = window.setInterval(flushOutbox, POLL_MS)
    return () => {
      window.removeEventListener('online', flushOutbox)
      document.removeEventListener('visibilitychange', flushOutbox)
      window.clearInterval(id)
    }
  }, [flushOutbox])

  const submitReport = useCallback(
    async (n: NewIncident, opts?: { publish?: boolean }): Promise<'sent' | 'queued' | undefined> => {
      if (!api) return undefined
      const id = n.id ?? uid()
      const queue = async () => {
        if (!userId) throw new Error(t('Cal iniciar sessió'))
        await outboxAdd({ ...n, id, userId, queuedAt: new Date().toISOString() })
        await reloadQueue()
        toast(t("Sense connexió: la denúncia es guarda al dispositiu i s'enviarà sola quan tornis a tenir cobertura."))
        return 'queued' as const
      }
      try {
        if (api.mode === 'supabase' && !navigator.onLine) return await queue()
        await api.createIncident({ ...n, id })
        // Un moderador pot publicar-la directament (verificada).
        if (opts?.publish && user?.is_moderator) {
          try {
            await api.moderate(id, 'verify')
            await refreshWith(api)
            toast(t('Publicada al mapa'))
            return 'sent'
          } catch { /* es queda pendent i es veurà a Moderació */ }
        }
        await refreshWith(api)
        toast(t('Gràcies! Un moderador la revisarà aviat.'))
        return 'sent'
      } catch (e) {
        if (api.mode === 'supabase' && isNetworkError(e)) {
          try { return await queue() } catch (e2) { toast((e2 as Error).message); return undefined }
        }
        toast((e as { message?: string })?.message ?? t('Alguna cosa ha fallat'))
        return undefined
      }
    },
    [api, user, userId, reloadQueue, refreshWith, toast],
  )

  const cancelQueued = useCallback(async (id: string) => {
    await outboxRemove(id).catch(() => undefined)
    await reloadQueue()
    toast(t('Denúncia pendent descartada'))
  }, [reloadQueue, toast])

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
        api, user, incidents, events, position, toastMsg, offline, notifs, unread, follows,
        toast, refresh, act, locate, toggleFollow, readAllNotifs, queued, submitReport, cancelQueued,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}
