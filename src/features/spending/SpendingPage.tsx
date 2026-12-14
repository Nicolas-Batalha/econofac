import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useMemo, useRef } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '../../app/chrome'
import { addMonths, monthLabel } from '../../domain/dates'
import { formatBRL } from '../../domain/money'
import { monthDelta, spendingByCategory } from '../../domain/spending'
import { useCategories, useMembers, useTransactions } from '../../data/queries'
import { ChipGroup, EmptyState } from '../../ui/controls'
import { DonutChart } from '../../ui/DonutChart'
import { Icon } from '../../ui/Icon'
import { ease, reducedMotion } from '../../ui/motion'
import { MonthSwitcher } from '../history/MonthSwitcher'
import { colorOf } from '../palette'
import s from './spending.module.css'
import { NO_CATEGORY, useSpendingFilters } from './useSpendingFilters'

const ALL = 'all'

export function SpendingPage() {
  const { month, thisMonth, memberId, setMonth, setMemberId, query } = useSpendingFilters()
  const txs = useTransactions().data
  const categories = useCategories().data ?? []
  const members = useMembers().data ?? []
  const list = useRef<HTMLUListElement>(null)

  const { total, rows } = useMemo(() => spendingByCategory(txs ?? [], month, memberId), [txs, month, memberId])
  const previous = useMemo(() => spendingByCategory(txs ?? [], addMonths(month, -1), memberId).total, [txs, month, memberId])
  const delta = monthDelta(total, previous)
  const items = rows.map((r) => {
    const index = categories.findIndex((c) => c.id === r.categoryId)
    const category = categories[index]
    return {
      ...r,
      key: r.categoryId ?? NO_CATEGORY,
      name: category?.name ?? 'Sem categoria',
      icon: category?.icon ?? 'dots',
      color: colorOf(category, index),
    }
  })

  useGSAP(
    () => {
      if (reducedMotion() || !list.current) return
      gsap.from(list.current.children, { y: 8, autoAlpha: 0, duration: 0.35, stagger: 0.05, ease: ease.out })
    },
    { dependencies: [month, memberId, rows.length], scope: list },
  )

  return (
    <>
      <PageHeader
        title="Gastos"
        action={
          <Link to="/historico" className={s.allLink}>
            Ver todas
          </Link>
        }
      />
      <div className={s.filters}>
        <MonthSwitcher month={month} onChange={setMonth} max={thisMonth} />
        {members.length > 1 && (
          <ChipGroup
            label="Pessoa"
            value={memberId ?? ALL}
            onChange={(v) => setMemberId(v === ALL ? null : v)}
            options={[{ value: ALL, label: 'Os dois' }, ...members.map((m) => ({ value: m.id, label: m.name }))]}
          />
        )}
      </div>

      {!txs ? null : total === 0 ? (
        <EmptyState icon="pie" title="Nenhum gasto neste mês.">
          <p>Toque no + e escolha “Gasto” para lançar.</p>
        </EmptyState>
      ) : (
        <>
          <section className={s.summary} aria-label="Resumo do mês">
            <div className={s.donut}>
              <DonutChart
                label={`Gastos por categoria em ${monthLabel(month)}: ${formatBRL(total)}`}
                slices={items.map((i) => ({ id: i.key, value: i.total, color: i.color }))}
              />
              <div className={s.donutCenter}>
                <span className={s.totalLabel}>Total</span>
                <strong className={`${s.total} num`}>{formatBRL(total)}</strong>
                {delta != null && (
                  <span className={delta > 0 ? s.up : s.down}>
                    {delta > 0 ? '▲' : '▼'} {Math.abs(Math.round(delta * 100))}% vs {monthLabel(addMonths(month, -1)).slice(0, 3)}
                  </span>
                )}
              </div>
            </div>
          </section>

          <ul ref={list} className={s.rows}>
            {items.map((i) => (
              <li key={i.key}>
                <Link to={`/gastos/${i.key}${query}`} className={s.row}>
                  <span className={s.badge} style={{ background: i.color }}>
                    <Icon name={i.icon} size={20} />
                  </span>
                  <span className={s.name}>{i.name}</span>
                  <span className={s.amounts}>
                    <span className="num">{formatBRL(i.total)}</span>
                    <span className={s.share}>{Math.round(i.share * 100)}%</span>
                  </span>
                  <Icon name="chevronRight" size={18} className={s.chev} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
