import { useQueryClient } from '@tanstack/react-query'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useRepo } from '../../data/RepoProvider'

interface AuthState {
  /** undefined while the stored session is being read */
  userId: string | null | undefined
}

const AuthContext = createContext<AuthState>({ userId: undefined })

export function AuthProvider({ children }: { children: ReactNode }) {
  const repo = useRepo()
  const qc = useQueryClient()
  const [userId, setUserId] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    let alive = true
    void repo.getSessionUserId().then((id) => alive && setUserId(id))
    const off = repo.onAuthChange((id) => {
      qc.clear()
      setUserId(id)
    })
    return () => {
      alive = false
      off()
    }
  }, [repo, qc])

  return <AuthContext.Provider value={{ userId }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
