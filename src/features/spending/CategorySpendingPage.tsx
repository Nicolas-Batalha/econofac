import { useMemo } from 'react'
import { useParams } from 'react-router'
import { PageHeader } from '../../app/chrome'
import { capitalize, monthLabel } from '../../domain/dates'
import { formatBRL } from '../../domain/money'
import { categoryAverage, expensesOf } from '../../domain/spending'
import { useCategories, useTransactions } from '../../data/queries'
import { EmptyState } from '../../ui/controls'
import { Icon } from '../../ui/Icon'
import { colorOf } from '../palette'
import { TransactionRow } from '../transactions/TransactionRow'
import s from './spending.module.css'
import { NO_CATEGORY, useSpendingFilters } from './useSpendingFilters'

export function CategorySpendingPage() {
  const { categoryId: routeId = NO_CATEGORY } = useParams()
  const { month, memberId, query } = useSpendingFilters()
  const txs = useTransactions().data
  const categories = useCategories().data
  const back = `/gastos${query}`

  const categoryId = routeId === NO_CATEGORY ? null : routeId
  const index = categories?.findIndex((c) => c.id === categoryId) ?? -1
  const category = categories?.[index]

  const list = useMemo(() => expensesOf(txs ?? [], categoryId, month, memberId), [txs, categoryId, month, memberId])
  const average = useMemo(() => categoryAverage(txs ?? [], categoryId, month, memberId), [txs, categoryId, month, memberId])

  if (!txs || !categories) return <PageHeader title="Gastos" back={back} />
  if (categoryId && !category)
    return (
      <>
        <PageHeader title="Gastos" back={back} />
        <EmptyState icon="warning" title="Categoria não encontrada." />
      </>
    )

  const total = list.reduce((sum, t) => sum + t.amount, 0)
  return (
    <>
      <PageHeader title={category?.name ?? 'Sem categoria'} back={back} />
      <section className={s.detail} aria-label="Resumo da categoria">
        <span className={s.badge} style={{ background: colorOf(category, index) }}>
          <Icon name={category?.icon ?? 'dots'} size={22} />
        </span>
        <div>
          <span className={s.totalLabel}>{capitalize(monthLabel(month, true))}</span>
          <strong className={`${s.total} num`} style={{ display: 'block' }}>
            {formatBRL(total)}
          </strong>
          <span className={s.share}>Média dos últimos 3 meses: {formatBRL(average)}</span>
        </div>
      </section>
      {list.length === 0 ? (
        <EmptyState icon="pie" title="Nenhum gasto nesta categoria neste mês." />
      ) : (
        <div className={s.txList}>
          {list.map((t) => (
            <TransactionRow key={t.id} tx={t} />
          ))}
        </div>
      )}
    </>
  )
}
