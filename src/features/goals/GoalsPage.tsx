import { useState } from 'react'
import { PageHeader } from '../../app/chrome'
import { todayISO } from '../../domain/dates'
import { goalProgress } from '../../domain/goals'
import { useBalances, useGoals } from '../../data/queries'
import { EmptyState } from '../../ui/controls'
import { Icon } from '../../ui/Icon'
import { GoalCard } from './GoalCard'
import { GoalForm } from './GoalForm'
import { YearlyPlan } from './YearlyPlan'
import s from './goals.module.css'

export function GoalsPage() {
  const today = todayISO()
  const goals = useGoals().data
  const balances = useBalances()
  const [creating, setCreating] = useState(0)

  return (
    <>
      <PageHeader
        title="Metas"
        action={
          <button type="button" className={s.iconBtn} onClick={() => setCreating((n) => n + 1)} aria-label="Nova meta">
            <Icon name="plus" size={22} />
          </button>
        }
      />
      {goals && goals.length === 0 && <EmptyState icon="target" title="Nenhuma meta ainda. Crie a primeira no botão acima." />}
      <div className={s.list}>
        {goals?.map((g, i) => (
          <GoalCard key={g.id} goal={g} index={i} progress={goalProgress(g, balances?.byGoal[g.id] ?? 0, today)} />
        ))}
      </div>
      {goals && goals.length > 0 && <YearlyPlan goals={goals} savedByGoal={balances?.byGoal ?? {}} today={today} />}
      {creating > 0 && (
        <GoalForm key={creating} open onClose={() => setCreating(0)} nextOrder={(goals?.length ?? 0) + 1} />
      )}
    </>
  )
}
