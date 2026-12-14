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

/** Product preview from a store page's Open Graph / Twitter tags. */
export function parsePreview(html: string, pageUrl: string): LinkPreview {
  const m = metaTags(html)
  const titleTag = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]
  return {
    title: m.get('og:title') ?? m.get('twitter:title') ?? (titleTag ? decode(titleTag) || null : null),
    image: absoluteHttp(m.get('og:image:secure_url') ?? m.get('og:image') ?? m.get('twitter:image') ?? m.get('image'), pageUrl),
    price: toCents(m.get('product:price:amount') ?? m.get('og:price:amount') ?? m.get('price')),
  }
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
