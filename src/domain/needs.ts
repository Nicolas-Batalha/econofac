import type { Cents, NeedItem } from './types'

const KEEP_BOUGHT_MS = 30 * 24 * 60 * 60 * 1000

/** What the list shows: pending items oldest first, then recent purchases newest first. */
export function visibleItems(items: NeedItem[], now: Date): NeedItem[] {
  const cutoff = now.getTime() - KEEP_BOUGHT_MS
  const pending = items.filter((i) => !i.boughtAt).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const bought = items
    .filter((i) => i.boughtAt && new Date(i.boughtAt).getTime() >= cutoff)
    .sort((a, b) => (b.boughtAt ?? '').localeCompare(a.boughtAt ?? ''))
  return [...pending, ...bought]
}

/** Pending count and the estimated cost of the pending items that have a price. */
export function needsSummary(items: NeedItem[]): { pending: number; estimate: Cents; priced: number } {
  const pending = items.filter((i) => !i.boughtAt)
  const priced = pending.filter((i) => i.price != null)
  return { pending: pending.length, estimate: priced.reduce((s, i) => s + (i.price ?? 0), 0), priced: priced.length }
}
