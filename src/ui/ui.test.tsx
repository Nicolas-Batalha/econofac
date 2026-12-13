import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { AnimatedNumber } from './AnimatedNumber'
import { MoneyInput } from './controls'
import { Ring } from './Ring'
import { Sheet } from './Sheet'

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
