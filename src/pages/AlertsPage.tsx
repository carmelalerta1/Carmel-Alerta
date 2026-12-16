import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { catById, STATUS } from '../lib/categories'
import { incidentTitle, timeAgo } from '../lib/util'
import { t } from '../lib/i18n'
import { thanksBody, thanksTitle } from '../lib/thanks'
import { notificationsSupported } from '../lib/pwa'
import { pushSupported, syncPush } from '../lib/push'
import Icon from '../components/Icon'
import WeeklyDigest from '../components/WeeklyDigest'

export default function AlertsPage() {
  const { api, user, queued, cancelQueued, notifs, unread, incidents, follows, toggleFollow, readAllNotifs, toast } = useApp()
  const nav = useNavigate()
  const [perm, setPerm] = useState<NotificationPermission | 'unsupported'>(
    notificationsSupported() ? Notification.permission : 'unsupported',
  )

  useEffect(() => { if (!user) nav('/acces', { replace: true, state: { from: '/avisos' } }) }, [user, nav])

  // En sortir de la pàgina es marquen com a llegits.
  useEffect(() => () => readAllNotifs(), [readAllNotifs])

  if (!user) return null

  const followed = incidents.filter((i) => follows.has(i.id))

  const enable = async () => {
    const r = await Notification.requestPermission()
    setPerm(r)
    if (r === 'granted') {
      await syncPush(api)
      toast(t('Avisos del dispositiu activats'))
    }
  }

  return (
    <div className="flex flex-col gap-6 p-gutter pb-8 lg:mx-auto lg:w-full lg:max-w-3xl lg:p-8">
      <div>
        <h1 className="font-headline-xl-mobile text-headline-xl-mobile">{t('Avisos')}</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">
          {t("T'avisem quan una incidència teva o una que segueixes canvia d'estat: verificada, comunicada a l'Ajuntament, en procés o solucionada.")}
        </p>
      </div>

      {queued.length > 0 && (
        <section aria-labelledby="queue-h" className="rounded-xl border-l-4 border-primary bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
          <h2 id="queue-h" className="flex items-center gap-2 font-headline-sm text-headline-sm">
            <Icon name="cloud_off" className="text-primary" /> {t("Pendents d'enviar")}
          </h2>
          <p className="mt-1 text-body-sm text-on-surface-variant">{t("Es guarden al dispositiu i s'enviaran soles quan hi hagi connexió.")}</p>
          <ul className="mt-3 flex flex-col gap-2">
            {queued.map((q) => (
              <li key={q.id} className="flex items-center gap-3 rounded-lg bg-surface-container p-3">
                <Icon name={catById(q.category).icon} className="text-secondary" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-label-lg text-label-lg">{incidentTitle(q.description, catById(q.category).label)}</span>
                  <span className="block truncate font-caption text-caption text-on-surface-variant">{q.address || timeAgo(q.queuedAt)}</span>
                </span>
                <button onClick={() => { if (window.confirm(t('Descartar aquesta denúncia pendent?'))) cancelQueued(q.id) }}
                  className="h-10 rounded-lg bg-error-container px-3 font-label-md text-label-md text-on-error-container">{t('Descarta')}</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <WeeklyDigest />

      {perm !== 'unsupported' && (
        <section className="rounded-xl bg-white p-4 shadow-[0_2px_8px_-2px_rgba(27,59,111,0.06),0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-start gap-3">
            <Icon name={perm === 'granted' ? 'notifications_active' : 'notifications_off'} fill className="text-secondary" />
            <div className="min-w-0 flex-1">
              {perm === 'granted' && <p className="font-label-lg text-label-lg">{t('Avisos del dispositiu activats')}</p>}
              {perm === 'default' && <p className="font-label-lg text-label-lg">{t('Vols rebre els avisos al dispositiu?')}</p>}
              {perm === 'denied' && <p className="font-label-lg text-label-lg">{t("Has bloquejat els avisos del navegador")}</p>}
              <p className="mt-1 text-body-sm text-on-surface-variant">
                {perm === 'denied'
                  ? t('Pots tornar-los a permetre als ajustos del navegador per a aquest lloc.')
                  : api.mode === 'supabase' && pushSupported()
                    ? t("Els rebràs al mòbil encara que tinguis l'app tancada. Sempre els trobaràs també aquí.")
                    : t("Els veuràs com a notificació mentre l'app estigui oberta o en segon pla. Sempre els trobaràs també aquí.")}
              </p>
              {perm === 'default' && (
                <button onClick={enable} className="mt-3 h-10 rounded-lg bg-secondary px-4 font-label-md text-label-md text-on-secondary">
                  {t('Activa els avisos')}
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-headline-md text-headline-md">
            {t('Novetats')} {unread > 0 && <span className="ml-1 rounded-full bg-primary px-2 py-0.5 align-middle font-label-sm text-label-sm text-on-primary">{unread}</span>}
          </h2>
          {unread > 0 && (
            <button onClick={readAllNotifs} className="min-h-10 font-label-md text-label-md text-secondary underline">{t('Marca-ho tot com a llegit')}</button>
          )}
        </div>
        {notifs.length === 0 ? (
          <p className="rounded-xl bg-surface-container-high p-4 text-body-md text-on-surface-variant">
            {t("Encara no hi ha novetats. Segueix incidències des del mapa amb la campaneta i les veuràs aquí.")}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {notifs.map((n) => (
              <li key={n.id}>
                <Link
                  to={`/mapa?inc=${n.incidentId}`}
                  className={`flex items-start gap-3 rounded-xl p-3 shadow-sm ${n.read ? 'bg-white' : 'bg-primary-fixed/50 ring-1 ring-primary-fixed-dim'}`}
                >
                  <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${STATUS[n.status].cls}`}>
                    <Icon name={STATUS[n.status].icon} fill className="!text-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-label-lg text-label-lg">
                      {n.mine && n.status === 'verified'
                        ? thanksTitle(user.username)
                        : n.mine ? t('La teva incidència: {s}', { s: STATUS[n.status].label }) : t('Incidència seguida: {s}', { s: STATUS[n.status].label })}
                    </span>
                    <span className="block truncate text-body-sm text-on-surface-variant">{n.title}</span>
                    {n.mine && n.status === 'verified' && <span className="mt-0.5 block text-body-sm">{thanksBody()}</span>}
                    <span className="font-caption text-caption text-on-surface-variant">{timeAgo(n.at)}</span>
                  </span>
                  {!n.read && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-primary" aria-label={t('Sense llegir')} />}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-2 font-headline-md text-headline-md">{t('Incidències que segueixo')} ({followed.length})</h2>
        {followed.length === 0 ? (
          <p className="text-body-md text-on-surface-variant">{t("Cap encara. Les teves pròpies es segueixen soles.")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {followed.map((i) => {
              const c = catById(i.category)
              return (
                <li key={i.id} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm">
                  <Link to={`/mapa?inc=${i.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-container-high">
                      <Icon name={c.icon} fill className={c.chipIcon} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-label-lg text-label-lg">{incidentTitle(i.description, c.label)}</span>
                      <span className="block truncate text-body-sm text-on-surface-variant">{STATUS[i.status].label} · {i.address || c.label}</span>
                    </span>
                  </Link>
                  <button
                    onClick={() => toggleFollow(i)}
                    aria-label={t('Deixa de seguir')}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary"
                  >
                    <Icon name="notifications_active" fill />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
