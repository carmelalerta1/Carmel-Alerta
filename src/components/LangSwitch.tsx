import { useEffect, useRef, useState } from 'react'
import { LANGS, t, useLang } from '../lib/i18n'
import Icon from './Icon'

export default function LangSwitch() {
  const { lang, setLang } = useLang()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc) }
  }, [open])

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("Canvia l'idioma")}
        className="flex h-10 items-center gap-0.5 rounded-full px-2 font-label-md text-label-md text-on-surface-variant hover:bg-surface-container-high"
      >
        <Icon name="translate" className="!text-[20px]" />
        {LANGS.find((l) => l.id === lang)?.label}
      </button>
      {open && (
        <ul role="listbox" aria-label={t('Idioma')} className="absolute right-0 top-11 z-[3000] w-40 overflow-hidden rounded-xl bg-white py-1 shadow-lg ring-1 ring-black/5">
          {LANGS.map((l) => (
            <li key={l.id} role="option" aria-selected={l.id === lang}>
              <button
                type="button"
                lang={l.id}
                onClick={() => { setLang(l.id); setOpen(false) }}
                className={`flex h-11 w-full items-center justify-between px-4 text-left font-body-md text-body-md hover:bg-surface-container-low ${l.id === lang ? 'font-bold text-primary' : ''}`}
              >
                {l.name}
                {l.id === lang && <Icon name="check" className="!text-[18px]" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
