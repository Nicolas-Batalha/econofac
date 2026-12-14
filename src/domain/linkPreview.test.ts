import { describe, expect, test } from 'vitest'
import { isPrivateAddress, isSafeUrl, parsePreview } from './linkPreview'

describe('parsePreview', () => {
  test('reads og:image, title and price; resolves relative image', () => {
    const html = `<html><head>
      <meta property="og:title" content="Panela &amp; Tampa" />
      <meta content="/img/p.jpg" property="og:image">
      <meta property="product:price:amount" content="129.90">
    </head></html>`
    expect(parsePreview(html, 'https://loja.com/produto/1')).toEqual({
      title: 'Panela & Tampa', image: 'https://loja.com/img/p.jpg', price: 12990,
    })
  })
  test('falls back to twitter:image and handles missing price', () => {
    const html = `<meta name="twitter:image" content="https://cdn.x/a.png"><title>Base</title>`
    expect(parsePreview(html, 'https://x.com/a')).toEqual({ title: 'Base', image: 'https://cdn.x/a.png', price: null })
  })
  test('ignores non-http images and junk prices', () => {
    const html = `<meta property="og:image" content="javascript:alert(1)"><meta property="og:price:amount" content="abc">`
    expect(parsePreview(html, 'https://x.com')).toEqual({ title: null, image: null, price: null })
  })
})

describe('address safety', () => {
  test.each([
    ['127.0.0.1', true], ['10.1.2.3', true], ['172.16.0.1', true], ['172.32.0.1', false], ['192.168.1.1', true],
    ['169.254.169.254', true], ['0.0.0.0', true], ['100.64.0.1', true], ['8.8.8.8', false],
    ['::1', true], ['fc00::1', true], ['fe80::1', true], ['::ffff:127.0.0.1', true], ['2606:4700::1111', false],
  ])('%s private=%s', (ip, priv) => expect(isPrivateAddress(ip)).toBe(priv))

  test('isSafeUrl accepts public http(s) only', () => {
    expect(isSafeUrl('https://www.mercadolivre.com.br/p/1')).toBe(true)
    expect(isSafeUrl('ftp://x.com')).toBe(false)
    expect(isSafeUrl('http://localhost:3000')).toBe(false)
    expect(isSafeUrl('http://user:pw@x.com')).toBe(false)
    expect(isSafeUrl('nota url')).toBe(false)
  })
})
