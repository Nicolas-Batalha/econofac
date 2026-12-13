import { monthsUntil } from './dates'
import type { Cents, Goal } from './types'

export interface GoalProgress {
  saved: Cents
  remaining: Cents
  /** 0..1 */
  ratio: number
  /** Months left before the deadline month; null without deadline. */
  monthsLeft: number | null
  /** What to set aside per month to make it; null without deadline. */
  perMonth: Cents | null
}

export function goalProgress(goal: Goal, saved: Cents, today: string): GoalProgress {
  const remaining = Math.max(0, goal.target - saved)
  const ratio = goal.target <= 0 ? 1 : Math.min(1, Math.max(0, saved / goal.target))
  if (!goal.deadline) return { saved, remaining, ratio, monthsLeft: null, perMonth: null }
  const monthsLeft = Math.max(0, monthsUntil(today, goal.deadline))
  const perMonth = monthsLeft === 0 ? remaining : Math.ceil(remaining / monthsLeft)
  return { saved, remaining, ratio, monthsLeft, perMonth }
}
