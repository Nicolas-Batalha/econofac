/** Integer cents (kept import-free so the Vercel function can load this file directly). */
type Cents = number

export interface LinkPreview {
  title: string | null
  image: string | null
  price: Cents | null
}

const decode = (t: string) =>
  t
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim()

/** Every <meta> tag's property/name → content, in document order (first wins). */
function metaTags(html: string): Map<string, string> {
  const out = new Map<string, string>()
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const attr = (name: string) => tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'))
    const key = attr('property') ?? attr('name') ?? attr('itemprop')
    const content = attr('content')
    if (!key || !content) continue
    const k = (key[2] ?? key[3]).toLowerCase()
    if (!out.has(k)) out.set(k, decode(content[2] ?? content[3]))
  }
  return out
}

function absoluteHttp(raw: string | undefined, base: string): string | null {
  if (!raw) return null
  try {
    const u = new URL(raw, base)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null
  } catch {
    return null
  }
}

function toCents(raw: string | undefined): Cents | null {
  if (!raw) return null
  const n = Number(raw.replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null
}

/** Brazilian price text ("R$ 1.234,56") → cents. */
function brlToCents(raw: string | undefined): Cents | null {
  if (!raw) return null
  const digits = raw.replace(/&nbsp;|\s|R\$/g, '').replace(/\./g, '').replace(',', '.')
  return toCents(digits.match(/\d+(\.\d+)?/)?.[0])
}

const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : v == null ? [] : [v])
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Every node of every JSON-LD block, flattening arrays and @graph. */
function jsonLdNodes(html: string): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = []
  const visit = (v: unknown) => {
    for (const n of asArray(v)) {
      if (!isRecord(n)) continue
      out.push(n)
      if (n['@graph']) visit(n['@graph'])
    }
  }
  for (const m of html.matchAll(/<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      visit(JSON.parse(m[1]))
    } catch {
      /* broken JSON-LD: ignore */
    }
  }
  return out
}

function jsonLdProduct(html: string): Partial<Record<keyof LinkPreview, string>> {
  const product = jsonLdNodes(html).find((n) => asArray(n['@type']).includes('Product'))
  if (!product) return {}
  const img = asArray(product.image)[0]
  const image = typeof img === 'string' ? img : isRecord(img) && typeof img.url === 'string' ? img.url : undefined
  const offer = asArray(product.offers).find(isRecord)
  const rawPrice = offer?.price ?? offer?.lowPrice
  return {
    title: typeof product.name === 'string' ? decode(product.name) : undefined,
    image,
    price: rawPrice == null ? undefined : String(rawPrice),
  }
}

/** Amazon pages hide their product photo from og tags; read it from the markup. */
function amazonMarkup(html: string): { title?: string; image?: string; price: Cents | null } {
  const landing = html.match(/<img\b[^>]*id\s*=\s*["']landingImage["'][^>]*>/i)?.[0]
  const attr = (tag: string | undefined, name: string) =>
    tag?.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, 'i'))?.[1] || undefined
  const image = attr(landing, 'data-old-hires') ?? html.match(/"hiRes"\s*:\s*"(https:[^"]+)"/)?.[1] ?? attr(landing, 'src')
  const title = html.match(/<span[^>]*id\s*=\s*["']productTitle["'][^>]*>([\s\S]*?)<\/span>/i)?.[1]
  const price = html.match(/<span class="a-offscreen">([^<]*)<\/span>/i)?.[1]
  return { title: title ? decode(title) || undefined : undefined, image, price: brlToCents(price) }
}

/** Product preview from a store page: Open Graph / Twitter tags, then JSON-LD, then store markup. */
export function parsePreview(html: string, pageUrl: string): LinkPreview {
  const m = metaTags(html)
  const ld = jsonLdProduct(html)
  const amz = amazonMarkup(html)
  const titleTag = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]
  return {
    title: m.get('og:title') ?? m.get('twitter:title') ?? ld.title ?? amz.title ?? (titleTag ? decode(titleTag) || null : null),
    image: absoluteHttp(
      m.get('og:image:secure_url') ?? m.get('og:image') ?? m.get('twitter:image') ?? m.get('image') ?? ld.image ?? amz.image,
      pageUrl,
    ),
    price: toCents(m.get('product:price:amount') ?? m.get('og:price:amount') ?? m.get('price') ?? ld.price) ?? amz.price,
  }
}

function parseUrl(raw: string): URL | null {
  try {
    return new URL(raw)
  } catch {
    return null
  }
}

/** Mercado Livre listing (item) or catalog product id from a product URL. */
export function mercadoLivreId(raw: string): { kind: 'item' | 'product'; id: string } | null {
  const u = parseUrl(raw)
  if (!u || !/(^|\.)mercadoli[bv]re\.com(\.[a-z]{2})?$/.test(u.hostname)) return null
  const q = u.searchParams.get('item_id') ?? u.searchParams.get('wid')
  if (q && /^[A-Z]{3}\d+$/.test(q)) return { kind: 'item', id: q }
  const product = u.pathname.match(/\/p\/([A-Z]{3}\d+)/)
  if (product) return { kind: 'product', id: product[1] }
  const item = u.pathname.match(/\/([A-Z]{3})-?(\d{6,})/)
  return item ? { kind: 'item', id: item[1] + item[2] } : null
}

/** Amazon ASIN from a /dp/ or /gp/product/ URL. */
export function amazonAsin(raw: string): string | null {
  const u = parseUrl(raw)
  if (!u || !/(^|\.)amazon\.[a-z.]+$/.test(u.hostname)) return null
  return u.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?:[/?]|$)/)?.[1] ?? null
}

/** True for loopback, private, link-local, CGNAT and unspecified addresses (IPv4 and IPv6). */
export function isPrivateAddress(ip: string): boolean {
  const v4 = ip.startsWith('::ffff:') ? ip.slice(7) : ip
  if (/^\d+\.\d+\.\d+\.\d+$/.test(v4)) {
    const [a, b] = v4.split('.').map(Number)
    return (
      a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
    )
  }
  const v6 = ip.toLowerCase()
  return v6 === '::' || v6 === '::1' || /^f[cd]/.test(v6) || /^fe[89ab]/.test(v6)
}

/** Syntactic check before any network call: public-looking http(s) URL without credentials. */
export function isSafeUrl(raw: string): boolean {
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    return false
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return false
  if (u.username || u.password) return false
  const host = u.hostname.replace(/^\[|\]$/g, '')
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) return false
  if (/^[\d.]+$/.test(host) || host.includes(':')) return !isPrivateAddress(host)
  return host.includes('.')
}
