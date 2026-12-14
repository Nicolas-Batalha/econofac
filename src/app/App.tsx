import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense, useState, type ReactNode } from 'react'
import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router'
import { createRepo } from '../data/createRepo'
import type { Repository } from '../data/repository'
import { RepoProvider } from '../data/RepoProvider'
import { AuthPage } from '../features/auth/AuthPage'
import { AuthProvider } from '../features/auth/AuthProvider'
import { HomePage } from '../features/home/HomePage'
import { AppShell, NoCoupleOnly, PublicOnly, RequireAuth } from './Guards'

/* Screens load on first visit so the first paint only carries Início and the sign-in page. */
const CouplePage = lazy(() => import('../features/couple/CouplePage').then((m) => ({ default: m.CouplePage })))
const GoalDetailPage = lazy(() => import('../features/goals/GoalDetailPage').then((m) => ({ default: m.GoalDetailPage })))
const GoalsPage = lazy(() => import('../features/goals/GoalsPage').then((m) => ({ default: m.GoalsPage })))
const CategorySpendingPage = lazy(() =>
  import('../features/spending/CategorySpendingPage').then((m) => ({ default: m.CategorySpendingPage })),
)
const NeedsPage = lazy(() => import('../features/needs/NeedsPage').then((m) => ({ default: m.NeedsPage })))
const SpendingPage = lazy(() => import('../features/spending/SpendingPage').then((m) => ({ default: m.SpendingPage })))
const HistoryPage = lazy(() => import('../features/history/HistoryPage').then((m) => ({ default: m.HistoryPage })))
const MonthPage = lazy(() => import('../features/month/MonthPage').then((m) => ({ default: m.MonthPage })))
const SettingsPage = lazy(() => import('../features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })))

export function AppRoutes() {
  return (
    <Suspense fallback={null}>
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
    </Suspense>
  )
}

interface ProvidersProps {
  repo: Repository
  children: ReactNode
  /** Tests pass a path to use an in-memory router. */
  initialPath?: string
}

export function AppProviders({ repo, children, initialPath }: ProvidersProps) {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true } } }))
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
