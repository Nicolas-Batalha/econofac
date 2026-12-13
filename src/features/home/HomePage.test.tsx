import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { App } from '../../app/App'
import { computeBalances } from '../../domain/balances'
import { formatBRL } from '../../domain/money'
import { MemoryRepo } from '../../data/memoryRepo'

test('home shows the couple balance and goals', async () => {
  const repo = new MemoryRepo('demo')
  const total = computeBalances(await repo.listTransactions()).total
  render(<App repo={repo} initialPath="/" />)
  expect(await screen.findByLabelText(formatBRL(total))).toBeInTheDocument()
  expect(await screen.findByRole('progressbar', { name: /Casamento/ })).toBeInTheDocument()
  expect(screen.getByText('Pode gastar')).toBeInTheDocument()
})

test('negative free balance shows a warning', async () => {
  const repo = new MemoryRepo()
  await repo.signUp('a@x.com', 'secret1')
  await repo.createCouple('Nós', 'Ana')
  const me = (await repo.getMe())!
  const [casa] = await repo.listGoals()
  const base = { categoryId: null, memberId: me.id, date: '2026-12-01', note: null, isContribution: false }
  await repo.saveTransaction({ ...base, type: 'deposit', amount: 1000, goalId: null })
  await repo.saveTransaction({ ...base, type: 'goal_in', amount: 1000, goalId: casa.id })
  await repo.saveTransaction({ ...base, type: 'expense', amount: 100, goalId: null })
  render(<App repo={repo} initialPath="/" />)
  expect(await screen.findByText(/Os gastos passaram do saldo livre/)).toBeInTheDocument()
})
