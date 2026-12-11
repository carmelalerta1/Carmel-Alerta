import { locale, t } from './i18n'

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36)
}

export function timeAgo(iso: string): string {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 1) return t('ara mateix')
  if (m < 60) return t('fa {n} min', { n: m })
  const h = Math.round(m / 60)
  if (h < 24) return t('fa {n} h', { n: h })
  const d = Math.round(h / 24)
  if (d < 30) return t('fa {n} d', { n: d })
  return new Date(iso).toLocaleDateString(locale())
}

export function incidentTitle(description: string, fallback: string): string {
  const text = description.trim()
  if (!text) return fallback
  const first = text.split(/[.\n]/)[0].trim()
  return first.length > 70 ? first.slice(0, 67) + '…' : first
}

/** Minúscules i sense accents, per cercar sense preocupar-se de la grafia. */
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}
