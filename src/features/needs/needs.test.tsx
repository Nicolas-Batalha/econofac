import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { App } from '../../app/App'
import { MemoryRepo } from '../../data/memoryRepo'

const open = (repo = new MemoryRepo('demo')) => {
  render(<App repo={repo} initialPath="/precisamos" />)
  return repo
}

test('adding an item shows it in its list', async () => {
  const repo = open()
  await userEvent.click(await screen.findByRole('button', { name: '+ Item' }))
  const dialog = await screen.findByRole('dialog', { name: 'Novo item' })
  await userEvent.type(within(dialog).getByLabelText('Nome'), 'Rímel')
  await userEvent.type(within(dialog).getByLabelText(/Preço/), '80')
  await userEvent.click(within(dialog).getByRole('radio', { name: 'Maquiagem' }))
  await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByRole('button', { name: 'Marcar Rímel como comprado' })).toBeInTheDocument()
  expect((await repo.listNeedItems()).find((i) => i.name === 'Rímel')).toMatchObject({ price: 8000 })
})

test('"Só marcar como comprado" marks the item bought without an expense', async () => {
  const repo = open()
  const before = (await repo.listTransactions()).length
  await userEvent.click(await screen.findByRole('button', { name: 'Marcar Base como comprado' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Só marcar como comprado' }))
  expect(await screen.findByRole('button', { name: 'Desmarcar Base' })).toBeInTheDocument()
  expect((await repo.listTransactions()).length).toBe(before)
})

test('"Lançar como gasto" + Salvar records the expense and marks bought', async () => {
  const repo = open()
  await userEvent.click(await screen.findByRole('button', { name: 'Marcar Toalha de banho como comprado' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Lançar como gasto' }))
  const dialog = await screen.findByRole('dialog', { name: 'Nova movimentação' })
  expect(within(dialog).getByLabelText('Descrição')).toHaveValue('Toalha de banho')
  await userEvent.click(within(dialog).getByRole('radio', { name: 'Contas da casa' }))
  await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByRole('button', { name: 'Desmarcar Toalha de banho' })).toBeInTheDocument()
  const tx = (await repo.listTransactions()).find((t) => t.note === 'Toalha de banho')
  expect(tx).toMatchObject({ type: 'expense', amount: 8000 })
})

test('closing the expense sheet without saving leaves the item pending', async () => {
  const repo = open()
  await userEvent.click(await screen.findByRole('button', { name: 'Marcar Base como comprado' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Lançar como gasto' }))
  await screen.findByRole('dialog', { name: 'Nova movimentação' })
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(screen.getByRole('button', { name: 'Marcar Base como comprado' })).toBeInTheDocument()
  expect((await repo.listNeedItems()).find((i) => i.name === 'Base')?.boughtAt).toBeNull()
})

vi.setConfig({ testTimeout: 15000 })
