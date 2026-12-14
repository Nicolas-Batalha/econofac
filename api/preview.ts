import { lookup } from 'node:dns/promises'
import { isPrivateAddress, isSafeUrl, parsePreview } from '../src/domain/linkPreview.js'

const TIMEOUT_MS = 5000
const MAX_BYTES = 512 * 1024
const MAX_REDIRECTS = 3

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

/** GET /api/preview?url=… → { title, image, price } read from the store page's meta tags. */
export async function GET(request: Request): Promise<Response> {
  let url = new URL(request.url).searchParams.get('url') ?? ''
  if (!isSafeUrl(url) || !(await resolvesPublic(new URL(url).hostname))) return json({ error: 'invalid_url' }, 400)

  const signal = AbortSignal.timeout(TIMEOUT_MS)
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await fetch(url, {
        redirect: 'manual',
        signal,
        headers: {
          'user-agent': 'Mozilla/5.0 (compatible; JuntinhosPreview/1.0)',
          accept: 'text/html,application/xhtml+xml',
          'accept-language': 'pt-BR,pt;q=0.9',
        },
      })
      if (res.status >= 300 && res.status < 400) {
        const next = res.headers.get('location')
        if (!next) break
        url = new URL(next, url).href
        if (!isSafeUrl(url) || !(await resolvesPublic(new URL(url).hostname))) return json({ error: 'unsafe_redirect' }, 502)
        continue
      }
      if (!res.ok || !(res.headers.get('content-type') ?? '').includes('html')) return json({ error: 'no_preview' }, 502)
      return json(parsePreview(await readCapped(res), url), 200, true)
    }
    return json({ error: 'too_many_redirects' }, 502)
  } catch {
    return json({ error: 'fetch_failed' }, 504)
  }
}
