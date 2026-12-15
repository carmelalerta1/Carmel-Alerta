import type { LatLng } from '../types'
import { CARMEL_BOUNDS, distanceM } from './geo'
import { t } from './i18n'

export type ServiceKind = 'pharmacy' | 'health' | 'library' | 'civic' | 'market' | 'playground' | 'bicing' | 'cinema' | 'police' | 'fuel' | 'recycling' | 'aed' | 'water'

export interface ServiceDef { id: ServiceKind; icon: string; label: () => string; tag: [string, string] }

export const SERVICES: ServiceDef[] = [
  { id: 'aed', icon: 'monitor_heart', label: () => t("Desfibril·ladors (DEA)"), tag: ['emergency', 'defibrillator'] },
  { id: 'water', icon: 'water_drop', label: () => t("Fonts d'aigua"), tag: ['amenity', 'drinking_water'] },
  { id: 'pharmacy', icon: 'local_pharmacy', label: () => t('Farmàcies'), tag: ['amenity', 'pharmacy'] },
  { id: 'health', icon: 'medical_services', label: () => t('Salut (CAP, clíniques)'), tag: ['amenity', 'clinic|hospital'] },
  { id: 'library', icon: 'local_library', label: () => t('Biblioteques'), tag: ['amenity', 'library'] },
  { id: 'civic', icon: 'groups', label: () => t('Centres cívics i casals'), tag: ['amenity', 'community_centre'] },
  { id: 'market', icon: 'storefront', label: () => t('Mercats'), tag: ['amenity', 'marketplace'] },
  { id: 'playground', icon: 'child_care', label: () => t('Àrees de joc infantil'), tag: ['leisure', 'playground'] },
  { id: 'bicing', icon: 'pedal_bike', label: () => t('Bicing'), tag: ['amenity', 'bicycle_rental'] },
  { id: 'cinema', icon: 'theaters', label: () => t('Cinemes'), tag: ['amenity', 'cinema'] },
  { id: 'police', icon: 'local_police', label: () => t('Comissaries'), tag: ['amenity', 'police'] },
  { id: 'recycling', icon: 'recycling', label: () => t('Punts de reciclatge'), tag: ['amenity', 'recycling'] },
  { id: 'fuel', icon: 'local_gas_station', label: () => t('Benzineres'), tag: ['amenity', 'fuel'] },
]

export interface Place {
  id: string
  kind: ServiceKind
  name: string | null
  address: string | null
  lat: number
  lng: number
}

const PAD = 0.006
const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
]
const TTL = 7 * 86400e3

/** Els punts de reciclatge són molts i pesen: es demanen a part, només quan l'usuari els obre. */
export type Group = 'core' | 'recycling'
const inGroup = (g: Group) => SERVICES.filter((s) => (g === 'recycling') === (s.id === 'recycling'))
const cacheKey = (g: Group) => `carmel-alerta:services:v4:${g}`

export function buildQuery(g: Group = 'core'): string {
  const { south, west, north, east } = CARMEL_BOUNDS
  const bb = [south - PAD, west - PAD, north + PAD, east + PAD].map((n) => n.toFixed(4)).join(',')
  const parts = inGroup(g).map((s) => `nwr["${s.tag[0]}"~"^(${s.tag[1]})$"](${bb});`).join('')
  return `[out:json][timeout:40];(${parts});out center tags 2000;`
}

const kindOf = (tags: Record<string, string>): ServiceKind | null => {
  for (const s of SERVICES) {
    const v = tags[s.tag[0]]
    if (v && new RegExp(`^(${s.tag[1]})$`).test(v)) return s.id
  }
  return null
}

export function parsePlaces(json: unknown): Place[] {
  const els = (json as { elements?: any[] })?.elements
  if (!Array.isArray(els)) return []
  const out: Place[] = []
  for (const e of els) {
    const tags = e?.tags as Record<string, string> | undefined
    const lat = e?.lat ?? e?.center?.lat
    const lng = e?.lon ?? e?.center?.lon
    if (!tags || !Number.isFinite(lat) || !Number.isFinite(lng)) continue
    const kind = kindOf(tags)
    if (!kind) continue
    const street = tags['addr:street']
    out.push({
      id: `${e.type}/${e.id}`,
      kind,
      name: tags.name || null,
      address: street ? [street, tags['addr:housenumber']].filter(Boolean).join(', ') : null,
      lat, lng,
    })
  }
  return out
}

export function sortByDistance(list: Place[], from: LatLng): { place: Place; m: number }[] {
  return list.map((place) => ({ place, m: distanceM(from, place) })).sort((a, b) => a.m - b.m)
}

function readCache(g: Group): Place[] | null {
  try {
    const c = JSON.parse(localStorage.getItem(cacheKey(g)) || 'null')
    return c && Date.now() - c.at < TTL && Array.isArray(c.places) ? c.places : null
  } catch { return null }
}

async function fetchOnce(url: string, body: string): Promise<Place[]> {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 45000)
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body, signal: ctl.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const text = await res.text()
    // Overpass respon 200 amb un avís en lloc de dades quan va saturat
    if (!text.trim().startsWith('{')) throw new Error('resposta no vàlida')
    const json = JSON.parse(text)
    if (json?.remark && !json?.elements?.length) throw new Error(String(json.remark).slice(0, 80))
    const raw = Array.isArray(json?.elements) ? json.elements.length : 0
    const places = parsePlaces(json)
    // Un barri sense cap servei no és creïble: es tracta com a fallada i es prova el següent servidor.
    if (!places.length) throw new Error(`0 resultats (${raw} elements rebuts)`)
    return places
  } finally { clearTimeout(timer) }
}

export class ServicesError extends Error {}

/** Carrega serveis d'OpenStreetMap (Overpass) amb diversos miralls i cache. Si tot falla, usa dades velles; si no n'hi ha, llança. */
export async function loadServices(g: Group = 'core'): Promise<{ places: Place[]; stale: boolean }> {
  const fresh = readCache(g)
  if (fresh) return { places: fresh, stale: false }
  const body = 'data=' + encodeURIComponent(buildQuery(g))
  const errs: string[] = []
  for (const url of ENDPOINTS) {
    try {
      const places = await fetchOnce(url, body)
      try { localStorage.setItem(cacheKey(g), JSON.stringify({ at: Date.now(), places })) } catch { /* ple */ }
      return { places, stale: false }
    } catch (e) {
      errs.push(`${new URL(url).hostname}: ${(e as Error).message}`)
    }
  }
  try {
    const old = JSON.parse(localStorage.getItem(cacheKey(g)) || 'null')
    if (old?.places?.length) return { places: old.places, stale: true }
  } catch { /* res */ }
  throw new ServicesError(errs.join(' · '))
}
