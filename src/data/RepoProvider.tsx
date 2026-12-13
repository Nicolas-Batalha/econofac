import { createContext, useContext, type ReactNode } from 'react'
import type { Repository } from './repository'

const RepoContext = createContext<Repository | null>(null)

export function RepoProvider({ repo, children }: { repo: Repository; children: ReactNode }) {
  return <RepoContext.Provider value={repo}>{children}</RepoContext.Provider>
}

export function useRepo(): Repository {
  const r = useContext(RepoContext)
  if (!r) throw new Error('useRepo outside RepoProvider')
  return r
}
