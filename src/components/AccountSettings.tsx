import { useState } from 'react'
import { useApp } from '../state/AppContext'
import { t } from '../lib/i18n'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

function storageKey(): string {
  const ref = new URL(url!).hostname.split('.')[0]
  return `sb-${ref}-auth-token`
}

function readToken(): string | null {
  try {
    return JSON.parse(localStorage.getItem(storageKey()) ?? 'null')?.access_token ?? null
  } catch {
    return null
  }
}

async function call(path: string, method: string, body?: unknown): Promise<any> {
  const token = readToken()
  if (!token) throw new Error(t('Torna a iniciar sessió.'))
  const r = await fetch(`${url}${path}`, {
    method,
    headers: { apikey: key!, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await r.text()
  let json: any = null
  try { json = text ? JSON.parse(text) : null } catch { json = null }
  if (r.status === 401) throw new Error(t('Torna a iniciar sessió.'))
  if (!r.ok) throw new Error(json?.message ?? json?.msg ?? json?.error_description ?? t('No s’ha pogut fer. Torna-ho a provar.'))
  return json
}

const card = 'rounded-lg border-[1.5px] border-gray-300 bg-white p-4'
const input = 'h-12 w-full rounded-lg border-[1.5px] border-gray-300 bg-white px-4'
const primaryBtn = 'h-12 w-full rounded-lg border-[1.5px] border-primary bg-white px-6 font-label-lg text-label-lg text-primary disabled:opacity-50'

export default function AccountSettings() {
  const { api, user, refresh, toast } = useApp()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState('')

  if (!user || api.mode !== 'supabase') return null

  const saveName = async () => {
    setBusy('name')
    try {
      await api.getUser()
      await call('/rest/v1/rpc/change_username', 'POST', { p_username: name })
      setName('')
      await refresh()
      toast(t('Nom d’usuari canviat.'))
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setBusy('')
    }
  }

  const changeEmail = async () => {
    const v = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      toast(t('Escriu un correu vàlid.'))
      return
    }
    setBusy('email')
    try {
      await api.getUser()
      await call('/auth/v1/user', 'PUT', { email: v })
      setEmail('')
      toast(t('T’hem enviat un correu de confirmació. Obre l’enllaç (pot ser als dos correus) per acabar el canvi.'))
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setBusy('')
    }
  }

  const deleteAccount = async () => {
    if (!window.confirm(t('Vols esborrar el teu compte? Es perdran els punts, les teves incidències, fotos i vals. No es pot desfer.'))) return
    const typed = window.prompt(t('Per confirmar, escriu ESBORRAR'))
    if (typed?.trim().toUpperCase() !== t('ESBORRAR')) {
      toast(t('No s’ha esborrat res.'))
      return
    }
    setBusy('delete')
    try {
      await api.getUser()
      try {
        const list = await call('/storage/v1/object/list/incident-photos', 'POST', { prefix: user.id, limit: 1000 })
        const paths = (Array.isArray(list) ? list : []).map((o: { name: string }) => `${user.id}/${o.name}`)
        if (paths.length) await call('/storage/v1/object/incident-photos', 'DELETE', { prefixes: paths })
      } catch { /* les fotos són opcionals */ }
      await call('/rest/v1/rpc/delete_my_account', 'POST', {})
      try { localStorage.removeItem(storageKey()) } catch { /* res */ }
      try { await api.signOut() } catch { /* res */ }
      window.location.href = '/'
    } catch (e) {
      toast((e as Error).message)
      setBusy('')
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="font-headline-md text-headline-md">{t('El meu compte')}</h2>

      <div className={`${card} space-y-3`}>
        <label className="block text-sm">{t("Canviar el nom d'usuari (3–20 caràcters)")}</label>
        <input className={input} value={name} maxLength={20} placeholder={user.username} onChange={(e) => setName(e.target.value)} />
        <button type="button" className={primaryBtn} disabled={!!busy || name.trim().length < 3} onClick={saveName}>
          {t('Desar el nom')}
        </button>
      </div>

      <div className={`${card} space-y-3`}>
        <label className="block text-sm">{t('Canviar el correu del compte')}</label>
        <input className={input} type="email" value={email} placeholder="nou@correu.com" onChange={(e) => setEmail(e.target.value)} />
        <button type="button" className={primaryBtn} disabled={!!busy || !email.trim()} onClick={changeEmail}>
          {t('Canviar el correu')}
        </button>
      </div>

      <button
        type="button"
        onClick={deleteAccount}
        disabled={!!busy}
        className="h-12 w-full rounded-lg border-[1.5px] border-error bg-white px-6 font-label-lg text-label-lg text-error disabled:opacity-50"
      >
        {t('Esborrar el meu compte i les meves dades')}
      </button>
    </div>
  )
}
