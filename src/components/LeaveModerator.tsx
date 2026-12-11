import { useState } from 'react'
import { useApp } from '../state/AppContext'
import { t } from '../lib/i18n'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

async function leave(): Promise<string> {
  const ref = new URL(url!).hostname.split('.')[0]
  const token = JSON.parse(localStorage.getItem(`sb-${ref}-auth-token`) ?? 'null')?.access_token
  if (!token) return 'login'
  const r = await fetch(`${url}/rest/v1/rpc/leave_moderator`, {
    method: 'POST',
    headers: { apikey: key!, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: '{}',
  })
  if (r.status === 401) return 'login'
  if (!r.ok) throw new Error()
  return r.json()
}

export default function LeaveModerator() {
  const { user, refresh, toast } = useApp()
  const [busy, setBusy] = useState(false)

  if (!url || !key || !user?.is_moderator) return null

  const click = async () => {
    if (!window.confirm(t('Vols deixar de ser moderador? Per tornar-ho a ser necessitaràs el codi.'))) return
    setBusy(true)
    try {
      const result = await leave()
      if (result === 'ok') {
        await refresh()
        toast(t('Ja no ets moderador.'))
      } else {
        toast(t('Torna a iniciar sessió.'))
      }
    } catch {
      toast(t("No s'ha pogut sortir del mode moderador."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={click}
      disabled={busy}
      className="h-12 w-full rounded-lg border-[1.5px] border-primary bg-white px-6 font-label-lg text-label-lg text-primary disabled:opacity-50"
    >
      {t('Sortir del mode moderador')}
    </button>
  )
}
