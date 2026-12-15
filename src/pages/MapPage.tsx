import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { CATEGORIES, catById } from '../lib/categories'
import { normalize } from '../lib/util'
import { distanceM, searchAddress } from '../lib/geo'
import { t } from '../lib/i18n'
import type { CategoryId } from '../types'
import Icon from '../components/Icon'
import MapView, { PREVIEW } from '../components/MapView'
import IncidentSheet from '../components/IncidentSheet'
import IncidentList from '../components/IncidentList'

type StatusFilter = 'all' | 'open' | 'solved' | 'mine' | 'following'
type Sort = 'recent' | 'supports' | 'near'

const OPEN = ['verified', 'communicated', 'in_progress']

export default function MapPage() {
  const { incidents, user, api, act, position, locate, toast, follows, toggleFollow } = useApp()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const [cat, setCat] = useState<CategoryId | 'all'>('all')
  const [q, setQ] = useState('')
  const [statusF, setStatusF] = useState<StatusFilter>(params.get('filtre') === 'meves' ? 'mine' : 'all')
  const [sort, setSort] = useState<Sort>('recent')
  const [view, setView] = useState<'map' | 'list'>(params.get('vista') === 'llista' ? 'list' : 'map')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const [selId, setSelId] = useState<string | null>(null)
  const [focus, setFocus] = useState<{ lat: number; lng: number; key: string } | null>(null)

  // Las pendientes solo las ve su autor; los moderadores las revisan en Moderació.
  const onMap = useMemo(
    () => incidents.filter((i) => i.status !== 'rejected' && (i.status !== 'pending' || i.author_id === user?.id)),
    [incidents, user?.id],
  )

  const shown = useMemo(() => {
    const needle = normalize(q)
    let list = onMap.filter((i) => {
      if (cat !== 'all' && i.category !== cat) return false
      if (statusF === 'open' && !OPEN.includes(i.status)) return false
      if (statusF === 'solved' && i.status !== 'solved') return false
      if (statusF === 'mine' && i.author_id !== user?.id) return false
      if (statusF === 'following' && !follows.has(i.id)) return false
      if (needle) {
        const hay = normalize(`${i.address} ${i.description} ${catById(i.category).label}`)
        if (!needle.split(/\s+/).every((w) => hay.includes(w))) return false
      }
      return true
    })
    list = [...list]
    if (sort === 'supports') list.sort((a, b) => b.supports - a.supports || b.created_at.localeCompare(a.created_at))
    else if (sort === 'near' && position) list.sort((a, b) => distanceM(position, a) - distanceM(position, b))
    else list.sort((a, b) => b.created_at.localeCompare(a.created_at))
    return list
  }, [onMap, cat, q, statusF, sort, position, follows, user?.id])

  const selected = incidents.find((i) => i.id === selId) ?? null
  const count = (c: CategoryId) => onMap.filter((i) => i.category === c).length
  const filtering = cat !== 'all' || statusF !== 'all' || !!q.trim()

  const select = (id: string, toMap = false) => {
    const i = incidents.find((x) => x.id === id)
    setSelId(id)
    if (toMap) setView('map')
    if (i) setFocus({ lat: i.lat, lng: i.lng, key: `inc-${id}-${Date.now()}` })
  }

  // Enllaç directe a una incidència: /?inc=ID (el fan servir els avisos i el botó de compartir)
  const incParam = params.get('inc')
  useEffect(() => {
    if (!incParam) return
    const i = incidents.find((x) => x.id === incParam)
    if (i && (i.status !== 'rejected' || i.author_id === user?.id)) {
      setCat('all'); setStatusF('all'); setQ('')
      select(i.id, true)
    } else {
      toast(t("No hem trobat aquesta incidència"))
    }
    setParams((p) => { p.delete('inc'); return p }, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incParam])

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setSelId(null) }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [])

  const goMe = async () => {
    const p = await locate()
    if (p) { setView('map'); setFocus({ ...p, key: `me-${Date.now()}` }) }
  }

  // «A prop meu» des de la portada: llista ordenada per distància.
  useEffect(() => {
    if (params.get('ordre') !== 'prop') return
    setSort('near')
    locate().then((p) => { if (!p) setSort('recent') })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const changeSort = async (s: Sort) => {
    setSort(s)
    if (s === 'near' && !position) {
      const p = await locate()
      if (!p) setSort('recent')
    }
  }

  const findOnMap = async (e?: FormEvent) => {
    e?.preventDefault()
    const text = q.trim()
    if (text.length < 3) return
    setSearching(true)
    const r = await searchAddress(text)
    setSearching(false)
    if (!r) return toast(t('No hem trobat aquest carrer o lloc al Carmel'))
    setView('map')
    setSelId(null)
    setFocus({ lat: r.lat, lng: r.lng, key: `addr-${Date.now()}` })
    toast(t('Mostrant «{name}» al mapa', { name: r.name }))
  }

  const share = async () => {
    if (!selected) return
    const url = `${window.location.origin}/?inc=${selected.id}`
    const text = `${selected.address || t('El Carmel')}: ${selected.description || t('Incidència al barri')}`
    try {
      if (navigator.share) await navigator.share({ title: 'CarmelAlerta', text, url })
      else {
        await navigator.clipboard.writeText(`${text} ${url}`)
        toast(t('Enllaç copiat'))
      }
    } catch { /* cancel·lat */ }
  }

  const support = () => {
    if (!selected) return
    if (!user) return nav('/acces', { state: { from: '/' } })
    act(() => api.support(selected.id), t('Gràcies pel teu suport! +5 punts'))
  }

  const reset = () => { setCat('all'); setStatusF('all'); setQ('') }

  const chip = (active: boolean) =>
    `flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 font-label-md text-label-md shadow-sm transition-colors ${
      active ? 'bg-secondary text-on-secondary' : 'bg-surface-container-lowest text-on-surface ring-1 ring-outline-variant/40'
    }`

  const chips = (
    <>
      <button className={chip(cat === 'all')} aria-pressed={cat === 'all'} onClick={() => setCat('all')}>
        {cat === 'all' && <Icon name="check" className="!text-[16px]" />}
        {t('Totes')}
        <span className="rounded-full bg-black/10 px-1.5 text-caption font-bold">{onMap.length}</span>
      </button>
      {CATEGORIES.map((c) => (
        <button key={c.id} className={chip(cat === c.id)} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>
          <Icon name={c.icon} fill className={`!text-[16px] ${cat === c.id ? '' : c.chipIcon}`} />
          {c.short}
          <span className="rounded-full bg-black/10 px-1.5 text-caption font-bold">{count(c.id)}</span>
        </button>
      ))}
    </>
  )

  const select_ = 'h-11 w-full rounded-lg border border-outline-variant bg-white px-2 font-body-md text-body-md'
  const filters = (
    <div className="grid grid-cols-2 gap-2">
      <label className="block">
        <span className="mb-1 block font-label-sm text-label-sm uppercase text-on-surface-variant">{t('Estat')}</span>
        <select className={select_} value={statusF} onChange={(e) => setStatusF(e.target.value as StatusFilter)}>
          <option value="all">{t('Tots')}</option>
          <option value="open">{t('Obertes')}</option>
          <option value="solved">{t('Solucionades')}</option>
          {user && <option value="mine">{t('Les meves')}</option>}
          {user && <option value="following">{t('Les que segueixo')}</option>}
        </select>
      </label>
      <label className="block">
        <span className="mb-1 block font-label-sm text-label-sm uppercase text-on-surface-variant">{t('Ordena per')}</span>
        <select className={select_} value={sort} onChange={(e) => changeSort(e.target.value as Sort)}>
          <option value="recent">{t('Més recents')}</option>
          <option value="supports">{t('Més suports')}</option>
          <option value="near">{t('Més properes')}</option>
        </select>
      </label>
    </div>
  )

  const searchBox = (
    <form onSubmit={findOnMap} role="search" className="relative min-w-0 flex-1">
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 !text-[20px] text-on-surface-variant" />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label={t('Cerca incidències o un carrer')}
        placeholder={t('Cerca al barri…')}
        enterKeyHint="search"
        className="h-11 w-full rounded-full border-0 bg-surface-container-lowest pl-10 pr-10 font-body-md text-body-md shadow-sm ring-1 ring-outline-variant/40 outline-none focus:ring-2 focus:ring-secondary"
      />
      {q && (
        <button type="button" onClick={() => setQ('')} aria-label={t('Esborra la cerca')} className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-on-surface-variant">
          <Icon name="close" className="!text-[18px]" />
        </button>
      )}
    </form>
  )

  const findRow = q.trim().length >= 3 && (
    <button
      onClick={() => findOnMap()}
      disabled={searching}
      className="flex min-h-11 w-full items-center gap-2 rounded-lg bg-secondary-fixed px-3 text-left font-label-md text-label-md text-on-secondary-fixed-variant disabled:opacity-60"
    >
      <Icon name="pin_drop" className="!text-[18px]" />
      {searching ? t('Cercant…') : t('Mostra «{q}» al mapa', { q: q.trim() })}
    </button>
  )

  const summary = filtering
    ? t('{n} de {total} incidències', { n: shown.length, total: onMap.length })
    : shown.length === 1 ? t('1 incidència al mapa') : t('{n} incidències al mapa', { n: shown.length })
  const emptyMsg = filtering ? t("Cap incidència coincideix amb els filtres.") : t("Encara no hi ha incidències.")

  return (
    <div className="absolute inset-0 lg:flex">
      <aside className="hidden w-[380px] shrink-0 flex-col border-r border-outline-variant/30 bg-surface-container-lowest lg:flex">
        <div className="shrink-0 space-y-3 px-5 pb-4 pt-5">
          <div>
            <h1 className="font-headline-md text-headline-md">{t('Incidències al Carmel')}</h1>
            <p className="text-body-sm text-on-surface-variant" aria-live="polite">{summary}</p>
          </div>
          <div className="flex gap-2">{searchBox}</div>
          {findRow}
          <div className="flex flex-wrap gap-2">{chips}</div>
          {filters}
          {filtering && (
            <button onClick={reset} className="font-label-md text-label-md text-secondary underline">{t('Neteja els filtres')}</button>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto border-t border-outline-variant/30">
          <IncidentList items={shown} selectedId={selId} onSelect={(id) => select(id)} position={position} following={follows} empty={emptyMsg} />
        </div>
      </aside>

      <div className="absolute inset-0 lg:relative lg:flex-1">
        <MapView incidents={shown} selectedId={selId} onSelect={(id) => select(id)} position={position} focus={focus} />

        {/* Vista de llista (mòbil): també és l'alternativa accessible al mapa */}
        {view === 'list' && (
          <div className="absolute inset-0 z-[900] overflow-y-auto bg-surface pt-[7.5rem] lg:hidden">
            <p className="px-5 pb-2 font-label-md text-label-md text-on-surface-variant" aria-live="polite">{summary}</p>
            <IncidentList items={shown} selectedId={selId} onSelect={(id) => select(id, true)} position={position} following={follows} empty={emptyMsg} />
            <div className="h-24" />
          </div>
        )}

        <div className="absolute inset-x-0 top-0 z-[1000] space-y-2 bg-gradient-to-b from-surface/95 via-surface/70 to-transparent px-gutter pb-4 pt-3 lg:hidden">
          <div className="flex items-center gap-2">
            {searchBox}
            <button
              onClick={() => setFiltersOpen((o) => !o)}
              aria-expanded={filtersOpen}
              aria-label={t('Filtres i ordre')}
              className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-sm ring-1 ring-outline-variant/40 ${filtersOpen ? 'bg-secondary text-on-secondary' : 'bg-surface-container-lowest text-secondary'}`}
            >
              <Icon name="tune" />
              {(statusF !== 'all' || sort !== 'recent') && <span aria-hidden="true" className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-primary" />}
            </button>
            <button
              onClick={() => setView(view === 'map' ? 'list' : 'map')}
              aria-label={view === 'map' ? t('Mostra la llista') : t('Mostra el mapa')}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-container-lowest text-secondary shadow-sm ring-1 ring-outline-variant/40"
            >
              <Icon name={view === 'map' ? 'list' : 'map'} />
            </button>
          </div>
          {findRow}
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">{chips}</div>
          {filtersOpen && (
            <div className="rounded-xl bg-surface-container-lowest p-3 shadow-lg">
              {filters}
              {filtering && <button onClick={reset} className="mt-2 font-label-md text-label-md text-secondary underline">{t('Neteja els filtres')}</button>}
            </div>
          )}
        </div>

        {PREVIEW && (
          <span className="absolute bottom-2 left-2 z-[900] rounded bg-white/80 px-2 py-0.5 font-caption text-caption text-on-surface-variant">{t('Previsualització · sense mapa base')}</span>
        )}

        {view === 'map' && (
          <button
            onClick={goMe}
            aria-label={t('La meva ubicació')}
            className="absolute right-3 top-[8.25rem] z-[1000] flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-lowest text-secondary shadow-[0_8px_24px_-4px_rgba(211,82,48,0.16)] lg:right-4 lg:top-4"
          >
            <Icon name="my_location" />
          </button>
        )}

        {selected && view === 'map' ? (
          <IncidentSheet
            incident={selected}
            distance={position ? distanceM(position, selected) : null}
            isMine={user?.id === selected.author_id}
            loggedIn={!!user}
            following={follows.has(selected.id)}
            onClose={() => setSelId(null)}
            onSupport={support}
            onShare={share}
            onFollow={() => toggleFollow(selected)}
            onDelete={async () => {
              const id = selected.id
              let ok = false
              await act(async () => { await api.deleteIncident(id); ok = true }, t('Incidència esborrada'))
              if (ok) setSelId(null)
            }}
          />
        ) : (
          <button
            onClick={() => nav('/reportar')}
            className="absolute bottom-4 right-4 z-[1000] flex h-14 items-center gap-2 rounded-full bg-primary px-5 font-label-lg text-label-lg text-on-primary shadow-[0_8px_24px_-4px_rgba(211,82,48,0.4)] active:bg-[#b83e1e]"
          >
            <Icon name="photo_camera" />
            {t('Reportar')}
          </button>
        )}
      </div>
    </div>
  )
}
