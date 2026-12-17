import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import Icon from '../components/Icon'
import { t } from '../lib/i18n'

const input =
  'h-12 w-full rounded-lg border-[1.5px] border-[#D1D5DB] bg-white px-3 font-body-lg text-body-lg outline-none focus:border-secondary focus:ring-4 focus:ring-secondary/15'

export default function AuthPage() {
  const { api, act, user } = useApp()
  const nav = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/'
  const local = api.mode === 'local'
  const [mode, setMode] = useState<'signup' | 'signin'>('signup')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) {
    return (
      <div className="p-gutter text-center">
        <p className="mb-4">{t('Ja has iniciat sessió com a')} <b>{user.username}</b>.</p>
        <button onClick={() => nav('/')} className="h-12 rounded-lg bg-primary px-6 font-label-lg text-on-primary">{t('Anar al mapa')}</button>
      </div>
    )
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const r = await act(() =>
      mode === 'signup' || local ? api.signUp({ username, email, password }) : api.signIn({ email, password }),
    )
    setBusy(false)
    if (r) nav(from, { replace: true })
  }

  return (
    <form onSubmit={submit} className="flex min-h-full flex-col gap-4 p-gutter pt-8 lg:mx-auto lg:w-full lg:max-w-md lg:pt-16">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-on-primary">
        <Icon name="location_on" fill className="!text-[32px]" />
      </span>
      <div>
        <h1 className="font-headline-xl-mobile text-headline-xl-mobile">
          {local ? t('Entra a CarmelAlerta') : mode === 'signup' ? t('Crea el teu compte') : t('Torna a entrar')}
        </h1>
        <p className="mt-1 text-body-md text-on-surface-variant">
          {t('Per reportar incidències, donar suport i guanyar punts cal tenir un perfil de veí.')}
        </p>
      </div>

      {(mode === 'signup' || local) && (
        <label className="block">
          <span className="mb-1 block font-label-md text-label-md">{t("Nom d'usuari")}</span>
          <input className={input} value={username} onChange={(e) => setUsername(e.target.value)} minLength={3} maxLength={20} required autoComplete="username" placeholder={t('p. ex. Veí_Carmel')} />
        </label>
      )}
      {!local && (
        <>
          <label className="block">
            <span className="mb-1 block font-label-md text-label-md">{t('Correu electrònic')}</span>
            <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </label>
          <label className="block">
            <span className="mb-1 block font-label-md text-label-md">{t('Contrasenya')}</span>
            <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
          </label>
        </>
      )}

      <button disabled={busy} className="h-12 rounded-lg bg-primary font-label-lg text-label-lg text-on-primary active:bg-[#b83e1e] disabled:opacity-60">
        {busy ? t('Un moment…') : local ? t('Entra') : mode === 'signup' ? t('Crea el compte') : t('Entra')}
      </button>

      {!local && (
        <>
          <div className="flex items-center gap-3 text-body-sm text-on-surface-variant">
            <span className="h-px flex-1 bg-[#D1D5DB]" />{t('o')}<span className="h-px flex-1 bg-[#D1D5DB]" />
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => act(() => api.signInWithGoogle())}
            className="flex h-12 items-center justify-center gap-3 rounded-lg border-[1.5px] border-[#D1D5DB] bg-white font-label-lg text-label-lg text-[#1F2937] active:bg-[#F3F4F6] disabled:opacity-60"
          >
            <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.9 2.4 30.4 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.5 17.7 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/>
              <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/>
              <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/>
            </svg>
            {t('Continua amb Google')}
          </button>
        </>
      )}

      {!local && (
        <button type="button" onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')} className="min-h-12 font-label-md text-label-md text-secondary">
          {mode === 'signup' ? t('Ja tinc compte') : t('Encara no tinc compte')}
        </button>
      )}
      {local && (
        <p className="rounded-lg bg-tertiary-fixed p-3 text-body-sm text-on-tertiary-fixed-variant">
          {t("Mode demostració: només cal un nom d'usuari i les dades es guarden en aquest dispositiu.")}
        </p>
      )}
    </form>
  )
}
