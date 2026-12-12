import { useEffect, useState } from 'react'
import { aqiInfo, fetchConditions, isFresh, readConditions, weatherInfo, type Conditions } from '../lib/weather'
import { t } from '../lib/i18n'
import Icon from './Icon'

/** Temps i aire al Carmel. Sense connexió mostra l'última dada guardada; si no n'hi ha, no mostra res. */
export default function ConditionsBand() {
  const [c, setC] = useState<Conditions | null>(() => readConditions())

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
      <div className="flex items-center gap-3 rounded-xl bg-white/15 p-3">
        <Icon name={w.icon} fill className="!text-[34px]" />
        <div>
          <p className="font-headline-md text-headline-md leading-none">{Math.round(c.temp)}°</p>
          <p className="mt-1 font-caption text-caption opacity-90">{w.label} · {Math.round(c.min)}° / {Math.round(c.max)}°</p>
        </div>
      </div>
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
    </section>
  )
}
