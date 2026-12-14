import { useEffect, useState } from 'react'
import { aqiInfo, fetchConditions, isFresh, readConditions, weatherInfo, type Conditions } from '../lib/weather'
import { locale, t } from '../lib/i18n'
import Icon from './Icon'

/** Temps i aire al Carmel. Sense connexió mostra l'última dada guardada; si no n'hi ha, no mostra res. */
export default function ConditionsBand() {
  const [c, setC] = useState<Conditions | null>(() => readConditions())

  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (isFresh(c)) return
    const ac = new AbortController()
    fetchConditions(ac.signal).then(setC).catch(() => undefined)
    return () => ac.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!c) return null
  const w = weatherInfo(c.code)
  const a = c.aqi === null ? null : aqiInfo(c.aqi)
  return (
    <section aria-label={t('Temps i aire al Carmel')} className="grid grid-cols-2 gap-2">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} disabled={!c.days?.length}
        className="flex items-center gap-3 rounded-xl bg-white/15 p-3 text-left">
        <Icon name={w.icon} fill className="!text-[34px]" />
        <span className="min-w-0 flex-1">
          <span className="block font-headline-md text-headline-md leading-none">{Math.round(c.temp)}°</span>
          <span className="mt-1 block font-caption text-caption opacity-90">{w.label} · {Math.round(c.min)}° / {Math.round(c.max)}°</span>
        </span>
        {!!c.days?.length && <Icon name="expand_more" className={`!text-[20px] ${open ? 'rotate-180' : ''}`} />}
      </button>
      {a && (
        <div className="flex items-center gap-3 rounded-xl bg-white/15 p-3">
          <Icon name="air" className="!text-[30px]" />
          <div className="min-w-0">
            <p className="font-label-sm text-label-sm uppercase opacity-90">{t("Qualitat de l'aire")}</p>
            <p className="mt-0.5 flex items-center gap-1.5 font-label-lg text-label-lg">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${a.dot} ring-2 ring-white`} aria-hidden="true" />
              <span className="truncate">{a.label}</span>
            </p>
          </div>
        </div>
      )}
      {open && c.days && (
        <ul aria-label={t('Previsió dels pròxims dies')} className="col-span-2 grid grid-cols-4 gap-2 rounded-xl bg-white/15 p-3 text-center">
          {c.days.map((d) => (
            <li key={d.date} className="flex flex-col items-center gap-1">
              <span className="font-label-sm text-label-sm capitalize">{new Date(`${d.date}T12:00`).toLocaleDateString(locale(), { weekday: 'short' })}</span>
              <Icon name={weatherInfo(d.code).icon} fill />
              <span className="sr-only">{weatherInfo(d.code).label}</span>
              <span className="font-caption text-caption">{Math.round(d.min)}° / {Math.round(d.max)}°</span>
              {d.rain !== null && <span className="font-caption text-caption opacity-90">{t('Pluja {n}%', { n: d.rain })}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
