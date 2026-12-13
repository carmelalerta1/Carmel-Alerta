import { getLang, t } from '../lib/i18n'
import Icon from './Icon'

/** Obre Google Translate amb el text, a l'idioma de l'app. Només s'envia a Google si la persona fa clic. */
export const translateUrl = (text: string, lang = getLang()) =>
  `https://translate.google.com/?sl=auto&tl=${lang}&op=translate&text=${encodeURIComponent(text.trim().slice(0, 1500))}`

export default function TranslateLink({ text, className = '' }: { text: string; className?: string }) {
  if (!text.trim()) return null
  return (
    <a
      href={translateUrl(text)} target="_blank" rel="noopener noreferrer"
      className={`inline-flex min-h-11 items-center gap-1 font-label-md text-label-md text-secondary ${className}`}
    >
      <Icon name="translate" className="!text-[18px]" /> {t('Tradueix amb Google')}
    </a>
  )
}
