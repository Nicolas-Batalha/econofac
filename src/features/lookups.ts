import { useMemo } from 'react'
import { useCategories, useGoals, useMembers } from '../data/queries'
import type { Category, Goal, Member } from '../domain/types'

/** id → entity maps for rendering rows without repeated finds. */
export function useLookups() {
  const members = useMembers().data
  const goals = useGoals().data
  const categories = useCategories().data
  return useMemo(
    () => ({
      member: new Map<string, Member>((members ?? []).map((m) => [m.id, m])),
      goal: new Map<string, Goal>((goals ?? []).map((g) => [g.id, g])),
      category: new Map<string, Category>((categories ?? []).map((c) => [c.id, c])),
    }),
    [members, goals, categories],
  )
}
