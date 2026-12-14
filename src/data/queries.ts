import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { computeBalances } from '../domain/balances'
import { useRepo } from './RepoProvider'
import type {
  CategoryInput, GoalInput, MemberUpdate, MonthPlanInput, NeedItemInput, NeedListInput, Repository, Table, TransactionInput, WeddingItemInput,
} from './repository'

export const keys = {
  me: ['me'] as const,
  couple: ['couple'] as const,
  members: ['members'] as const,
  goals: ['goals'] as const,
  categories: ['categories'] as const,
  transactions: ['transactions'] as const,
  monthPlan: (month: string) => ['monthPlan', month] as const,
  monthPlans: ['monthPlan'] as const,
  wedding: ['wedding'] as const,
  needLists: ['needLists'] as const,
  needItems: ['needItems'] as const,
}

const tableKeys: Record<Table, QueryKey[]> = {
  transactions: [keys.transactions],
  goals: [keys.goals],
  categories: [keys.categories],
  month_plans: [keys.monthPlans],
  wedding_items: [keys.wedding],
  members: [keys.members, keys.me],
  couples: [keys.couple],
  need_lists: [keys.needLists],
  need_items: [keys.needItems],
}

export const useMe = () => {
  const repo = useRepo()
  return useQuery({ queryKey: keys.me, queryFn: () => repo.getMe() })
}
export const useCouple = () => {
  const repo = useRepo()
  return useQuery({ queryKey: keys.couple, queryFn: () => repo.getCouple() })
}
export const useMembers = () => {
  const repo = useRepo()
  return useQuery({ queryKey: keys.members, queryFn: () => repo.listMembers() })
}
export const useGoals = () => {
  const repo = useRepo()
  return useQuery({ queryKey: keys.goals, queryFn: () => repo.listGoals() })
}
export const useCategories = () => {
  const repo = useRepo()
  return useQuery({ queryKey: keys.categories, queryFn: () => repo.listCategories() })
}
export const useTransactions = () => {
  const repo = useRepo()
  return useQuery({ queryKey: keys.transactions, queryFn: () => repo.listTransactions() })
}
export const useMonthPlan = (month: string) => {
  const repo = useRepo()
  return useQuery({ queryKey: keys.monthPlan(month), queryFn: () => repo.getMonthPlan(month) })
}
export const useWeddingItems = () => {
  const repo = useRepo()
  return useQuery({ queryKey: keys.wedding, queryFn: () => repo.listWeddingItems() })
}

export const useNeedLists = () => {
  const repo = useRepo()
  return useQuery({ queryKey: keys.needLists, queryFn: () => repo.listNeedLists() })
}
export const useNeedItems = () => {
  const repo = useRepo()
  return useQuery({ queryKey: keys.needItems, queryFn: () => repo.listNeedItems() })
}

export function useBalances() {
  const { data } = useTransactions()
  return useMemo(() => (data ? computeBalances(data) : null), [data])
}

function useRepoMutation<A, R>(fn: (repo: Repository, arg: A) => Promise<R>, invalidate: QueryKey[]) {
  const repo = useRepo()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (arg: A) => fn(repo, arg),
    onSuccess: () => Promise.all(invalidate.map((queryKey) => qc.invalidateQueries({ queryKey }))),
  })
}

export const useSaveTransaction = () => useRepoMutation((r, t: TransactionInput) => r.saveTransaction(t), [keys.transactions])
export const useDeleteTransaction = () => useRepoMutation((r, id: string) => r.deleteTransaction(id), [keys.transactions])
export const useSaveGoal = () => useRepoMutation((r, g: GoalInput) => r.saveGoal(g), [keys.goals])
export const useDeleteGoal = () => useRepoMutation((r, id: string) => r.deleteGoal(id), [keys.goals, keys.transactions])
export const useSaveCategory = () => useRepoMutation((r, c: CategoryInput) => r.saveCategory(c), [keys.categories])
export const useDeleteCategory = () => useRepoMutation((r, id: string) => r.deleteCategory(id), [keys.categories, keys.transactions])
export const useSaveMonthPlan = () => useRepoMutation((r, p: MonthPlanInput) => r.saveMonthPlan(p), [keys.monthPlans])
export const useSaveWeddingItem = () => useRepoMutation((r, w: WeddingItemInput) => r.saveWeddingItem(w), [keys.wedding])
export const useDeleteWeddingItem = () => useRepoMutation((r, id: string) => r.deleteWeddingItem(id), [keys.wedding])
export const useSaveNeedList = () => useRepoMutation((r, l: NeedListInput) => r.saveNeedList(l), [keys.needLists])
export const useDeleteNeedList = () => useRepoMutation((r, id: string) => r.deleteNeedList(id), [keys.needLists, keys.needItems])
export const useSaveNeedItem = () => useRepoMutation((r, i: NeedItemInput) => r.saveNeedItem(i), [keys.needItems])
export const useDeleteNeedItem = () => useRepoMutation((r, id: string) => r.deleteNeedItem(id), [keys.needItems])
export const useUpdateMe = () => useRepoMutation((r, p: MemberUpdate) => r.updateMe(p), [keys.me, keys.members])

/** Keeps every open screen fresh when the partner changes something on their phone. */
export function useRealtimeSync(enabled: boolean) {
  const repo = useRepo()
  const qc = useQueryClient()
  useEffect(() => {
    if (!enabled) return
    return repo.subscribe((table) => {
      for (const queryKey of tableKeys[table]) void qc.invalidateQueries({ queryKey })
    })
  }, [repo, qc, enabled])
}
