import type { CategoryId, Status } from '../types'
import { t } from './i18n'

export interface CategoryDef {
  id: CategoryId
  label: string
  short: string
  icon: string
  /** clases completas (Tailwind las detecta en el código fuente) */
  pin: string
  ring: string
  chipIcon: string
}

// Els textos són getters perquè es tradueixin segons l'idioma actiu en el moment de llegir-los.
export const CATEGORIES: CategoryDef[] = [
  { id: 'neteja', get label() { return t('Neteja i residus') }, get short() { return t('Neteja') }, icon: 'delete', pin: 'bg-tertiary text-on-tertiary', ring: 'ring-tertiary-fixed', chipIcon: 'text-tertiary-container' },
  { id: 'voreres', get label() { return t('Voreres i desperfectes') }, get short() { return t('Voreres') }, icon: 'construction', pin: 'bg-primary text-on-primary', ring: 'ring-primary-fixed', chipIcon: 'text-primary' },
  { id: 'enllumenat', get label() { return t('Enllumenat públic') }, get short() { return t('Enllumenat') }, icon: 'lightbulb', pin: 'bg-secondary text-on-secondary', ring: 'ring-secondary-fixed', chipIcon: 'text-secondary' },
  { id: 'mobiliari', get label() { return t('Mobiliari urbà') }, get short() { return t('Mobiliari') }, icon: 'chair', pin: 'bg-inverse-surface text-inverse-on-surface', ring: 'ring-surface-dim', chipIcon: 'text-on-surface-variant' },
  { id: 'barreres', get label() { return t('Barreres arquitectòniques') }, get short() { return t('Barreres') }, icon: 'accessible', pin: 'bg-secondary text-on-secondary', ring: 'ring-secondary-fixed', chipIcon: 'text-secondary' },
  { id: 'transit', get label() { return t('Problemes de trànsit') }, get short() { return t('Trànsit') }, icon: 'traffic', pin: 'bg-primary text-on-primary', ring: 'ring-primary-fixed', chipIcon: 'text-primary' },
  { id: 'obres', get label() { return t('Obres i carrers tallats') }, get short() { return t('Obres') }, icon: 'engineering', pin: 'bg-primary-container text-on-primary-container', ring: 'ring-primary-fixed', chipIcon: 'text-primary-container' },
  { id: 'verd', get label() { return t('Zones verdes') }, get short() { return t('Zones verdes') }, icon: 'park', pin: 'bg-green-600 text-white', ring: 'ring-green-100', chipIcon: 'text-green-600' },
]

export const catById = (id: CategoryId): CategoryDef =>
  CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0]

export interface StatusDef { label: string; short: string; detail: string; cls: string; icon: string }

export const STATUS: Record<Status, StatusDef> = {
  pending: { get label() { return t('Pendent de verificació') }, get short() { return t('Pendent') }, get detail() { return t('Un moderador la revisarà aviat') }, cls: 'bg-amber-100 text-amber-700', icon: 'schedule' },
  verified: { get label() { return t('Verificada') }, get short() { return t('Verificada') }, get detail() { return t("Verificada. Encara no comunicada a l'Ajuntament") }, cls: 'bg-green-100 text-green-700', icon: 'verified' },
  communicated: { get label() { return t("Comunicada a l'Ajuntament") }, get short() { return t('Comunicada') }, get detail() { return t("Comunicada a l'Ajuntament") }, cls: 'bg-secondary-fixed text-on-secondary-fixed-variant', icon: 'send' },
  in_progress: { get label() { return t('En procés de resolució') }, get short() { return t('En procés') }, get detail() { return t('En procés de resolució') }, cls: 'bg-tertiary-fixed text-on-tertiary-fixed-variant', icon: 'engineering' },
  solved: { get label() { return t('Solucionada') }, get short() { return t('Solucionada') }, get detail() { return t('Solucionada. Gràcies, veïns!') }, cls: 'bg-green-100 text-green-700', icon: 'task_alt' },
  rejected: { get label() { return t('Rebutjada') }, get short() { return t('Rebutjada') }, get detail() { return t('Rebutjada pel moderador') }, cls: 'bg-error-container text-on-error-container', icon: 'block' },
}

/** Estados visibles para todo el mundo */
export const PUBLIC_STATUSES: Status[] = ['verified', 'communicated', 'in_progress', 'solved']

export const LEVELS = [
  { n: 1, get name() { return t('Veí nou') }, min: 0 },
  { n: 2, get name() { return t('Veí atent') }, min: 100 },
  { n: 3, get name() { return t('Veí actiu') }, min: 250 },
  { n: 4, get name() { return t('Veí guardià') }, min: 400 },
  { n: 5, get name() { return t('Ambaixador del Carmel') }, min: 700 },
]

export function levelInfo(lifetime: number) {
  let idx = 0
  LEVELS.forEach((l, i) => { if (lifetime >= l.min) idx = i })
  const current = LEVELS[idx]
  const next = LEVELS[idx + 1] ?? null
  const progress = next ? (lifetime - current.min) / (next.min - current.min) : 1
  return { current, next, remaining: next ? next.min - lifetime : 0, progress }
}
