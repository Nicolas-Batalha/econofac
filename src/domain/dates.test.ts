import { expect, test } from 'vitest'
import { addMonths, monthKey, monthsUntil } from './dates'

test('monthKey', () => expect(monthKey('2026-12-13')).toBe('2026-12'))
test('monthsUntil across a year', () => expect(monthsUntil('2026-12-13', '2027-06-30')).toBe(6))
test('monthsUntil same month', () => expect(monthsUntil('2026-12-01', '2026-12-31')).toBe(0))
test('monthsUntil past is negative', () => expect(monthsUntil('2026-12-01', '2026-10-31')).toBe(-2))
test('addMonths wraps years', () => {
  expect(addMonths('2026-12', 1)).toBe('2027-01')
  expect(addMonths('2027-01', -1)).toBe('2026-12')
})

test('capitalize', async () => {
  const { capitalize, monthLabel } = await import('./dates')
  expect(capitalize(monthLabel('2026-12', true))).toBe('Dezembro de 2026')
})
