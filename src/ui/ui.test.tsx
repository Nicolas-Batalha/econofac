import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { AnimatedNumber } from './AnimatedNumber'
import { MoneyInput } from './controls'
import { Ring } from './Ring'
import { Sheet } from './Sheet'
import { Icon } from './Icon'
import { CATEGORY_ICONS } from '../domain/types'
import { CATEGORY_COLORS, colorOf, NONE_COLOR } from '../features/palette'

describe('Ring', () => {
  test('clamps ratio', () => {
    render(<Ring ratio={1.7} label="Casa" />)
    expect(screen.getByRole('progressbar', { name: 'Casa' })).toHaveAttribute('data-ratio', '1')
  })
  test('NaN is zero', () => {
    render(<Ring ratio={NaN} label="x" />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  })
})

test('AnimatedNumber shows final formatted value under reduced motion', () => {
  render(<AnimatedNumber value={123456} />)
  expect(screen.getByLabelText('R$ 1.234,56')).toHaveTextContent('R$ 1.234,56')
})

describe('MoneyInput', () => {
  test('reports cents', async () => {
    const onChange = vi.fn()
    render(<MoneyInput label="Valor" value={null} onChange={onChange} />)
    await userEvent.type(screen.getByLabelText('Valor'), '12,50')
    expect(onChange).toHaveBeenLastCalledWith(1250)
  })
  test('invalid text shows an error after blur', async () => {
    const onChange = vi.fn()
    render(<MoneyInput label="Valor" value={null} onChange={onChange} />)
    const input = screen.getByLabelText('Valor')
    await userEvent.type(input, '1,234')
    await userEvent.tab()
    expect(screen.getByRole('alert')).toHaveTextContent('Valor inválido')
    expect(onChange).toHaveBeenLastCalledWith(null)
  })
})

test('Sheet closes on Escape', async () => {
  const onClose = vi.fn()
  render(
    <Sheet open onClose={onClose} title="Nova">
      <button>ok</button>
    </Sheet>,
  )
  expect(screen.getByRole('dialog', { name: 'Nova' })).toBeInTheDocument()
  await userEvent.keyboard('{Escape}')
  expect(onClose).toHaveBeenCalled()
})

describe('category icons and colours', () => {
  test('every category icon draws something', () => {
    for (const name of CATEGORY_ICONS) {
      const { container, unmount } = render(<Icon name={name} />)
      expect(container.querySelector('svg')?.childElementCount, name).toBeGreaterThan(0)
      unmount()
    }
  })
  test('colorOf falls back to palette, and to grey for no category', () => {
    const cat = { id: 'k', coupleId: 'c', name: 'X', icon: 'cart' as const, sortOrder: 0, color: null }
    expect(colorOf(undefined, 0)).toBe(NONE_COLOR)
    expect(colorOf(cat, 1)).toBe(CATEGORY_COLORS[1])
    expect(colorOf({ ...cat, color: '#123456' }, 1)).toBe('#123456')
  })
})

test('Sheet closes when its header is swiped down far enough', async () => {
  const { fireEvent } = await import('@testing-library/react')
  const onClose = vi.fn()
  render(
    <Sheet open onClose={onClose} title="Arrastar">
      <p>conteúdo</p>
    </Sheet>,
  )
  const head = screen.getByRole('heading', { name: 'Arrastar' })
  fireEvent.pointerDown(head, { clientY: 100, pointerId: 1 })
  fireEvent.pointerMove(head, { clientY: 140, pointerId: 1 })
  fireEvent.pointerUp(head, { pointerId: 1 })
  expect(onClose).not.toHaveBeenCalled()
  fireEvent.pointerDown(head, { clientY: 100, pointerId: 1 })
  fireEvent.pointerMove(head, { clientY: 260, pointerId: 1 })
  fireEvent.pointerUp(head, { pointerId: 1 })
  expect(onClose).toHaveBeenCalledTimes(1)
})
