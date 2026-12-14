import { useMemo, useState } from 'react'
import TranslateLink from '../components/TranslateLink'
import { Link } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { useAgenda } from '../lib/useAgenda'
import {
  AGENDA_CATS, agendaCat, dayKey, dayLabel, downloadIcs, inPeriod, isUpcoming, rangeLabel, type AgendaCat, type Period,
} from '../lib/agenda'
import { t } from '../lib/i18n'
import type { AgendaEvent, AgendaInput } from '../types'
import Icon from '../components/Icon'

const card = 'rounded-xl bg-white shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]'
const input = 'w-full rounded-lg border-[1.5px] border-[#D1D5DB] bg-white px-3 py-2.5 font-body-md text-body-md outline-none focus:border-secondary focus:ring-4 focus:ring-secondary/15'

const pad = (n: number) => String(n).padStart(2, '0')
const toDate = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
const toTime = (iso: string) => { const d = new Date(iso); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }

const MORE = [
  ['https://agenda500.barcelona.cat/en/detall/centre-civic-el-carmel_92086031534.html', () => t('Centre Cívic El Carmel')],
  ['https://www.barcelona.cat/joves/ca/joves-dhorta-guinardo/agenda', () => t("Agenda Joves d'Horta-Guinardó")],
] as const

