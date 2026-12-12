import type { AgendaEvent } from '../types'
import { t, locale } from './i18n'

export type AgendaCat = AgendaEvent['category']
export const AGENDA_CATS: { id: AgendaCat; icon: string; label: () => string }[] = [
  { id: 'festa', icon: 'celebration', label: () => t('Festa') },
  { id: 'cultura', icon: 'theater_comedy', label: () => t('Cultura') },
  { id: 'esport', icon: 'sports_soccer', label: () => t('Esport') },
  { id: 'mercat', icon: 'storefront', label: () => t('Mercat') },
  { id: 'infantil', icon: 'child_care', label: () => t('Infantil') },
  { id: 'comunitat', icon: 'groups', label: () => t('Comunitat') },
  { id: 'altres', icon: 'event', label: () => t('Altres') },
]
export const agendaCat = (id: string) => AGENDA_CATS.find((c) => c.id === id) ?? AGENDA_CATS[AGENDA_CATS.length - 1]

const DAY = 86400e3
export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

/** Una activitat «és vigent» fins que acaba (o fins al final del dia d'inici si no té hora de fi). */
export function endsAt(e: AgendaEvent): number {
  if (e.ends_at) return new Date(e.ends_at).getTime()
  return startOfDay(new Date(e.starts_at)).getTime() + DAY
}
export const isUpcoming = (e: AgendaEvent, now = Date.now()) => endsAt(e) > now

export function dayKey(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function dayLabel(iso: string, now = new Date()): string {
  const d = startOfDay(new Date(iso)).getTime()
  const today = startOfDay(now).getTime()
  const full = new Date(iso).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' })
  if (d === today) return `${t('Avui')} · ${full}`
  if (d === today + DAY) return `${t('Demà')} · ${full}`
  return full.charAt(0).toUpperCase() + full.slice(1)
}

export const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })

export function rangeLabel(e: AgendaEvent): string {
  return e.ends_at && dayKey(e.ends_at) === dayKey(e.starts_at) ? `${timeLabel(e.starts_at)}–${timeLabel(e.ends_at)}` : timeLabel(e.starts_at)
}

export type Period = 'all' | 'today' | 'weekend' | 'week'
export function inPeriod(e: AgendaEvent, p: Period, now = new Date()): boolean {
  if (p === 'all') return true
  const s = new Date(e.starts_at)
  const today = startOfDay(now)
  if (p === 'today') return dayKey(e.starts_at) === dayKey(now.toISOString())
  if (p === 'week') return s.getTime() < today.getTime() + 7 * DAY
  // cap de setmana: el proper dissabte i diumenge (o el que ja ha començat)
  const dow = today.getDay() // 0 = diumenge
  const toSat = dow === 0 ? -1 : 6 - dow
  const sat = today.getTime() + toSat * DAY
  return s.getTime() >= sat && s.getTime() < sat + 2 * DAY
}

const icsEsc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

/** Fitxer .ics (compatible amb Google Calendar, Apple Calendar, Outlook…) */
export function toIcs(e: AgendaEvent): string {
  const start = new Date(e.starts_at)
  const end = e.ends_at ? new Date(e.ends_at) : new Date(start.getTime() + 3600e3)
  const loc = [e.place, e.address].filter(Boolean).join(', ')
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CarmelAlerta//Agenda//CA', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${e.id}@carmel-alerta`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsEsc(e.title)}`,
    loc ? `LOCATION:${icsEsc(loc)}` : '',
    e.description ? `DESCRIPTION:${icsEsc(e.description)}` : '',
    e.url ? `URL:${e.url}` : '',
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).join('\r\n')
}

export function downloadIcs(e: AgendaEvent) {
  const blob = new Blob([toIcs(e)], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${e.title.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40) || 'activitat'}.ics`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Cache perquè l'agenda també es vegi sense connexió */
const KEY = 'carmel-alerta:cache:agenda'
export const readAgendaCache = (): AgendaEvent[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as AgendaEvent[] } catch { return [] }
}
export const writeAgendaCache = (l: AgendaEvent[]) => { try { localStorage.setItem(KEY, JSON.stringify(l)) } catch { /* res */ } }
