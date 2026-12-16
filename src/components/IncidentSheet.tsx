import { catById, STATUS } from '../lib/categories'
import TranslateLink from './TranslateLink'
import { formatDistance } from '../lib/geo'
import { t } from '../lib/i18n'
import { thanksBody, thanksTitle } from '../lib/thanks'
import { incidentTitle, timeAgo } from '../lib/util'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { daysBetween, fmtDays, statusDates } from '../lib/transparency'
import { locale } from '../lib/i18n'
import { POINTS } from '../data/api'
import type { Incident, Status } from '../types'
import Icon from './Icon'
import StatusBadge from './StatusBadge'
import SendToCity from './SendToCity'

const STEPS: { s: Status; label: () => string }[] = [
  { s: 'verified', label: () => t('Verificada') },
  { s: 'communicated', label: () => t('Ajuntament') },
  { s: 'in_progress', label: () => t('En procés') },
  { s: 'solved', label: () => t('Solucionada') },
]

interface Props {
  incident: Incident
  distance: number | null
  isMine: boolean
  loggedIn: boolean
  following: boolean
  onClose: () => void
  onSupport: () => void
  onShare: () => void
  onFollow: () => void
  /** Esborra la incidència (només s'ofereix a l'autor i als moderadors) */
  onDelete: () => void | Promise<void>
}

