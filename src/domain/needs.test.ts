import { expect, test } from 'vitest'
import { needsSummary, visibleItems } from './needs'
import type { NeedItem } from './types'

const item = (p: Partial<NeedItem>): NeedItem => ({
  id: p.id ?? 'i', coupleId: 'c', listId: 'l', name: 'x', price: null, requestedBy: 'a', url: null, imageUrl: null, boughtAt: null, createdAt: '2026-12-01T10:00:00Z', ...p,
})
const now = new Date('2026-12-31T12:00:00Z')

test('pending first (oldest first), then bought (newest first); bought over 30 days hidden', () => {
  const a = item({ id: 'a', createdAt: '2026-12-05T00:00:00Z' })
  const b = item({ id: 'b', createdAt: '2026-12-02T00:00:00Z' })
  const recent = item({ id: 'r', boughtAt: '2026-12-30T00:00:00Z' })
  const d29 = item({ id: 'd29', boughtAt: '2026-12-02T13:00:00Z' })
  const d31 = item({ id: 'd31', boughtAt: '2026-11-30T11:00:00Z' })
  expect(visibleItems([a, d31, recent, b, d29], now).map((i) => i.id)).toEqual(['b', 'a', 'r', 'd29'])
})

test('summary counts pending and sums only known prices', () => {
  const items = [item({ price: 8000 }), item({ price: null }), item({ price: 13000 }), item({ price: 999, boughtAt: '2026-12-30T00:00:00Z' })]
  expect(needsSummary(items)).toEqual({ pending: 3, estimate: 21000, priced: 2 })
  expect(needsSummary([item({})])).toEqual({ pending: 1, estimate: 0, priced: 0 })
})
