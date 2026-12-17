import type { Incident, Profile, Redemption } from '../types'
import { PUBLIC_STATUSES } from '../lib/categories'
import { blobToDataUrl } from '../lib/image'
import { uid } from '../lib/util'
import { POINTS, MAX_DESC, type Api } from './api'
import { buildSeed, FESTA_NOTICE, REWARDS, type DB, type Stored } from './seed'
import { locale, t } from '../lib/i18n'

const KEY = 'carmel-alerta:v1'

let storageOk = true

/** v2: fuera datos de demostración sin verificar y entra el programa de la Festa Major. */
function migrate(d: DB): DB {
  if ((d.v ?? 1) >= 2) return d
  const demoUsers = new Set(d.incidents.filter((i) => i.demo).map((i) => i.author_id))
  d.incidents = d.incidents.filter((i) => !i.demo)
  d.users = d.users.filter((u) => !demoUsers.has(u.id) || u.id === d.me)
  d.notices = d.notices.filter((n) => n.id !== 'n1')
  if (!d.notices.some((n) => n.id === FESTA_NOTICE.id)) d.notices.push(FESTA_NOTICE)
  d.v = 2
  return d
}

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return migrate(JSON.parse(raw) as DB)
  } catch { storageOk = false }
  return buildSeed()
}

