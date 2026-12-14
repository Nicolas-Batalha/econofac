import type { Category, Couple, Goal, Member, MonthPlan, NeedItem, NeedList, Transaction, WeddingItem } from '../domain/types'

/* Row shapes as stored in Postgres (snake_case, bigint cents may come back as number). */
export interface CoupleRow { id: string; name: string; invite_code: string }
export interface MemberRow { id: string; couple_id: string; name: string; color: string }
export interface GoalRow { id: string; couple_id: string; name: string; icon: Goal['icon']; target: number; deadline: string | null; sort_order: number }
export interface CategoryRow { id: string; couple_id: string; name: string; icon: Category['icon']; color: string | null; sort_order: number }
export interface TransactionRow {
  id: string; couple_id: string; type: Transaction['type']; amount: number; category_id: string | null; goal_id: string | null
  member_id: string; date: string; note: string | null; is_contribution: boolean; created_at: string
}
export interface MonthPlanRow {
  id: string; couple_id: string; month: string; savings_target: number; spending_limit: number
  incomes: MonthPlan['incomes']; category_limits: MonthPlan['categoryLimits']
}
export interface WeddingItemRow { id: string; couple_id: string; name: string; price: number; bought: boolean; sort_order: number }

export const toCouple = (r: CoupleRow): Couple => ({ id: r.id, name: r.name, inviteCode: r.invite_code })
export const toMember = (r: MemberRow): Member => ({ id: r.id, coupleId: r.couple_id, name: r.name, color: r.color })
export const toGoal = (r: GoalRow): Goal => ({
  id: r.id, coupleId: r.couple_id, name: r.name, icon: r.icon, target: Number(r.target), deadline: r.deadline, sortOrder: r.sort_order,
})
export const toCategory = (r: CategoryRow): Category => ({ id: r.id, coupleId: r.couple_id, name: r.name, icon: r.icon, color: r.color ?? null, sortOrder: r.sort_order })
export const toTransaction = (r: TransactionRow): Transaction => ({
  id: r.id, coupleId: r.couple_id, type: r.type, amount: Number(r.amount), categoryId: r.category_id, goalId: r.goal_id,
  memberId: r.member_id, date: r.date, note: r.note, isContribution: r.is_contribution, createdAt: r.created_at,
})
export const toMonthPlan = (r: MonthPlanRow): MonthPlan => ({
  id: r.id, coupleId: r.couple_id, month: r.month, savingsTarget: Number(r.savings_target), spendingLimit: Number(r.spending_limit),
  incomes: r.incomes ?? [], categoryLimits: r.category_limits ?? [],
})
export const toWeddingItem = (r: WeddingItemRow): WeddingItem => ({
  id: r.id, coupleId: r.couple_id, name: r.name, price: Number(r.price), bought: r.bought, sortOrder: r.sort_order,
})

export interface NeedListRow { id: string; couple_id: string; name: string; icon: NeedList['icon']; category_id: string | null; sort_order: number }
export interface NeedItemRow {
  id: string; couple_id: string; list_id: string; name: string; price: number | null; requested_by: string; url: string | null; image_url: string | null; bought_at: string | null; created_at: string
}
export const toNeedList = (r: NeedListRow): NeedList => ({
  id: r.id, coupleId: r.couple_id, name: r.name, icon: r.icon, categoryId: r.category_id, sortOrder: r.sort_order,
})
export const toNeedItem = (r: NeedItemRow): NeedItem => ({
  id: r.id, coupleId: r.couple_id, listId: r.list_id, name: r.name, price: r.price == null ? null : Number(r.price),
  requestedBy: r.requested_by, url: r.url ?? null, imageUrl: r.image_url ?? null, boughtAt: r.bought_at, createdAt: r.created_at,
})
