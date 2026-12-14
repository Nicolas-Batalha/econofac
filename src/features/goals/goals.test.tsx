import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { App } from '../../app/App'
import { MemoryRepo } from '../../data/memoryRepo'
import { goal } from '../../domain/fixtures'
import { goalProgress } from '../../domain/goals'
import { paceText, weddingTotals } from './goalText'

test('weddingTotals', () => {
  expect(weddingTotals([{ price: 100, bought: true }, { price: 300, bought: false }])).toEqual({ planned: 400, bought: 100 })
})

test('pace text', () => {
  const g = goal({ target: 1000, deadline: '2027-06-30' })
  expect(paceText(g, goalProgress(g, 400, '2026-12-13'))).toBe('Guardem R$ 1,00 por mês até jun/2027')
  expect(paceText(g, goalProgress(g, 1000, '2026-12-13'))).toBe('Meta alcançada')
  expect(paceText(goal({ target: 0 }), goalProgress(goal({ target: 0 }), 0, '2026-12-13'))).toBeNull()
})

test('ticking a wedding item updates the bought total', async () => {
  const repo = new MemoryRepo('demo')
  const casamento = (await repo.listGoals()).find((g) => g.icon === 'rings')!
  render(<App repo={repo} initialPath={`/metas/${casamento.id}`} />)
  expect(await screen.findByText('Comprado R$ 3.800,00')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('checkbox', { name: 'Buffet comprado' }))
  expect(await screen.findByText('Comprado R$ 18.800,00')).toBeInTheDocument()
})

test('creating a goal adds it to the list', async () => {
  const repo = new MemoryRepo('demo')
  render(<App repo={repo} initialPath="/metas" />)
  await userEvent.click(await screen.findByRole('button', { name: 'Nova meta' }))
  await userEvent.type(screen.getByLabelText('Nome'), 'Lua de mel')
  await userEvent.click(screen.getByRole('radio', { name: 'Viagem' }))
  await userEvent.type(screen.getByLabelText('Quanto precisam juntar'), '8.000')
  await userEvent.click(screen.getByRole('button', { name: 'Criar meta' }))
  expect(await screen.findByText('Lua de mel')).toBeInTheDocument()
  expect((await repo.listGoals()).find((g) => g.name === 'Lua de mel')).toMatchObject({ target: 800000, icon: 'plane' })
})

test('Metas shows the plan per year, and goals without a date apart', async () => {
  render(<App repo={new MemoryRepo('demo')} initialPath="/metas" />)
  const section = await screen.findByRole('region', { name: 'Plano por ano' })
  const thisYear = new Date().getFullYear()
  expect(within(section).getByRole('heading', { name: String(thisYear + 1) })).toBeInTheDocument()
  expect(within(section).getAllByText(/por mês/).length).toBeGreaterThan(0)
  expect(within(section).getByText(/Móveis/)).toBeInTheDocument()
  expect(within(section).getByText(/sem prazo/i)).toBeInTheDocument()
})
