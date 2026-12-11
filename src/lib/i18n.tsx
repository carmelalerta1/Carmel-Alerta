import { createContext, Fragment, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { ES } from './i18n.es'
import { EN } from './i18n.en'

export type Lang = 'ca' | 'es' | 'en'
export const LANGS: { id: Lang; label: string; name: string }[] = [
  { id: 'ca', label: 'CA', name: 'Català' },
  { id: 'es', label: 'ES', name: 'Castellano' },
  { id: 'en', label: 'EN', name: 'English' },
]
const KEY = 'carmel-alerta:lang'
const LOCALES: Record<Lang, string> = { ca: 'ca-ES', es: 'es-ES', en: 'en-GB' }

function detect(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'ca' || saved === 'es' || saved === 'en') return saved
  } catch { /* sense emmagatzematge */ }
  const langs = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : []
  for (const l of langs) {
    const p = l.slice(0, 2).toLowerCase()
    if (p === 'ca' || p === 'es' || p === 'en') return p
  }
  return 'ca'
}

let current: Lang = detect()
if (typeof document !== 'undefined') document.documentElement.lang = current

export const getLang = () => current
export const locale = () => LOCALES[current]

/** Tradueix una cadena escrita en català. Si no hi ha traducció, es mostra el català. */
export function t(ca: string, vars?: Record<string, string | number>): string {
  const dict = current === 'es' ? ES : current === 'en' ? EN : null
  let s = (dict && dict[ca]) || ca
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''))
  return s
}

interface Ctx { lang: Lang; setLang: (l: Lang) => void }
const LangContext = createContext<Ctx>({ lang: current, setLang: () => {} })
export const useLang = () => useContext(LangContext)

/** Quan canvia l'idioma es torna a muntar l'arbre perquè tots els textos es refresquin. */
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Lang>(current)
  const setLang = useCallback((l: Lang) => {
    current = l
    try { localStorage.setItem(KEY, l) } catch { /* res */ }
    document.documentElement.lang = l
    set(l)
  }, [])
  const value = useMemo(() => ({ lang, setLang }), [lang, setLang])
  return (
    <LangContext.Provider value={value}>
      <Fragment key={lang}>{children}</Fragment>
    </LangContext.Provider>
  )
}
