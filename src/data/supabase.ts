import { createClient } from '@supabase/supabase-js'
import type { AgendaEvent, Incident, IncidentEvent, Notice, Profile, Redemption, Reward } from '../types'
import { uid } from '../lib/util'
import type { Api } from './api'
import { t } from '../lib/i18n'

export function createSupabaseApi(url: string, key: string): Api {
  const sb = createClient(url, key)

  const fail = (e: { message?: string } | null): never => {
    throw new Error(e?.message ?? t('Error de connexió'))
  }

  async function profile(): Promise<Profile | null> {
    const { data: { session } } = await sb.auth.getSession()
    if (!session) return null
    const { data, error } = await sb.from('profiles').select('*').eq('id', session.user.id).single()
    if (error) return null
    return data as Profile
  }

  async function uploadNoticeImage(blob: Blob): Promise<string> {
    const { data: { session } } = await sb.auth.getSession()
    if (!session) throw new Error(t('Cal iniciar sessió'))
    const path = `${session.user.id}/avis-${uid()}.jpg`
    const up = await sb.storage.from('incident-photos').upload(path, blob, { contentType: 'image/jpeg' })
    if (up.error) fail(up.error)
    return sb.storage.from('incident-photos').getPublicUrl(path).data.publicUrl
  }

  return {
    mode: 'supabase',

    getUser: profile,

    async signUp({ username, email, password }) {
      if (!email || !password) throw new Error(t('Cal un correu i una contrasenya'))
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { username: username.trim() } } })
      if (error) fail(error)
      if (!data.session) throw new Error(t('Compte creat. Revisa el correu per confirmar-lo i després entra.'))
      return (await profile())!
    },

    async signIn({ email, password }) {
      const { error } = await sb.auth.signInWithPassword({ email, password })
      if (error) fail(error)
      return (await profile())!
    },

    async signInWithGoogle() {
      const { error } = await sb.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin, queryParams: { prompt: 'select_account' } },
      })
      if (error) fail(error)
    },

    async signOut() {
      // Perquè el dispositiu no segueixi rebent els avisos d'aquest compte.
      try {
        const reg = await navigator.serviceWorker?.getRegistration()
        const sub = await reg?.pushManager?.getSubscription()
        if (sub) await sb.rpc('delete_push_subscription', { p_endpoint: sub.endpoint })
      } catch { /* res */ }
      await sb.auth.signOut()
    },

    async listIncidents() {
      const { data, error } = await sb
        .from('incidents')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) fail(error)
      const { data: { session } } = await sb.auth.getSession()
      let mine = new Set<string>()
      if (session) {
        const { data: v } = await sb.from('votes').select('incident_id').eq('user_id', session.user.id)
        mine = new Set((v ?? []).map((x: { incident_id: string }) => x.incident_id))
      }
      return (data ?? []).map((r: any): Incident => ({
        id: r.id, category: r.category, description: r.description, address: r.address,
        lat: r.lat, lng: r.lng, photo_url: r.photo_url, status: r.status, author_id: r.author_id,
        author_name: r.author_name || 'Veí', supports: r.supports, supported_by_me: mine.has(r.id),
        reject_reason: r.reject_reason, official_ref: r.official_ref ?? null, created_at: r.created_at, updated_at: r.updated_at,
      }))
    },

    async savePushSubscription(s) {
      const { error } = await sb.rpc('save_push_subscription', { p_endpoint: s.endpoint, p_p256dh: s.p256dh, p_auth: s.auth, p_lang: s.lang })
      if (error) fail(error)
    },

    async syncFollows(ids) {
      const { error } = await sb.rpc('sync_follows', { p_ids: ids })
      if (error) fail(error)
    },

    async listEvents() {
      const { data, error } = await sb.from('incident_events').select('incident_id,status,created_at').order('created_at', { ascending: true }).limit(5000)
      return error ? [] : ((data ?? []) as IncidentEvent[])
    },

    async createIncident(n) {
      const { data: { session } } = await sb.auth.getSession()
      if (!session) throw new Error(t('Cal iniciar sessió'))
      const id = n.id ?? uid()
      let photo_url: string | null = null
      if (n.photo) {
        const path = `${session.user.id}/${id}.jpg`
        const up = await sb.storage.from('incident-photos').upload(path, n.photo, { contentType: 'image/jpeg' })
        // «ja existeix»: la foto d'un intent anterior ja hi és
        if (up.error && !/already exists|duplicate/i.test(up.error.message ?? '')) {
          if (/Failed to fetch|NetworkError|Load failed/i.test(up.error.message ?? '')) throw new TypeError(up.error.message)
          fail(up.error)
        }
        photo_url = sb.storage.from('incident-photos').getPublicUrl(path).data.publicUrl
      }
      const { error } = await sb.from('incidents').insert({
        id, author_id: session.user.id, category: n.category, description: n.description.trim(),
        address: n.address.trim(), lat: n.lat, lng: n.lng, photo_url,
      })
      // 23505: ja s'havia enviat (resposta perduda en un reintent) → és un èxit
      if (error && (error as { code?: string }).code !== '23505') {
        if (/Failed to fetch|NetworkError|Load failed/i.test(error.message ?? '')) throw new TypeError(error.message)
        fail(error)
      }
    },

    async deleteIncident(id) {
      const { data, error } = await sb.rpc('delete_incident', { p_id: id })
      if (error) fail(error)
      // La foto es retira després; si falla, la incidència ja no hi és i no cal avisar.
      const path = typeof data === 'string' ? data.split('/incident-photos/')[1] : undefined
      if (path) { try { await sb.storage.from('incident-photos').remove([decodeURIComponent(path)]) } catch { /* res */ } }
    },

    async setIncidentRef(id, ref) {
      const { error } = await sb.rpc('set_incident_ref', { p_id: id, p_ref: ref })
      if (error) fail(error)
    },

    async support(id) {
      const { error } = await sb.rpc('support_incident', { p_id: id })
      if (error) fail(error)
    },

    async moderate(id, action, opts) {
      const { error } = await sb.rpc('moderate_incident', {
        p_id: id, p_action: action, p_status: opts?.status ?? null, p_reason: opts?.reason ?? null,
      })
      if (error) fail(error)
    },

    async listRewards() {
      const { data, error } = await sb.from('rewards').select('*').eq('active', true).order('cost')
      if (error) fail(error)
      return (data ?? []) as Reward[]
    },

    async redeem(rewardId) {
      const { data, error } = await sb.rpc('redeem_reward', { p_id: rewardId })
      if (error) fail(error)
      return data as Redemption
    },

    async listRedemptions() {
      const { data, error } = await sb
        .from('redemptions')
        .select('id, reward_id, code, cost, created_at, reward:rewards(shop, title)')
        .order('created_at', { ascending: false })
      if (error) fail(error)
      return (data ?? []).map((r: any): Redemption => ({
        id: r.id, reward_id: r.reward_id, code: r.code, cost: r.cost, created_at: r.created_at,
        shop: r.reward?.shop ?? '', title: r.reward?.title ?? '',
      }))
    },

    async listAgenda() {
      const { data, error } = await sb.from('agenda_events').select('*').order('starts_at', { ascending: true }).limit(500)
      if (error) fail(error)
      return (data ?? []) as AgendaEvent[]
    },

    async saveAgenda(e) {
      const row = {
        title: e.title.trim(), description: e.description?.trim() || null, starts_at: e.starts_at, ends_at: e.ends_at || null,
        place: e.place?.trim() || null, address: e.address?.trim() || null, category: e.category, url: e.url?.trim() || null,
      }
      if (e.id) {
        const { data, error } = await sb.from('agenda_events').update(row).eq('id', e.id).select('id')
        if (error) fail(error)
        if (!data?.length) throw new Error(t("No s'ha pogut editar l'activitat (cal ser moderador)"))
      } else {
        const { error } = await sb.from('agenda_events').insert(row)
        if (error) fail(error)
      }
    },

    async deleteAgenda(id) {
      const { data, error } = await sb.from('agenda_events').delete().eq('id', id).select('id')
      if (error) fail(error)
      if (!data?.length) throw new Error(t("No s'ha pogut esborrar l'activitat (cal ser moderador)"))
    },

    async listNotices() {
      const { data, error } = await sb.from('notices').select('*').order('created_at', { ascending: false })
      if (error) fail(error)
      return (data ?? []) as Notice[]
    },

    async addNotice(title, body, image) {
      const image_url = image instanceof Blob ? await uploadNoticeImage(image) : null
      const { error } = await sb.from('notices').insert({ title: title.trim(), body: body.trim(), image_url })
      if (error) fail(error)
    },

    async updateNotice(id, title, body, image) {
      const patch: Record<string, unknown> = { title: title.trim(), body: body.trim() }
      if (image instanceof Blob) patch.image_url = await uploadNoticeImage(image)
      else if (image === 'remove') patch.image_url = null
      const { data, error } = await sb.from('notices').update(patch).eq('id', id).select('id')
      if (error) fail(error)
      if (!data?.length) throw new Error(t('No s\'ha pogut editar l\'avís (cal ser moderador)'))
    },

    async deleteNotice(id) {
      const { data, error } = await sb.from('notices').delete().eq('id', id).select('id')
      if (error) fail(error)
      if (!data?.length) throw new Error(t('No s\'ha pogut esborrar l\'avís (cal ser moderador)'))
    },
  }
}
