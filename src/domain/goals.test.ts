import { expect, test } from 'vitest'
import { goalProgress } from './goals'
import { goal } from './fixtures'

const today = '2026-12-13'

test('partial progress', () => {
  const r = goalProgress(goal({ target: 1000 }), 250, today)
  expect(r).toMatchObject({ saved: 250, remaining: 750, ratio: 0.25, monthsLeft: null, perMonth: null })
})

test('over target clamps', () => {
  const r = goalProgress(goal({ target: 1000, deadline: '2027-06-30' }), 1500, today)
  expect(r).toMatchObject({ remaining: 0, ratio: 1, perMonth: 0 })
})

test('per month with deadline rounds up', () => {
  const r = goalProgress(goal({ target: 1000, deadline: '2027-06-30' }), 400, today)
  expect(r).toMatchObject({ monthsLeft: 6, perMonth: 100 })
  const odd = goalProgress(goal({ target: 1000, deadline: '2027-06-30' }), 399, today)
  expect(odd.perMonth).toBe(101)
})

test('deadline this month needs everything now', () => {
  const r = goalProgress(goal({ target: 1000, deadline: '2026-12-31' }), 0, today)
  expect(r).toMatchObject({ monthsLeft: 0, perMonth: 1000 })
})

test('past deadline', () => {
  const r = goalProgress(goal({ target: 1000, deadline: '2026-01-31' }), 200, today)
  expect(r).toMatchObject({ monthsLeft: 0, perMonth: 800 })
})

test('zero target is complete', () => {
  expect(goalProgress(goal({ target: 0 }), 0, today).ratio).toBe(1)
})
