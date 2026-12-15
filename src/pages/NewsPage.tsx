import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { timeAgo } from '../lib/util'
import type { Notice } from '../types'
import Icon from '../components/Icon'
import { t } from '../lib/i18n'
import TranslateLink from '../components/TranslateLink'
import NoticeBody from '../components/NoticeBody'
import { resizeImage } from '../lib/image'
import WeeklyDigest from '../components/WeeklyDigest'
import FeedNews from '../components/FeedNews'

export default function NewsPage() {
  const { api, incidents, user, act } = useApp()
  const [notices, setNotices] = useState<Notice[]>([])
  const [editing, setEditing] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [image, setImage] = useState<Blob | 'remove' | undefined>()
  const [preview, setPreview] = useState<string | null>(null)
  const isMod = !!user?.is_moderator
  const reload = () => api.listNotices().then(setNotices).catch(() => setNotices([]))
  useEffect(() => { reload() }, [api])

  const startEdit = (n: Notice) => { setEditing(n.id); setTitle(n.title); setBody(n.body); setImage(undefined); setPreview(n.image_url ?? null) }
  const pickImage = async (f?: File) => {
    if (!f) return
    try {
      const b = await resizeImage(f, 1600, 0.82)
      setImage(b)
      setPreview(URL.createObjectURL(b))
    } catch { act(async () => { throw new Error(t("No s'ha pogut llegir la imatge")) }) }
  }
  const save = async (e: FormEvent) => {
    e.preventDefault()
    const id = editing
    if (!id) return
    const ok = await act(async () => { await api.updateNotice(id, title, body, image); return true }, t('Avís actualitzat'))
    if (ok) { setEditing(null); reload() }
  }
  const remove = async (n: Notice) => {
    if (!window.confirm(t("Esborrar l'avís «{title}»?", { title: n.title }))) return
    const ok = await act(async () => { await api.deleteNotice(n.id); return true }, t('Avís esborrat'))
    if (ok) reload()
  }
  const field = 'w-full rounded-lg border-[1.5px] border-[#D1D5DB] bg-white px-3 py-3 font-body-md text-body-md outline-none focus:border-secondary'

  const verified = incidents.filter((i) => !['pending', 'rejected'].includes(i.status))
  const solved = verified.filter((i) => i.status === 'solved').length
  const neighbors = new Set(verified.map((i) => i.author_id)).size
  const stats = [
    ['fact_check', verified.length, t('Incidències verificades')],
    ['task_alt', solved, t('Solucionades')],
    ['groups', neighbors, t('Veïns participants')],
  ] as const

  return (
    <div className="flex flex-col gap-5 p-gutter pb-8 lg:mx-auto lg:w-full lg:p-8 lg:max-w-4xl">
      <div>
        <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-secondary-fixed px-3 py-1 font-label-sm text-label-sm uppercase text-on-secondary-fixed-variant">
          <Icon name="info" className="!text-[14px]" /> {t('Informació del veïnat')}
        </span>
        <h1 className="font-headline-xl-mobile text-headline-xl-mobile">{t('Notícies i avisos')}</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">{t("Avisos publicats pels moderadors i l'impacte de la participació al barri.")}</p>
      </div>

      <section className="rounded-xl bg-gradient-to-br from-secondary to-[#1B3B6F] p-5 text-white">
        <h2 className="flex items-center gap-2 font-headline-sm text-headline-sm">
          <Icon name="volunteer_activism" /> {t('Gràcies al veïnat del Carmel')}
        </h2>
        <p className="mt-1 text-body-sm opacity-90">{t('Això és el que heu aconseguit entre tots amb CarmelAlerta:')}</p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {stats.map(([ic, n, l]) => (
            <div key={l} className="rounded-lg bg-white/15 p-3">
              <Icon name={ic} className="opacity-90" />
              <p className="font-headline-lg text-headline-lg">{n}</p>
              <p className="font-caption text-caption opacity-90">{l}</p>
            </div>
          ))}
        </div>
      </section>

      <Link to="/transparencia" className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
        <Icon name="monitoring" className="text-secondary" />
        <span className="min-w-0 flex-1">
          <span className="block font-label-lg text-label-lg">{t('Transparència')}</span>
          <span className="block text-body-sm text-on-surface-variant">{t("Quant tarden a comunicar-se i solucionar-se les incidències")}</span>
        </span>
        <Icon name="chevron_right" />
      </Link>

      <WeeklyDigest />

      <section className="flex flex-col gap-3">
        {notices.length === 0 && <p className="text-body-md text-on-surface-variant">{t('Encara no hi ha avisos.')}</p>}
        {notices.map((n) => (
          <article key={n.id} className="rounded-xl border-l-4 border-primary bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
            {editing === n.id ? (
              <form onSubmit={save} className="flex flex-col gap-2">
                <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} required aria-label={t('Títol')} />
                <textarea className={`${field} min-h-72 font-mono text-sm`} value={body} onChange={(e) => setBody(e.target.value)} required aria-label={t("Text de l'avís")} />
                <p className="font-caption text-caption text-on-surface-variant">{t('Per organitzar-ho: una línia')} <b>## {t('Títol')}</b> {t('per a cada bloc (p. ex. un dia) i una línia')} <b>{t('hora | activitat | lloc')}</b> {t('per a cada acte.')}</p>
                {preview && <img src={preview} alt={t("Imatge de l'avís")} className="max-h-64 w-full rounded-lg object-contain bg-surface-container-high" />}
                <div className="flex gap-2">
                  <label className="flex h-11 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-surface-container-high font-label-md text-label-md">
                    <Icon name="image" className="!text-[18px]" /> {preview ? t('Canvia la imatge') : t('Afegeix una imatge (cartell)')}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => pickImage(e.target.files?.[0])} />
                  </label>
                  {preview && <button type="button" onClick={() => { setImage('remove'); setPreview(null) }} className="h-11 rounded-lg bg-error-container px-3 font-label-md text-label-md text-on-error-container">{t('Treu-la')}</button>}
                </div>
                <div className="flex gap-2">
                  <button className="h-11 flex-1 rounded-lg bg-primary font-label-md text-label-md text-on-primary">{t('Desa')}</button>
                  <button type="button" onClick={() => setEditing(null)} className="h-11 flex-1 rounded-lg bg-surface-container-high font-label-md text-label-md">{t('Cancel·la')}</button>
                </div>
              </form>
            ) : (
              <>
                <p className="font-caption text-caption text-on-surface-variant">{timeAgo(n.created_at)}</p>
                <h3 className="mt-1 font-headline-sm text-headline-sm">{n.title}</h3>
                {n.image_url && <img src={n.image_url} alt={t('Cartell: {title}', { title: n.title })} className="mt-2 max-h-[32rem] w-full rounded-lg object-contain bg-surface-container-high" />}
                <NoticeBody text={n.body} />
                <TranslateLink text={`${n.title}\n\n${n.body}`} />
                {isMod && (
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => startEdit(n)} className="flex h-10 items-center gap-1 rounded-lg bg-surface-container-high px-3 font-label-md text-label-md"><Icon name="edit" className="!text-[18px]" /> {t('Edita')}</button>
                    <button onClick={() => remove(n)} className="flex h-10 items-center gap-1 rounded-lg bg-error-container px-3 font-label-md text-label-md text-on-error-container"><Icon name="delete" className="!text-[18px]" /> {t('Esborra')}</button>
                  </div>
                )}
              </>
            )}
          </article>
        ))}
      </section>

      <FeedNews />

      <Link to="/reportar" className="flex items-center gap-3 rounded-xl bg-secondary-fixed/60 p-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-on-secondary"><Icon name="campaign" /></span>
        <span className="flex-1">
          <span className="block font-headline-sm text-headline-sm">{t('Has vist un problema al barri?')}</span>
          <span className="text-body-sm text-on-surface-variant">{t("Reporta-ho en menys d'un minut.")}</span>
        </span>
        <Icon name="arrow_forward" className="text-primary" />
      </Link>
    </div>
  )
}
