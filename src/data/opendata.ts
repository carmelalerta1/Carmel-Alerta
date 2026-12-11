import { CARMEL_BOUNDS } from '../lib/geo'

/**
 * Capes de la Guia del barri a partir de dades obertes de l'Ajuntament (Open Data BCN, CKAN).
 * El carregador és defensiu: descobreix el recurs del conjunt de dades, detecta les columnes de
 * coordenades per nom i es queda només amb els punts del Carmel. Si res no funciona, la Guia ho diu
 * i la resta de l'app no es veu afectada. El resultat es guarda 7 dies al dispositiu.
 */
const BASE = 'https://opendata-ajuntament.barcelona.cat/data/api/3/action'
const TTL = 7 * 24 * 3600 * 1000
const PAD = 0.004

export interface Poi {
  id: string
  name: string
  address: string
  lat: number
  lng: number
}

export interface LayerDef {
  id: 'fonts' | 'refugis'
  /** Identificadors possibles del conjunt de dades, per ordre de preferència */
  datasets: string[]
  /** Cerca de reserva si cap identificador existeix */
  query: string
  icon: string
}

export const LAYERS: LayerDef[] = [
  { id: 'fonts', datasets: ['fonts', 'fonts-daigua-potable', 'fonts-aigua-beure'], query: "fonts d'aigua per beure", icon: 'water_drop' },
  { id: 'refugis', datasets: ['xarxa-refugis-climatics', 'refugis-climatics'], query: 'refugis climàtics', icon: 'ac_unit' },
]

interface Resource { id: string; name?: string; format?: string; url?: string; datastore_active?: boolean; last_modified?: string; created?: string }

async function getJson(url: string): Promise<any> {
  const r = await fetch(url)
  if (!r.ok) throw new Error(String(r.status))
  return r.json()
}

async function findResource(layer: LayerDef): Promise<Resource> {
  let resources: Resource[] | null = null
  for (const id of layer.datasets) {
    try {
      const j = await getJson(`${BASE}/package_show?id=${encodeURIComponent(id)}`)
      if (j?.success && j.result?.resources?.length) { resources = j.result.resources; break }
    } catch { /* prova el següent */ }
  }
  if (!resources) {
    const j = await getJson(`${BASE}/package_search?q=${encodeURIComponent(layer.query)}&rows=1`)
    resources = j?.result?.results?.[0]?.resources ?? null
  }
  if (!resources?.length) throw new Error('sense recursos')
  const stamp = (r: Resource) => r.last_modified || r.created || ''
  const usable = resources.filter((r) => r.datastore_active || /csv/i.test(r.format ?? ''))
  usable.sort((a, b) => Number(!!b.datastore_active) - Number(!!a.datastore_active) || stamp(b).localeCompare(stamp(a)))
  if (!usable[0]) throw new Error('sense recurs utilitzable')
  return usable[0]
}

/** CSV amb cometes (RFC 4180 bàsic) i separador coma o punt i coma. */
export function parseCsv(text: string): Record<string, string>[] {
  const src = text.replace(/^﻿/, '')
  const head = src.split(/\r?\n/, 1)[0] ?? ''
  const sep = (head.match(/;/g)?.length ?? 0) > (head.match(/,/g)?.length ?? 0) ? ';' : ','
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"') { if (src[i + 1] === '"') { cell += '"'; i++ } else quoted = false } else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === sep) { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(cell); cell = ''
      if (row.length > 1 || row[0] !== '') rows.push(row)
      row = []
    } else cell += ch
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row) }
  const [keys, ...body] = rows
  if (!keys) return []
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k.trim(), (r[i] ?? '').trim()])))
}

const num = (v: unknown) => {
  const n = Number(String(v ?? '').replace(',', '.'))
  return Number.isFinite(n) ? n : NaN
}

function toPois(rows: Record<string, unknown>[], layer: string): Poi[] {
  if (!rows.length) return []
  const keys = Object.keys(rows[0])
  const lat = keys.find((k) => /(^|_)lat(itud|itude)?$/i.test(k))
  const lng = keys.find((k) => /(^|_)(lon|lng|long|longitud|longitude)$/i.test(k))
  if (!lat || !lng) throw new Error('sense coordenades')
  const name = keys.find((k) => /^(name|nom|nom_equipament|equipament)$/i.test(k)) ?? keys.find((k) => /(^|_)(nom|name)(_|$)/i.test(k))
  const road = keys.find((k) => /(road_name|carrer|street|adre[cç]a|address)/i.test(k))
  const nr = keys.find((k) => /(street_number|numero|number|num)$/i.test(k) && k !== road)
  const { south, north, west, east } = CARMEL_BOUNDS
  const out: Poi[] = []
  rows.forEach((r, n) => {
    const la = num(r[lat]); const lo = num(r[lng])
    if (!(la >= south - PAD && la <= north + PAD && lo >= west - PAD && lo <= east + PAD)) return
    const street = road ? String(r[road] ?? '').trim() : ''
    const number = nr ? String(r[nr] ?? '').trim() : ''
    out.push({
      id: `${layer}-${n}`,
      name: (name ? String(r[name] ?? '').trim() : '') || street || layer,
      address: [street, number].filter(Boolean).join(', '),
      lat: la,
      lng: lo,
    })
  })
  return out
}

export async function loadLayer(layer: LayerDef, force = false): Promise<Poi[]> {
  const ck = `carmel-alerta:poi:${layer.id}`
  if (!force) {
    try {
      const c = JSON.parse(localStorage.getItem(ck) ?? 'null')
      if (c && Date.now() - c.at < TTL && Array.isArray(c.pois)) return c.pois
    } catch { /* cache danyada */ }
  }
  const res = await findResource(layer)
  let pois: Poi[]
  if (res.datastore_active) {
    const j = await getJson(`${BASE}/datastore_search?resource_id=${res.id}&limit=20000`)
    pois = toPois(j?.result?.records ?? [], layer.id)
  } else {
    if (!res.url) throw new Error('sense URL')
    const r = await fetch(res.url)
    if (!r.ok) throw new Error(String(r.status))
    pois = toPois(parseCsv(await r.text()), layer.id)
  }
  try { localStorage.setItem(ck, JSON.stringify({ at: Date.now(), pois })) } catch { /* res */ }
  return pois
}
