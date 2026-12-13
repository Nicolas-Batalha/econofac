import { useMemo, useState } from 'react'
import { PageHeader } from '../../app/chrome'
import { dayLabel, monthKey, todayISO } from '../../domain/dates'
import { formatBRL } from '../../domain/money'
import type { Transaction, TxType } from '../../domain/types'
import { useMembers, useTransactions } from '../../data/queries'
import { ChipGroup, EmptyState } from '../../ui/controls'
import { TransactionRow } from '../transactions/TransactionRow'
import s from './history.module.css'
import { MonthSwitcher } from './MonthSwitcher'

type TypeFilter = 'all' | TxType

export function HistoryPage() {
  const thisMonth = monthKey(todayISO())
  const [month, setMonth] = useState(thisMonth)
  const [type, setType] = useState<TypeFilter>('all')
  const [who, setWho] = useState<string>('all')
  const txs = useTransactions().data
  const members = useMembers().data ?? []

  const days = useMemo(() => {
    const groups = new Map<string, Transaction[]>()
    for (const t of txs ?? []) {
      if (monthKey(t.date) !== month) continue
      if (type !== 'all' && t.type !== type) continue
      if (who !== 'all' && t.memberId !== who) continue
      const list = groups.get(t.date) ?? []
      list.push(t)
      groups.set(t.date, list)
    }
    return [...groups.entries()]
  }, [txs, month, type, who])

  return (
    <>
      <PageHeader title="Histórico" />
      <div className={s.filters}>
        <MonthSwitcher month={month} onChange={setMonth} max={thisMonth} />
        <ChipGroup
          label="Tipo"
          value={type}
          onChange={setType}
          options={[
            { value: 'all', label: 'Tudo' },
            { value: 'expense', label: 'Gastos' },
            { value: 'deposit', label: 'Depósitos' },
            { value: 'goal_in', label: 'Guardado' },
            { value: 'goal_out', label: 'Tirado' },
          ]}
        />
        {members.length > 1 && (
          <ChipGroup
            label="Pessoa"
            value={who}
            onChange={setWho}
            options={[{ value: 'all', label: 'Os dois' }, ...members.map((m) => ({ value: m.id, label: m.name }))]}
          />
        )}
      </div>
      {txs && days.length === 0 && <EmptyState icon="list" title="Nenhuma movimentação neste filtro" />}
      {days.map(([date, list]) => {
        const net = list.reduce((sum, t) => sum + (t.type === 'deposit' ? t.amount : t.type === 'expense' ? -t.amount : 0), 0)
        return (
          <section key={date} aria-label={dayLabel(date)}>
            <h2 className={s.day}>
              <span>{dayLabel(date)}</span>
              {net !== 0 && <span>{formatBRL(net)}</span>}
            </h2>
            {list.map((t) => (
              <TransactionRow key={t.id} tx={t} showDate={false} />
            ))}
          </section>
        )
      })}
    </>
  )
}
