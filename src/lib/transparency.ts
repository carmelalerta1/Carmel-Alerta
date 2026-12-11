import type { Incident, IncidentEvent, Status } from '../types'
import { PUBLIC_STATUSES } from './categories'

const DAY = 86400e3

export type StatusDates = Partial<Record<Status, string>>

/** Data en què la incidència va arribar a cada estat. Si no hi ha historial, només es coneix l'estat actual (updated_at). */
export function statusDates(i: Incident, events: IncidentEvent[]): StatusDates {
  const out: StatusDates = {}
  for (const e of events) {
    if (e.incident_id !== i.id) continue
    if (!out[e.status] || e.created_at < out[e.status]!) out[e.status] = e.created_at
  }
  if (PUBLIC_STATUSES.includes(i.status) && !out[i.status]) out[i.status] = i.updated_at
  return out
}

export const daysBetween = (a: string, b: string | number) =>
  Math.max(0, (typeof b === 'number' ? b : new Date(b).getTime()) / DAY - new Date(a).getTime() / DAY)

function median(xs: number[]): number | null {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export interface Waiting { incident: Incident; days: number }
export interface CategoryRow { category: Incident['category']; total: number; solved: number }

export interface Stats {
  total: number
  solved: number
  open: number
  solvedPct: number
  medianDaysToSolve: number | null
  medianDaysToCommunicate: number | null
  waitingOver30: number
  notCommunicated: number
  longestWaiting: Waiting[]
  byCategory: CategoryRow[]
}

export function buildStats(list: Incident[], events: IncidentEvent[], now = Date.now()): Stats {
  const pub = list.filter((i) => PUBLIC_STATUSES.includes(i.status))
  const solvedL = pub.filter((i) => i.status === 'solved')
  const openL = pub.filter((i) => i.status !== 'solved')
  const byInc = new Map<string, StatusDates>()
  for (const i of pub) byInc.set(i.id, statusDates(i, events))

  const toSolve = solvedL.flatMap((i) => { const d = byInc.get(i.id)!.solved; return d ? [daysBetween(i.created_at, d)] : [] })
  const toComm = pub.flatMap((i) => { const d = byInc.get(i.id)!.communicated; return d ? [daysBetween(i.created_at, d)] : [] })
  const waiting = openL.map((incident) => ({ incident, days: daysBetween(incident.created_at, now) })).sort((a, b) => b.days - a.days)

  const cats = new Map<Incident['category'], CategoryRow>()
  for (const i of pub) {
    const r = cats.get(i.category) ?? { category: i.category, total: 0, solved: 0 }
    r.total++
    if (i.status === 'solved') r.solved++
    cats.set(i.category, r)
  }

  return {
    total: pub.length,
    solved: solvedL.length,
    open: openL.length,
    solvedPct: pub.length ? Math.round((solvedL.length / pub.length) * 100) : 0,
    medianDaysToSolve: median(toSolve),
    medianDaysToCommunicate: median(toComm),
    waitingOver30: waiting.filter((w) => w.days > 30).length,
    notCommunicated: openL.filter((i) => i.status === 'verified').length,
    longestWaiting: waiting.slice(0, 5),
    byCategory: [...cats.values()].sort((a, b) => b.total - a.total),
  }
}

/** «3 dies», «menys d'1 dia» */
export function fmtDays(d: number, tr: (ca: string, v?: Record<string, number>) => string): string {
  if (d < 1) return tr("menys d'1 dia")
  const n = Math.round(d)
  return n === 1 ? tr('1 dia') : tr('{n} dies', { n })
}
