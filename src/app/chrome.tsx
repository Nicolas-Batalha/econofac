import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { Icon, type IconName } from '../ui/Icon'
import { useTxSheet } from '../features/transactions/TxSheetContext'
import s from './layout.module.css'

const items: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Início', icon: 'home' },
  { to: '/metas', label: 'Metas', icon: 'target' },
  { to: '/mes', label: 'Mês', icon: 'calendar' },
  { to: '/historico', label: 'Histórico', icon: 'list' },
]

export function BottomNav() {
  const tx = useTxSheet()
  const link = (i: (typeof items)[number]) => (
    <NavLink key={i.to} to={i.to} end={i.to === '/'} className={s.link}>
      <Icon name={i.icon} size={24} />
      {i.label}
    </NavLink>
  )
  return (
    <nav className={s.nav} aria-label="Principal">
      {link(items[0])}
      {link(items[1])}
      <button type="button" className={s.add} onClick={() => tx.open()} aria-label="Nova movimentação">
        <Icon name="plus" size={28} strokeWidth={2.4} />
      </button>
      {link(items[2])}
      {link(items[3])}
    </nav>
  )
}

export function PageHeader({ title, back, action }: { title: string; back?: string; action?: ReactNode }) {
  return (
    <header className={s.header}>
      {back && (
        <Link to={back} className={s.back} aria-label="Voltar">
          <Icon name="chevronLeft" size={22} />
        </Link>
      )}
      <h1 className={s.headerTitle} style={{ flex: 1 }}>
        {title}
      </h1>
      {action}
    </header>
  )
}

export function Splash() {
  return (
    <div className={s.splash} aria-busy="true">
      <img src="/icon.svg" width={64} height={64} alt="Carregando" />
    </div>
  )
}
