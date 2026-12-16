// Edge Function «send-push»: la crida el trigger de incident_events amb { event_id }.
// No es fia del cos de la petició: llegeix l'esdeveniment a la base de dades i el «reclama»
// (notified_at) de manera atòmica, així una crida falsa o repetida no envia res.
// Les claus VAPID es generen la primera vegada i es desen a push_config (només accessible amb el rol de servei).
// GET → { publicKey } perquè el client pugui subscriure's.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

type Lang = 'ca' | 'es' | 'en'
const TITLES: Record<string, Record<Lang, string>> = {
  verified: { ca: 'Incidència verificada', es: 'Incidencia verificada', en: 'Incident verified' },
  communicated: { ca: "Comunicada a l'Ajuntament", es: 'Comunicada al Ayuntamiento', en: 'Reported to City Hall' },
  in_progress: { ca: 'En procés de resolució', es: 'En proceso de resolución', en: 'Being resolved' },
  solved: { ca: 'Solucionada!', es: '¡Solucionada!', en: 'Solved!' },
}

// Agraïment extra per a l'autor quan la incidència es verifica.
const THANKS: Record<Lang, { title: (name?: string) => string; body: string }> = {
  ca: { title: (n) => (n ? `Gràcies, ${n}! Hem verificat la teva incidència` : 'Gràcies! Hem verificat la teva incidència'), body: "Ja és pública al mapa. Gràcies per ajudar a millorar el Carmel: en farem el seguiment fins que es solucioni." },
  es: { title: (n) => (n ? `¡Gracias, ${n}! Hemos verificado tu incidencia` : '¡Gracias! Hemos verificado tu incidencia'), body: 'Ya es pública en el mapa. Gracias por ayudar a mejorar el Carmel: le haremos seguimiento hasta que se solucione.' },
  en: { title: (n) => (n ? `Thank you, ${n}! We've verified your report` : "Thank you! We've verified your report"), body: "It's now public on the map. Thanks for helping improve El Carmel: we'll follow it until it's fixed." },
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}
const OK = () => new Response('ok', { headers: CORS })
const SUBJECT = 'https://carmel-alerta-gamma.vercel.app'

// deno-lint-ignore no-explicit-any
async function vapidKeys(sb: any): Promise<{ public_key: string; private_key: string }> {
  const read = async () => {
    const { data, error } = await sb.from('push_config').select('public_key,private_key').eq('id', 1).maybeSingle()
    if (error) throw new Error('read: ' + error.message)
    return data
  }
  let keys = await read()
  if (!keys) {
    const k = webpush.generateVAPIDKeys()
    const { error } = await sb.from('push_config').upsert({ id: 1, public_key: k.publicKey, private_key: k.privateKey }, { onConflict: 'id', ignoreDuplicates: true })
    if (error) throw new Error('write: ' + error.message)
    keys = await read()
  }
  return keys
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  if (req.method === 'GET') {
    try {
      const k = await vapidKeys(sb)
      return new Response(JSON.stringify({ publicKey: k?.public_key ?? null }), { headers: { ...CORS, 'Content-Type': 'application/json' } })
    } catch (e) {
      return new Response(JSON.stringify({ publicKey: null, error: String((e as Error)?.message ?? e) }), { status: 500, headers: { ...CORS, 'Content-Type': 'application/json' } })
    }
  }

  let eventId: unknown
  try { eventId = (await req.json())?.event_id } catch { return OK() }
  if (typeof eventId !== 'string' || !/^[0-9a-f-]{36}$/i.test(eventId)) return OK()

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
  const { data: follows } = await sb.from('incident_follows').select('user_id').eq('incident_id', inc.id)
  const users = [...new Set([
    inc.author_id,
    ...(votes ?? []).map((v: { user_id: string }) => v.user_id),
    ...(follows ?? []).map((f: { user_id: string }) => f.user_id),
  ])]

  const { data: subs } = await sb.from('push_subscriptions').select('user_id,endpoint,p256dh,auth_key,lang').in('user_id', users)
  if (!subs?.length) return OK()

  const keys = await vapidKeys(sb)
  if (!keys) return OK()
  webpush.setVapidDetails(SUBJECT, keys.public_key, keys.private_key)
  const text = (inc.description?.trim() || inc.address || '').slice(0, 90)
  const { data: author } = ev.status === 'verified'
    ? await sb.from('profiles').select('username').eq('id', inc.author_id).maybeSingle()
    : { data: null }
  const gone: string[] = []
  await Promise.all(subs.map(async (s: { user_id: string; endpoint: string; p256dh: string; auth_key: string; lang: string }) => {
    const lang = (['ca', 'es', 'en'].includes(s.lang) ? s.lang : 'ca') as Lang
    const thanks = ev.status === 'verified' && s.user_id === inc.author_id
    const payload = JSON.stringify({
      title: thanks ? THANKS[lang].title(author?.username) : TITLES[ev.status][lang],
      body: thanks ? `${text}. ${THANKS[lang].body}` : text,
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
