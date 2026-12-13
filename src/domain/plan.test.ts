import { describe, expect, test } from 'vitest'
import { monthSummary, suggestContributions } from './plan'
import { plan, tx } from './fixtures'

describe('suggestContributions', () => {
  test('proportional to income', () => {
    expect(
      suggestContributions(
        [
          { memberId: 'a', income: 300000 },
          { memberId: 'b', income: 200000 },
        ],
        100000,
      ),
    ).toEqual([
      { memberId: 'a', contribution: 60000 },
      { memberId: 'b', contribution: 40000 },
    ])
  })

  test('remainder goes to the largest income and sums exactly', () => {
    const r = suggestContributions(
      [
        { memberId: 'a', income: 1 },
        { memberId: 'b', income: 2 },
      ],
      100,
    )
    expect(r.reduce((s, x) => s + x.contribution, 0)).toBe(100)
    expect(r).toEqual([
      { memberId: 'a', contribution: 33 },
      { memberId: 'b', contribution: 67 },
    ])
  })

  test('zero incomes split equally', () => {
    expect(
      suggestContributions(
        [
          { memberId: 'a', income: 0 },
          { memberId: 'b', income: 0 },
        ],
        101,
      ),
    ).toEqual([
      { memberId: 'a', contribution: 51 },
      { memberId: 'b', contribution: 50 },
    ])
  })

  test('no members', () => expect(suggestContributions([], 100)).toEqual([]))
})

describe('monthSummary', () => {
  const txs = [
    tx({ type: 'deposit', amount: 5000, memberId: 'a', isContribution: true }),
    tx({ type: 'deposit', amount: 3000, memberId: 'b', isContribution: true }),
    tx({ type: 'deposit', amount: 999, memberId: 'b', isContribution: false }),
    tx({ type: 'expense', amount: 700, categoryId: 'food' }),
    tx({ type: 'expense', amount: 300, categoryId: 'fun' }),
    tx({ type: 'expense', amount: 50, categoryId: null }),
    tx({ type: 'goal_in', amount: 2000, goalId: 'g' }),
    tx({ type: 'goal_out', amount: 500, goalId: 'g' }),
    tx({ type: 'expense', amount: 99999, date: '2026-11-30' }),
  ]

  test('summarises only the month', () => {
    const r = monthSummary(plan({ spendingLimit: 2000 }), txs, '2026-12')
    expect(r).toEqual({
      contributedBy: { a: 5000, b: 3000 },
      saved: 1500,
      spent: 1050,
      spentByCategory: { food: 700, fun: 300, none: 50 },
      remainingToSpend: 950,
    })
  })

  test('without a plan there is no limit', () => {
    expect(monthSummary(null, txs, '2026-12').remainingToSpend).toBeNull()
  })
})
