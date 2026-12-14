import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router'
import { createRepo } from '../data/createRepo'
import type { Repository } from '../data/repository'
import { RepoProvider } from '../data/RepoProvider'
import { AuthPage } from '../features/auth/AuthPage'
import { AuthProvider } from '../features/auth/AuthProvider'
import { CouplePage } from '../features/couple/CouplePage'
import { GoalDetailPage } from '../features/goals/GoalDetailPage'
import { GoalsPage } from '../features/goals/GoalsPage'
import { CategorySpendingPage } from '../features/spending/CategorySpendingPage'
import { NeedsPage } from '../features/needs/NeedsPage'
import { SpendingPage } from '../features/spending/SpendingPage'
import { HistoryPage } from '../features/history/HistoryPage'
import { HomePage } from '../features/home/HomePage'
import { MonthPage } from '../features/month/MonthPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { AppShell, NoCoupleOnly, PublicOnly, RequireAuth } from './Guards'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnly />}>
        <Route path="/entrar" element={<AuthPage />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route element={<NoCoupleOnly />}>
          <Route path="/casal" element={<CouplePage />} />
        </Route>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="metas" element={<GoalsPage />} />
          <Route path="metas/:id" element={<GoalDetailPage />} />
          <Route path="mes" element={<MonthPage />} />
          <Route path="gastos" element={<SpendingPage />} />
          <Route path="gastos/:categoryId" element={<CategorySpendingPage />} />
          <Route path="precisamos" element={<NeedsPage />} />
          <Route path="historico" element={<HistoryPage />} />
          <Route path="ajustes" element={<SettingsPage />} />
          <Route path="*" element={<HomePage />} />
        </Route>
      </Route>
    </Routes>
  )
}

interface ProvidersProps {
  repo: Repository
  children: ReactNode
  /** Tests pass a path to use an in-memory router. */
  initialPath?: string
}

export function AppProviders({ repo, children, initialPath }: ProvidersProps) {
  const [qc] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true } } }),
  )
  const Router = initialPath ? MemoryRouter : BrowserRouter
  const routerProps = initialPath ? { initialEntries: [initialPath] } : {}
  return (
    <QueryClientProvider client={qc}>
      <RepoProvider repo={repo}>
        <AuthProvider>
          <Router {...routerProps}>{children}</Router>
        </AuthProvider>
      </RepoProvider>
    </QueryClientProvider>
  )
}

export function App({ repo, initialPath }: { repo?: Repository; initialPath?: string }) {
  const [r] = useState(() => repo ?? createRepo())
  return (
    <AppProviders repo={r} initialPath={initialPath}>
      <AppRoutes />
    </AppProviders>
  )
}
