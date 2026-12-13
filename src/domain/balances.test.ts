import { expect, test } from 'vitest'
import { computeBalances } from './balances'
import { tx } from './fixtures'

test('total, goal and free balances', () => {
  const r = computeBalances([
    tx({ type: 'deposit', amount: 1000 }),
    tx({ type: 'expense', amount: 300 }),
    tx({ type: 'goal_in', amount: 400, goalId: 'g1' }),
    tx({ type: 'goal_out', amount: 100, goalId: 'g1' }),
  ])
  expect(r).toEqual({ total: 700, free: 400, byGoal: { g1: 300 } })
})

test('goal moves with a deleted goal (null id) return to free', () => {
  const r = computeBalances([
    tx({ type: 'deposit', amount: 1000 }),
    tx({ type: 'goal_in', amount: 400, goalId: null }),
  ])
  expect(r).toEqual({ total: 1000, free: 1000, byGoal: {} })
})

test('free can go negative', () => {
  const r = computeBalances([
    tx({ type: 'deposit', amount: 500 }),
    tx({ type: 'goal_in', amount: 500, goalId: 'g1' }),
    tx({ type: 'expense', amount: 100 }),
  ])
  expect(r.free).toBe(-100)
})
