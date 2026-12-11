import type { Incident } from '../types'
import { t } from './i18n'
import { incidentTitle } from './util'
import { catById } from './categories'

const WEEK = 7 * 24 * 3600 * 1000

export interface Digest {
  reported: Incident[]
  solved: Incident[]
  open: number
  top: Incident | null
}

export function buildDigest(list: Incident[], now = Date.now()): Digest {
  const since = now - WEEK
  const pub = list.filter((i) => !['pending', 'rejected'].includes(i.status))
  const reported = pub.filter((i) => new Date(i.created_at).getTime() >= since)
  const solved = pub.filter((i) => i.status === 'solved' && new Date(i.updated_at).getTime() >= since)
  const openList = pub.filter((i) => i.status !== 'solved')
  const top = openList.filter((i) => i.supports > 0).sort((a, b) => b.supports - a.supports)[0] ?? null
  return { reported, solved, open: openList.length, top }
}

export function digestText(d: Digest): string {
  const lines = [
    t('Resum de la setmana al Carmel'),
    t('{n} incidències noves verificades', { n: d.reported.length }),
    t('{n} incidències solucionades', { n: d.solved.length }),
    t('{n} incidències obertes ara mateix', { n: d.open }),
  ]
  if (d.top) {
    lines.push(t('La més recolzada: {title} ({n} suports)', {
      title: incidentTitle(d.top.description, catById(d.top.category).label), n: d.top.supports,
    }))
  }
  lines.push('CarmelAlerta · ' + window.location.origin)
  return lines.join('\n')
}
