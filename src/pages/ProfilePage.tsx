import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { catById, levelInfo } from '../lib/categories'
import { incidentTitle, timeAgo } from '../lib/util'
import type { Redemption } from '../types'
import Icon from '../components/Icon'
import StatusBadge from '../components/StatusBadge'
import AccountSettings from '../components/AccountSettings'
import ModeratorCode from '../components/ModeratorCode'
import LeaveModerator from '../components/LeaveModerator'
import LangSwitch from '../components/LangSwitch'
import TextSize from '../components/TextSize'
import { t } from '../lib/i18n'
import { useInstall } from '../lib/pwa'

export default function ProfilePage() {
  const { api, user, incidents, act, follows, unread } = useApp()
  const install = useInstall()
  const nav = useNavigate()
  const [reds, setReds] = useState<Redemption[]>([])

  useEffect(() => { if (!user) nav('/acces', { replace: true, state: { from: '/perfil' } }) }, [user, nav])
  useEffect(() => { if (user) api.listRedemptions().then(setReds).catch(() => setReds([])) }, [api, user])

  if (!user) return null
  const lv = levelInfo(user.lifetime_points)
  const mine = incidents.filter((i) => i.author_id === user.id)

  return (
    <div className="flex flex-col gap-5 p-gutter pb-8 lg:mx-auto lg:w-full lg:p-8 lg:max-w-3xl">
      <section className="flex items-center gap-4">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary font-headline-lg text-headline-lg uppercase text-on-secondary">{user.username[0]}</span>
        <div>
          <h1 className="font-headline-lg text-headline-lg">{user.username}</h1>
          <p className="text-body-md text-on-surface-variant">{lv.current.name} · {t('Nivell {n}', { n: lv.current.n })}</p>
        </div>
      </section>

      <section className="rounded-xl bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
        <div className="flex items-baseline justify-between">
          <p className="font-headline-xl-mobile text-headline-xl-mobile text-primary">{user.points} <span className="font-label-lg text-label-lg text-on-surface-variant">{t('punts')}</span></p>
          <Link to="/comerc" className="font-label-md text-label-md text-secondary">{t('Bescanviar →')}</Link>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-container-high">
          <div className="h-full rounded-full bg-tertiary-container" style={{ width: `${Math.round(lv.progress * 100)}%` }} />
        </div>
        <p className="mt-1 font-caption text-caption text-on-surface-variant">
          {lv.next ? t('{n} punts per a {name}', { n: lv.remaining, name: lv.next.name }) : t('Nivell màxim')}
        </p>
        {user.strikes > 0 && <p className="mt-2 text-body-sm text-amber-700">{t('Infraccions: {n}/3', { n: user.strikes })}</p>}
      </section>

      <section>
        <h2 className="mb-2 font-headline-md text-headline-md">{t('Les meves incidències')}</h2>
        {mine.length === 0 ? (
          <p className="text-body-md text-on-surface-variant">{t("Encara no n'has reportat cap.")} <Link to="/reportar" className="font-semibold text-primary">{t('Fes la primera')}</Link>.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {mine.map((i) => (
              <li key={i.id} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-container-high">
                  <Icon name={catById(i.category).icon} fill className={catById(i.category).chipIcon} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-label-lg text-label-lg">{incidentTitle(i.description, catById(i.category).label)}</p>
                  <p className="font-caption text-caption text-on-surface-variant">{timeAgo(i.created_at)} · {i.supports === 1 ? t('1 suport') : t('{n} suports', { n: i.supports })}</p>
                </div>
                <StatusBadge status={i.status} short />
              </li>
            ))}
          </ul>
        )}
      </section>

      {reds.length > 0 && (
        <section>
          <h2 className="mb-2 font-headline-md text-headline-md">{t('Els meus premis')}</h2>
          <ul className="flex flex-col gap-2">
            {reds.map((r) => (
              <li key={r.id} className="flex items-center justify-between rounded-xl bg-white p-3 shadow-sm">
                <div className="min-w-0">
                  <p className="truncate font-label-lg text-label-lg">{r.shop}</p>
                  <p className="truncate font-caption text-caption text-on-surface-variant">{r.title} · {timeAgo(r.created_at)}</p>
                </div>
                <span className="rounded-lg bg-surface-container-low px-3 py-1 font-label-lg text-label-lg tracking-widest text-primary">{r.code}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-2" aria-labelledby="p-app">
        <h2 id="p-app" className="font-headline-md text-headline-md">{t("Avisos i aplicació")}</h2>
        <Link to="/avisos" className="flex min-h-12 items-center gap-3 rounded-xl bg-white p-3 shadow-sm">
          <Icon name="notifications" className="text-secondary" />
          <span className="flex-1 font-label-lg text-label-lg">{t('Avisos')}</span>
          <span className="font-caption text-caption text-on-surface-variant">
            {t('{n} seguides', { n: follows.size })}{unread > 0 ? ` · ${t('{n} sense llegir', { n: unread })}` : ''}
          </span>
          <Icon name="chevron_right" className="text-on-surface-variant" />
        </Link>
        <div className="flex min-h-12 items-center gap-3 rounded-xl bg-white p-3 shadow-sm">
          <Icon name="translate" className="text-secondary" />
          <span className="flex-1 font-label-lg text-label-lg">{t('Idioma')}</span>
          <LangSwitch />
        </div>
        <div className="flex min-h-12 items-center gap-3 rounded-xl bg-white p-3 shadow-sm">
          <Icon name="format_size" className="text-secondary" />
          <span className="flex-1 font-label-lg text-label-lg">{t('Mida del text')}</span>
          <TextSize />
        </div>
        {install.canPrompt && (
          <button onClick={install.install} className="flex min-h-12 items-center gap-3 rounded-xl bg-secondary-fixed p-3 text-left">
            <Icon name="install_mobile" className="text-secondary" />
            <span className="flex-1 font-label-lg text-label-lg text-on-secondary-fixed-variant">{t("Instal·la l'app al dispositiu")}</span>
          </button>
        )}
        {install.manualIOS && (
          <p className="rounded-xl bg-secondary-fixed p-3 text-body-sm text-on-secondary-fixed-variant">
            {t("Per instal·lar l'app a l'iPhone: toca Comparteix i després «Afegeix a la pantalla d'inici».")}
          </p>
        )}
        {install.installed && <p className="text-body-sm text-on-surface-variant">{t("Estàs fent servir l'app instal·lada.")}</p>}
      </section>

      <AccountSettings />

      <section className="flex flex-col gap-2">
        {user.is_moderator && (
          <Link to="/moderacio" className="flex h-12 items-center justify-center gap-2 rounded-lg bg-secondary font-label-lg text-label-lg text-on-secondary">
            <Icon name="shield_person" /> {t('Panell de moderació')}
          </Link>
        )}
        {api.toggleModeratorDemo && (
          <button onClick={() => act(() => api.toggleModeratorDemo!())} className="h-12 rounded-lg bg-surface-container-high font-label-md text-label-md">
            {user.is_moderator ? t('Desactiva el mode moderador (demo)') : t('Activa el mode moderador (demo)')}
          </button>
        )}
        <ModeratorCode />
        <LeaveModerator />
      </section>

      <section className="border-t border-outline-variant pt-5">
        <button
          onClick={async () => { await act(() => api.signOut()); nav('/') }}
          className="h-12 w-full rounded-lg border border-outline-variant font-label-lg text-label-lg text-on-surface-variant"
        >
          {t('Tanca la sessió')}
        </button>
      </section>
    </div>
  )
}
