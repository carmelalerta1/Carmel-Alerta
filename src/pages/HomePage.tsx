import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { t } from '../lib/i18n'
import { timeAgo } from '../lib/util'
import type { Notice } from '../types'
import Icon from '../components/Icon'
import ConditionsBand from '../components/ConditionsBand'
import WeeklyDigest from '../components/WeeklyDigest'
import { useAgenda } from '../lib/useAgenda'
import { agendaCat, dayLabel, isUpcoming, rangeLabel } from '../lib/agenda'

const PHONES = [
  ['112', () => t("Emergències"), 'emergency'],
  ['092', () => t('Guàrdia Urbana'), 'local_police'],
  ['061', () => t('Salut Respon'), 'medical_services'],
  ['080', () => t('Bombers de Barcelona'), 'fire_truck'],
  ['010', () => t("Informació de l'Ajuntament"), 'support_agent'],
] as const

function greeting() {
  const h = new Date().getHours()
  return h < 6 ? t('Bona nit') : h < 14 ? t('Bon dia') : h < 21 ? t('Bona tarda') : t('Bona nit')
}

export default function HomePage() {
  const { api, user, incidents, unread } = useApp()
  const [params] = useSearchParams()
  const [notices, setNotices] = useState<Notice[]>([])
  useEffect(() => { api.listNotices().then(setNotices).catch(() => setNotices([])) }, [api])

  const agenda = useAgenda(api)
  const nextEvents = useMemo(() => agenda.events.filter((e) => isUpcoming(e)).slice(0, 3), [agenda.events])

  const open = useMemo(
    () => incidents.filter((i) => ['verified', 'communicated', 'in_progress'].includes(i.status)).length,
    [incidents],
  )

  // Els enllaços antics (/?inc=ID) continuen obrint la fitxa al mapa.
  const inc = params.get('inc')
  if (inc) return <Navigate to={`/mapa?inc=${encodeURIComponent(inc)}`} replace />

  const tiles: { to: string; icon: string; label: string; badge?: number }[] = [
    { to: '/mapa', icon: 'map', label: t('Mapa') },
    { to: '/mapa?vista=llista&ordre=prop', icon: 'near_me', label: t('A prop meu') },
    { to: '/guia', icon: 'explore', label: t('Guia del barri') },
    { to: '/avisos', icon: 'notifications', label: t('Avisos'), badge: unread },
    { to: '/transparencia', icon: 'monitoring', label: t('Transparència') },
    { to: '/agenda', icon: 'calendar_month', label: t('Agenda') },
    { to: '/comerc', icon: 'storefront', label: t('Comerç i premis') },
    user
      ? { to: '/mapa?vista=llista&filtre=meves', icon: 'assignment_ind', label: t('Les meves incidències') }
      : { to: '/acces', icon: 'login', label: t('Entra') },
    { to: '/reciclar', icon: 'recycling', label: t('Què vols reciclar?') },
    { to: '/serveis', icon: 'local_pharmacy', label: t('Serveis a prop teu') },
    { to: '/com-arribar', icon: 'directions_transit', label: t('Com arribar-hi i tràmits') },
  ]

  return (
    <div className="flex flex-col gap-5 pb-8 lg:mx-auto lg:w-full lg:max-w-3xl lg:p-8">
      <section className="flex flex-col gap-4 bg-gradient-to-br from-secondary to-[#1B3B6F] p-gutter text-white lg:rounded-2xl">
        <div>
          <p className="font-label-md text-label-md opacity-90">{user ? `${greeting()}, ${user.username}` : greeting()}</p>
          <h1 className="font-headline-xl-mobile text-headline-xl-mobile">{t('El Carmel, ara')}</h1>
          <p className="mt-1 text-body-md opacity-90">
            {open === 1 ? t('1 incidència oberta al barri') : t('{n} incidències obertes al barri', { n: open })}
          </p>
        </div>
        <ConditionsBand />
        <Link
          to="/reportar"
          className="flex h-14 items-center justify-center gap-2 rounded-xl bg-primary-container font-label-lg text-label-lg text-on-primary shadow-[0_8px_24px_-4px_rgba(0,0,0,0.3)]"
        >
          <Icon name="add_a_photo" fill /> {t('Hi ha alguna cosa al carrer? Reporta-ho')}
        </Link>
      </section>

      <div className="flex flex-col gap-5 px-gutter lg:px-0">
        <nav aria-label={t('Accessos ràpids')}>
          <ul className="grid grid-cols-3 gap-3">
            {tiles.map((x) => (
              <li key={x.to}>
                <Link to={x.to} className="relative flex h-full min-h-[104px] flex-col items-center justify-center gap-2 rounded-2xl bg-white p-3 text-center shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)] active:bg-surface-container">
                  <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-primary-fixed text-primary">
                    <Icon name={x.icon} />
                    {!!x.badge && (
                      <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-error px-1 font-label-sm text-label-sm text-on-error" aria-label={t('{n} sense llegir', { n: x.badge })}>
                        {x.badge > 9 ? '9+' : x.badge}
                      </span>
                    )}
                  </span>
                  <span className="font-label-md text-label-md">{x.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {nextEvents.length > 0 && (
          <section aria-labelledby="ag-h" className="rounded-xl bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between">
              <h2 id="ag-h" className="font-headline-sm text-headline-sm">{t('Properes activitats')}</h2>
              <Link to="/agenda" className="font-label-md text-label-md text-secondary underline">{t("Veure l'agenda")}</Link>
            </div>
            <ul className="mt-2 divide-y divide-outline-variant/40">
              {nextEvents.map((e) => (
                <li key={e.id}>
                  <Link to="/agenda" className="flex items-center gap-3 py-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-fixed text-on-primary-fixed-variant"><Icon name={agendaCat(e.category).icon} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-label-lg text-label-lg">{e.title}</span>
                      <span className="block truncate font-caption text-caption text-on-surface-variant">{dayLabel(e.starts_at)} · {rangeLabel(e)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <WeeklyDigest />

        {notices.length > 0 && (
          <section aria-labelledby="act-h" className="rounded-xl bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between">
              <h2 id="act-h" className="font-headline-sm text-headline-sm">{t('Actualitat al Carmel')}</h2>
              <Link to="/noticies" className="font-label-md text-label-md text-secondary underline">{t('Veure-ho tot')}</Link>
            </div>
            <ul className="mt-2 divide-y divide-outline-variant/40">
              {notices.slice(0, 3).map((n) => (
                <li key={n.id}>
                  <Link to="/noticies" className="flex items-center gap-3 py-3">
                    <Icon name="campaign" className="text-primary" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-label-lg text-label-lg">{n.title}</span>
                      <span className="block font-caption text-caption text-on-surface-variant">{timeAgo(n.created_at)}</span>
                    </span>
                    <Icon name="chevron_right" className="text-on-surface-variant" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <details className="group rounded-xl bg-white shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 font-headline-sm text-headline-sm">
            <Icon name="call" className="text-primary" />
            <span className="flex-1">{t("Telèfons d'utilitat")}</span>
            <Icon name="expand_more" className="transition-transform group-open:rotate-180" />
          </summary>
          <ul className="divide-y divide-outline-variant/40 border-t border-outline-variant/40">
            {PHONES.map(([n, label, icon]) => (
              <li key={n}>
                <a href={`tel:${n}`} className="flex min-h-14 items-center gap-3 px-4">
                  <Icon name={icon} className="text-secondary" />
                  <span className="flex-1 font-label-lg text-label-lg">{label()}</span>
                  <span className="font-headline-sm text-headline-sm text-primary">{n}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="border-t border-outline-variant/40 px-4 py-3 font-caption text-caption text-on-surface-variant">
            {t('En una emergència, truca sempre al 112. CarmelAlerta no substitueix els serveis d’emergència.')}
          </p>
        </details>
      </div>
    </div>
  )
}
