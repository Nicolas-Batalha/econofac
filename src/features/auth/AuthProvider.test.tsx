import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { MemoryRepo } from '../../data/memoryRepo'
import { RepoProvider } from '../../data/RepoProvider'
import { AuthProvider } from './AuthProvider'

test('auth events for the same user (token refresh) keep the cache', async () => {
  const repo = new MemoryRepo('demo')
  let fire: (id: string | null) => void = () => {}
  repo.onAuthChange = (cb) => {
    fire = cb
    return () => {}
  }
  const qc = new QueryClient()
  qc.setQueryData(['goals'], ['cached'])
  render(
    <QueryClientProvider client={qc}>
      <RepoProvider repo={repo}>
        <AuthProvider>
          <span />
        </AuthProvider>
      </RepoProvider>
    </QueryClientProvider>,
  )
  await act(async () => {})
  act(() => fire('m_eu'))
  expect(qc.getQueryData(['goals'])).toEqual(['cached'])
  act(() => fire(null))
  expect(qc.getQueryData(['goals'])).toBeUndefined()
})
