import { expect, test } from 'vitest'
import { toMonthPlan, toTransaction } from './mappers'

test('transaction row maps to camelCase with numeric amount', () => {
  expect(
    toTransaction({
      id: 't', couple_id: 'c', type: 'expense', amount: '1250' as unknown as number, category_id: 'k', goal_id: null,
      member_id: 'm', date: '2026-12-01', note: null, is_contribution: false, created_at: 'x',
    }),
  ).toEqual({
    id: 't', coupleId: 'c', type: 'expense', amount: 1250, categoryId: 'k', goalId: null,
    memberId: 'm', date: '2026-12-01', note: null, isContribution: false, createdAt: 'x',
  })
})

test('month plan json defaults', () => {
  const p = toMonthPlan({
    id: 'p', couple_id: 'c', month: '2026-12', savings_target: 1, spending_limit: 2,
    incomes: null as never, category_limits: null as never,
  })
  expect(p.incomes).toEqual([])
  expect(p.categoryLimits).toEqual([])
})
