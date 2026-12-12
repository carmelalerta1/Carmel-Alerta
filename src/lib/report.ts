import type { Incident, IncidentEvent } from '../types'
import { PUBLIC_STATUSES } from './categories'
import { buildStats, daysBetween, type Stats, type Waiting } from './transparency'

export type Period = 'month' | 'prev' | '90d'

export function periodRange(p: Period, now = new Date()): { from: Date; to: Date } {
  const y = now.getFullYear(), m = now.getMonth()
  if (p === 'month') return { from: new Date(y, m, 1), to: now }
  if (p === 'prev') return { from: new Date(y, m - 1, 1), to: new Date(y, m, 1) }
  return { from: new Date(now.getTime() - 90 * 86400e3), to: now }
}

/** «Carrer de Sentmenat, 12, Barcelona» → «Carrer de Sentmenat». Sense adreça fiable → null. */
export function streetOf(address: string): string | null {
  const first = (address || '').split(',')[0].trim().replace(/\s+\d+[A-Za-zºª-]*$/, '').trim()
  return first.length >= 3 && !/^\d/.test(first) ? first : null
}

export interface StreetRow { street: string; count: number; open: number }
export interface Report {
  stats: Stats
  newInPeriod: number
  solvedInPeriod: number
  streets: StreetRow[]
  /** Pendents més antigues (de tot el barri, no només del període) */
  oldest: Waiting[]
}

export function buildReport(all: Incident[], events: IncidentEvent[], p: Period, now = new Date()): Report {
  const { from, to } = periodRange(p, now)
  const pub = all.filter((i) => PUBLIC_STATUSES.includes(i.status))
  const inP = pub.filter((i) => { const c = new Date(i.created_at); return c >= from && c < to })
  const stats = buildStats(inP, events, now.getTime())
  const streets = new Map<string, StreetRow>()
  for (const i of inP) {
    const s = streetOf(i.address)
    if (!s) continue
    const r = streets.get(s) ?? { street: s, count: 0, open: 0 }
    r.count++
    if (i.status !== 'solved') r.open++
    streets.set(s, r)
  }
  const oldest = pub.filter((i) => i.status !== 'solved')
    .map((incident) => ({ incident, days: daysBetween(incident.created_at, now.getTime()) }))
    .sort((a, b) => b.days - a.days).slice(0, 5)
  return {
    stats,
    newInPeriod: inP.length,
    solvedInPeriod: stats.solved,
    streets: [...streets.values()].sort((a, b) => b.count - a.count || b.open - a.open).slice(0, 8),
    oldest,
  }
}
