import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { buildDigest, digestText } from '../lib/digest'
import { catById } from '../lib/categories'
import { incidentTitle } from '../lib/util'
import { t } from '../lib/i18n'
import Icon from './Icon'

/** Resum setmanal del barri, calculat al dispositiu a partir de les incidències públiques. */
export default function WeeklyDigest() {
  const { incidents, toast } = useApp()
  const d = useMemo(() => buildDigest(incidents), [incidents])

  const share = async () => {
    const text = digestText(d)
    try {
      if (navigator.share) await navigator.share({ title: t('Resum de la setmana al Carmel'), text })
      else { await navigator.clipboard.writeText(text); toast(t('Resum copiat al porta-retalls')) }
    } catch { /* l'usuari ha cancel·lat */ }
  }

  const stats = [
    ['fact_check', d.reported.length, t('Noves aquesta setmana')],
    ['task_alt', d.solved.length, t('Solucionades')],
    ['pending_actions', d.open, t('Obertes ara')],
  ] as const

  return (
    <section aria-labelledby="digest-h" className="rounded-xl bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
      <div className="flex items-center justify-between gap-2">
        <h2 id="digest-h" className="flex items-center gap-2 font-headline-sm text-headline-sm">
          <Icon name="date_range" className="text-secondary" /> {t('Resum de la setmana')}
        </h2>
        <button onClick={share} className="flex h-10 items-center gap-1 rounded-lg bg-surface-container-high px-3 font-label-md text-label-md">
          <Icon name="share" className="!text-[18px]" /> {t('Comparteix')}
        </button>
      </div>
      <p className="mt-1 text-body-sm text-on-surface-variant">{t('Els darrers 7 dies al barri.')}</p>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        {stats.map(([ic, n, l]) => (
          <div key={l} className="rounded-lg bg-surface-container p-3">
            <Icon name={ic} className="text-secondary" />
            <p className="font-headline-lg text-headline-lg">{n}</p>
            <p className="font-caption text-caption text-on-surface-variant">{l}</p>
          </div>
        ))}
      </div>
      {d.top && (
        <Link to={`/mapa?inc=${d.top.id}`} className="mt-3 flex items-center gap-3 rounded-lg bg-primary-fixed p-3 text-on-primary-fixed-variant">
          <Icon name="thumb_up" fill />
          <span className="min-w-0 flex-1">
            <span className="block font-label-sm text-label-sm uppercase">{t('La més recolzada')}</span>
            <span className="block truncate font-label-lg text-label-lg">{incidentTitle(d.top.description, catById(d.top.category).label)}</span>
          </span>
          <span className="font-label-md text-label-md">{t('{n} suports', { n: d.top.supports })}</span>
        </Link>
      )}
    </section>
  )
}
