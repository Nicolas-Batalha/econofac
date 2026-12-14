import { describe, expect, test } from 'vitest'
import { amazonAsin, isPrivateAddress, isSafeUrl, mercadoLivreId, parsePreview } from './linkPreview'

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

describe('store fallbacks', () => {
  test('JSON-LD Product gives image, name and price (Mercado Livre style)', () => {
    const html = `<script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"Panela Tramontina",
      "image":["https://http2.mlstatic.com/D_NQ_NP_123-O.jpg"],"offers":{"@type":"Offer","price":189.9,"priceCurrency":"BRL"}}</script>`
    expect(parsePreview(html, 'https://www.mercadolivre.com.br/p/MLB1')).toEqual({
      title: 'Panela Tramontina', image: 'https://http2.mlstatic.com/D_NQ_NP_123-O.jpg', price: 18990,
    })
  })
  test('JSON-LD inside @graph with image object and lowPrice', () => {
    const html = `<script type="application/ld+json">{"@graph":[{"@type":"WebPage"},{"@type":["Product"],"name":"X",
      "image":{"@type":"ImageObject","url":"https://cdn/x.jpg"},"offers":[{"lowPrice":"10.50"}]}]}</script>`
    expect(parsePreview(html, 'https://loja.com')).toEqual({ title: 'X', image: 'https://cdn/x.jpg', price: 1050 })
  })
  test('broken JSON-LD is ignored', () => {
    expect(parsePreview('<script type="application/ld+json">{oops</script>', 'https://x.com').image).toBeNull()
  })
  test('Amazon product page: landing image, title and price', () => {
    const html = `<span id="productTitle" class="a-size-large">  Kindle 11ª geração  </span>
      <span class="a-price"><span class="a-offscreen">R$&nbsp;1.234,56</span></span>
      <img alt="Kindle" src="https://m.media-amazon.com/images/I/small.jpg" data-old-hires="https://m.media-amazon.com/images/I/71big.jpg" id="landingImage">`
    expect(parsePreview(html, 'https://www.amazon.com.br/dp/B09SWTG9GF')).toEqual({
      title: 'Kindle 11ª geração', image: 'https://m.media-amazon.com/images/I/71big.jpg', price: 123456,
    })
  })
  test('Amazon hiRes JSON when data-old-hires is empty', () => {
    const html = `<img data-old-hires="" id="landingImage" src="https://m.media-amazon.com/images/I/s.jpg">
      <script>var data = {"colorImages":{"initial":[{"hiRes":"https://m.media-amazon.com/images/I/81hi.jpg","thumb":"t"}]}}</script>`
    expect(parsePreview(html, 'https://www.amazon.com.br/dp/B000').image).toBe('https://m.media-amazon.com/images/I/81hi.jpg')
  })
})

describe('store ids from URLs', () => {
  test.each([
    ['https://produto.mercadolivre.com.br/MLB-3456789012-panela-pressao-_JM', { kind: 'item', id: 'MLB3456789012' }],
    ['https://www.mercadolivre.com.br/panela/p/MLB19283746?pdp_filters=x', { kind: 'product', id: 'MLB19283746' }],
    ['https://www.mercadolivre.com.br/x/up/MLBU1234?item_id=MLB998877', { kind: 'item', id: 'MLB998877' }],
    ['https://www.amazon.com.br/dp/B0', null],
  ])('mercadoLivreId(%s)', (url, id) => expect(mercadoLivreId(url)).toEqual(id))

  test.each([
    ['https://www.amazon.com.br/Kindle-geracao/dp/B09SWTG9GF/ref=sr_1_1', 'B09SWTG9GF'],
    ['https://www.amazon.com.br/gp/product/B07FQK1TS9?th=1', 'B07FQK1TS9'],
    ['https://www.amazon.com.br/s?k=kindle', null],
    ['https://loja.com/dp/B09SWTG9GF', null],
  ])('amazonAsin(%s)', (url, asin) => expect(amazonAsin(url)).toBe(asin))
})
