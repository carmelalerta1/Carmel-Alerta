// Edge Function «send-push»: la crida el trigger de incident_events amb { event_id }.
// No es fia del cos de la petició: llegeix l'esdeveniment a la base de dades i el «reclama»
// (notified_at) de manera atòmica, així una crida falsa o repetida no envia res.
// Secrets necessaris: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto: o https:).
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

type Lang = 'ca' | 'es' | 'en'
const TITLES: Record<string, Record<Lang, string>> = {
  verified: { ca: 'Incidència verificada', es: 'Incidencia verificada', en: 'Incident verified' },
  communicated: { ca: "Comunicada a l'Ajuntament", es: 'Comunicada al Ayuntamiento', en: 'Reported to City Hall' },
  in_progress: { ca: 'En procés de resolució', es: 'En proceso de resolución', en: 'Being resolved' },
  solved: { ca: 'Solucionada!', es: '¡Solucionada!', en: 'Solved!' },
}

const OK = () => new Response('ok')

Deno.serve(async (req) => {
  let eventId: unknown
  try { eventId = (await req.json())?.event_id } catch { return OK() }
  if (typeof eventId !== 'string' || !/^[0-9a-f-]{36}$/i.test(eventId)) return OK()

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: ev } = await sb
    .from('incident_events')
    .update({ notified_at: new Date().toISOString() })
    .eq('id', eventId)
    .is('notified_at', null)
    .select('incident_id,status')
    .maybeSingle()
  if (!ev || !TITLES[ev.status]) return OK()

  const { data: inc } = await sb.from('incidents').select('id,author_id,description,address').eq('id', ev.incident_id).maybeSingle()
  if (!inc) return OK()
  const { data: votes } = await sb.from('votes').select('user_id').eq('incident_id', inc.id)
  const users = [...new Set([inc.author_id, ...(votes ?? []).map((v: { user_id: string }) => v.user_id)])]

  const { data: subs } = await sb.from('push_subscriptions').select('endpoint,p256dh,auth_key,lang').in('user_id', users)
  if (!subs?.length) return OK()

  webpush.setVapidDetails(
    Deno.env.get('VAPID_SUBJECT') ?? 'https://carmel-alerta-gamma.vercel.app',
    Deno.env.get('VAPID_PUBLIC_KEY')!,
    Deno.env.get('VAPID_PRIVATE_KEY')!,
  )
  const text = (inc.description?.trim() || inc.address || '').slice(0, 90)
  const gone: string[] = []
  await Promise.all(subs.map(async (s: { endpoint: string; p256dh: string; auth_key: string; lang: string }) => {
    const lang = (['ca', 'es', 'en'].includes(s.lang) ? s.lang : 'ca') as Lang
    const payload = JSON.stringify({
      title: TITLES[ev.status][lang],
      body: text,
      url: `/mapa?inc=${inc.id}`,
      tag: `inc-${inc.id}-${ev.status}`,
    })
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth_key } }, payload, { TTL: 86400 })
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode
      if (code === 404 || code === 410) gone.push(s.endpoint)
    }
  }))
  if (gone.length) await sb.from('push_subscriptions').delete().in('endpoint', gone)
  return OK()
})
