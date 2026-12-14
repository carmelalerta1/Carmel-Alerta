import { useState } from 'react'
import { useApp } from '../state/AppContext'
import { t } from '../lib/i18n'
import type { Incident } from '../types'
import Icon from './Icon'

/** Canals oficials de l'Ajuntament (ajuntament.barcelona.cat/canals-comunicacio-ciutadana). */
const FORM = 'https://atencioenlinia.ajuntament.barcelona.cat/ca'
const PHONE = '900226226'

/** Noms en català, independentment de l'idioma de l'app. */
const CA_CATEGORY: Record<string, string> = {
  neteja: 'Neteja i residus',
  voreres: 'Voreres i desperfectes',
  enllumenat: 'Enllumenat públic',
  mobiliari: 'Mobiliari urbà',
  barreres: 'Barreres arquitectòniques',
  transit: 'Problemes de trànsit',
  obres: 'Obres i carrers tallats',
  verd: 'Zones verdes',
}

/** El text va sempre en català: és el que rep l'Ajuntament. */
export function cityReportText(i: Incident, category: string, origin: string): string {
  return [
    `Incidència a la via pública (El Carmel): ${category}`,
    i.description.trim(),
    `Adreça: ${i.address || 'sense adreça'}`,
    `Coordenades: ${i.lat.toFixed(5)}, ${i.lng.toFixed(5)}`,
    `Foto i seguiment: ${origin}/mapa?inc=${encodeURIComponent(i.id)}`,
  ].filter(Boolean).join('\n')
}

export default function SendToCity({ incident }: { incident: Incident }) {
  const { toast } = useApp()
  const [open, setOpen] = useState(false)
  const text = cityReportText(incident, CA_CATEGORY[incident.category] ?? incident.category, window.location.origin)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast(t('Text copiat'))
    } catch {
      toast(t("No s'ha pogut copiar. Selecciona el text i copia'l."))
    }
  }
  const action = 'flex min-h-12 items-center justify-center gap-2 rounded-lg px-3 font-label-md text-label-md'

  return (
    <div className="mt-3">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className={`${action} w-full bg-surface-container-high`}>
        <Icon name="account_balance" className="!text-[18px]" /> {t("Envia-ho també a l'Ajuntament")}
      </button>
      {open && (
        <div className="mt-2 flex flex-col gap-2 rounded-lg bg-surface-container-low p-3">
          <p className="text-body-sm text-on-surface-variant">{t("CarmelAlerta no envia res a l'Ajuntament automàticament. Copia el text i enganxa'l al formulari oficial, o truca.")}</p>
          <pre className="select-all whitespace-pre-wrap break-words rounded bg-white p-2 font-caption text-caption">{text}</pre>
          <button onClick={() => void copy()} className={`${action} bg-secondary text-on-secondary`}>
            <Icon name="content_copy" className="!text-[18px]" /> {t('Copia el text')}
          </button>
          <a href={FORM} target="_blank" rel="noopener noreferrer" className={`${action} bg-white ring-1 ring-outline-variant/40`}>
            <Icon name="open_in_new" className="!text-[18px]" /> {t('Formulari oficial')}
          </a>
          <a href={`tel:${PHONE}`} className={`${action} bg-white ring-1 ring-outline-variant/40`}>
            <Icon name="call" className="!text-[18px]" /> {t('Telèfon del civisme: 900 226 226')}
          </a>
        </div>
      )}
    </div>
  )
}
