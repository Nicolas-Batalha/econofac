/** Money is always integer cents. */
export type Cents = number

export type TxType = 'deposit' | 'expense' | 'goal_in' | 'goal_out'
export type GoalIcon = 'house' | 'car' | 'license' | 'sofa' | 'rings' | 'plane' | 'piggy'
export type CategoryIcon = 'cart' | 'bolt' | 'party' | 'bus' | 'dots'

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
