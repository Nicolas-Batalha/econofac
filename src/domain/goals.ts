import { addMonths, monthsUntil } from './dates'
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

export interface YearPlan {
  year: number
  total: Cents
  /** Calendar months of this year with something to set aside. */
  months: number
  byGoal: { goalId: string; amount: Cents }[]
}

/**
 * How much to set aside per calendar year so every dated goal is reached on time.
 * Each goal saves `perMonth` from the current month up to the month before its deadline;
 * the last month takes whatever is left, so the sum is always exactly what is missing.
 */
export function yearlyPlan(goals: Goal[], savedByGoal: Record<string, Cents>, today: string): { years: YearPlan[]; undated: string[] } {
  const startMonth = today.slice(0, 7)
  const perYear = new Map<number, { amounts: Map<string, Cents>; months: Set<string> }>()
  const undated: string[] = []

  for (const g of goals) {
    const p = goalProgress(g, savedByGoal[g.id] ?? 0, today)
    if (p.remaining <= 0) continue
    if (p.monthsLeft == null || p.perMonth == null) {
      undated.push(g.id)
      continue
    }
    const n = Math.max(1, p.monthsLeft)
    let left = p.remaining
    for (let i = 0; i < n && left > 0; i++) {
      const month = addMonths(startMonth, i)
      const amount = i < n - 1 ? Math.min(p.perMonth, left) : left
      left -= amount
      const year = Number(month.slice(0, 4))
      const bucket = perYear.get(year) ?? { amounts: new Map(), months: new Set() }
      bucket.amounts.set(g.id, (bucket.amounts.get(g.id) ?? 0) + amount)
      bucket.months.add(month)
      perYear.set(year, bucket)
    }
  }

  const years = [...perYear.entries()]
    .sort(([a], [b]) => a - b)
    .map(([year, b]) => {
      const byGoal = [...b.amounts.entries()].map(([goalId, amount]) => ({ goalId, amount }))
      return { year, total: byGoal.reduce((s, x) => s + x.amount, 0), months: b.months.size, byGoal }
    })
  return { years, undated }
}
