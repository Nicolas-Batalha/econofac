import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { App } from '../../app/App'
import { MemoryRepo } from '../../data/memoryRepo'

test('Gastos shows the month by category with links to each category', async () => {
  const repo = new MemoryRepo('demo')
  render(<App repo={repo} initialPath="/gastos" />)
  expect(await screen.findByRole('heading', { name: 'Gastos' })).toBeInTheDocument()
  expect(await screen.findByRole('img', { name: /Gastos por categoria/ })).toBeInTheDocument()
  const mercado = (await repo.listCategories()).find((c) => c.name === 'Mercado')!
  const link = screen.getByRole('link', { name: /Mercado/ })
  expect(link.getAttribute('href')).toMatch(new RegExp(`^/gastos/${mercado.id}`))
})

test('nav has Gastos and Mês but not Histórico; "Ver todas" opens Histórico', async () => {
  render(<App repo={new MemoryRepo('demo')} initialPath="/gastos" />)
  const nav = await screen.findByRole('navigation', { name: 'Principal' })
  expect(within(nav).getByRole('link', { name: 'Gastos' })).toBeInTheDocument()
  expect(within(nav).getByRole('link', { name: 'Mês' })).toBeInTheDocument()
  expect(within(nav).queryByRole('link', { name: 'Histórico' })).toBeNull()
  await userEvent.click(screen.getByRole('link', { name: 'Ver todas' }))
  expect(await screen.findByRole('heading', { name: 'Histórico' })).toBeInTheDocument()
})

test('empty month for a single member shows empty state, no percentages, no person filter', async () => {
  const repo = new MemoryRepo()
  await repo.signUp('a@x.com', 'secret1')
  await repo.createCouple('Nós', 'Ana')
  render(<App repo={repo} initialPath="/gastos" />)
  expect(await screen.findByText('Nenhum gasto neste mês.')).toBeInTheDocument()
  expect(screen.queryByText(/%/)).toBeNull()
  expect(screen.queryByRole('radiogroup', { name: 'Pessoa' })).toBeNull()
})

test('switching to the previous month changes the label', async () => {
  render(<App repo={new MemoryRepo('demo')} initialPath="/gastos" />)
  await screen.findByRole('heading', { name: 'Gastos' })
  const label = document.querySelector('[aria-live="polite"]')!.textContent
  await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }))
  expect(document.querySelector('[aria-live="polite"]')!.textContent).not.toBe(label)
})
