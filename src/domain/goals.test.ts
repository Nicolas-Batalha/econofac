import { describe, expect, test } from 'vitest'
import { goalProgress, yearlyPlan } from './goals'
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

describe('yearlyPlan', () => {
  const today = '2026-12-13'
  test('spreads what is missing month by month and sums per year', () => {
    const casamento = goal({ id: 'cas', target: 1200, deadline: '2027-12-31' })
    const carro = goal({ id: 'car', target: 1000, deadline: '2027-06-30' })
    const plan = yearlyPlan([casamento, carro], { car: 399 }, today)
    expect(plan.years).toEqual([
      { year: 2026, total: 201, months: 1, byGoal: [{ goalId: 'cas', amount: 100 }, { goalId: 'car', amount: 101 }] },
      { year: 2027, total: 1600, months: 11, byGoal: [{ goalId: 'cas', amount: 1100 }, { goalId: 'car', amount: 500 }] },
    ])
    expect(plan.undated).toEqual([])
  })
  test('goals without deadline are listed apart; done goals are skipped', () => {
    const moveis = goal({ id: 'mov', target: 500, deadline: null })
    const done = goal({ id: 'ok', target: 100, deadline: '2028-01-31' })
    expect(yearlyPlan([moveis, done], { ok: 100 }, today)).toEqual({ years: [], undated: ['mov'] })
  })
  test('small remainders never overshoot the target', () => {
    const tiny = goal({ id: 't', target: 7, deadline: '2027-06-30' })
    const plan = yearlyPlan([tiny], {}, today)
    expect(plan.years.reduce((s, y) => s + y.total, 0)).toBe(7)
  })
  test('overdue or this-month deadline puts everything in the current year', () => {
    const late = goal({ id: 'late', target: 300, deadline: '2026-05-01' })
    expect(yearlyPlan([late], {}, today).years).toEqual([{ year: 2026, total: 300, months: 1, byGoal: [{ goalId: 'late', amount: 300 }] }])
  })
})
