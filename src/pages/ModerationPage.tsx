import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { catById, PUBLIC_STATUSES, STATUS } from '../lib/categories'
import { POINTS } from '../data/api'
import { timeAgo } from '../lib/util'
import type { ModAction, Status } from '../types'
import Icon from '../components/Icon'
import { t } from '../lib/i18n'

export default function ModerationPage() {
  const { api, user, incidents, act } = useApp()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')

  if (!user?.is_moderator) {
    return (
      <div className="p-gutter text-center">
        <Icon name="lock" className="!text-[40px] text-on-surface-variant" />
        <p className="mt-2 text-body-md">{t('Aquesta secció és només per a moderadors.')}</p>
        <Link to="/mapa" className="mt-3 inline-block font-label-lg text-label-lg text-primary">{t('Tornar al mapa')}</Link>
      </div>
    )
  }

  const pending = incidents.filter((i) => i.status === 'pending')
  const live = incidents.filter((i) => PUBLIC_STATUSES.includes(i.status) && i.status !== 'solved')

  const moderate = (id: string, action: ModAction, opts?: { status?: Status; reason?: string }, ok?: string) =>
    act(() => api.moderate(id, action, opts), ok)

  const remove = (id: string) => {
    if (window.confirm(t('Esborrar aquesta incidència com a moderador? No es pot desfer.'))) act(() => api.deleteIncident(id), t('Incidència esborrada'))
  }
  const saveRef = (id: string, ref: string, before: string) => {
    if (ref.trim() !== before) act(() => api.setIncidentRef(id, ref), t('Referència desada'))
  }

  const reject = (id: string, fake: boolean) => {
    const reason = window.prompt(t("Motiu (opcional, el veurà l'autor):")) ?? ''
    moderate(id, fake ? 'reject_fake' : 'reject', { reason }, fake ? t("Rebutjada. −{n} punts a l'autor.", { n: POINTS.fake }) : t('Rebutjada'))
  }

  const addNotice = async (e: FormEvent) => {
    e.preventDefault()
    const r = await act(async () => { await api.addNotice(title, body); return true }, t('Avís publicat'))
    if (r) { setTitle(''); setBody('') }
  }

  const field = 'w-full rounded-lg border-[1.5px] border-[#D1D5DB] bg-white px-3 py-3 font-body-md text-body-md outline-none focus:border-secondary'

  return (
    <div className="flex flex-col gap-6 p-gutter pb-8 lg:mx-auto lg:w-full lg:p-8 lg:max-w-4xl">
      <h1 className="font-headline-xl-mobile text-headline-xl-mobile">{t('Moderació')}</h1>

      <section>
        <h2 className="mb-2 font-headline-md text-headline-md">{t('Pendents de verificació')} ({pending.length})</h2>
        {pending.length === 0 && <p className="text-body-md text-on-surface-variant">{t('No hi ha res pendent. Bona feina!')}</p>}
        <ul className="flex flex-col gap-3 lg:grid lg:grid-cols-2">
          {pending.map((i) => (
            <li key={i.id} className="overflow-hidden rounded-xl bg-white shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
              {i.photo_url ? (
                <img src={i.photo_url} alt={t('Foto de la incidència')} className="h-44 w-full object-cover" />
              ) : (
                <div className="flex h-24 items-center justify-center bg-surface-container-high text-on-surface-variant">{t('Sense foto')}</div>
              )}
              <div className="p-3">
                <p className="font-label-sm text-label-sm uppercase text-primary">{catById(i.category).label}</p>
                <p className="font-body-md text-body-md">{i.description || <i className="text-on-surface-variant">{t('Sense descripció')}</i>}</p>
                <p className="mt-1 font-caption text-caption text-on-surface-variant">
                  {i.address || `${i.lat.toFixed(5)}, ${i.lng.toFixed(5)}`} · {i.author_name} · {timeAgo(i.created_at)}
                </p>
                <div className="mt-3 flex gap-2">
                  <button onClick={() => moderate(i.id, 'verify', undefined, t('Verificada. +{n} punts a {name}', { n: POINTS.verified, name: i.author_name }))} className="h-11 flex-1 rounded-lg bg-green-600 font-label-md text-label-md text-white">{t('Verifica')}</button>
                  <button onClick={() => reject(i.id, false)} className="h-11 flex-1 rounded-lg bg-surface-container-high font-label-md text-label-md">{t('Rebutja')}</button>
                  <button onClick={() => reject(i.id, true)} className="h-11 flex-1 rounded-lg bg-error-container font-label-md text-label-md text-on-error-container">{t('Falsa')}</button>
                  <button onClick={() => remove(i.id)} aria-label={t('Esborra la incidència')} title={t('Esborra la incidència')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-surface-container-high text-error"><Icon name="delete" className="!text-[20px]" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 font-headline-md text-headline-md">{t('Seguiment')} ({live.length})</h2>
        <p className="mb-2 text-body-sm text-on-surface-variant">{t("Marca «Comunicada a l'Ajuntament» només quan realment l'hagis enviat.")}</p>
        <ul className="flex flex-col gap-2">
          {live.map((i) => (
            <li key={i.id} className="rounded-xl bg-white p-3 shadow-sm">
              <p className="truncate font-label-lg text-label-lg">{i.address || catById(i.category).label}</p>
              <p className="truncate font-caption text-caption text-on-surface-variant">{i.description}</p>
              <select
                aria-label={t('Estat')}
                value={i.status}
                onChange={(e) => moderate(i.id, 'set_status', { status: e.target.value as Status }, t('Estat actualitzat'))}
                className="mt-2 h-11 w-full rounded-lg border border-outline-variant bg-white px-2 font-body-md text-body-md"
              >
                {PUBLIC_STATUSES.map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
              </select>
              <div className="mt-2 flex gap-2">
                <input
                  key={`${i.id}:${i.official_ref ?? ''}`}
                  aria-label={t("Referència de l'Ajuntament")}
                  placeholder={t("Referència de l'Ajuntament")}
                  defaultValue={i.official_ref ?? ''}
                  maxLength={40}
                  onBlur={(e) => saveRef(i.id, e.target.value, i.official_ref ?? '')}
                  className="h-11 min-w-0 flex-1 rounded-lg border border-outline-variant bg-white px-3 font-body-md text-body-md"
                />
                <button onClick={() => remove(i.id)} aria-label={t('Esborra la incidència')} title={t('Esborra la incidència')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-surface-container-high text-error"><Icon name="delete" className="!text-[20px]" /></button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 font-headline-md text-headline-md">{t('Publicar un avís')}</h2>
        <form onSubmit={addNotice} className="flex flex-col gap-2">
          <input className={field} placeholder={t('Títol')} value={title} onChange={(e) => setTitle(e.target.value)} required />
          <textarea className={`${field} min-h-24`} placeholder={t("Text de l'avís")} value={body} onChange={(e) => setBody(e.target.value)} required />
          <button className="h-12 rounded-lg bg-primary font-label-lg text-label-lg text-on-primary">{t('Publica')}</button>
        </form>
      </section>
    </div>
  )
}
