import { useState, type FormEvent } from 'react'
import { useApp } from '../state/AppContext'
import { t } from '../lib/i18n'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

const messages = (): Record<string, string> => ({
  ok: t('Ja ets moderador!'),
  wrong: t('Codi incorrecte.'),
  wait: t("Massa intents. Torna-ho a provar d'aquí a una hora."),
  login: t('Torna a iniciar sessió.'),
})

async function claim(code: string): Promise<string> {
  const ref = new URL(url!).hostname.split('.')[0]
  const token = JSON.parse(localStorage.getItem(`sb-${ref}-auth-token`) ?? 'null')?.access_token
  if (!token) return 'login'
  const r = await fetch(`${url}/rest/v1/rpc/claim_moderator`, {
    method: 'POST',
    headers: { apikey: key!, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_code: code }),
  })
  if (r.status === 401) return 'login'
  if (!r.ok) throw new Error()
  return r.json()
}

export default function ModeratorCode() {
  const { user, refresh, toast } = useApp()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)

  if (!url || !key || !user || user.is_moderator) return null

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const result = await claim(code)
      toast(messages()[result] ?? t("No s'ha pogut comprovar el codi."))
      if (result === 'ok') await refresh()
    } catch {
      toast(t("No s'ha pogut comprovar el codi. Revisa la connexió."))
    }
    setBusy(false)
  }

  return (
    <form onSubmit={submit} className="rounded-lg border border-[#D1D5DB] bg-white p-4">
      <label htmlFor="mod-code" className="mb-2 block font-semibold">{t('Tens un codi de moderador?')}</label>
      <div className="flex gap-2">
        <input
          id="mod-code"
          type="password"
          autoComplete="off"
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="h-12 min-w-0 flex-1 rounded-lg border border-[#D1D5DB] px-3"
          placeholder={t('Codi')}
        />
        <button type="submit" disabled={busy} className="h-12 rounded-lg bg-primary px-4 text-on-primary disabled:opacity-50">
          {t('Activar')}
        </button>
      </div>
    </form>
  )
}
