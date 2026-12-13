import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { MemoryRepo } from '../data/memoryRepo'
import { App } from './App'

test('signed out goes to the sign-in page', async () => {
  render(<App repo={new MemoryRepo()} initialPath="/" />)
  expect(await screen.findByRole('heading', { name: /O dinheiro de vocês dois/ })).toBeInTheDocument()
})

test('joining with an unknown code shows a clear error', async () => {
  const repo = new MemoryRepo()
  await repo.signUp('a@x.com', 'secret1')
  render(<App repo={repo} initialPath="/" />)
  await userEvent.click(await screen.findByRole('radio', { name: 'Tenho um código' }))
  await userEvent.type(screen.getByLabelText('Seu nome'), 'Bia')
  await userEvent.type(screen.getByLabelText('Código de convite'), 'zzzzzz')
  await userEvent.click(screen.getByRole('button', { name: 'Entrar no espaço' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Código não encontrado. Confira com seu par.')
})

test('creating a couple opens the app', async () => {
  const repo = new MemoryRepo()
  await repo.signUp('a@x.com', 'secret1')
  render(<App repo={repo} initialPath="/" />)
  await userEvent.type(await screen.findByLabelText('Seu nome'), 'Ana')
  await userEvent.type(screen.getByLabelText('Nome do espaço'), 'Nós')
  await userEvent.click(screen.getByRole('button', { name: 'Criar espaço' }))
  expect(await screen.findByRole('navigation', { name: 'Principal' })).toBeInTheDocument()
})
