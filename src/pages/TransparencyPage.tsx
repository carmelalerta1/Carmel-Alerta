import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { buildStats, fmtDays } from '../lib/transparency'
import { catById, STATUS } from '../lib/categories'
import { incidentTitle } from '../lib/util'
import { t } from '../lib/i18n'
import Icon from '../components/Icon'

export default function TransparencyPage() {
  const { incidents, events } = useApp()
  const s = useMemo(() => buildStats(incidents, events), [incidents, events])
  const dash = '—'

  const cards = [
    ['task_alt', `${s.solvedPct}%`, t('Resoltes'), t('{a} de {b} incidències', { a: s.solved, b: s.total })],
    ['timer', s.medianDaysToSolve === null ? dash : fmtDays(s.medianDaysToSolve, t), t('Temps típic de resolució'), t('Des que es reporta fins que es soluciona')],
    ['send', s.medianDaysToCommunicate === null ? dash : fmtDays(s.medianDaysToCommunicate, t), t("Temps típic fins a comunicar-la"), t("Des que es reporta fins que arriba a l'Ajuntament")],
    ['hourglass_top', String(s.waitingOver30), t('Esperen més de 30 dies'), t('{n} verificades encara sense comunicar', { n: s.notCommunicated })],
  ] as const

  return (
    <div className="flex flex-col gap-5 p-gutter pb-8 lg:mx-auto lg:w-full lg:max-w-3xl lg:p-8">
      <div>
        <Link to="/noticies" className="mb-2 inline-flex items-center gap-1 font-label-md text-label-md text-secondary">
          <Icon name="arrow_back" className="!text-[18px]" /> {t('Notícies i avisos')}
        </Link>
        <h1 className="font-headline-xl-mobile text-headline-xl-mobile">{t('Transparència')}</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">
          {t("Què passa amb les incidències després de reportar-les: quant tarden a comunicar-se a l'Ajuntament i a solucionar-se.")}
        </p>
      </div>

      <Link to="/informe" className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary"><Icon name="description" /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-label-lg text-label-lg">{t('Informe del barri')}</span>
          <span className="block text-body-sm text-on-surface-variant">{t("Resum mensual per portar a l'associació de veïns o al districte.")}</span>
        </span>
        <Icon name="chevron_right" />
      </Link>

      {s.total === 0 ? (
        <p className="rounded-xl bg-white p-4 text-body-md text-on-surface-variant">{t("Encara no hi ha prou incidències verificades per mostrar estadístiques.")}</p>
      ) : (
        <>
          <section aria-label={t('Resum')} className="grid grid-cols-2 gap-3">
            {cards.map(([ic, big, label, sub]) => (
              <div key={label} className="rounded-xl bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
                <Icon name={ic} className="text-secondary" />
                <p className="mt-1 font-headline-lg text-headline-lg">{big}</p>
                <p className="font-label-md text-label-md">{label}</p>
                <p className="mt-0.5 font-caption text-caption text-on-surface-variant">{sub}</p>
              </div>
            ))}
          </section>

          <section aria-labelledby="cat-h" className="rounded-xl bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
            <h2 id="cat-h" className="font-headline-sm text-headline-sm">{t('Per tipus de problema')}</h2>
            <ul className="mt-3 flex flex-col gap-3">
              {s.byCategory.map((r) => (
                <li key={r.category}>
                  <div className="flex items-center justify-between gap-2 font-label-md text-label-md">
                    <span className="flex items-center gap-1.5 truncate"><Icon name={catById(r.category).icon} className="!text-[18px] text-secondary" />{catById(r.category).label}</span>
                    <span className="shrink-0 text-on-surface-variant">{t('{a} de {b}', { a: r.solved, b: r.total })}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-container-high" role="img" aria-label={t('{a} de {b}', { a: r.solved, b: r.total })}>
                    <div className="h-full rounded-full bg-green-600" style={{ width: `${(r.solved / r.total) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {s.longestWaiting.length > 0 && (
            <section aria-labelledby="wait-h" className="rounded-xl bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
              <h2 id="wait-h" className="font-headline-sm text-headline-sm">{t('Les que fa més temps que esperen')}</h2>
              <ul className="mt-3 flex flex-col gap-2">
                {s.longestWaiting.map(({ incident: i, days }) => (
                  <li key={i.id}>
                    <Link to={`/mapa?inc=${i.id}`} className="flex items-center gap-3 rounded-lg bg-surface-container p-3">
                      <Icon name={STATUS[i.status].icon} className="text-secondary" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-label-lg text-label-lg">{incidentTitle(i.description, catById(i.category).label)}</span>
                        <span className="block truncate font-caption text-caption text-on-surface-variant">{STATUS[i.status].short} · {i.address}</span>
                      </span>
                      <span className="shrink-0 font-label-md text-label-md">{fmtDays(days, t)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="font-caption text-caption text-on-surface-variant">
            {t("Les dates d'estat es registren des que es va activar l'historial; en les incidències anteriors només es coneix la data de l'últim canvi.")}
          </p>
        </>
      )}
    </div>
  )
}
