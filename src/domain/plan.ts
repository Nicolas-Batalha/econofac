import { monthKey } from './dates'
import type { Cents, MonthPlan, Transaction } from './types'

/** Splits `total` proportionally to income; leftover cents go to the largest earners first. Zero incomes split equally. */
export function suggestContributions(
  incomes: readonly { memberId: string; income: Cents }[],
  total: Cents,
): { memberId: string; contribution: Cents }[] {
  if (incomes.length === 0) return []
  const sum = incomes.reduce((s, x) => s + Math.max(0, x.income), 0)
  const weights = incomes.map((x) => (sum > 0 ? Math.max(0, x.income) / sum : 1 / incomes.length))
  const base = weights.map((w) => Math.floor(total * w))
  let leftover = total - base.reduce((s, v) => s + v, 0)
  const order = incomes
    .map((x, i) => ({ i, frac: total * weights[i] - base[i], income: x.income }))
    .sort((a, b) => b.frac - a.frac || b.income - a.income || a.i - b.i)
  for (const { i } of order) {
    if (leftover <= 0) break
    base[i] += 1
    leftover -= 1
  }
  return incomes.map((x, i) => ({ memberId: x.memberId, contribution: base[i] }))
}

export interface MonthSummary {
  contributedBy: Record<string, Cents>
  /** Net put into goals this month. */
  saved: Cents
  spent: Cents
  /** Keyed by category id, or "none" for uncategorised expenses. */
  spentByCategory: Record<string, Cents>
  /** spendingLimit − spent; null when the month has no plan. */
  remainingToSpend: Cents | null
}

export function monthSummary(plan: MonthPlan | null, txs: readonly Transaction[], month: string): MonthSummary {
  const contributedBy: Record<string, Cents> = {}
  const spentByCategory: Record<string, Cents> = {}
  let saved = 0
  let spent = 0
  for (const t of txs) {
    if (monthKey(t.date) !== month) continue
    if (t.type === 'deposit' && t.isContribution) {
      contributedBy[t.memberId] = (contributedBy[t.memberId] ?? 0) + t.amount
    } else if (t.type === 'expense') {
      spent += t.amount
      const k = t.categoryId ?? 'none'
      spentByCategory[k] = (spentByCategory[k] ?? 0) + t.amount
    } else if (t.type === 'goal_in') saved += t.amount
    else if (t.type === 'goal_out') saved -= t.amount
  }
  return {
    contributedBy,
    saved,
    spent,
    spentByCategory,
    remainingToSpend: plan ? plan.spendingLimit - spent : null,
  }
}
