import { lookup } from 'node:dns/promises'
import { amazonAsin, isPrivateAddress, isSafeUrl, mercadoLivreId, parsePreview, type LinkPreview } from '../src/domain/linkPreview.js'

const TIMEOUT_MS = 6000
const MAX_BYTES = 2 * 1024 * 1024
const MAX_REDIRECTS = 5
const BROWSER_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'

const json = (body: unknown, status = 200, cache = false) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': cache ? 'public, s-maxage=86400, max-age=3600' : 'no-store',
    },
  })

async function resolvesPublic(host: string): Promise<boolean> {
  try {
    const addrs = await lookup(host.replace(/^\[|\]$/g, ''), { all: true })
    return addrs.length > 0 && addrs.every((a) => !isPrivateAddress(a.address))
  } catch {
    return false
  }
}

async function readCapped(res: Response): Promise<string> {
  if (!res.body) return ''
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    size += value.byteLength
  }
  await reader.cancel().catch(() => {})
  return new TextDecoder().decode(Buffer.concat(chunks).subarray(0, MAX_BYTES))
}

class UnsafeRedirect extends Error {}

/** Follows redirects by hand (re-checking every hop) and returns the final URL with its HTML, if any. */
async function fetchPage(start: string, signal: AbortSignal): Promise<{ url: string; html: string | null }> {
  let url = start
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await fetch(url, {
      redirect: 'manual',
      signal,
      headers: {
        'user-agent': BROWSER_UA,
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'accept-language': 'pt-BR,pt;q=0.9,en;q=0.5',
      },
    })
    if (res.status >= 300 && res.status < 400) {
      const next = res.headers.get('location')
      if (!next) break
      url = new URL(next, url).href
      if (!isSafeUrl(url) || !(await resolvesPublic(new URL(url).hostname))) throw new UnsafeRedirect()
      continue
    }
    const html = res.ok && (res.headers.get('content-type') ?? '').includes('html') ? await readCapped(res) : null
    console.info('preview page', new URL(url).hostname, new URL(url).pathname.slice(0, 60), res.status, html?.length ?? 0)
    return { url, html }
  }
  return { url, html: null }
}

const str = (v: unknown) => (typeof v === 'string' && v ? v : null)
const cents = (v: unknown) => (typeof v === 'number' && v > 0 ? Math.round(v * 100) : null)

let mlToken: { value: string; expires: number } | null = null

/** App token from ML_CLIENT_ID / ML_CLIENT_SECRET (a free Mercado Livre developer app), cached per instance. */
async function mercadoLivreToken(signal: AbortSignal): Promise<string | null> {
  const id = process.env.ML_CLIENT_ID
  const secret = process.env.ML_CLIENT_SECRET
  if (!id || !secret) return null
  if (mlToken && mlToken.expires > Date.now()) return mlToken.value
  const res = await fetch('https://api.mercadolibre.com/oauth/token', {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }),
  })
  if (!res.ok) {
    console.info('preview ml-token', res.status)
    return null
  }
  const data = (await res.json()) as { access_token?: unknown; expires_in?: unknown }
  if (typeof data.access_token !== 'string') return null
  const ttl = typeof data.expires_in === 'number' ? data.expires_in : 3600
  mlToken = { value: data.access_token, expires: Date.now() + (ttl - 300) * 1000 }
  return mlToken.value
}

/** Mercado Livre's API, used when the page itself gives no photo (ML blocks server-side page loads). */
async function mercadoLivreFallback(url: string, signal: AbortSignal): Promise<Partial<LinkPreview>> {
  const ml = mercadoLivreId(url)
  if (!ml) return {}
  const token = await mercadoLivreToken(signal)
  const res = await fetch(`https://api.mercadolibre.com/${ml.kind === 'item' ? 'items' : 'products'}/${ml.id}`, {
    signal,
    headers: token ? { authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) {
    console.info('preview ml-api', ml.kind, res.status)
    return {}
  }
  type MlResponse = { title?: unknown; name?: unknown; price?: unknown; pictures?: { secure_url?: unknown; url?: unknown }[]; buy_box_winner?: { price?: unknown } }
  const data = (await res.json()) as MlResponse
  const pic = data.pictures?.[0]
  return {
    title: str(data.title) ?? str(data.name),
    image: str(pic?.secure_url) ?? str(pic?.url),
    price: cents(data.price) ?? cents(data.buy_box_winner?.price),
  }
}

/** Amazon serves a product photo by ASIN; a missing one comes back as a tiny 1×1 placeholder. */
async function amazonFallback(url: string, signal: AbortSignal): Promise<Partial<LinkPreview>> {
  const asin = amazonAsin(url)
  if (!asin) return {}
  const image = `https://images-na.ssl-images-amazon.com/images/P/${asin}.01.LZZZZZZZ.jpg`
  const res = await fetch(image, { signal })
  const bytes = res.ok ? (await res.arrayBuffer()).byteLength : 0
  return bytes > 1000 ? { image } : {}
}

/** GET /api/preview?url=… → { title, image, price } read from the store page (or the store's API). */
export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url).searchParams.get('url') ?? ''
  if (!isSafeUrl(url) || !(await resolvesPublic(new URL(url).hostname))) return json({ error: 'invalid_url' }, 400)

  const signal = AbortSignal.timeout(TIMEOUT_MS)
  let page: { url: string; html: string | null } = { url, html: null }
  try {
    page = await fetchPage(url, signal)
  } catch (e) {
    if (e instanceof UnsafeRedirect) return json({ error: 'unsafe_redirect' }, 502)
  }

  let preview: LinkPreview = page.html ? parsePreview(page.html, page.url) : { title: null, image: null, price: null }
  if (!preview.image) {
    for (const fallback of [mercadoLivreFallback, amazonFallback]) {
      // Anti-bot pages redirect away from the product, so the URL the user pasted may be the one with the id.
      const target = [page.url, url].find((u) => mercadoLivreId(u) ?? amazonAsin(u)) ?? page.url
      const extra = await fallback(target, signal).catch((): Partial<LinkPreview> => ({}))
      preview = { title: extra.title ?? preview.title, image: extra.image ?? null, price: preview.price ?? extra.price ?? null }
      if (preview.image) break
    }
  }
  if (!page.html && !preview.image) return json({ error: 'no_preview' }, 502)
  return json(preview, 200, true)
}
