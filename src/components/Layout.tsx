import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { t } from '../lib/i18n'
import Header from './Header'
import BottomNav from './BottomNav'
import InstallBanner from './InstallBanner'
import Icon from './Icon'
import Onboarding, { introSeen } from './Onboarding'

const TITLES: Record<string, string> = {
  '/': 'Inici',
  '/mapa': 'Mapa',
  '/transparencia': 'Transparència',
  '/reciclar': 'Què vols reciclar?',
  '/agenda': 'Agenda del Carmel',
  '/guia': 'Guia del barri',
  '/serveis': 'Serveis a prop teu',
  '/com-arribar': 'Com arribar-hi i tràmits',
  '/informe': 'Informe del barri',
  '/reportar': 'Nova incidència',
  '/comerc': 'Comerç',
  '/noticies': 'Notícies',
  '/avisos': 'Avisos',
  '/perfil': 'El meu perfil',
  '/moderacio': 'Moderació',
  '/acces': 'Entra',
}

export default function Layout() {
  const { api, toastMsg, offline } = useApp()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const [intro, setIntro] = useState(() => !introSeen())
  const showIntro = pathname === '/' && (intro || new URLSearchParams(search).has('intro'))
  const closeIntro = () => { setIntro(false); if (search) navigate('/', { replace: true }) }
  const main = useRef<HTMLElement>(null)
  const first = useRef(true)

  // Accessibilitat: a cada canvi de pàgina s'actualitza el títol i el focus passa al contingut.
  useEffect(() => {
    const name = TITLES[pathname]
    document.title = name ? `${t(name)} · CarmelAlerta` : 'CarmelAlerta'
    if (first.current) { first.current = false; return }
    main.current?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <div className="relative mx-auto flex h-full max-w-[480px] flex-col bg-surface shadow-[0_0_40px_rgba(27,59,111,0.14)] lg:max-w-none lg:shadow-none">
      <a
        href="#contingut"
        className="absolute left-2 top-2 z-[4000] -translate-y-20 rounded-lg bg-primary px-4 py-2 font-label-lg text-label-lg text-on-primary focus:translate-y-0"
      >
        {t('Salta al contingut')}
      </a>
      <Header />
      {offline && (
        <div role="status" className="z-[1100] flex shrink-0 items-center justify-center gap-1 bg-inverse-surface px-gutter py-1 text-center font-label-sm text-label-sm text-inverse-on-surface">
          <Icon name="cloud_off" className="!text-[14px]" />
          {t('Sense connexió · et mostrem les dades guardades')}
        </div>
      )}
      {api.mode === 'local' && (
        <div className="z-[1100] shrink-0 bg-tertiary-fixed px-gutter py-1 text-center font-label-sm text-label-sm text-on-tertiary-fixed-variant">
          {t('Mode demostració · les dades es guarden només en aquest dispositiu')}
        </div>
      )}
      <InstallBanner />
      <main id="contingut" ref={main} tabIndex={-1} className="relative min-h-0 flex-1 overflow-y-auto outline-none">
        <Outlet />
      </main>
      <BottomNav />
      {showIntro && <Onboarding onClose={closeIntro} />}
      {toastMsg && (
        <div
          role="status"
          className="absolute inset-x-4 bottom-24 z-[2000] lg:inset-x-auto lg:bottom-6 lg:left-1/2 lg:w-96 lg:-translate-x-1/2 rounded-xl bg-inverse-surface px-4 py-3 text-center font-body-md text-body-md text-inverse-on-surface shadow-lg"
        >
          {toastMsg}
        </div>
      )}
    </div>
  )
}
