import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import L from 'leaflet'
import { MapContainer, Marker, TileLayer } from 'react-leaflet'
import { useApp } from '../state/AppContext'
import { CARMEL_CENTER, distanceM, shortDistance } from '../lib/geo'
import { t } from '../lib/i18n'
import { timeAgo } from '../lib/util'
import { LAYERS, loadLayer, type LayerDef, type Poi } from '../data/opendata'
import type { Notice } from '../types'
import Icon from '../components/Icon'
import { MAX_BOUNDS, PREVIEW, TILES, TILE_ATTR } from '../components/MapView'

const LAYER_LABEL: Record<LayerDef['id'], () => string> = {
  fonts: () => t("Fonts d'aigua"),
  refugis: () => t('Refugis climàtics'),
}
const LAYER_HINT: Record<LayerDef['id'], () => string> = {
  fonts: () => t("Fonts per beure aigua als carrers i parcs del barri."),
  refugis: () => t("Espais frescos o acollidors per resguardar-te de la calor extrema."),
}

const poiIcon = (icon: string, on: boolean) =>
  L.divIcon({
    className: '',
    html: `<div class="flex items-center justify-center rounded-full bg-secondary text-on-secondary shadow-lg ${on ? 'ring-4 ring-secondary-fixed' : 'ring-2 ring-white'}" style="width:${on ? 40 : 32}px;height:${on ? 40 : 32}px"><span class="material-symbols-outlined" style="font-size:${on ? 24 : 19}px;font-variation-settings:'FILL' 1">${icon}</span></div>`,
    iconSize: [on ? 40 : 32, on ? 40 : 32],
    iconAnchor: [on ? 20 : 16, on ? 20 : 16],
  })

type LayerState = { status: 'idle' | 'loading' | 'ok' | 'error'; pois: Poi[] }

const NUMBERS: { n: string; label: () => string; hint: () => string; icon: string }[] = [
  { n: '112', label: () => t('Emergències'), hint: () => t('Perill per a persones, foc, accident'), icon: 'emergency' },
  { n: '092', label: () => t('Guàrdia Urbana'), hint: () => t('Policia local de Barcelona'), icon: 'local_police' },
  { n: '061', label: () => t('Salut Respon'), hint: () => t('Urgències sanitàries i consells de salut'), icon: 'medical_services' },
  { n: '010', label: () => t("Atenció de l'Ajuntament"), hint: () => t('Informació, queixes i incidències a la via pública'), icon: 'support_agent' },
]

