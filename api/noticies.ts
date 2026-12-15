// Funció serverless de Vercel: llegeix el RSS de Notícies de Barcelona i el serveix com a JSON.
// Es fa al servidor perquè el navegador no pot llegir el feed directament (CORS).
// Vercel la guarda a la seva memòria cau 5 minuts: l'app sempre veu notícies recents sense colpejar l'origen.

const SITE = 'https://noticiesdebarcelona.cat'
const FEED_CANDIDATES = [`${SITE}/feed/`, `${SITE}/feed/rss/`, `${SITE}/?feed=rss2`]
const UA = 'CarmelAlerta/1.0 (+https://carmel-alerta-gamma.vercel.app)'
const MAX_ITEMS = 30
const MAX_OG_LOOKUPS = 12

interface FeedItem {
  id: string
  title: string
  url: string
  date: string
  summary: string
  image: string | null
  categories: string[]
  carmel: boolean
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—' }

function decode(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => safeChar(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => safeChar(parseInt(d, 10)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
}

function safeChar(n: number): string {
  try { return String.fromCodePoint(n) } catch { return '' }
}

function unCdata(s: string): string {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
}

/** Contingut cru d'una etiqueta (amb CDATA tret). */
function tag(block: string, name: string): string {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'))
  return m ? unCdata(m[1]).trim() : ''
}

function tags(block: string, name: string): string[] {
  const out: string[] = []
  const re = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'gi')
  let m: RegExpExecArray | null
  while ((m = re.exec(block))) out.push(decode(unCdata(m[1]).trim()))
  return out
}

function stripHtml(html: string): string {
  return decode(
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim()
}

function absUrl(u: string, base = SITE): string | null {
  try {
    const url = new URL(decode(u.trim()), base)
    if (url.protocol === 'http:') url.protocol = 'https:'
    return url.protocol === 'https:' ? url.toString() : null
  } catch {
    return null
  }
}

function isUsableImage(u: string): boolean {
  return !/emoji|gravatar|pixel|spacer|blank\.|logo|\/1x1/i.test(u)
}

/** Primera foto de l'entrada: media:content, media:thumbnail, enclosure o el primer <img> del contingut. */
function imageFromItem(block: string, html: string): string | null {
  const candidates: string[] = []
  for (const m of block.matchAll(/<media:(?:content|thumbnail)\b[^>]*\burl="([^"]+)"/gi)) candidates.push(m[1])
  for (const m of block.matchAll(/<enclosure\b[^>]*>/gi)) {
    if (/type="image\//i.test(m[0])) {
      const u = m[0].match(/\burl="([^"]+)"/i)
      if (u) candidates.push(u[1])
    }
  }
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const img = m[0]
    const src = img.match(/\b(?:data-src|data-lazy-src|src)="([^"]+)"/i)
    if (src && !src[1].startsWith('data:')) candidates.push(src[1])
    // srcset: agafa la mida més gran
    const set = img.match(/\bsrcset="([^"]+)"/i)
    if (set) {
      const last = set[1].split(',').map((p) => p.trim().split(/\s+/)[0]).filter(Boolean).pop()
      if (last) candidates.push(last)
    }
  }
  for (const c of candidates) {
    const u = absUrl(c)
    if (u && isUsableImage(u)) return u
  }
  return null
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Notícies del Carmel: ho diu el títol, el resum, les etiquetes o el text. */
const CARMEL_RE = /\bcarmelo?\b|turo de la rovira|bunquers? del carmel/

function mentionsCarmel(text: string): boolean {
  return CARMEL_RE.test(norm(text))
}

