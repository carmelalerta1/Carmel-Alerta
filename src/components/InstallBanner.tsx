import { useState } from 'react'
import { t } from '../lib/i18n'
import { useInstall } from '../lib/pwa'
import Icon from './Icon'

const KEY = 'carmel-alerta:install-dismissed'

/** Franja discreta que convida a instal·lar l'app. Es pot descartar i no torna a sortir. */
export default function InstallBanner() {
  const { canPrompt, install } = useInstall()
  const [hidden, setHidden] = useState(() => {
    try { return localStorage.getItem(KEY) === '1' } catch { return false }
  })
  if (!canPrompt || hidden) return null
  const dismiss = () => {
    setHidden(true)
    try { localStorage.setItem(KEY, '1') } catch { /* res */ }
  }
  return (
    <div className="z-[1100] flex shrink-0 items-center gap-2 bg-secondary-fixed px-gutter py-1.5 text-on-secondary-fixed-variant">
      <Icon name="install_mobile" className="!text-[20px]" />
      <p className="min-w-0 flex-1 font-label-md text-label-md">{t("Instal·la CarmelAlerta al mòbil: s'obre més ràpid i funciona sense connexió")}</p>
      <button onClick={install} className="h-9 shrink-0 rounded-full bg-secondary px-3 font-label-md text-label-md text-on-secondary">
        {t('Instal·la')}
      </button>
      <button onClick={dismiss} aria-label={t('Tanca')} className="flex h-9 w-9 shrink-0 items-center justify-center">
        <Icon name="close" className="!text-[18px]" />
      </button>
    </div>
  )
}