export default function GuidePage() {
  const { api, position, locate } = useApp()
  const [active, setActive] = useState<LayerDef['id']>('fonts')
  const [layers, setLayers] = useState<Record<string, LayerState>>({})
  const [sel, setSel] = useState<string | null>(null)
  const [notices, setNotices] = useState<Notice[]>([])

  useEffect(() => { api.listNotices().then((n) => setNotices(n.slice(0, 3))).catch(() => setNotices([])) }, [api])

  const load = useCallback(async (def: LayerDef, force = false) => {
    setLayers((s) => ({ ...s, [def.id]: { status: 'loading', pois: s[def.id]?.pois ?? [] } }))
    try {
      const pois = await loadLayer(def, force)
      setLayers((s) => ({ ...s, [def.id]: { status: 'ok', pois } }))
    } catch {
      setLayers((s) => ({ ...s, [def.id]: { status: 'error', pois: [] } }))
    }
  }, [])

  const def = LAYERS.find((l) => l.id === active)!
  const state = layers[active] ?? { status: 'idle' as const, pois: [] }

  useEffect(() => { if (!layers[active]) load(def) }, [active, def, layers, load])

  const pois = useMemo(() => {
    const list = [...state.pois]
    if (position) list.sort((a, b) => distanceM(position, a) - distanceM(position, b))
    return list
  }, [state.pois, position])

  const route = (p: Poi) => `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${position ? `${position.lat}%2C${position.lng}` : ''}%3B${p.lat}%2C${p.lng}`

  const card = 'rounded-xl bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]'

  return (
    <div className="flex flex-col gap-6 p-gutter pb-8 lg:mx-auto lg:w-full lg:max-w-4xl lg:p-8">
      <div>
        <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-secondary-fixed px-3 py-1 font-label-sm text-label-sm uppercase text-on-secondary-fixed-variant">
          <Icon name="explore" className="!text-[14px]" /> {t('Guia del barri')}
        </span>
        <h1 className="font-headline-xl-mobile text-headline-xl-mobile">{t('Tot el que necessites al Carmel')}</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">
          {t("Serveis útils, fonts, refugis climàtics i l'agenda del barri, en un sol lloc i a prop teu.")}
        </p>
      </div>

      <Link to="/reciclar" className={`${card} flex items-center gap-3`}>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary"><Icon name="recycling" /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-label-lg text-label-lg">{t('Què vols reciclar?')}</span>
          <span className="block text-body-sm text-on-surface-variant">{t('Digues què vols llençar i et diem on va.')}</span>
        </span>
        <Icon name="chevron_right" />
      </Link>

      <Link to="/?intro=1" className="self-start font-label-md text-label-md text-secondary">{t("Torna a veure la presentació de l'app")}</Link>

      <Link to="/serveis" className={`${card} flex items-center gap-3`}>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary"><Icon name="local_pharmacy" /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-label-lg text-label-lg">{t('Serveis a prop teu')}</span>
          <span className="block text-body-sm text-on-surface-variant">{t('Farmàcies, biblioteques, centres cívics i més.')}</span>
        </span>
        <Icon name="chevron_right" />
      </Link>

      <Link to="/com-arribar" className={`${card} flex items-center gap-3`}>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary"><Icon name="directions_transit" /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-label-lg text-label-lg">{t('Com arribar-hi i tràmits')}</span>
          <span className="block text-body-sm text-on-surface-variant">{t('Metro, autobusos, búnquers i enllaços a tràmits.')}</span>
        </span>
        <Icon name="chevron_right" />
      </Link>

      <section aria-labelledby="g-agenda">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 id="g-agenda" className="font-headline-md text-headline-md">{t('Agenda i novetats')}</h2>
          <span className="flex gap-4">
            <Link to="/agenda" className="font-label-md text-label-md text-secondary">{t('Agenda completa →')}</Link>
            <Link to="/noticies" className="font-label-md text-label-md text-secondary">{t('Veure-ho tot →')}</Link>
          </span>
        </div>
        {notices.length === 0 ? (
          <p className="text-body-md text-on-surface-variant">{t('Aviat hi publicarem els actes i avisos del barri.')}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {notices.map((n) => (
              <li key={n.id}>
                <Link to="/noticies" className={`${card} flex items-center gap-3`}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-tertiary-fixed text-on-tertiary-fixed-variant">
                    <Icon name="event" fill />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-label-lg text-label-lg">{n.title}</span>
                    <span className="font-caption text-caption text-on-surface-variant">{timeAgo(n.created_at)}</span>
                  </span>
                  <Icon name="chevron_right" className="text-on-surface-variant" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="g-map">
        <h2 id="g-map" className="font-headline-md text-headline-md">{t('Al teu voltant')}</h2>
        <div className="mt-3 flex gap-2" role="group" aria-label={t('Capa del mapa')}>
          {LAYERS.map((l) => (
            <button
              key={l.id}
              aria-pressed={active === l.id}
              onClick={() => { setActive(l.id); setSel(null) }}
              className={`flex h-10 items-center gap-1.5 rounded-full px-4 font-label-md text-label-md ${active === l.id ? 'bg-secondary text-on-secondary' : 'bg-surface-container-high text-on-surface'}`}
            >
              <Icon name={l.icon} fill className="!text-[18px]" />
              {LAYER_LABEL[l.id]()}
            </button>
          ))}
        </div>
        <p className="mt-2 text-body-sm text-on-surface-variant">{LAYER_HINT[active]()}</p>

        <div className="relative mt-3 h-72 overflow-hidden rounded-xl bg-surface-container lg:h-96">
          <MapContainer
            center={[CARMEL_CENTER.lat, CARMEL_CENTER.lng]}
            zoom={15}
            minZoom={14}
            maxBounds={MAX_BOUNDS}
            zoomControl={false}
            scrollWheelZoom={false}
            className="absolute inset-0 z-0"
          >
            {!PREVIEW && <TileLayer url={TILES} attribution={TILE_ATTR} maxZoom={19} />}
            {pois.map((p) => (
              <Marker
                key={`${p.id}-${p.id === sel}`}
                position={[p.lat, p.lng]}
                icon={poiIcon(def.icon, p.id === sel)}
                title={p.name}
                alt={p.name}
                eventHandlers={{ click: () => setSel(p.id) }}
              />
            ))}
          </MapContainer>
          {state.status === 'loading' && (
            <p role="status" className="absolute inset-x-0 top-3 z-[500] mx-auto w-fit rounded-full bg-white/90 px-3 py-1 font-label-md text-label-md shadow">{t('Carregant…')}</p>
          )}
        </div>

        {state.status === 'error' && (
          <div role="alert" className="mt-3 rounded-xl bg-error-container p-4 text-on-error-container">
            <p className="font-label-lg text-label-lg">{t("No hem pogut carregar aquesta capa ara mateix.")}</p>
            <p className="mt-1 text-body-sm">{t("Les dades vénen de l'Open Data de l'Ajuntament. Revisa la connexió i torna-ho a provar.")}</p>
            <button onClick={() => load(def, true)} className="mt-2 h-10 rounded-lg bg-white px-4 font-label-md text-label-md text-error">{t('Torna-ho a provar')}</button>
          </div>
        )}
        {state.status === 'ok' && pois.length === 0 && (
          <p className="mt-3 rounded-xl bg-surface-container-high p-4 text-body-md text-on-surface-variant">{t('No hem trobat punts dins del barri per a aquesta capa.')}</p>
        )}

        {pois.length > 0 && (
          <>
            <div className="mt-3 flex items-center justify-between">
              <p className="font-label-md text-label-md text-on-surface-variant" aria-live="polite">{t('{n} punts al barri', { n: pois.length })}</p>
              {!position && (
                <button onClick={() => locate()} className="flex h-10 items-center gap-1 font-label-md text-label-md text-secondary">
                  <Icon name="my_location" className="!text-[18px]" /> {t('Ordena per proximitat')}
                </button>
              )}
            </div>
            <ul className="mt-1 flex flex-col gap-2">
              {pois.slice(0, 40).map((p) => (
                <li key={p.id} className={`${card} flex items-center gap-3 ${p.id === sel ? 'ring-2 ring-secondary' : ''}`}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary-fixed text-secondary">
                    <Icon name={def.icon} fill />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-label-lg text-label-lg">{p.name}</span>
                    <span className="block truncate text-body-sm text-on-surface-variant">
                      {p.address}{position ? `${p.address ? ' · ' : ''}${shortDistance(distanceM(position, p))}` : ''}
                    </span>
                  </span>
                  <a
                    href={route(p)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-10 shrink-0 items-center gap-1 rounded-lg bg-secondary-fixed px-3 font-label-md text-label-md text-secondary"
                  >
                    <Icon name="directions_walk" className="!text-[18px]" /> {t('Com arribar-hi')}
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="mt-3 font-caption text-caption text-on-surface-variant">{t("Font: Open Data BCN, Ajuntament de Barcelona.")}</p>
      </section>

      <section aria-labelledby="g-tel">
        <h2 id="g-tel" className="font-headline-md text-headline-md">{t('Telèfons útils')}</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {NUMBERS.map((x) => (
            <li key={x.n}>
              <a href={`tel:${x.n}`} className={`${card} flex items-center gap-3`}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary">
                  <Icon name={x.icon} fill />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-label-lg text-label-lg">{x.label()}</span>
                  <span className="block text-body-sm text-on-surface-variant">{x.hint()}</span>
                </span>
                <span className="font-headline-sm text-headline-sm text-primary">{x.n}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 rounded-xl bg-tertiary-fixed p-3 text-body-sm text-on-tertiary-fixed-variant">
          {t("En una emergència truca sempre al 112. CarmelAlerta serveix per avisar de desperfectes al barri, no per a urgències.")}
        </p>
      </section>
    </div>
  )
}