export default function IncidentSheet({ incident: i, distance, isMine, loggedIn, following, onClose, onSupport, onShare, onFollow, onDelete }: Props) {
  const cat = catById(i.category)
  const stepIdx = STEPS.findIndex((x) => x.s === i.status)
  const canSupport = ['verified', 'communicated', 'in_progress'].includes(i.status)
  const title = incidentTitle(i.description, cat.label)
  const { events, user } = useApp()
  const canDelete = isMine || !!user?.is_moderator
  const dates = useMemo(() => statusDates(i, events), [i, events])
  const shortDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'short' }) : '')
  const isOpen = ['verified', 'communicated', 'in_progress'].includes(i.status)

  let supportLabel = t('Donar suport (+{n} pts)', { n: POINTS.support })
  let disabled = false
  if (!loggedIn) supportLabel = t('Entra per donar suport')
  else if (isMine) { supportLabel = t('És la teva incidència'); disabled = true }
  else if (i.supported_by_me) { supportLabel = t('Ja has donat suport'); disabled = true }

  const iconBtn = 'flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-secondary-fixed text-secondary'

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={title}
      className="absolute inset-x-0 bottom-0 z-[1000] max-h-[66%] lg:inset-x-auto lg:bottom-4 lg:left-4 lg:max-h-[80%] lg:w-[400px] lg:rounded-2xl lg:border overflow-y-auto rounded-t-2xl border-t border-white bg-surface-container-lowest p-4 shadow-[0_-4px_32px_rgba(27,59,111,0.14)]"
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-surface-container-high px-2.5 py-1 font-label-sm text-label-sm uppercase text-on-surface">
          <Icon name={cat.icon} fill className={`!text-[14px] ${cat.chipIcon}`} />
          {cat.short}
        </span>
        <StatusBadge status={i.status} short />
        {distance !== null && (
          <span className="ml-auto inline-flex items-center gap-1 font-caption text-caption text-primary">
            <Icon name="near_me" className="!text-[14px]" />
            {formatDistance(distance)}
          </span>
        )}
        <button onClick={onClose} aria-label={t('Tanca')} className={`${distance === null ? 'ml-auto' : ''} -mr-2 flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant`}>
          <Icon name="close" />
        </button>
      </div>

      <h2 className="font-headline-md text-headline-md">{title}</h2>
      <p className="mt-1 flex items-center gap-1.5 text-body-md text-on-surface-variant">
        <Icon name="location_on" className="!text-[18px] text-primary" />
        {i.address || t('Ubicació al mapa')}
      </p>

      <div className="mt-3 flex gap-3 rounded-lg bg-surface-container-low p-3">
        {i.photo_url ? (
          <img src={i.photo_url} alt={t('Foto de la incidència')} className="h-16 w-16 shrink-0 rounded-lg object-cover" />
        ) : (
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-surface-container-high">
            <Icon name={cat.icon} fill className={`!text-[28px] ${cat.chipIcon}`} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-label-sm text-label-sm uppercase text-on-surface-variant">{t('Estat de resolució')}</p>
          <p className="font-body-md text-body-md font-semibold">{STATUS[i.status].detail}</p>
          <p className="mt-0.5 flex items-center gap-1 font-caption text-caption text-on-surface-variant">
            <Icon name="groups" className="!text-[14px]" />
            {i.supports === 1 ? t('1 veí ha donat suport') : t('{n} veïns han donat suport', { n: i.supports })} · {timeAgo(i.created_at)}
          </p>
        </div>
      </div>

      {isMine && i.status === 'verified' && (
        <div role="status" className="mt-3 flex gap-3 rounded-lg bg-green-50 p-3 text-green-900">
          <Icon name="volunteer_activism" fill className="mt-0.5 shrink-0 text-green-700" />
          <div className="min-w-0">
            <p className="font-label-lg text-label-lg">{thanksTitle(user?.username)}</p>
            <p className="mt-0.5 text-body-sm">{thanksBody()}</p>
          </div>
        </div>
      )}

      {i.status === 'rejected' && i.reject_reason && (
        <p className="mt-2 rounded-lg bg-error-container p-3 text-body-sm text-on-error-container">{t('Motiu: {r}', { r: i.reject_reason })}</p>
      )}

      {stepIdx >= 0 && (
        <ol className="mt-3 flex items-start" aria-label={t('Seguiment')}>
          {STEPS.map((st, n) => (
            <li key={st.s} className="relative flex flex-1 flex-col items-center gap-1" aria-current={n === stepIdx ? 'step' : undefined}>
              {n > 0 && <span className={`absolute right-1/2 top-[7px] h-0.5 w-full ${n <= stepIdx ? 'bg-green-600' : 'bg-outline-variant'}`} />}
              <span className={`relative z-10 h-4 w-4 rounded-full border-2 ${n <= stepIdx ? 'border-green-600 bg-green-600' : 'border-outline-variant bg-white'}`} />
              <span className={`text-center font-caption text-caption ${n <= stepIdx ? 'font-semibold text-on-surface' : 'text-on-surface-variant'}`}>{st.label()}</span>
              <span className="font-caption text-caption text-on-surface-variant">{shortDate(dates[st.s])}</span>
            </li>
          ))}
        </ol>
      )}

      {(isOpen || (i.status === 'solved' && dates.solved)) && (
        <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-surface-container-low px-3 py-2 font-body-sm text-body-sm">
          <Icon name="schedule" className="!text-[16px] text-secondary" />
          {i.status === 'solved' && dates.solved
            ? t('Solucionada en {d}', { d: fmtDays(daysBetween(i.created_at, dates.solved), t) })
            : t('Fa {d} que espera', { d: fmtDays(daysBetween(i.created_at, Date.now()), t) })}
          <Link to="/transparencia" className="ml-auto font-label-md text-label-md text-secondary underline">{t('Estadístiques')}</Link>
        </p>
      )}

      {i.description && i.description.length > 70 && (
        <p className="mt-3 text-body-md text-on-surface-variant">{i.description}</p>
      )}
      {i.description && <TranslateLink text={i.description} className="mt-1" />}

      {i.official_ref && (
        <p className="mt-3 flex flex-wrap items-center gap-1.5 rounded-lg bg-surface-container-low px-3 py-2 font-body-sm text-body-sm">
          <Icon name="confirmation_number" className="!text-[16px] text-secondary" />
          {t("Referència de l'Ajuntament: {r}", { r: i.official_ref })}
          <a href="https://atencioenlinia.ajuntament.barcelona.cat/ca" target="_blank" rel="noopener noreferrer" className="ml-auto font-label-md text-label-md text-secondary underline">
            {t("Consulta-ho a l'Ajuntament")}
          </a>
        </p>
      )}

      {isOpen && <SendToCity key={i.id} incident={i} />}

      <div className="mt-4 flex gap-2">
        {canSupport && (
          <button
            onClick={onSupport}
            disabled={disabled}
            className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-lg bg-primary font-label-lg text-label-lg text-on-primary shadow-[0_8px_24px_-4px_rgba(211,82,48,0.16)] active:bg-[#b83e1e] disabled:bg-surface-container-high disabled:text-on-surface-variant disabled:shadow-none"
          >
            <Icon name="thumb_up" />
            <span className="truncate">{supportLabel}</span>
          </button>
        )}
        {loggedIn && i.status !== 'rejected' && (
          <button
            onClick={onFollow}
            aria-pressed={following}
            aria-label={following ? t('Deixa de seguir') : t('Segueix aquesta incidència')}
            title={following ? t('Deixa de seguir') : t("Segueix: t'avisarem dels canvis")}
            className={`${iconBtn} ${following ? '!bg-primary-fixed !text-primary' : ''}`}
          >
            <Icon name={following ? 'notifications_active' : 'notifications'} fill={following} />
          </button>
        )}
        <button onClick={onShare} aria-label={t('Comparteix')} className={`${iconBtn} ${canSupport ? '' : 'flex-1 gap-2 font-label-lg text-label-lg !w-auto'}`}>
          <Icon name="share" />
          {!canSupport && t('Comparteix')}
        </button>
      </div>

      {canDelete && (
        <button
          onClick={() => {
            const msg = isMine ? t('Vols esborrar aquesta incidència? No es pot desfer.') : t('Esborrar aquesta incidència com a moderador? No es pot desfer.')
            if (window.confirm(msg)) void onDelete()
          }}
          className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg font-label-md text-label-md text-error"
        >
          <Icon name="delete" className="!text-[18px]" /> {t('Esborra la incidència')}
        </button>
      )}
    </div>
  )
}
