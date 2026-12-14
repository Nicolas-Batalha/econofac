import { describe, expect, test } from 'vitest'
import { tx } from './fixtures'
import { categoryAverage, expensesOf, monthDelta, spendingByCategory } from './spending'

const exp = (amount: number, categoryId: string | null, date = '2026-12-10', memberId = 'a') =>
  tx({ type: 'expense', amount, categoryId, date, memberId })

describe('spendingByCategory', () => {
  test('groups expenses by category, sorted, ignoring other types and months', () => {
    const txs = [
      exp(100, 'mercado'),
      exp(50, 'lazer'),
      exp(50, 'mercado'),
      exp(70, 'mercado', '2026-11-30'),
      tx({ type: 'deposit', amount: 999, date: '2026-12-01' }),
      tx({ type: 'goal_in', amount: 999, goalId: 'g', date: '2026-12-01' }),
    ]
    expect(spendingByCategory(txs, '2026-12', null)).toEqual({
      total: 200,
      rows: [
        { categoryId: 'mercado', total: 150, share: 0.75 },
        { categoryId: 'lazer', total: 50, share: 0.25 },
      ],
    })
  })

  test('filters by member and keeps uncategorised as null', () => {
    const txs = [exp(10, 'mercado', '2026-12-01', 'a'), exp(30, null, '2026-12-02', 'b')]
    expect(spendingByCategory(txs, '2026-12', 'b').rows).toEqual([{ categoryId: null, total: 30, share: 1 }])
  })

  test('empty month', () => {
    expect(spendingByCategory([], '2026-12', null)).toEqual({ total: 0, rows: [] })
  })
})

test('monthDelta', () => {
  expect(monthDelta(120, 100)).toBeCloseTo(0.2)
  expect(monthDelta(80, 100)).toBeCloseTo(-0.2)
  expect(monthDelta(50, 0)).toBeNull()
})

describe('categoryAverage', () => {
  test('averages the 3 previous months, empty months count as zero', () => {
    const txs = [exp(300, 'm', '2026-11-05'), exp(600, 'm', '2026-09-05'), exp(999, 'm', '2026-12-05'), exp(999, 'm', '2026-08-05')]
    expect(categoryAverage(txs, 'm', '2026-12', null)).toBe(300)
  })
  test('rounds', () => {
    expect(categoryAverage([exp(100, 'm', '2026-11-05')], 'm', '2026-12', null)).toBe(33)
  })
})

test('expensesOf returns matching expenses newest first', () => {
  const a = exp(1, 'm', '2026-12-01')
  const b = exp(2, 'm', '2026-12-09')
  const other = exp(3, 'x', '2026-12-09')
  const otherMember = exp(4, 'm', '2026-12-09', 'b')
  expect(expensesOf([a, b, other, otherMember], 'm', '2026-12', 'a')).toEqual([b, a])
})
