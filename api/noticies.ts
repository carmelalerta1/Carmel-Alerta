// Funció serverless de Vercel: llegeix el RSS de Notícies de Barcelona i el serveix com a JSON.
// Es fa al servidor perquè el navegador no pot llegir el feed directament (CORS).
// Vercel la guarda a la seva memòria cau 5 minuts: l'app sempre veu notícies recents sense colpejar l'origen.

const SITE = 'https://noticiesdebarcelona.cat'
// Diverses fonts: si una cau o bloqueja Vercel, les altres mantenen les notícies vives.
interface FeedSource { name: string; urls: string[]; onlyBarcelona: boolean }
const FEEDS: FeedSource[] = [
  { name: 'Ajuntament de Barcelona', urls: ['https://premsa.bcn.cat/rss'], onlyBarcelona: false },
  { name: 'Ara', urls: ['https://www.ara.cat/rss/latest/', 'https://en.ara.cat/rss/latest/'], onlyBarcelona: true },
  { name: 'Notícies de Barcelona', urls: [`${SITE}/feed/`, `${SITE}/feed/rss/`, `${SITE}/?feed=rss2`], onlyBarcelona: false },
]
// UA de navegador: molts servidors deixen penjades les peticions de bots desconeguts.
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
export const config = { maxDuration: 25 }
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
  source: string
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

function parseFeed(xml: string, source: string): FeedItem[] {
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
      source,
    })
  }
  return items
}

async function get(url: string, ms: number): Promise<Response> {
  const res = await fetch(url, {
    headers: { 'user-agent': UA, 'accept-language': 'ca,es;q=0.8,en;q=0.5', accept: 'application/rss+xml, application/xml, text/xml, text/html;q=0.8, */*;q=0.5' },
    signal: AbortSignal.timeout(ms),
    redirect: 'follow',
  })
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`)
  return res
}

/** Prova les adreces d'una font alhora i es queda amb la primera que respon amb entrades. */
function loadSource(feed: FeedSource): Promise<{ items: FeedItem[]; feedUrl: string }> {
  return new Promise((resolve, reject) => {
    const errors: string[] = []
    let pending = feed.urls.length
    for (const feedUrl of feed.urls) {
      get(feedUrl, 8000)
        .then((res) => res.text())
        .then((xml) => {
          let items = parseFeed(xml, feed.name)
          if (feed.onlyBarcelona) items = items.filter((i) => i.carmel || /barcelona/.test(norm(`${i.title} ${i.summary} ${i.categories.join(' ')}`)))
          if (!items.length) throw new Error(`Sense entrades: ${feedUrl}`)
          resolve({ items, feedUrl })
        })
        .catch((e) => {
          errors.push(String(e?.message ?? e))
          if (--pending === 0) reject(new Error(`${feed.name}: ${errors.join(' | ')}`))
        })
    }
  })
}

/** Carrega totes les fonts, ajunta les notícies i treu duplicats. Només falla si cap font respon. */
async function loadFeed(): Promise<{ items: FeedItem[]; feedUrls: string[] }> {
  const results = await Promise.allSettled(FEEDS.map(loadSource))
  const items: FeedItem[] = []
  const feedUrls: string[] = []
  const errors: string[] = []
  for (const r of results) {
    if (r.status === 'fulfilled') { items.push(...r.value.items); feedUrls.push(r.value.feedUrl) }
    else errors.push(String(r.reason?.message ?? r.reason))
  }
  if (!items.length) throw new Error(errors.join(' || '))
  const seen = new Set<string>()
  return { items: items.filter((i) => (seen.has(i.url) ? false : (seen.add(i.url), true))), feedUrls }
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

export async function GET(): Promise<Response> {
  try {
    const { items, feedUrls } = await loadFeed()
    const list = items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, MAX_ITEMS)
    await fillMissingImages(list)
    return new Response(
      JSON.stringify({ updatedAt: new Date().toISOString(), source: SITE, feedUrls, items: list }),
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
