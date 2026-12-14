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
