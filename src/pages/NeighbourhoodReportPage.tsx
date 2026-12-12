import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { buildReport, periodRange, type Period } from '../lib/report'
import { fmtDays } from '../lib/transparency'
import { catById } from '../lib/categories'
import { incidentTitle } from '../lib/util'
import { getLang, t } from '../lib/i18n'
import Icon from '../components/Icon'

const card = 'rounded-xl bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)] print:shadow-none print:ring-1 print:ring-black/20'

export default function NeighbourhoodReportPage() {
  const { incidents, events } = useApp()
  const [period, setPeriod] = useState<Period>('month')
  const [copied, setCopied] = useState(false)
  const r = useMemo(() => buildReport(incidents, events, period), [incidents, events, period])
  const { from, to } = periodRange(period)
  const loc = getLang() === 'ca' ? 'ca-ES' : getLang() === 'es' ? 'es-ES' : 'en-GB'
  const fmt = (d: Date) => d.toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' })
  const range = `${fmt(from)} – ${fmt(new Date(Math.min(to.getTime() - 1, Date.now())))}`
  const dash = '—'
  const s = r.stats

  const summary = () => [
    `${t('Informe del barri · El Carmel')} (${range})`,
    t('{n} incidències noves, {a} resoltes ({p}%).', { n: r.newInPeriod, a: s.solved, p: s.solvedPct }),
    s.medianDaysToSolve !== null ? `${t('Temps típic de resolució')}: ${fmtDays(s.medianDaysToSolve, t)}` : '',
    r.streets.length ? `${t('Carrers amb més incidències')}: ${r.streets.slice(0, 3).map((x) => `${x.street} (${x.count})`).join(', ')}` : '',
    r.oldest[0] ? `${t('Més antiga pendent')}: ${incidentTitle(r.oldest[0].incident.description, catById(r.oldest[0].incident.category).label)} — ${fmtDays(r.oldest[0].days, t)}` : '',
    location.origin + '/transparencia',
  ].filter(Boolean).join('\n')

  const copy = async () => {
    try { await navigator.clipboard.writeText(summary()); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* sense portapapers */ }
  }

  const periods: [Period, string][] = [['month', t('Aquest mes')], ['prev', t('Mes passat')], ['90d', t('90 dies')]]

  return (
    <div className="flex flex-col gap-5 p-gutter pb-8 lg:mx-auto lg:w-full lg:max-w-3xl lg:p-8">
      <div>
        <Link to="/transparencia" className="mb-2 inline-flex items-center gap-1 font-label-md text-label-md text-secondary print:hidden">
          <Icon name="arrow_back" className="!text-[18px]" /> {t('Transparència')}
        </Link>
        <h1 className="font-headline-xl-mobile text-headline-xl-mobile">{t('Informe del barri · El Carmel')}</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">{range}</p>
        <p className="mt-1 text-body-sm text-on-surface-variant">
          {t("Dades de les incidències verificades a Carmel Alerta. Pensat per portar-lo a l'associació de veïns o al districte.")}
        </p>
      </div>

      <div role="group" aria-label={t('Període')} className="flex gap-2 print:hidden">
        {periods.map(([k, label]) => (
          <button key={k} onClick={() => setPeriod(k)} aria-pressed={period === k}
            className={`h-11 flex-1 rounded-lg font-label-md text-label-md ${period === k ? 'bg-secondary text-on-secondary' : 'bg-white ring-1 ring-outline-variant/40'}`}>
            {label}
          </button>
        ))}
      </div>

      {r.newInPeriod === 0 ? (
        <p className={`${card} text-body-md text-on-surface-variant`}>{t('No hi ha incidències verificades en aquest període.')}</p>
      ) : (
        <>
          <section aria-label={t('Resum')} className="grid grid-cols-2 gap-3">
            <div className={card}><p className="font-headline-lg text-headline-lg">{r.newInPeriod}</p><p className="font-label-md text-label-md">{t('Incidències noves')}</p></div>
            <div className={card}><p className="font-headline-lg text-headline-lg">{s.solved} <span className="text-body-md text-on-surface-variant">({s.solvedPct}%)</span></p><p className="font-label-md text-label-md">{t('Resoltes')}</p></div>
            <div className={card}><p className="font-headline-lg text-headline-lg">{s.medianDaysToSolve === null ? dash : fmtDays(s.medianDaysToSolve, t)}</p><p className="font-label-md text-label-md">{t('Temps típic de resolució')}</p></div>
            <div className={card}><p className="font-headline-lg text-headline-lg">{s.open}</p><p className="font-label-md text-label-md">{t('Encara obertes')}</p></div>
          </section>

          <section aria-labelledby="rs" className={card}>
            <h2 id="rs" className="font-headline-sm text-headline-sm">{t('Carrers amb més incidències')}</h2>
            {r.streets.length === 0 ? (
              <p className="mt-2 text-body-sm text-on-surface-variant">{t('Cap adreça reconeixible.')}</p>
            ) : (
              <ol className="mt-3 flex flex-col gap-2">
                {r.streets.map((x) => (
                  <li key={x.street} className="flex items-center justify-between gap-2 text-body-md">
                    <span className="truncate">{x.street}</span>
                    <span className="shrink-0 text-on-surface-variant">{x.count} · {t('{n} obertes', { n: x.open })}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section aria-labelledby="rc" className={card}>
            <h2 id="rc" className="font-headline-sm text-headline-sm">{t('Per tipus de problema')}</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {s.byCategory.map((c) => (
                <li key={c.category} className="flex items-center justify-between gap-2 text-body-md">
                  <span className="flex items-center gap-1.5"><Icon name={catById(c.category).icon} className="!text-[18px] text-secondary" />{catById(c.category).label}</span>
                  <span className="text-on-surface-variant">{t('{a} de {b}', { a: c.solved, b: c.total })}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <section aria-labelledby="ro" className={card}>
        <h2 id="ro" className="font-headline-sm text-headline-sm">{t('Les pendents més antigues')}</h2>
        <p className="text-body-sm text-on-surface-variant">{t('De tot el barri, independentment del període.')}</p>
        {r.oldest.length === 0 ? (
          <p className="mt-2 text-body-md">{t('No hi ha incidències pendents.')}</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {r.oldest.map(({ incident: i, days }) => (
              <li key={i.id} className="flex items-center justify-between gap-2 text-body-md">
                <span className="truncate">{incidentTitle(i.description, catById(i.category).label)}</span>
                <span className="shrink-0 text-on-surface-variant">{fmtDays(days, t)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-col gap-2 sm:flex-row print:hidden">
        <button onClick={() => window.print()} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-secondary px-4 font-label-lg text-label-lg text-on-secondary">
          <Icon name="print" /> {t('Imprimeix o desa en PDF')}
        </button>
        <button onClick={copy} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 font-label-lg text-label-lg ring-1 ring-outline-variant/40">
          <Icon name="content_copy" /> {copied ? t('Copiat!') : t('Copia el resum')}
        </button>
      </div>
    </div>
  )
}
