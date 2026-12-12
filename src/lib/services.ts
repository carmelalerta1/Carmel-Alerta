import type { LatLng } from '../types'
import { CARMEL_BOUNDS, distanceM } from './geo'
import { t } from './i18n'

export type ServiceKind = 'pharmacy' | 'health' | 'library' | 'civic' | 'market' | 'playground' | 'bicing' | 'cinema' | 'police' | 'fuel' | 'recycling'

export interface ServiceDef { id: ServiceKind; icon: string; label: () => string; tag: [string, string] }

export const SERVICES: ServiceDef[] = [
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
const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
const CACHE_KEY = 'carmel-alerta:services:v2'
const TTL = 7 * 86400e3

export function buildQuery(): string {
  const { south, west, north, east } = CARMEL_BOUNDS
  const bb = [south - PAD, west - PAD, north + PAD, east + PAD].map((n) => n.toFixed(4)).join(",")
  const parts = SERVICES.map((s) => `nwr["${s.tag[0]}"~"^(${s.tag[1]})$"](${bb});`).join('')
  return `[out:json][timeout:25];(${parts});out center tags 1500;`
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

function readCache(): Place[] | null {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null')
    return c && Date.now() - c.at < TTL && Array.isArray(c.places) ? c.places : null
  } catch { return null }
}

/** Carrega serveis des d'OpenStreetMap (Overpass). Cau a la cache si falla. Llança si no hi ha res. */
export async function loadServices(): Promise<{ places: Place[]; stale: boolean }> {
  const fresh = readCache()
  if (fresh) return { places: fresh, stale: false }
  const body = 'data=' + encodeURIComponent(buildQuery())
  let lastErr: unknown
  for (const url of ENDPOINTS) {
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body })
      if (!res.ok) throw new Error(String(res.status))
      const places = parsePlaces(await res.json())
      if (places.length) {
        try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), places })) } catch { /* ple */ }
      }
      return { places, stale: false }
    } catch (e) { lastErr = e }
  }
  try {
    const old = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null')
    if (old?.places?.length) return { places: old.places, stale: true }
  } catch { /* res */ }
  throw lastErr
}
