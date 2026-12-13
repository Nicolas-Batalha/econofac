import { Navigate, Outlet } from 'react-router'
import { useMe, useRealtimeSync } from '../data/queries'
import { useAuth } from '../features/auth/AuthProvider'
import { TxSheetProvider } from '../features/transactions/TxSheetContext'
import { BottomNav, Splash } from './chrome'
import s from './layout.module.css'

export function PublicOnly() {
  const { userId } = useAuth()
  if (userId === undefined) return <Splash />
  return userId ? <Navigate to="/" replace /> : <Outlet />
}

export function RequireAuth() {
  const { userId } = useAuth()
  if (userId === undefined) return <Splash />
  return userId ? <Outlet /> : <Navigate to="/entrar" replace />
}

/** Signed in but not yet in a couple → onboarding; already in one → app. */
export function NoCoupleOnly() {
  const me = useMe()
  if (me.isPending) return <Splash />
  return me.data ? <Navigate to="/" replace /> : <Outlet />
}

export function AppShell() {
  const me = useMe()
  useRealtimeSync(Boolean(me.data))
  if (me.isPending) return <Splash />
  if (!me.data) return <Navigate to="/casal" replace />
  return (
    <TxSheetProvider>
      <main className={s.app}>
        <Outlet />
      </main>
      <BottomNav />
    </TxSheetProvider>
  )
}
