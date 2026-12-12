import type { Api } from '../data/api'
import { getLang } from './i18n'

/** Clau pública VAPID (no és secreta). La privada viu com a secret de la Edge Function «send-push». */
const VAPID_PUBLIC =
  import.meta.env.VITE_VAPID_PUBLIC_KEY ||
  'BJtkXMIotpB5Yr90OfdxD9lIU_AVvhmL8XAmrM_BpRZHzPRB5emC_esRwUjq4Wyssa4il6yHJMGTkr6Lt1gFG24'

export const pushSupported = () =>
  typeof navigator !== 'undefined' &&
  'serviceWorker' in navigator &&
  typeof window !== 'undefined' &&
  'PushManager' in window &&
  typeof Notification !== 'undefined' &&
  !!import.meta.env.PROD &&
  !import.meta.env.VITE_PREVIEW

function keyBytes(b64: string): Uint8Array {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

/** Subscriu aquest dispositiu als avisos push i ho desa al compte. Requereix el permís ja concedit. */
export async function syncPush(api: Api): Promise<boolean> {
  if (api.mode !== 'supabase' || !pushSupported() || Notification.permission !== 'granted') return false
  try {
    const reg = await navigator.serviceWorker.ready
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC) as BufferSource }))
    const j = sub.toJSON()
    if (!j.endpoint || !j.keys?.p256dh || !j.keys?.auth) return false
    await api.savePushSubscription({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, lang: getLang() })
    return true
  } catch {
    return false
  }
}
