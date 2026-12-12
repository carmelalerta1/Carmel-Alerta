import { useEffect, useRef, useState } from 'react'
import { t } from '../lib/i18n'
import Icon from './Icon'

const KEY = 'carmel-alerta:onboarded'

export const introSeen = (): boolean => {
  try { return localStorage.getItem(KEY) === '1' } catch { return true }
}

const slides = () => [
  { icon: 'add_a_photo', title: t('Reporta el que no funciona'), text: t("Fes una foto i marca el lloc. Un moderador la verifica i la comunica a l'Ajuntament.") },
  { icon: 'notifications_active', title: t("Segueix-la i t'avisem"), text: t("Quan canviï d'estat rebràs un avís, també al mòbil si ho actives.") },
  { icon: 'explore', title: t('Tot el barri a la mà'), text: t('Serveis a prop teu, reciclatge, agenda i com arribar-hi.') },
  { icon: 'monitoring', title: t('Tot en obert'), text: t("A Transparència veus quant triga a respondre's cada problema.") },
]

/** Presentació de 4 pantalles la primera vegada. Es pot tornar a veure des de la Guia. */
export default function Onboarding({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0)
  const list = slides()
  const last = i === list.length - 1
  const btn = useRef<HTMLButtonElement>(null)

  const close = () => {
    try { localStorage.setItem(KEY, '1') } catch { /* sense emmagatzematge */ }
    onClose()
  }

  useEffect(() => { btn.current?.focus() }, [i])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  const s = list[i]
  return (
    <div className="fixed inset-0 z-[5000] flex items-end justify-center bg-black/50 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={t('Benvingut a CarmelAlerta')}>
      <div className="flex w-full max-w-md flex-col gap-4 rounded-2xl bg-white p-6">
        <div className="flex justify-end">
          <button onClick={close} className="h-11 rounded-lg px-3 font-label-md text-label-md text-on-surface-variant">{t('Omet')}</button>
        </div>
        <div className="flex flex-col items-center gap-3 text-center" aria-live="polite">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-primary-fixed text-primary"><Icon name={s.icon} className="!text-[40px]" /></span>
          <h2 className="font-headline-md text-headline-md">{s.title}</h2>
          <p className="text-body-md text-on-surface-variant">{s.text}</p>
        </div>
        <div className="flex justify-center gap-2" aria-hidden="true">
          {list.map((_, n) => <span key={n} className={`h-2 w-2 rounded-full ${n === i ? 'bg-secondary' : 'bg-outline-variant'}`} />)}
        </div>
        <div className="flex gap-2">
          {i > 0 && <button onClick={() => setI(i - 1)} className="h-12 flex-1 rounded-xl bg-surface-container-high font-label-lg text-label-lg">{t('Anterior')}</button>}
          <button ref={btn} onClick={() => (last ? close() : setI(i + 1))} className="h-12 flex-1 rounded-xl bg-secondary font-label-lg text-label-lg text-on-secondary">
            {last ? t('Comença') : t('Continua')}
          </button>
        </div>
        <p className="text-center font-caption text-caption text-on-surface-variant">{i + 1} / {list.length}</p>
      </div>
    </div>
  )
}
