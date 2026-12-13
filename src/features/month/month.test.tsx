import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { App } from '../../app/App'
import { MemoryRepo } from '../../data/memoryRepo'

async function twoMembers() {
  const repo = new MemoryRepo()
  await repo.signUp('b@x.com', 'secret1')
  const c = await repo.createCouple('Nós', 'Bia')
  await repo.signUp('a@x.com', 'secret1')
  await repo.joinCouple(c.inviteCode, 'Ana')
  return repo
}

test('"Dividir pela renda" splits 60/40 for incomes 3000/2000', async () => {
  const repo = await twoMembers()
  render(<App repo={repo} initialPath="/mes" />)
  await userEvent.click(await screen.findByRole('button', { name: /Planejar/ }))
  const dialog = await screen.findByRole('dialog')
  await userEvent.type(within(dialog).getByLabelText('Bia'), '3.000')
  await userEvent.type(within(dialog).getByLabelText('Ana'), '2.000')
  await userEvent.type(within(dialog).getByLabelText('Total do mês'), '1.000')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Dividir pela renda' }))
  expect(within(dialog).getByLabelText('Parte de Bia')).toHaveValue('600,00')
  expect(within(dialog).getByLabelText('Parte de Ana')).toHaveValue('400,00')
  await userEvent.type(within(dialog).getByLabelText('Limite de gastos'), '500')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar plano' }))
  expect(await screen.findByRole('heading', { name: 'Contribuições' })).toBeInTheDocument()
})

test('demo month shows spending by category', async () => {
  render(<App repo={new MemoryRepo('demo')} initialPath="/mes" />)
  expect(await screen.findByRole('img', { name: /Gastos por categoria/ })).toBeInTheDocument()
  expect(screen.getByText('Mercado')).toBeInTheDocument()
})
