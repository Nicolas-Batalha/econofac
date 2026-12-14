import { addMonths, monthKey } from './dates'
import type { Cents, Transaction } from './types'

export interface SpendingRow {
  categoryId: string | null
  total: Cents
  /** 0..1 of the month's total. */
  share: number
}

const isExpenseIn = (t: Transaction, month: string, memberId: string | null) =>
  t.type === 'expense' && monthKey(t.date) === month && (memberId == null || t.memberId === memberId)

/** A month's expenses grouped by category, largest first. Uncategorised expenses share the `null` row. */
export function spendingByCategory(txs: Transaction[], month: string, memberId: string | null): { total: Cents; rows: SpendingRow[] } {
  const sums = new Map<string | null, Cents>()
  for (const t of txs) if (isExpenseIn(t, month, memberId)) sums.set(t.categoryId, (sums.get(t.categoryId) ?? 0) + t.amount)
  const total = [...sums.values()].reduce((a, b) => a + b, 0)
  const rows = [...sums.entries()]
    .filter(([, v]) => v > 0)
    .map(([categoryId, v]) => ({ categoryId, total: v, share: v / total }))
    .sort((a, b) => b.total - a.total || String(a.categoryId).localeCompare(String(b.categoryId)))
  return { total, rows }
}

/** Relative change from the previous month; null when there is nothing to compare against. */
export function monthDelta(current: Cents, previous: Cents): number | null {
  return previous > 0 ? (current - previous) / previous : null
}

/** Mean spending in a category over the n months before `month`; months without spending count as zero. */
export function categoryAverage(txs: Transaction[], categoryId: string | null, month: string, memberId: string | null, n = 3): Cents {
  const months = new Set(Array.from({ length: n }, (_, i) => addMonths(month, -(i + 1))))
  const sum = txs
    .filter((t) => t.type === 'expense' && t.categoryId === categoryId && months.has(monthKey(t.date)) && (memberId == null || t.memberId === memberId))
    .reduce((a, t) => a + t.amount, 0)
  return Math.round(sum / n)
}

/** One category's expenses in a month, newest first. */
export function expensesOf(txs: Transaction[], categoryId: string | null, month: string, memberId: string | null): Transaction[] {
  return txs
    .filter((t) => isExpenseIn(t, month, memberId) && t.categoryId === categoryId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
}
