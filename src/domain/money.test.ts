import { describe, expect, test } from 'vitest'
import { formatBRL, parseBRL } from './money'

describe('parseBRL', () => {
  test.each([
    ['1.234,56', 123456],
    ['10,5', 1050],
    ['10', 1000],
    ['R$ 7,00', 700],
    ['0,01', 1],
    [' 2.000 ', 200000],
    ['1234,5', 123450],
    ['12.50', 1250],
    ['12.5', 1250],
    ['1.234', 123400],
  ])('%s -> %i', (input, cents) => expect(parseBRL(input)).toBe(cents))

  test.each(['', 'abc', '-5', '1,234', '1,2,3', '12.34.5,0'])('rejects %j', (input) =>
    expect(parseBRL(input)).toBeNull(),
  )
})

describe('formatBRL', () => {
  test('formats thousands and cents', () => expect(formatBRL(123456)).toBe('R$ 1.234,56'))
  test('formats zero', () => expect(formatBRL(0)).toBe('R$ 0,00'))
  test('formats negatives', () => expect(formatBRL(-500)).toBe('-R$ 5,00'))
})
