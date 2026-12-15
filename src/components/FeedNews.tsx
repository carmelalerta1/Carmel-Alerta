import { useState } from 'react'
import { useFeedNews, type FeedItem } from '../lib/feedNews'
import { timeAgo } from '../lib/util'
import { t } from '../lib/i18n'
import Icon from './Icon'

const CARD = 'rounded-xl bg-white shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]'
const PAGE = 8

/** Foto de la notícia; si no carrega (o no n'hi ha), un espai neutre en lloc d'una imatge trencada. */
function Photo({ src, alt, className }: { src: string | null; alt: string; className: string }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return (
      <div className={`${className} flex items-center justify-center bg-surface-container-high text-on-surface-variant`} aria-hidden="true">
        <Icon name="newspaper" />
      </div>
    )
  }
  return <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className={`${className} bg-surface-container-high object-cover`} />
}

/** Notícia del Carmel: targeta gran, amb la foto a tota l'amplada. */
function BigCard({ n }: { n: FeedItem }) {
  return (
    <article className={`${CARD} overflow-hidden border-l-4 border-primary`}>
      <a href={n.url} target="_blank" rel="noopener noreferrer" className="block">
        <Photo src={n.image} alt={n.title} className="aspect-video w-full" />
        <div className="p-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 font-label-sm text-label-sm uppercase text-on-primary">
              <Icon name="location_on" className="!text-[14px]" /> {t('El Carmel')}
            </span>
            <span className="font-caption text-caption text-on-surface-variant">{timeAgo(n.date)}</span>
          </div>
          <h3 className="mt-2 font-headline-md text-headline-md">{n.title}</h3>
          {n.summary && <p className="mt-1 text-body-md text-on-surface-variant">{n.summary}</p>}
          <span className="mt-3 inline-flex items-center gap-1 font-label-md text-label-md text-secondary underline">
            {t('Llegeix a Notícies de Barcelona')} <Icon name="open_in_new" className="!text-[16px]" />
          </span>
        </div>
      </a>
    </article>
  )
}

/** Resta de notícies: foto petita al costat del títol. */
function SmallCard({ n }: { n: FeedItem }) {
  return (
    <article className={CARD}>
      <a href={n.url} target="_blank" rel="noopener noreferrer" className="flex gap-3 p-3">
        <Photo src={n.image} alt="" className="h-24 w-24 shrink-0 rounded-lg" />
        <span className="min-w-0 flex-1">
          <span className="block font-caption text-caption text-on-surface-variant">
            {timeAgo(n.date)}{n.categories[0] ? ` · ${n.categories[0]}` : ''}
          </span>
          <span className="mt-0.5 line-clamp-3 block font-label-lg text-label-lg">{n.title}</span>
        </span>
      </a>
    </article>
  )
}

export default function FeedNews() {
  const { items, updatedAt, loading, error, reload } = useFeedNews()
  const [shown, setShown] = useState(PAGE)
  const carmel = items.filter((i) => i.carmel)
  const rest = items.filter((i) => !i.carmel)

  return (
    <section aria-labelledby="feed-h" className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-2">
        <div>
          <h2 id="feed-h" className="font-headline-md text-headline-md">{t('Actualitat de Barcelona')}</h2>
          <p className="font-caption text-caption text-on-surface-variant">
            {t('Font: Notícies de Barcelona')}
            {updatedAt ? ` · ${t('actualitzat {when}', { when: timeAgo(updatedAt) })}` : ''}
          </p>
        </div>
        <button type="button" onClick={reload} className="flex h-10 items-center gap-1 rounded-lg bg-surface-container-high px-3 font-label-md text-label-md" aria-label={t('Actualitza les notícies')}>
          <Icon name="refresh" className="!text-[18px]" />
        </button>
      </div>

      {loading && items.length === 0 && <p className="text-body-md text-on-surface-variant">{t('Carregant notícies…')}</p>}
      {error && items.length === 0 && !loading && (
        <p className="rounded-lg bg-surface-container-high p-3 text-body-md text-on-surface-variant">{t("No s'han pogut carregar les notícies ara mateix. Torna-ho a provar d'aquí una estona.")}</p>
      )}
      {error && items.length > 0 && (
        <p className="font-caption text-caption text-on-surface-variant">{t('Sense connexió: mostrem les últimes notícies guardades.')}</p>
      )}

      {carmel.map((n) => <BigCard key={n.id} n={n} />)}

      {rest.length > 0 && (
        <div className="grid gap-3 lg:grid-cols-2">
          {rest.slice(0, shown).map((n) => <SmallCard key={n.id} n={n} />)}
        </div>
      )}
      {rest.length > shown && (
        <button type="button" onClick={() => setShown((s) => s + PAGE)} className="h-11 rounded-lg bg-surface-container-high font-label-md text-label-md">
          {t('Mostra’n més')}
        </button>
      )}
    </section>
  )
}
