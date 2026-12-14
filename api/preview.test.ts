import { afterEach, expect, test, vi } from 'vitest'

vi.mock('node:dns/promises', () => ({
  lookup: vi.fn(async (host: string) => (host === 'evil.com' ? [{ address: '10.0.0.5', family: 4 }] : [{ address: '93.184.216.34', family: 4 }])),
}))

const { GET } = await import('./preview')

afterEach(() => vi.restoreAllMocks())

const call = (url: string) => GET(new Request(`https://app.test/api/preview?url=${encodeURIComponent(url)}`))

test('rejects non-http and local URLs with 400', async () => {
  expect((await call('ftp://x.com')).status).toBe(400)
  expect((await call('http://127.0.0.1/a')).status).toBe(400)
})

test('rejects hosts that resolve to private addresses', async () => {
  const fetchSpy = vi.spyOn(globalThis, 'fetch')
  expect((await call('https://evil.com/p')).status).toBe(400)
  expect(fetchSpy).not.toHaveBeenCalled()
})

test('returns the parsed preview', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response('<meta property="og:image" content="https://cdn.loja.com/p.jpg"><meta property="og:title" content="Base">', {
      headers: { 'content-type': 'text/html' },
    }),
  )
  const res = await call('https://loja.com/p')
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ title: 'Base', image: 'https://cdn.loja.com/p.jpg', price: null })
})

test('follows a redirect only to a safe host', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 302, headers: { location: 'https://evil.com/x' } }))
  expect((await call('https://loja.com/p')).status).toBe(502)
})

const html = (body: string) => new Response(body, { headers: { 'content-type': 'text/html' } })

test('follows several redirects (short links) to the product page', async () => {
  vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(new Response(null, { status: 301, headers: { location: 'https://loja.com/a' } }))
    .mockResolvedValueOnce(new Response(null, { status: 302, headers: { location: '/b' } }))
    .mockResolvedValueOnce(new Response(null, { status: 302, headers: { location: '/c' } }))
    .mockResolvedValueOnce(new Response(null, { status: 302, headers: { location: '/d' } }))
    .mockResolvedValueOnce(html('<meta property="og:image" content="/p.jpg">'))
  const res = await call('https://lnk.to/x')
  expect((await res.json()).image).toBe('https://loja.com/p.jpg')
})

test('Mercado Livre page without photo falls back to the public API', async () => {
  const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const u = String(input)
    if (u.startsWith('https://api.mercadolibre.com/items/MLB123456789'))
      return Response.json({ title: 'Panela', price: 99.9, pictures: [{ secure_url: 'https://http2.mlstatic.com/p.jpg' }] })
    return new Response('blocked', { status: 403 })
  })
  const res = await call('https://produto.mercadolivre.com.br/MLB-123456789-panela-_JM')
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ title: 'Panela', image: 'https://http2.mlstatic.com/p.jpg', price: 9990 })
  expect(fetchSpy).toHaveBeenCalledTimes(2)
})

test('Amazon page without photo falls back to the ASIN image, rejecting the 1x1 placeholder', async () => {
  const big = new Uint8Array(5000)
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const u = String(input)
    if (u.includes('/images/P/B09SWTG9GF')) return new Response(big)
    if (u.includes('/images/P/')) return new Response(new Uint8Array(43))
    return html('<title>Amazon.com.br</title>')
  })
  const ok = await call('https://www.amazon.com.br/dp/B09SWTG9GF')
  expect((await ok.json()).image).toBe('https://images-na.ssl-images-amazon.com/images/P/B09SWTG9GF.01.LZZZZZZZ.jpg')
  const none = await call('https://www.amazon.com.br/dp/B000000000')
  expect((await none.json()).image).toBeNull()
})

test('store fallbacks are not tried for other sites', async () => {
  const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(html('<title>Loja</title>'))
  expect(await (await call('https://loja.com/p')).json()).toEqual({ title: 'Loja', image: null, price: null })
  expect(fetchSpy).toHaveBeenCalledTimes(1)
})

test('uses the pasted URL for the fallback when the store redirects to a verification page', async () => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const u = String(input)
    if (u.startsWith('https://api.mercadolibre.com/products/MLB1027172671'))
      return Response.json({ name: 'iPhone 15', pictures: [{ url: 'https://http2.mlstatic.com/i.jpg' }], buy_box_winner: { price: 4999 } })
    if (u.includes('account-verification')) return html('<title>Mercado Libre</title>')
    return new Response(null, { status: 302, headers: { location: 'https://www.mercadolivre.com.br/gz/account-verification?go=x' } })
  })
  const res = await call('https://www.mercadolivre.com.br/apple-iphone-15/p/MLB1027172671')
  expect(await res.json()).toEqual({ title: 'iPhone 15', image: 'https://http2.mlstatic.com/i.jpg', price: 499900 })
})

test('with ML app credentials, gets an app token and sends it to the API', async () => {
  vi.stubEnv('ML_CLIENT_ID', 'app')
  vi.stubEnv('ML_CLIENT_SECRET', 'shh')
  const seen: string[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const u = String(input)
    if (u === 'https://api.mercadolibre.com/oauth/token') return Response.json({ access_token: 'TOK', expires_in: 21600 })
    if (u.startsWith('https://api.mercadolibre.com/items/')) {
      seen.push(new Headers(init?.headers).get('authorization') ?? '')
      return Response.json({ title: 'Mesa', pictures: [{ secure_url: 'https://http2.mlstatic.com/m.jpg' }] })
    }
    return html('<title>Mercado Libre</title>')
  })
  const res = await call('https://produto.mercadolivre.com.br/MLB-555555555-mesa-_JM')
  expect((await res.json()).image).toBe('https://http2.mlstatic.com/m.jpg')
  expect(seen).toEqual(['Bearer TOK'])
  vi.unstubAllEnvs()
})
