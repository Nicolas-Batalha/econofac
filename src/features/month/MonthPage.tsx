import { useState } from 'react'
import { PageHeader } from '../../app/chrome'
import { addMonths, monthKey, monthLabel, todayISO } from '../../domain/dates'
import { monthSummary } from '../../domain/plan'
import { useCategories, useMembers, useMonthPlan, useTransactions } from '../../data/queries'
import { Button } from '../../ui/controls'
import { MonthSwitcher } from '../history/MonthSwitcher'
import { MonthProgress } from './MonthProgress'
import s from './month.module.css'
import { PlanEditor } from './PlanEditor'

export function MonthPage() {
  const [month, setMonth] = useState(monthKey(todayISO()))
  const plan = useMonthPlan(month)
  const previous = useMonthPlan(addMonths(month, -1)).data ?? null
  const txs = useTransactions().data
  const members = useMembers().data ?? []
  const categories = useCategories().data ?? []
  const [editing, setEditing] = useState(false)

  const summary = txs ? monthSummary(plan.data ?? null, txs, month) : null

  return (
    <>
      <PageHeader title="Mês" />
      <MonthSwitcher month={month} onChange={setMonth} />

      {plan.isSuccess && !plan.data && (
        <div className={`${s.empty} ${s.block}`}>
          <h2 style={{ fontSize: 'var(--t-20)' }}>Ainda sem plano para {monthLabel(month)}</h2>
          <p>Digam quanto cada um ganhou, quanto vai para o casal e quanto podem gastar.</p>
          {previous && <p>Vamos começar com os valores de {monthLabel(addMonths(month, -1))}.</p>}
          <Button onClick={() => setEditing(true)}>Planejar {monthLabel(month)}</Button>
        </div>
      )}

      {plan.data && summary && (
        <>
          <div className={s.block} style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'var(--s-3)' }}>
            <button type="button" className={s.link} onClick={() => setEditing(true)}>
              Editar plano
            </button>
          </div>
          <MonthProgress plan={plan.data} summary={summary} members={members} categories={categories} />
        </>
      )}

      {editing && (
        <PlanEditor
          month={month}
          base={plan.data ?? previous}
          members={members}
          categories={categories}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  )
}
