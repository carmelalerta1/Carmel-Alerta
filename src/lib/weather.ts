import { CARMEL_CENTER } from './geo'
import { t } from './i18n'

/** Temps i qualitat de l'aire del Carmel amb Open-Meteo (gratuït, sense clau). Si falla, la portada simplement no ho mostra. */
export interface Conditions {
  temp: number
  min: number
  max: number
  code: number
  aqi: number | null
  pm10: number | null
  no2: number | null
  at: number
  days?: { date: string; code: number; min: number; max: number; rain: number | null }[]
}

const KEY = 'carmel-alerta:conditions'
const TTL = 30 * 60 * 1000

export function readConditions(): Conditions | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Conditions | null
    return v && typeof v.temp === 'number' ? v : null
  } catch { return null }
}

export async function fetchConditions(signal?: AbortSignal): Promise<Conditions> {
  const { lat, lng } = CARMEL_CENTER
  const w = fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FMadrid&forecast_days=4`,
    { signal },
  ).then((r) => (r.ok ? r.json() : Promise.reject(new Error('weather'))))
  const a = fetch(
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=european_aqi,pm10,nitrogen_dioxide&timezone=Europe%2FMadrid`,
    { signal },
  ).then((r) => (r.ok ? r.json() : null)).catch(() => null)
  const [wj, aj] = await Promise.all([w, a])
  const num = (x: unknown) => (typeof x === 'number' && isFinite(x) ? x : null)
  const temp = num(wj?.current?.temperature_2m)
  if (temp === null) throw new Error('weather')
  const c: Conditions = {
    temp,
    min: num(wj?.daily?.temperature_2m_min?.[0]) ?? temp,
    max: num(wj?.daily?.temperature_2m_max?.[0]) ?? temp,
    code: num(wj?.current?.weather_code) ?? 0,
    aqi: num(aj?.current?.european_aqi),
    pm10: num(aj?.current?.pm10),
    no2: num(aj?.current?.nitrogen_dioxide),
    at: Date.now(),
    days: ((wj?.daily?.time ?? []) as string[]).flatMap((date, n) => {
      const min = num(wj.daily.temperature_2m_min?.[n])
      const max = num(wj.daily.temperature_2m_max?.[n])
      return min === null || max === null ? [] : [{ date, code: num(wj.daily.weather_code?.[n]) ?? 0, min, max, rain: num(wj.daily.precipitation_probability_max?.[n]) }]
    }),
  }
  try { localStorage.setItem(KEY, JSON.stringify(c)) } catch { /* sense espai */ }
  return c
}

export const isFresh = (c: Conditions | null) => !!c?.days && Date.now() - c.at < TTL

/** Codis WMO → icona de Material Symbols i text */
export function weatherInfo(code: number): { icon: string; label: string } {
  if (code === 0) return { icon: 'sunny', label: t('Cel serè') }
  if (code <= 2) return { icon: 'partly_cloudy_day', label: t('Poc ennuvolat') }
  if (code === 3) return { icon: 'cloud', label: t('Ennuvolat') }
  if (code === 45 || code === 48) return { icon: 'foggy', label: t('Boira') }
  if (code >= 51 && code <= 57) return { icon: 'rainy_light', label: t('Plugim') }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { icon: 'rainy', label: t('Pluja') }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { icon: 'weather_snowy', label: t('Neu') }
  if (code >= 95) return { icon: 'thunderstorm', label: t('Tempesta') }
  return { icon: 'cloud', label: t('Variable') }
}

/** Índex europeu de qualitat de l'aire (AEMA) */
export function aqiInfo(aqi: number): { label: string; dot: string } {
  if (aqi <= 20) return { label: t('Bona'), dot: 'bg-sky-500' }
  if (aqi <= 40) return { label: t('Raonablement bona'), dot: 'bg-green-600' }
  if (aqi <= 60) return { label: t('Moderada'), dot: 'bg-yellow-500' }
  if (aqi <= 80) return { label: t('Dolenta'), dot: 'bg-orange-500' }
  if (aqi <= 100) return { label: t('Molt dolenta'), dot: 'bg-red-600' }
  return { label: t('Extremadament dolenta'), dot: 'bg-purple-700' }
}
