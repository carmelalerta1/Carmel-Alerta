import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { t, getLang } from '../lib/i18n'
import { normalize } from '../lib/util'
import { BINS, ITEMS, OFFICIAL, pick, type BinId } from '../data/recycling'
import Icon from '../components/Icon'

const binOf = (id: BinId) => BINS.find((b) => b.id === id)!

export default function RecyclePage() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<BinId | null>(null)
  const lang = getLang()

  const results = useMemo(() => {
    const words = normalize(q).split(/\s+/).filter(Boolean)
    if (!words.length) return null
    return ITEMS.filter((it) => {
      const hay = normalize(`${it.name.ca} ${it.name.es} ${it.name.en} ${it.keys ?? ''}`)
      return words.every((w) => hay.includes(w))
    }).slice(0, 12)
  }, [q])

  return (
    <div className="flex flex-col gap-5 p-gutter pb-8 lg:mx-auto lg:w-full lg:max-w-3xl lg:p-8">
      <div>
        <Link to="/guia" className="mb-2 inline-flex items-center gap-1 font-label-md text-label-md text-secondary">
          <Icon name="arrow_back" className="!text-[18px]" /> {t('Guia del barri')}
        </Link>
        <h1 className="font-headline-xl-mobile text-headline-xl-mobile">{t('Què vols reciclar?')}</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">{t('Escriu què vols llençar i et diem a quin contenidor o servei va.')}</p>
      </div>

      <div role="search">
        <label htmlFor="rq" className="sr-only">{t('Cerca un residu')}</label>
        <div className="flex items-center gap-2 rounded-xl bg-white px-3 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)] ring-1 ring-outline-variant/40 focus-within:ring-2 focus-within:ring-secondary">
          <Icon name="search" className="text-on-surface-variant" />
          <input
            id="rq" value={q} onChange={(e) => setQ(e.target.value)} type="search" autoComplete="off"
            placeholder={t('Pila, bolquer, ampolla, sofà…')}
            className="h-14 min-w-0 flex-1 bg-transparent text-body-lg outline-none"
          />
          {q && (
            <button onClick={() => setQ('')} aria-label={t('Esborra')} className="flex h-10 w-10 items-center justify-center rounded-full">
              <Icon name="close" />
            </button>
          )}
        </div>
      </div>

      <Link to="/serveis?tipus=recycling" className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary"><Icon name="pin_drop" /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-label-lg text-label-lg">{t('Punts de reciclatge a prop teu')}</span>
          <span className="block text-body-sm text-on-surface-variant">{t("Contenidors i punts marcats al mapa. Els horaris de recollida de cada carrer, al cercador oficial.")}</span>
        </span>
        <Icon name="chevron_right" />
      </Link>

      {results && (
        <section aria-live="polite" aria-label={t('Resultats')}>
          {results.length === 0 ? (
            <div className="rounded-xl bg-white p-4">
              <p className="font-label-lg text-label-lg">{t("No ho tenim a la llista.")}</p>
              <p className="mt-1 text-body-sm text-on-surface-variant">{t("No suposem on va: millor consulta el cercador oficial de l'Ajuntament.")}</p>
              <a href={OFFICIAL.search} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex h-11 items-center gap-1 rounded-lg bg-secondary px-4 font-label-md text-label-md text-on-secondary">
                {t('Cercador oficial de residus')} <Icon name="open_in_new" className="!text-[18px]" />
              </a>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {results.map((it) => {
                const b = binOf(it.bin)
                return (
                  <li key={it.name.ca} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${b.cls}`}><Icon name={b.icon} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-label-lg text-label-lg">{pick(it.name)}</span>
                      <span className="block font-label-md text-label-md text-secondary">{pick(b.name)}</span>
                      {it.note && <span className="block font-caption text-caption text-on-surface-variant">{pick(it.note)}</span>}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}

      <section aria-labelledby="bins-h">
        <h2 id="bins-h" className="mb-2 font-headline-md text-headline-md">{t('On va cada cosa')}</h2>
        <ul className="flex flex-col gap-2">
          {BINS.map((b) => {
            const on = open === b.id
            return (
              <li key={b.id} className="overflow-hidden rounded-xl bg-white shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
                <button onClick={() => setOpen(on ? null : b.id)} aria-expanded={on} className="flex min-h-16 w-full items-center gap-3 p-3 text-left">
                  <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${b.cls}`}><Icon name={b.icon} /></span>
                  <span className="flex-1 font-label-lg text-label-lg">{pick(b.name)}</span>
                  <Icon name="expand_more" className={on ? 'rotate-180 transition-transform' : 'transition-transform'} />
                </button>
                {on && (
                  <div className="flex flex-col gap-2 border-t border-outline-variant/40 p-4 text-body-md">
                    <p><span className="font-label-lg text-label-lg">{t('Hi va')}: </span>{pick(b.yes)}</p>
                    {b.no && <p><span className="font-label-lg text-label-lg">{t('No hi va')}: </span>{pick(b.no)}</p>}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="bulky-h" className="rounded-xl bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
        <h2 id="bulky-h" className="flex items-center gap-2 font-headline-sm text-headline-sm"><Icon name="chair" className="text-secondary" /> {t('Mobles i trastos vells')}</h2>
        <p className="mt-2 text-body-md">
          {t('Cada carrer té un dia fix de la setmana per a la recollida gratuïta. Deixa-ho davant del portal entre les 20:00 i les 22:00 d\'aquell dia.')}
        </p>
        <p className="mt-2 text-body-md">{t('Per saber el dia del teu carrer:')}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <a href="tel:010" className="inline-flex h-11 items-center gap-1 rounded-lg bg-primary-fixed px-4 font-label-md text-label-md text-on-primary-fixed-variant"><Icon name="call" className="!text-[18px]" /> 010</a>
          <a href="tel:900226226" className="inline-flex h-11 items-center gap-1 rounded-lg bg-primary-fixed px-4 font-label-md text-label-md text-on-primary-fixed-variant"><Icon name="call" className="!text-[18px]" /> 900 226 226</a>
        </div>
        <p className="mt-3 text-body-sm text-on-surface-variant">
          {t("Per a volums grans hi ha un servei de pagament, de dilluns a divendres, amb recollida a domicili en menys de 36 hores. És gratuït per a persones amb certificat de discapacitat i per a persones amb dificultats de mobilitat sense ningú que les ajudi.")}
        </p>
        <a href={OFFICIAL.bulkyPaid} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-1 font-label-md text-label-md text-secondary underline">
          {t('Demana el servei de volums grans')} <Icon name="open_in_new" className="!text-[16px]" />
        </a>
      </section>

      <section aria-labelledby="pv-h" className="rounded-xl bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
        <h2 id="pv-h" className="flex items-center gap-2 font-headline-sm text-headline-sm"><Icon name="location_on" className="text-secondary" /> {t('Punts Verds')}</h2>
        <p className="mt-2 text-body-md">
          {t("Hi ha més de 130 Punts Verds a Barcelona (de zona, de barri i mòbils). Per veure el més proper, fes servir el mapa de l'Ajuntament.")}
        </p>
        <a href={OFFICIAL.points} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-1 font-label-md text-label-md text-secondary underline">
          {t('Mapa de Punts Verds')} <Icon name="open_in_new" className="!text-[16px]" />
        </a>
      </section>

      <p className="font-caption text-caption text-on-surface-variant">
        {t("Informació de l'Ajuntament de Barcelona (desembre de 2026). Si el teu carrer té un sistema diferent, com la recollida porta a porta, segueix les indicacions de l'Ajuntament.")}{' '}
        <a href={OFFICIAL.bins} target="_blank" rel="noopener noreferrer" className="underline" lang={lang}>{t('Font')}</a>
      </p>
    </div>
  )
}
