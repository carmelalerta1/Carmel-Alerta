import type { Incident, Status } from '../types'

/**
 * Seguiment d'incidències i bústia d'avisos.
 * Es guarda al dispositiu (localStorage) per usuari: funciona igual en mode demostració i amb Supabase.
 * Els avisos es generen comparant l'estat actual de cada incidència seguida amb l'últim que vam veure.
 */
export interface Notif {
  id: string
  incidentId: string
  /** Títol de la incidència en el moment de l'avís (descripció o adreça) */
  title: string
  status: Status
  /** Era una incidència meva? */
  mine: boolean
  at: string
  read: boolean
}

export interface FollowState {
  v: 1
  init: boolean
  follows: string[]
  /** Seguiments retirats a mà, perquè les meves no es tornin a afegir soles */
  ignored: string[]
  seen: Record<string, Status>
  notifs: Notif[]
}

const MAX_NOTIFS = 60
const key = (uid: string) => `carmel-alerta:follow:${uid}`

const empty = (): FollowState => ({ v: 1, init: false, follows: [], ignored: [], seen: {}, notifs: [] })

export function loadFollow(uid: string): FollowState {
  try {
    const raw = JSON.parse(localStorage.getItem(key(uid)) ?? 'null')
    if (raw && raw.v === 1) return { ...empty(), ...raw }
  } catch { /* dades danyades: es comença de nou */ }
  return empty()
}

export function saveFollow(uid: string, s: FollowState) {
  try { localStorage.setItem(key(uid), JSON.stringify(s)) } catch { /* sense espai */ }
}

const noteTitle = (i: Incident) => i.description.split(/[.\n]/)[0].trim().slice(0, 70) || i.address

/**
 * Posa al dia el seguiment amb la llista actual d'incidències.
 * Retorna l'estat nou i els avisos acabats de crear.
 */
export function syncFollow(uid: string, incidents: Incident[], prev: FollowState): { state: FollowState; fresh: Notif[] } {
  const s: FollowState = { ...prev, follows: [...prev.follows], ignored: [...prev.ignored], seen: { ...prev.seen }, notifs: [...prev.notifs] }
  const fresh: Notif[] = []
  const byId = new Map(incidents.map((i) => [i.id, i]))

  for (const i of incidents) {
    const mine = i.author_id === uid
    const tracked = s.follows.includes(i.id)
    if (mine && !tracked && !s.ignored.includes(i.id)) {
      // Les meves es segueixen soles. Les noves comencen com a «pendent» per avisar quan es verifiquen.
      s.follows.push(i.id)
      s.seen[i.id] = s.init ? 'pending' : i.status
    }
  }

  for (const id of s.follows) {
    const i = byId.get(id)
    if (!i) continue
    const before = s.seen[id]
    if (before === undefined) { s.seen[id] = i.status; continue }
    if (before !== i.status) {
      s.seen[id] = i.status
      if (i.status !== 'pending') {
        fresh.push({
          id: `${id}:${i.status}:${Date.now()}`,
          incidentId: id,
          title: noteTitle(i),
          status: i.status,
          mine: i.author_id === uid,
          at: new Date().toISOString(),
          read: false,
        })
      }
    }
  }

  s.init = true
  s.notifs = [...fresh, ...s.notifs].slice(0, MAX_NOTIFS)
  return { state: s, fresh }
}

export function toggleFollowState(uid: string, s: FollowState, i: Incident): FollowState {
  const next: FollowState = { ...s, follows: [...s.follows], ignored: [...s.ignored], seen: { ...s.seen } }
  if (next.follows.includes(i.id)) {
    next.follows = next.follows.filter((x) => x !== i.id)
    if (!next.ignored.includes(i.id)) next.ignored.push(i.id)
  } else {
    next.follows.push(i.id)
    next.ignored = next.ignored.filter((x) => x !== i.id)
    next.seen[i.id] = i.status
  }
  saveFollow(uid, next)
  return next
}

export function markAllRead(uid: string, s: FollowState): FollowState {
  const next = { ...s, notifs: s.notifs.map((n) => (n.read ? n : { ...n, read: true })) }
  saveFollow(uid, next)
  return next
}
