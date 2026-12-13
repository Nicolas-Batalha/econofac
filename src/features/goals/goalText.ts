import { shortMonthYear } from '../../domain/dates'
import type { GoalProgress } from '../../domain/goals'
import { formatBRL } from '../../domain/money'
import type { Cents, Goal } from '../../domain/types'

/** One line telling the couple how they are pacing toward a goal. */
export function paceText(goal: Goal, p: GoalProgress): string | null {
  if (goal.target <= 0) return null
  if (p.remaining === 0) return 'Meta alcançada'
  if (!goal.deadline || p.perMonth == null) return null
  if (p.monthsLeft === 0) return `Faltam ${formatBRL(p.remaining)} para ${shortMonthYear(goal.deadline)}`
  return `Guardem ${formatBRL(p.perMonth)} por mês até ${shortMonthYear(goal.deadline)}`
}

export function weddingTotals(items: { price: Cents; bought: boolean }[]) {
  const planned = items.reduce((t, i) => t + i.price, 0)
  const bought = items.filter((i) => i.bought).reduce((t, i) => t + i.price, 0)
  return { planned, bought }
}
