import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { App } from '../../app/App'
import { MemoryRepo } from '../../data/memoryRepo'
import { validateTx } from './TransactionSheet'

describe('validateTx', () => {
  const ok = { type: 'expense' as const, amount: 100, goalId: null, categoryId: 'k' }
  test('needs an amount', () => expect(validateTx({ ...ok, amount: null }, 0)).toBe('Informe um valor maior que zero.'))
  test('expense needs a category', () => expect(validateTx({ ...ok, categoryId: null }, 0)).toBe('Escolha a categoria.'))
  test('goal move needs a goal', () => expect(validateTx({ ...ok, type: 'goal_in' }, 0)).toBe('Escolha a meta.'))
  test('cannot withdraw more than the goal has', () =>
    expect(validateTx({ ...ok, type: 'goal_out', goalId: 'g' }, 50)).toBe('A meta só tem R$ 0,50.'))
  test('valid', () => expect(validateTx(ok, 0)).toBeNull())
})

async function freshCouple() {
  const repo = new MemoryRepo()
  await repo.signUp('a@x.com', 'secret1')
  await repo.createCouple('Nós', 'Ana')
  return repo
}

test('saving an expense creates a transaction', async () => {
  const repo = await freshCouple()
  render(<App repo={repo} initialPath="/" />)
  await userEvent.click(await screen.findByRole('button', { name: 'Nova movimentação' }))
  const dialog = await screen.findByRole('dialog')
  await userEvent.type(within(dialog).getByLabelText('Gasto'), '42,90')
  await userEvent.click(within(dialog).getByRole('radio', { name: 'Mercado' }))
  await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }))
  const txs = await repo.listTransactions()
  expect(txs).toHaveLength(1)
  expect(txs[0]).toMatchObject({ type: 'expense', amount: 4290 })
})

test('withdrawing more than the goal has shows an error', async () => {
  const repo = await freshCouple()
  render(<App repo={repo} initialPath="/" />)
  await userEvent.click(await screen.findByRole('button', { name: 'Nova movimentação' }))
  const dialog = await screen.findByRole('dialog')
  await userEvent.click(within(dialog).getByRole('radio', { name: 'Tirar' }))
  await userEvent.type(within(dialog).getByLabelText('Tirar da meta'), '10')
  await userEvent.click(within(dialog).getByRole('radio', { name: 'Casa' }))
  await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }))
  expect(within(dialog).getByRole('alert')).toHaveTextContent('A meta só tem R$ 0,00.')
  expect(await repo.listTransactions()).toHaveLength(0)
})