export function createLocalApi(): Api {
  let db = load()

  const persist = () => {
    if (!storageOk) return
    try {
      localStorage.setItem(KEY, JSON.stringify(db))
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'QuotaExceededError')) { storageOk = false; return }
      throw new Error(t("L'emmagatzematge del navegador és ple. Esborra dades de CarmelAlerta i torna-ho a provar."))
    }
  }
  const me = (): Profile | null => db.users.find((u) => u.id === db.me) ?? null
  const needMe = (): Profile => {
    const u = me()
    if (!u) throw new Error(t('Cal iniciar sessió'))
    return u
  }
  const addPoints = (u: Profile, n: number) => {
    u.points = Math.max(0, u.points + n)
    u.lifetime_points = Math.max(0, u.lifetime_points + n)
  }
  const toIncident = (i: Stored): Incident => ({
    ...i, supported_by_me: db.me ? db.votes.includes(`${i.id}:${db.me}`) : false,
  })

  return {
    mode: 'local',

    async getUser() { return me() },

    async signUp({ username }) {
      const name = username.trim()
      if (name.length < 3 || name.length > 20) throw new Error(t("El nom d'usuari ha de tenir entre 3 i 20 caràcters"))
      let u = db.users.find((x) => x.username.toLowerCase() === name.toLowerCase())
      if (!u) {
        u = { id: uid(), username: name, points: 0, lifetime_points: 0, is_moderator: false, strikes: 0, suspended_until: null, created_at: new Date().toISOString() }
        db.users.push(u)
      }
      db.me = u.id
      persist()
      return u
    },

    async signIn() { throw new Error(t('No disponible en mode demostració')) },

    async signInWithGoogle() { throw new Error(t('No disponible en mode demostració')) },

    async signOut() { db.me = null; persist() },

    async listIncidents() {
      const u = me()
      return db.incidents
        .filter((i) => PUBLIC_STATUSES.includes(i.status) || (u && (i.author_id === u.id || u.is_moderator)))
        .map(toIncident)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
    },

    async savePushSubscription() { /* el mode demo no té servidor */ },
    async syncFollows() { /* el mode demo no té servidor */ },

    async listEvents() {
      return [...(db.events ?? [])]
    },

    async createIncident(n) {
      const u = needMe()
      if (u.suspended_until && new Date(u.suspended_until) > new Date()) {
        throw new Error(t('El teu compte està suspès fins al {d}.', { d: new Date(u.suspended_until).toLocaleDateString(locale()) }))
      }
      if (n.description.length > MAX_DESC) throw new Error(t('La descripció és massa llarga'))
      const photo_url = n.photo ? await blobToDataUrl(n.photo) : null
      const now = new Date().toISOString()
      db.incidents.push({
        id: n.id ?? uid(), category: n.category, description: n.description.trim(), address: n.address.trim(),
        lat: n.lat, lng: n.lng, photo_url, status: 'pending', author_id: u.id, author_name: u.username,
        supports: 0, reject_reason: null, created_at: now, updated_at: now,
      })
      persist()
    },

    async deleteIncident(id) {
      const u = needMe()
      const inc = db.incidents.find((i) => i.id === id)
      if (!inc) throw new Error(t('Incidència no trobada'))
      if (inc.author_id !== u.id && !u.is_moderator) throw new Error(t('Només pots esborrar les teves incidències'))
      db.incidents = db.incidents.filter((i) => i.id !== id)
      db.votes = db.votes.filter((v) => !v.startsWith(`${id}:`))
      if (db.events) db.events = db.events.filter((e) => e.incident_id !== id)
      persist()
    },

    async setIncidentRef(id, ref) {
      const u = needMe()
      if (!u.is_moderator) throw new Error(t('Només moderadors'))
      const inc = db.incidents.find((i) => i.id === id)
      if (!inc) throw new Error(t('Incidència no trobada'))
      inc.official_ref = ref.trim().slice(0, 40) || null
      persist()
    },

    async support(id) {
      const u = needMe()
      const inc = db.incidents.find((i) => i.id === id)
      if (!inc) throw new Error(t('Incidència no trobada'))
      if (inc.author_id === u.id) throw new Error(t('No pots donar suport a la teva pròpia incidència'))
      if (!['verified', 'communicated', 'in_progress'].includes(inc.status)) throw new Error(t('Aquesta incidència ja no admet suport'))
      const k = `${id}:${u.id}`
      if (db.votes.includes(k)) throw new Error(t('Ja has donat suport a aquesta incidència'))
      db.votes.push(k)
      inc.supports += 1
      addPoints(u, POINTS.support)
      persist()
    },

    async moderate(id, action, opts) {
      const mod = needMe()
      if (!mod.is_moderator) throw new Error(t('Només moderadors'))
      const inc = db.incidents.find((i) => i.id === id)
      if (!inc) throw new Error(t('Incidència no trobada'))
      const author = db.users.find((u) => u.id === inc.author_id)
      const now = new Date().toISOString()
      if (action === 'set_status') {
        const s = opts?.status
        if (!s || !PUBLIC_STATUSES.includes(s) || !PUBLIC_STATUSES.includes(inc.status)) throw new Error(t('Estat no vàlid'))
        inc.status = s
      } else {
        if (inc.status !== 'pending') throw new Error(t('Aquesta incidència ja no està pendent'))
        if (action === 'verify') {
          inc.status = 'verified'
          if (author && author.id !== mod.id) addPoints(author, POINTS.verified)
        } else {
          inc.status = 'rejected'
          inc.reject_reason = opts?.reason?.trim() || null
          if (action === 'reject_fake' && author) {
            addPoints(author, -POINTS.fake)
            author.strikes += 1
            if (author.strikes >= 3) {
              author.strikes = 0
              author.suspended_until = new Date(Date.now() + 30 * 86400e3).toISOString()
            }
          }
        }
      }
      inc.updated_at = now
      if (PUBLIC_STATUSES.includes(inc.status)) (db.events ??= []).push({ incident_id: inc.id, status: inc.status, created_at: now })
      persist()
    },

    async listRewards() { return REWARDS },

    async redeem(rewardId) {
      const u = needMe()
      const r = REWARDS.find((x) => x.id === rewardId)
      if (!r) throw new Error(t('Premi no disponible'))
      if (u.points < r.cost) throw new Error(t('No tens prou punts'))
      u.points -= r.cost
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
      const code = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
      const red: Redemption & { user_id: string } = {
        id: uid(), reward_id: r.id, shop: r.shop, title: r.title, cost: r.cost, code,
        created_at: new Date().toISOString(), user_id: u.id,
      }
      db.redemptions.push(red)
      persist()
      return red
    },

    async listRedemptions() {
      const u = me()
      return u ? db.redemptions.filter((r) => r.user_id === u.id).sort((a, b) => b.created_at.localeCompare(a.created_at)) : []
    },

    async listAgenda() { return [...(db.agenda ?? [])].sort((a, b) => a.starts_at.localeCompare(b.starts_at)) },

    async saveAgenda(e) {
      if (!needMe().is_moderator) throw new Error(t('Només moderadors'))
      const list = (db.agenda ??= [])
      const clean = { ...e, title: e.title.trim(), description: e.description?.trim() || null, place: e.place?.trim() || null, address: e.address?.trim() || null, url: e.url?.trim() || null }
      const i = e.id ? list.findIndex((x) => x.id === e.id) : -1
      if (i >= 0) list[i] = { ...list[i], ...clean, id: list[i].id }
      else list.push({ ...clean, id: uid(), created_at: new Date().toISOString() })
      persist()
    },

    async deleteAgenda(id) {
      if (!needMe().is_moderator) throw new Error(t('Només moderadors'))
      db.agenda = (db.agenda ?? []).filter((x) => x.id !== id)
      persist()
    },

    async listNotices() { return [...db.notices].sort((a, b) => b.created_at.localeCompare(a.created_at)) },

    async addNotice(title, body, image) {
      const u = needMe()
      if (!u.is_moderator) throw new Error(t('Només moderadors'))
      const image_url = image instanceof Blob ? await blobToDataUrl(image) : null
      db.notices.push({ id: uid(), title: title.trim(), body: body.trim(), image_url, created_at: new Date().toISOString() })
      persist()
    },

    async updateNotice(id, title, body, image) {
      if (!needMe().is_moderator) throw new Error(t('Només moderadors'))
      const n = db.notices.find((x) => x.id === id)
      if (!n) throw new Error(t('Avís no trobat'))
      n.title = title.trim(); n.body = body.trim()
      if (image instanceof Blob) n.image_url = await blobToDataUrl(image)
      else if (image === 'remove') n.image_url = null
      persist()
    },

    async deleteNotice(id) {
      if (!needMe().is_moderator) throw new Error(t('Només moderadors'))
      db.notices = db.notices.filter((x) => x.id !== id)
      persist()
    },

    async toggleModeratorDemo() {
      const u = needMe()
      u.is_moderator = !u.is_moderator
      persist()
    },
  }
}
