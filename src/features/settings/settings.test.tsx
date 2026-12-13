import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { App } from '../../app/App'
import { MemoryRepo } from '../../data/memoryRepo'

test('alone in the couple: shows the invite code', async () => {
  const repo = new MemoryRepo()
  await repo.signUp('a@x.com', 'secret1')
  await repo.createCouple('Nós', 'Ana')
  render(<App repo={repo} initialPath="/ajustes" />)
  expect(await screen.findByText('DEMO42')).toBeInTheDocument()
})

test('adding a category', async () => {
  const repo = new MemoryRepo('demo')
  render(<App repo={repo} initialPath="/ajustes" />)
  await userEvent.type(await screen.findByLabelText('Nova categoria'), 'Pets')
  await userEvent.click(screen.getByRole('button', { name: 'Adicionar categoria' }))
  expect((await repo.listCategories()).map((c) => c.name)).toContain('Pets')
})

test('sign out returns to the sign-in page', async () => {
  render(<App repo={new MemoryRepo('demo')} initialPath="/ajustes" />)
  await userEvent.click(await screen.findByRole('button', { name: 'Sair' }))
  expect(await screen.findByRole('heading', { name: /O dinheiro de vocês dois/ })).toBeInTheDocument()
})
