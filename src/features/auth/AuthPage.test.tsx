import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { App } from '../../app/App'
import { MemoryRepo } from '../../data/memoryRepo'

test('"Entrar com Google" starts the Google sign-in', async () => {
  const repo = new MemoryRepo()
  const spy = vi.spyOn(repo, 'signInWithGoogle').mockResolvedValue()
  render(<App repo={repo} initialPath="/entrar" />)
  await userEvent.click(await screen.findByRole('button', { name: 'Entrar com Google' }))
  expect(spy).toHaveBeenCalledOnce()
})

test('Google sign-in failure shows a message', async () => {
  const repo = new MemoryRepo()
  vi.spyOn(repo, 'signInWithGoogle').mockRejectedValue(new Error('provider disabled'))
  render(<App repo={repo} initialPath="/entrar" />)
  await userEvent.click(await screen.findByRole('button', { name: 'Entrar com Google' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Algo deu errado. Tente de novo.')
})