/** Enllaços a agendes oficials, per si aquí encara hi ha poques activitats. */
function MoreAgendas() {
  return (
    <section aria-labelledby="more-h" className={`${card} p-4`}>
      <h2 id="more-h" className="font-headline-sm text-headline-sm">{t('Més activitats en webs oficials')}</h2>
      <ul className="mt-2 flex flex-col gap-2">
        {MORE.map(([href, label]) => (
          <li key={href}>
            <a href={href} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-between gap-2 rounded-lg bg-surface-container-low px-3 font-label-md text-label-md text-secondary">
              {label()} <Icon name="open_in_new" className="!text-[18px]" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

function EventForm({ initial, onDone, onCancel }: { initial?: AgendaEvent; onDone: () => void; onCancel: () => void }) {
  const { api, toast } = useApp()
  const [title, setTitle] = useState(initial?.title ?? '')
  const [category, setCategory] = useState<AgendaCat>(initial?.category ?? 'altres')
  const [date, setDate] = useState(initial ? toDate(initial.starts_at) : '')
  const [start, setStart] = useState(initial ? toTime(initial.starts_at) : '')
  const [end, setEnd] = useState(initial?.ends_at ? toTime(initial.ends_at) : '')
  const [place, setPlace] = useState(initial?.place ?? '')
  const [address, setAddress] = useState(initial?.address ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [url, setUrl] = useState(initial?.url ?? '')
  const [busy, setBusy] = useState(false)

  const valid = title.trim().length >= 3 && !!date && !!start && (!url || /^https?:\/\//i.test(url)) && (!end || end >= start)

  const save = async () => {
    if (!valid) return
    setBusy(true)
    try {
      const payload: AgendaInput = {
        id: initial?.id, title, category, description, place, address, url,
        starts_at: new Date(`${date}T${start}`).toISOString(),
        ends_at: end ? new Date(`${date}T${end}`).toISOString() : null,
      }
      await api.saveAgenda(payload)
      toast(initial ? t('Activitat actualitzada') : t('Activitat afegida a l\'agenda'))
      onDone()
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); save() }} className={`${card} flex flex-col gap-3 p-4`} aria-label={t('Activitat')}>
      <h2 className="font-headline-sm text-headline-sm">{initial ? t('Edita l\'activitat') : t('Nova activitat')}</h2>
      <label className="flex flex-col gap-1 font-label-md text-label-md">{t('Títol')}
        <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required />
      </label>
      <label className="flex flex-col gap-1 font-label-md text-label-md">{t('Tipus')}
        <select className={input} value={category} onChange={(e) => setCategory(e.target.value as AgendaCat)}>
          {AGENDA_CATS.map((c) => <option key={c.id} value={c.id}>{c.label()}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-3 gap-2">
        <label className="col-span-3 flex flex-col gap-1 font-label-md text-label-md sm:col-span-1">{t('Dia')}
          <input type="date" className={input} value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>
        <label className="col-span-3 flex flex-col gap-1 font-label-md text-label-md sm:col-span-1">{t('Hora d\'inici')}
          <input type="time" className={input} value={start} onChange={(e) => setStart(e.target.value)} required />
        </label>
        <label className="col-span-3 flex flex-col gap-1 font-label-md text-label-md sm:col-span-1">{t('Hora de fi (opcional)')}
          <input type="time" className={input} value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>
      </div>
      <label className="flex flex-col gap-1 font-label-md text-label-md">{t('Lloc (opcional)')}
        <input className={input} value={place} onChange={(e) => setPlace(e.target.value)} maxLength={120} />
      </label>
      <label className="flex flex-col gap-1 font-label-md text-label-md">{t('Adreça (opcional)')}
        <input className={input} value={address} onChange={(e) => setAddress(e.target.value)} maxLength={200} />
      </label>
      <label className="flex flex-col gap-1 font-label-md text-label-md">{t('Descripció (opcional)')}
        <textarea className={input} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} />
      </label>
      <label className="flex flex-col gap-1 font-label-md text-label-md">{t('Enllaç per a més informació (opcional)')}
        <input className={input} type="url" inputMode="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={!valid || busy} className="h-12 flex-1 rounded-lg bg-primary font-label-lg text-label-lg text-on-primary disabled:bg-surface-container-high disabled:text-on-surface-variant">
          {busy ? t('Desant…') : t('Desa')}
        </button>
        <button type="button" onClick={onCancel} className="h-12 rounded-lg bg-surface-container-high px-4 font-label-lg text-label-lg">{t('Cancel·la')}</button>
      </div>
    </form>
  )
}

function EventCard({ e, mod, onEdit, onDelete }: { e: AgendaEvent; mod: boolean; onEdit: () => void; onDelete: () => void }) {
  const { toast } = useApp()
  const [open, setOpen] = useState(false)
  const c = agendaCat(e.category)
  const where = [e.place, e.address].filter(Boolean).join(' · ')
  const share = async () => {
    const text = `${e.title}\n${dayLabel(e.starts_at)} · ${rangeLabel(e)}${where ? `\n${where}` : ''}`
    try {
      if (navigator.share) await navigator.share({ title: e.title, text })
      else { await navigator.clipboard.writeText(text); toast(t('Copiat al porta-retalls')) }
    } catch { /* cancel·lat */ }
  }
  const map = e.address || e.place ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${e.address || e.place}, Barcelona`)}` : null
  const btn = 'inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-surface-container-high px-3 font-label-md text-label-md'

  return (
    <li className={card}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-start gap-3 p-3 text-left">
        <span className="flex w-14 shrink-0 flex-col items-center rounded-lg bg-primary-fixed py-1.5 text-on-primary-fixed-variant">
          <Icon name={c.icon} className="!text-[20px]" />
          <span className="font-label-md text-label-md">{rangeLabel(e).split('–')[0]}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-label-lg text-label-lg">{e.title}</span>
          <span className="block font-caption text-caption text-on-surface-variant">{c.label()}{where ? ` · ${where}` : ''}</span>
        </span>
        <Icon name="expand_more" className={`shrink-0 text-on-surface-variant transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="flex flex-col gap-3 border-t border-outline-variant/40 p-3">
          <p className="font-label-md text-label-md text-secondary">{dayLabel(e.starts_at)} · {rangeLabel(e)}</p>
          {e.description && <p className="whitespace-pre-line text-body-md">{e.description}</p>}
          <TranslateLink text={[e.title, e.description].filter(Boolean).join('\n\n')} className="self-start" />
          <div className="flex flex-wrap gap-2">
            <button onClick={() => downloadIcs(e)} className={btn}><Icon name="event_available" className="!text-[18px]" /> {t('Afegeix al calendari')}</button>
            {map && <a href={map} target="_blank" rel="noopener noreferrer" className={btn}><Icon name="directions" className="!text-[18px]" /> {t('Com arribar-hi')}</a>}
            <button onClick={share} className={btn}><Icon name="share" className="!text-[18px]" /> {t('Comparteix')}</button>
            {e.url && <a href={e.url} target="_blank" rel="noopener noreferrer" className={btn}><Icon name="open_in_new" className="!text-[18px]" /> {t('Més informació')}</a>}
          </div>
          {mod && (
            <div className="flex gap-2 border-t border-outline-variant/40 pt-3">
              <button onClick={onEdit} className={btn}><Icon name="edit" className="!text-[18px]" /> {t('Edita')}</button>
              <button onClick={onDelete} className={`${btn} !bg-error-container text-on-error-container`}><Icon name="delete" className="!text-[18px]" /> {t('Esborra')}</button>
            </div>
          )}
        </div>
      )}
    </li>
  )
}

export default function AgendaPage() {
  const { api, user, toast } = useApp()
  const { events, loading, error, reload } = useAgenda(api)
  const [period, setPeriod] = useState<Period>('all')
  const [cat, setCat] = useState<AgendaCat | 'all'>('all')
  const [form, setForm] = useState<AgendaEvent | 'new' | null>(null)
  const mod = !!user?.is_moderator

  const upcoming = useMemo(
    () => events.filter((e) => isUpcoming(e) && inPeriod(e, period) && (cat === 'all' || e.category === cat)),
    [events, period, cat],
  )
  const groups = useMemo(() => {
    const m = new Map<string, AgendaEvent[]>()
    for (const e of upcoming) m.set(dayKey(e.starts_at), [...(m.get(dayKey(e.starts_at)) ?? []), e])
    return [...m.values()]
  }, [upcoming])

  const remove = async (e: AgendaEvent) => {
    if (!window.confirm(t('Esborrar aquesta activitat?'))) return
    try { await api.deleteAgenda(e.id); toast(t('Activitat esborrada')); reload() } catch (er) { toast((er as Error).message) }
  }

  const chip = (on: boolean) => `flex h-10 shrink-0 items-center rounded-full px-4 font-label-md text-label-md ${on ? 'bg-secondary text-on-secondary' : 'bg-white text-on-surface ring-1 ring-outline-variant/50'}`
  const periods: [Period, string][] = [['all', t('Tot')], ['today', t('Avui')], ['week', t('7 dies')], ['weekend', t('Cap de setmana')]]

  return (
    <div className="flex flex-col gap-4 p-gutter pb-8 lg:mx-auto lg:w-full lg:max-w-3xl lg:p-8">
      <div>
        <Link to="/guia" className="mb-2 inline-flex items-center gap-1 font-label-md text-label-md text-secondary">
          <Icon name="arrow_back" className="!text-[18px]" /> {t('Guia del barri')}
        </Link>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="font-headline-xl-mobile text-headline-xl-mobile">{t('Agenda del Carmel')}</h1>
            <p className="mt-1 text-body-md text-on-surface-variant">{t('Què passa al barri: festes, cultura, esport i més.')}</p>
          </div>
          {mod && !form && (
            <button onClick={() => setForm('new')} className="flex h-11 shrink-0 items-center gap-1 rounded-lg bg-primary px-3 font-label-md text-label-md text-on-primary">
              <Icon name="add" className="!text-[20px]" /> {t('Afegeix')}
            </button>
          )}
        </div>
      </div>

      {form && (
        <EventForm initial={form === 'new' ? undefined : form} onCancel={() => setForm(null)} onDone={() => { setForm(null); reload() }} />
      )}

      <div className="-mx-gutter flex gap-2 overflow-x-auto px-gutter pb-1" role="group" aria-label={t('Quan')}>
        {periods.map(([id, label]) => <button key={id} onClick={() => setPeriod(id)} aria-pressed={period === id} className={chip(period === id)}>{label}</button>)}
      </div>
      <div className="-mx-gutter flex gap-2 overflow-x-auto px-gutter pb-1" role="group" aria-label={t('Tipus')}>
        <button onClick={() => setCat('all')} aria-pressed={cat === 'all'} className={chip(cat === 'all')}>{t('Tots els tipus')}</button>
        {AGENDA_CATS.map((c) => <button key={c.id} onClick={() => setCat(c.id)} aria-pressed={cat === c.id} className={chip(cat === c.id)}>{c.label()}</button>)}
      </div>

      {error && events.length > 0 && <p role="status" className="rounded-lg bg-surface-container p-3 text-body-sm">{t("No s'ha pogut actualitzar: mostrem l'última agenda guardada.")}</p>}

      {loading && events.length === 0 ? (
        <p className="text-body-md text-on-surface-variant" role="status">{t('Carregant…')}</p>
      ) : groups.length === 0 ? (
        <div className={`${card} p-5 text-center`}>
          <Icon name="event_busy" className="!text-[36px] text-on-surface-variant" />
          <p className="mt-2 font-label-lg text-label-lg">{error && events.length === 0 ? t("No s'ha pogut carregar l'agenda.") : t('No hi ha activitats amb aquests filtres.')}</p>
          <p className="mt-1 text-body-sm text-on-surface-variant">{t('Les activitats les publiquen els moderadors del barri.')}</p>
        </div>
      ) : (
        groups.map((g) => (
          <section key={dayKey(g[0].starts_at)} aria-label={dayLabel(g[0].starts_at)}>
            <h2 className="mb-2 font-headline-sm text-headline-sm">{dayLabel(g[0].starts_at)}</h2>
            <ul className="flex flex-col gap-2">
              {g.map((e) => <EventCard key={e.id} e={e} mod={mod} onEdit={() => { setForm(e); window.scrollTo({ top: 0, behavior: 'smooth' }) }} onDelete={() => remove(e)} />)}
            </ul>
          </section>
        ))
      )}

      <MoreAgendas />
    </div>
  )
}
