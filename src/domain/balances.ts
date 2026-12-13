import type { Cents, Transaction } from './types'

export interface Balances {
  /** Everything in the couple's pot: deposits − expenses. */
  total: Cents
  /** Part of the pot not set aside for any goal. */
  free: Cents
  byGoal: Record<string, Cents>
}

export function computeBalances(txs: readonly Transaction[]): Balances {
  let total = 0
  const byGoal: Record<string, Cents> = {}
  for (const t of txs) {
    if (t.type === 'deposit') total += t.amount
    else if (t.type === 'expense') total -= t.amount
    else if (t.goalId) {
      byGoal[t.goalId] = (byGoal[t.goalId] ?? 0) + (t.type === 'goal_in' ? t.amount : -t.amount)
    }
  }
  const reserved = Object.values(byGoal).reduce((s, v) => s + v, 0)
  return { total, free: total - reserved, byGoal }
}
