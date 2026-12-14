import type { Category, Couple, Goal, Member, MonthPlan, NeedItem, NeedList, Transaction, WeddingItem } from '../domain/types'

export type Table = 'transactions' | 'goals' | 'categories' | 'month_plans' | 'wedding_items' | 'members' | 'couples' | 'need_lists' | 'need_items'

export type GoalInput = Omit<Goal, 'id' | 'coupleId'> & { id?: string }
export type CategoryInput = Omit<Category, 'id' | 'coupleId' | 'color'> & { id?: string; color?: string | null }
export type TransactionInput = Omit<Transaction, 'id' | 'coupleId' | 'createdAt'> & { id?: string }
export type MonthPlanInput = Omit<MonthPlan, 'id' | 'coupleId'>
export type WeddingItemInput = Omit<WeddingItem, 'id' | 'coupleId'> & { id?: string }
export type NeedListInput = Omit<NeedList, 'id' | 'coupleId'> & { id?: string }
export type NeedItemInput = Omit<NeedItem, 'id' | 'coupleId' | 'createdAt' | 'url' | 'imageUrl'> & {
  id?: string
  url?: string | null
  imageUrl?: string | null
}
export type MemberUpdate = Pick<Member, 'name' | 'color'>

/** Error codes the UI translates; RPC failures surface with these messages. */
export type RepoErrorCode =
  | 'invalid_code'
  | 'couple_full'
  | 'already_member'
  | 'invalid_credentials'
  | 'email_taken'
  | 'weak_password'
  | 'unknown'

export class RepoError extends Error {
  readonly code: RepoErrorCode
  constructor(code: RepoErrorCode, detail?: string) {
    super(detail ?? code)
    this.code = code
  }
}

/** Single seam between UI and storage. Supabase in production, memory for demo and tests. */
export interface Repository {
  getSessionUserId(): Promise<string | null>
  onAuthChange(cb: (userId: string | null) => void): () => void
  signIn(email: string, password: string): Promise<void>
  /** needsConfirmation: account created but the e-mail link must be clicked before signing in. */
  signUp(email: string, password: string): Promise<{ needsConfirmation: boolean }>
  /** Leaves the page for Google's consent screen; the session arrives when the browser returns. */
  signInWithGoogle(): Promise<void>
  signOut(): Promise<void>

  getMe(): Promise<Member | null>
  getCouple(): Promise<Couple | null>
  listMembers(): Promise<Member[]>
  updateMe(patch: MemberUpdate): Promise<Member>
  createCouple(name: string, memberName: string): Promise<Couple>
  joinCouple(code: string, memberName: string): Promise<Couple>

  listGoals(): Promise<Goal[]>
  saveGoal(g: GoalInput): Promise<Goal>
  deleteGoal(id: string): Promise<void>

  listCategories(): Promise<Category[]>
  saveCategory(c: CategoryInput): Promise<Category>
  deleteCategory(id: string): Promise<void>

  listTransactions(): Promise<Transaction[]>
  saveTransaction(t: TransactionInput): Promise<Transaction>
  deleteTransaction(id: string): Promise<void>

  getMonthPlan(month: string): Promise<MonthPlan | null>
  saveMonthPlan(p: MonthPlanInput): Promise<MonthPlan>

  listWeddingItems(): Promise<WeddingItem[]>
  saveWeddingItem(w: WeddingItemInput): Promise<WeddingItem>
  deleteWeddingItem(id: string): Promise<void>

  listNeedLists(): Promise<NeedList[]>
  saveNeedList(l: NeedListInput): Promise<NeedList>
  /** Also deletes the list's items. */
  deleteNeedList(id: string): Promise<void>

  listNeedItems(): Promise<NeedItem[]>
  saveNeedItem(i: NeedItemInput): Promise<NeedItem>
  deleteNeedItem(id: string): Promise<void>

  /** Notifies when another device changes a table of this couple. */
  subscribe(onChange: (table: Table) => void): () => void
}
