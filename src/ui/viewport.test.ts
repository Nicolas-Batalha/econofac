import { expect, test, vi } from 'vitest'
import { haptic, isKeyboardOpen } from './viewport'

test('keyboard counts as open when the visual viewport loses a big chunk of height', () => {
  expect(isKeyboardOpen(844, 844)).toBe(false)
  expect(isKeyboardOpen(844, 780)).toBe(false)
  expect(isKeyboardOpen(844, 480)).toBe(true)
})

test('haptic vibrates briefly where supported and is a no-op elsewhere', () => {
  const vibrate = vi.fn()
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
  haptic()
  expect(vibrate).toHaveBeenCalledWith(10)
  Object.defineProperty(navigator, 'vibrate', { value: undefined, configurable: true })
  expect(() => haptic()).not.toThrow()
})
