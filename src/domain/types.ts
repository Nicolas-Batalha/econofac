/** Money is always integer cents. */
export type Cents = number

export type TxType = 'deposit' | 'expense' | 'goal_in' | 'goal_out'
export type GoalIcon = 'house' | 'car' | 'license' | 'sofa' | 'rings' | 'plane' | 'piggy'
export const CATEGORY_ICONS = ['cart', 'food', 'bolt', 'house', 'bus', 'fuel', 'health', 'pet', 'shirt', 'party', 'gift', 'book', 'phone', 'makeup', 'dots'] as const
export type CategoryIcon = (typeof CATEGORY_ICONS)[number]

export interface Couple {
  id: string
  name: string
  inviteCode: string
}

export interface Member {
  id: string
  coupleId: string
  name: string
  color: string
}

export interface Goal {
  id: string
  coupleId: string
  name: string
  icon: GoalIcon
  target: Cents
  deadline: string | null
  sortOrder: number
}

export interface Category {
  id: string
  coupleId: string
  name: string
  icon: CategoryIcon
  /** Hex colour chosen by the couple; null means "use the palette by position". */
  color: string | null
  sortOrder: number
}

export interface Transaction {
  id: string
  coupleId: string
  type: TxType
  amount: Cents
  categoryId: string | null
  goalId: string | null
  memberId: string
  /** YYYY-MM-DD */
  date: string
  note: string | null
  isContribution: boolean
  createdAt: string
}

export interface MemberIncome {
  memberId: string
  income: Cents
  contribution: Cents
}

export interface CategoryLimit {
  categoryId: string
  limit: Cents
}

export interface MonthPlan {
  id: string
  coupleId: string
  /** YYYY-MM */
  month: string
  savingsTarget: Cents
  spendingLimit: Cents
  incomes: MemberIncome[]
  categoryLimits: CategoryLimit[]
}

export interface WeddingItem {
  id: string
  coupleId: string
  name: string
  price: Cents
  bought: boolean
  sortOrder: number
}

export interface NeedList {
  id: string
  coupleId: string
  name: string
  icon: CategoryIcon
  /** Category suggested when a purchase from this list is recorded as an expense. */
  categoryId: string | null
  sortOrder: number
}

export interface NeedItem {
  id: string
  coupleId: string
  listId: string
  name: string
  /** Estimated price; null when unknown. */
  price: Cents | null
  /** Member who asked for it. */
  requestedBy: string
  /** Store page, when the couple pasted one. */
  url: string | null
  /** Product photo read from the store page's preview tags. */
  imageUrl: string | null
  boughtAt: string | null
  createdAt: string
}
