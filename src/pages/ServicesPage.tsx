import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { CARMEL_CENTER, shortDistance } from '../lib/geo'
import { loadServices, SERVICES, sortByDistance, type Group, type Place, type ServiceKind } from '../lib/services'
import { t } from '../lib/i18n'
import Icon from '../components/Icon'
import { readFavorites, toggleFavorite } from '../lib/favorites'

const card = 'rounded-xl bg-white shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]'

export default function ServicesPage() {
  const { position, locate } = useApp()
  const [places, setPlaces] = useState<Place[] | null>(null)
  const [recycling, setRecycling] = useState<Place[] | null>(null)
  const [stale, setStale] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [params] = useSearchParams()
  const wanted = SERVICES.find((s) => s.id === params.get('tipus'))?.id
  const [kind, setKind] = useState<ServiceKind>(wanted ?? 'pharmacy')
  const group: Group = kind === 'recycling' ? 'recycling' : 'core'
  const [tries, setTries] = useState(0)
  const [favs, setFavs] = useState<Place[]>(() => readFavorites())
  const [onlyFavs, setOnlyFavs] = useState(params.get('preferits') === '1')

  // Cada grup es carrega quan cal i només una vegada (els punts de reciclatge pesen més).
  const have = group === 'recycling' ? recycling : places
  useEffect(() => {
    if (have) return
    let live = true
    setError(null)
    loadServices(group)
      .then((r) => {
        if (!live) return
        if (group === 'recycling') setRecycling(r.places); else setPlaces(r.places)
        if (r.stale) setStale(true)
      })
      .catch((e) => { if (live) setError(String(e?.message || 'error')) })
    return () => { live = false }
  }, [group, have, tries])

  const counts = useMemo(() => {
    const c = new Map<ServiceKind, number>()
    for (const p of [...(places ?? []), ...(recycling ?? [])]) c.set(p.kind, (c.get(p.kind) ?? 0) + 1)
    return c
  }, [places, recycling])

  const def = SERVICES.find((s) => s.id === kind)!
  const list = useMemo(
    () => onlyFavs
      ? sortByDistance(favs, position ?? CARMEL_CENTER)
      : sortByDistance(((group === 'recycling' ? recycling : places) ?? []).filter((p) => p.kind === kind), position ?? CARMEL_CENTER).slice(0, 30),
    [places, recycling, group, kind, position, onlyFavs, favs],
  )

  return (
    <div className="flex flex-col gap-4 p-gutter pb-8 lg:mx-auto lg:w-full lg:max-w-3xl lg:p-8">
      <div>
        <Link to="/guia" className="mb-2 inline-flex items-center gap-1 font-label-md text-label-md text-secondary">
          <Icon name="arrow_back" className="!text-[18px]" /> {t('Guia del barri')}
        </Link>
        <h1 className="font-headline-xl-mobile text-headline-xl-mobile">{t('Serveis a prop teu')}</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">{t('Farmàcies, biblioteques, centres cívics i més, ordenats per distància.')}</p>
      </div>

      {!position && (
        <button onClick={() => void locate()} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-4 font-label-lg text-label-lg ring-1 ring-outline-variant/40">
          <Icon name="my_location" /> {t('Ordena segons la meva ubicació')}
        </button>
      )}

      <div role="group" aria-label={t('Tipus de servei')} className="-mx-gutter flex gap-2 overflow-x-auto px-gutter pb-1">
        <button onClick={() => setOnlyFavs(true)} aria-pressed={onlyFavs}
          className={`flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3 font-label-md text-label-md ${onlyFavs ? 'bg-secondary text-on-secondary' : 'bg-white ring-1 ring-outline-variant/40'}`}>
          <Icon name="star" className="!text-[18px]" /> {t('Preferits')} · {favs.length}
        </button>
        {SERVICES.map((s) => (
          <button key={s.id} onClick={() => { setKind(s.id); setOnlyFavs(false) }} aria-pressed={!onlyFavs && kind === s.id}
            className={`flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3 font-label-md text-label-md ${!onlyFavs && kind === s.id ? 'bg-secondary text-on-secondary' : 'bg-white ring-1 ring-outline-variant/40'}`}>
            <Icon name={s.icon} className="!text-[18px]" /> {s.label()}{(s.id === 'recycling' ? recycling : places) ? ` · ${counts.get(s.id) ?? 0}` : ''}
          </button>
        ))}
      </div>

      {error && !onlyFavs ? (
        <div className={`${card} p-4`}>
          <p className="font-label-lg text-label-lg">{t("No hem pogut carregar els serveis.")}</p>
          <p className="mt-1 text-body-sm text-on-surface-variant">{t('Revisa la connexió i torna-ho a provar.')}</p>
          <p className="mt-2 break-words font-caption text-caption text-on-surface-variant">{error}</p>
          <button onClick={() => setTries((n) => n + 1)} className="mt-3 h-11 rounded-lg bg-secondary px-4 font-label-md text-label-md text-on-secondary">{t('Torna-ho a provar')}</button>
        </div>
      ) : !have && !onlyFavs ? (
        <p className={`${card} p-4 text-body-md text-on-surface-variant`} role="status">{t('Carregant…')}</p>
      ) : list.length === 0 ? (
        <p className={`${card} p-4 text-body-md text-on-surface-variant`}>{onlyFavs ? t("Encara no tens preferits. Toca l'estrella d'un lloc per desar-lo.") : t('No en tenim cap al mapa en aquesta zona.')}</p>
      ) : (
        <ul aria-label={onlyFavs ? t('Preferits') : def.label()} className="flex flex-col gap-2">
          {list.map(({ place: p, m }) => {
            const d = SERVICES.find((s) => s.id === p.kind) ?? def
            const fav = favs.some((x) => x.id === p.id)
            return (
            <li key={p.id} className={`${card} flex items-center gap-3 p-3`}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary"><Icon name={d.icon} /></span>
              <span className="min-w-0 flex-1">
                <span className="block line-clamp-2 font-label-lg text-label-lg">{p.name ?? d.label()}</span>
                <span className="block truncate text-body-sm text-on-surface-variant">{[p.address, shortDistance(m)].filter(Boolean).join(' · ')}</span>
              </span>
              <button onClick={() => setFavs((f) => toggleFavorite(f, p))} aria-pressed={fav}
                aria-label={`${fav ? t('Treu dels preferits') : t('Afegeix als preferits')}: ${p.name ?? d.label()}`}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${fav ? 'text-primary' : 'text-on-surface-variant'}`}>
                <Icon name="star" fill={fav} />
              </button>
              <a href={`https://www.openstreetmap.org/directions?route=%3B${p.lat}%2C${p.lng}`} target="_blank" rel="noopener noreferrer"
                aria-label={`${t("Com s'hi va")}: ${p.name ?? d.label()}`} title={t("Com s'hi va")}
                className="flex h-11 shrink-0 items-center gap-1 rounded-lg bg-surface-container-high px-3 font-label-md text-label-md">
                <Icon name="directions" className="!text-[18px]" /> <span className="hidden sm:inline">{t("Com s'hi va")}</span>
              </a>
            </li>
          )
          })}
        </ul>
      )}

      {!onlyFavs && kind === 'aed' && (
        <p role="note" className="rounded-xl bg-error-container p-3 text-body-sm text-on-error-container">
          <b>{t('En una emergència truca al 112.')}</b> {t("Aquest mapa és col·laboratiu i pot no incloure tots els desfibril·ladors ni saber si estan accessibles a aquesta hora.")}
        </p>
      )}

      <p className="font-caption text-caption text-on-surface-variant">
        {t("Dades d'OpenStreetMap (© col·laboradors d'OpenStreetMap). Poden estar incompletes o desactualitzades: confirma horaris i adreces abans d'anar-hi.")}
        {stale ? ` ${t('Mostrem dades desades; pot ser que no estiguin al dia.')}` : ''}
      </p>
    </div>
  )
}
