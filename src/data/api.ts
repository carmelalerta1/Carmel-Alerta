import type {
  AgendaEvent, AgendaInput, Incident, IncidentEvent, ModAction, NewIncident, Notice, NoticeImage, Profile, Redemption, Reward, Status,
} from '../types'

export const POINTS = { verified: 50, support: 5, fake: 100 }
export const MAX_DESC = 250

export interface Api {
  mode: 'local' | 'supabase'
  getUser(): Promise<Profile | null>
  signUp(a: { username: string; email?: string; password?: string }): Promise<Profile>
  signIn(a: { email: string; password: string }): Promise<Profile>
  /** Inici de sessió amb Google (OAuth, redirigeix a Google). Només amb Supabase. */
  signInWithGoogle?(): Promise<void>
  signOut(): Promise<void>
  listIncidents(): Promise<Incident[]>
  /** Historial de canvis d'estat públics (buit si encara no hi ha la taula) */
  listEvents(): Promise<IncidentEvent[]>
  /** Desa la subscripció push d'aquest dispositiu al compte actual (mode demo: no fa res) */
  savePushSubscription(s: { endpoint: string; p256dh: string; auth: string; lang: string }): Promise<void>
  /** Envia al servidor les incidències seguides (per als avisos push). Mode demo: no fa res */
  syncFollows(ids: string[]): Promise<void>
  createIncident(n: NewIncident): Promise<void>
  /** Esborra una incidència: l'autor només la seva, els moderadors qualsevol. */
  deleteIncident(id: string): Promise<void>
  /** Desa la referència de l'Ajuntament d'una incidència. Només moderadors. */
  setIncidentRef(id: string, ref: string): Promise<void>
  support(id: string): Promise<void>
  moderate(id: string, action: ModAction, opts?: { status?: Status; reason?: string }): Promise<void>
  listRewards(): Promise<Reward[]>
  redeem(rewardId: string): Promise<Redemption>
  listRedemptions(): Promise<Redemption[]>
  listAgenda(): Promise<AgendaEvent[]>
  /** Crea (sense id) o edita (amb id) una activitat. Només moderadors. */
  saveAgenda(e: AgendaInput): Promise<void>
  deleteAgenda(id: string): Promise<void>
  listNotices(): Promise<Notice[]>
  addNotice(title: string, body: string, image?: NoticeImage): Promise<void>
  updateNotice(id: string, title: string, body: string, image?: NoticeImage): Promise<void>
  deleteNotice(id: string): Promise<void>
  /** Solo modo demo: activa/desactiva el rol de moderador del usuario actual */
  toggleModeratorDemo?(): Promise<void>
}

/** Usa Supabase si hay variables de entorno; si no, modo demo con localStorage. */
export async function loadApi(): Promise<Api> {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  if (url && key && !import.meta.env.VITE_PREVIEW) {
    const m = await import('./supabase')
    return m.createSupabaseApi(url, key)
  }
  const m = await import('./local')
  return m.createLocalApi()
}