function parseFeed(xml: string): FeedItem[] {
  const items: FeedItem[] = []
  for (const m of xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)) {
    const block = m[0]
    const title = stripHtml(tag(block, 'title'))
    const url = absUrl(tag(block, 'link') || tag(block, 'guid'))
    if (!title || !url) continue
    const description = tag(block, 'description')
    const content = tag(block, 'content:encoded')
    const html = content || description
    const categories = tags(block, 'category')
    const dateRaw = tag(block, 'pubDate') || tag(block, 'dc:date')
    const d = new Date(dateRaw)
    const summary = stripHtml(description || content)
      .replace(/\s*(?:L'entrada|La entrada|The post)\b.*$/i, '') // peu típic de WordPress
      .replace(/\s*\[…\]\s*$|\s*\[&hellip;\]\s*$/i, '…')
    items.push({
      id: tag(block, 'guid') || url,
      title,
      url,
      date: isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString(),
      summary: summary.length > 320 ? summary.slice(0, 317).replace(/\s+\S*$/, '') + '…' : summary,
      image: imageFromItem(block, html),
      categories,
      carmel: mentionsCarmel(`${title} ${summary} ${categories.join(' ')} ${stripHtml(content).slice(0, 8000)}`),
    })
  }
  return items
}

async function get(url: string, ms: number): Promise<Response> {
  const res = await fetch(url, {
    headers: { 'user-agent': UA, accept: 'application/rss+xml, application/xml, text/xml, text/html;q=0.8, */*;q=0.5' },
    signal: AbortSignal.timeout(ms),
    redirect: 'follow',
  })
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`)
  return res
}

/** Prova les adreces possibles del feed alhora i es queda amb la primera que respon amb entrades. */
function loadFeed(): Promise<{ items: FeedItem[]; feedUrl: string }> {
  return new Promise((resolve, reject) => {
    const errors: string[] = []
    let pending = FEED_CANDIDATES.length
    for (const feedUrl of FEED_CANDIDATES) {
      get(feedUrl, 5000)
        .then((res) => res.text())
        .then((xml) => {
          const items = parseFeed(xml)
          if (!items.length) throw new Error(`Sense entrades: ${feedUrl}`)
          resolve({ items, feedUrl })
        })
        .catch((e) => {
          errors.push(String(e?.message ?? e))
          if (--pending === 0) reject(new Error(errors.join(' | ')))
        })
    }
  })
}

/** Si el feed no porta foto, la treu de la capçalera de la pàgina (og:image). */
async function ogImage(url: string): Promise<string | null> {
  try {
    const html = (await (await get(url, 2500)).text()).slice(0, 60000)
    const m =
      html.match(/<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]*content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]*property=["']og:image["']/i)
    const u = m ? absUrl(m[1], url) : null
    return u && isUsableImage(u) ? u : null
  } catch {
    return null
  }
}

async function fillMissingImages(items: FeedItem[]): Promise<void> {
  const missing = items.filter((i) => !i.image).slice(0, MAX_OG_LOOKUPS)
  await Promise.all(missing.map(async (i) => { i.image = await ogImage(i.url) }))
}

/**
 * El feed principal només porta les 10 últimes entrades, i amb tan poques rarament n'hi ha cap del Carmel.
 * Hi afegim la 2a pàgina i els feeds de la categoria del districte (Horta-Guinardó) i de les etiquetes «carmel»,
 * amb adreces de tipus ruta (les que porten ?cerca= no responen des de Vercel: s'esgoten per temps).
 * Del districte i les etiquetes només es queden les que mencionen el Carmel, dels últims 45 dies.
 * Si alguna petició falla, s'ignora: el feed principal ja és suficient.
 */
async function loadExtras(): Promise<{ items: FeedItem[]; notes: Record<string, string> }> {
  const since = Date.now() - 45 * 24 * 3600 * 1000
  const notes: Record<string, string> = {}
  const fetchItems = async (key: string, url: string, onlyCarmel: boolean): Promise<FeedItem[]> => {
    const t0 = Date.now()
    try {
      const all = parseFeed(await (await get(url, 5000)).text())
      const items = onlyCarmel ? all.filter((i) => i.carmel && new Date(i.date).getTime() >= since) : all
      notes[key] = `${all.length} entrades (${items.length} útils), ${Date.now() - t0} ms`
      return items
    } catch (e) {
      notes[key] = `${String((e as Error)?.message ?? e)} (${Date.now() - t0} ms)`
      return []
    }
  }
  const lists = await Promise.all([
    fetchItems('page2', `${SITE}/page/2/feed/`, false),
    fetchItems('horta', `${SITE}/cat/horta-guinardo/feed/`, true),
    fetchItems('tagCarmel', `${SITE}/tag/carmel/feed/`, true),
    fetchItems('tagElCarmel', `${SITE}/tag/el-carmel/feed/`, true),
  ])
  return { items: lists.flat(), notes }
}

export async function GET(): Promise<Response> {
  try {
    const [{ items: main, feedUrl }, { items: extras, notes }] = await Promise.all([loadFeed(), loadExtras()])
    const seen = new Set<string>()
    const items = [...main, ...extras].filter((i) => (seen.has(i.url) ? false : (seen.add(i.url), true)))
    const list = items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, MAX_ITEMS)
    await fillMissingImages(list)
    return new Response(
      JSON.stringify({ updatedAt: new Date().toISOString(), source: SITE, feedUrl, extras: notes, items: list }),
      {
        headers: {
          'content-type': 'application/json; charset=utf-8',
          // 5 min fresc; després serveix la còpia antiga mentre es renova en segon pla.
          'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=900',
        },
      },
    )
  } catch (e) {
    const detail = String((e as Error)?.message ?? e)
    return new Response(JSON.stringify({ error: 'feed_unavailable', detail }), {
      status: 502,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    })
  }
}
