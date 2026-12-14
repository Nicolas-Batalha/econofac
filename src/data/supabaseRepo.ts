import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Member } from '../domain/types'
import {
  toCategory, toCouple, toGoal, toMember, toMonthPlan, toNeedItem, toNeedList, toTransaction, toWeddingItem,
  type CategoryRow, type NeedItemRow, type NeedListRow, type CoupleRow, type GoalRow, type MemberRow, type MonthPlanRow, type TransactionRow, type WeddingItemRow,
} from './mappers'
import {
  RepoError, type CategoryInput, type GoalInput, type MemberUpdate, type MonthPlanInput, type NeedItemInput, type NeedListInput,
  type RepoErrorCode, type Repository, type Table, type TransactionInput, type WeddingItemInput,
} from './repository'

const KNOWN: RepoErrorCode[] = ['invalid_code', 'couple_full', 'already_member']

function fail(error: { message: string } | null): asserts error is null {
  if (!error) return
  const code = KNOWN.find((c) => error.message.includes(c)) ?? 'unknown'
  throw new RepoError(code, error.message)
}

function authFail(error: { message: string; code?: string } | null) {
  if (!error) return
  const m = `${error.code ?? ''} ${error.message}`.toLowerCase()
  if (m.includes('invalid') && m.includes('credential')) throw new RepoError('invalid_credentials', error.message)
  if (m.includes('already') || m.includes('exists')) throw new RepoError('email_taken', error.message)
  if (m.includes('password')) throw new RepoError('weak_password', error.message)
  throw new RepoError('unknown', error.message)
}

const TABLES: Table[] = ['transactions', 'goals', 'categories', 'month_plans', 'wedding_items', 'members', 'need_lists', 'need_items']

export class SupabaseRepo implements Repository {
  private db: SupabaseClient
  private meCache: Member | null = null

  constructor(url: string, anonKey: string) {
    this.db = createClient(url, anonKey)
  }

  private async coupleId(): Promise<string> {
    const me = this.meCache ?? (await this.getMe())
    if (!me) throw new RepoError('unknown', 'no couple')
    return me.coupleId
  }

  async getSessionUserId() {
    const { data } = await this.db.auth.getSession()
    return data.session?.user.id ?? null
  }
  onAuthChange(cb: (userId: string | null) => void) {
    const { data } = this.db.auth.onAuthStateChange((_e, session) => {
      this.meCache = null
      cb(session?.user.id ?? null)
    })
    return () => data.subscription.unsubscribe()
  }
  async signIn(email: string, password: string) {
    const { error } = await this.db.auth.signInWithPassword({ email: email.trim(), password })
    authFail(error)
  }
  async signUp(email: string, password: string) {
    const { data, error } = await this.db.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: window.location.origin },
    })
    authFail(error)
    return { needsConfirmation: !data.session }
  }
  async signInWithGoogle() {
    const { error } = await this.db.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    authFail(error)
  }
  async signOut() {
    this.meCache = null
    await this.db.auth.signOut()
  }

  async getMe() {
    const uid = await this.getSessionUserId()
    if (!uid) return null
    const { data, error } = await this.db.from('members').select('*').eq('id', uid).maybeSingle<MemberRow>()
    fail(error)
    this.meCache = data ? toMember(data) : null
    return this.meCache
  }
  async getCouple() {
    const me = await this.getMe()
    if (!me) return null
    const { data, error } = await this.db.from('couples').select('*').eq('id', me.coupleId).single<CoupleRow>()
    fail(error)
    return toCouple(data)
  }
  async listMembers() {
    const { data, error } = await this.db.from('members').select('*').order('created_at').returns<MemberRow[]>()
    fail(error)
    return data.map(toMember)
  }
  async updateMe(patch: MemberUpdate) {
    const uid = await this.getSessionUserId()
    const { data, error } = await this.db.from('members').update(patch).eq('id', uid).select().single<MemberRow>()
    fail(error)
    this.meCache = toMember(data)
    return this.meCache
  }
  async createCouple(name: string, memberName: string) {
    const { data, error } = await this.db.rpc('create_couple', { p_name: name, p_member_name: memberName }).single<CoupleRow>()
    fail(error)
    this.meCache = null
    return toCouple(data)
  }
  async joinCouple(code: string, memberName: string) {
    const { data, error } = await this.db.rpc('join_couple', { p_code: code, p_member_name: memberName }).single<CoupleRow>()
    fail(error)
    this.meCache = null
    return toCouple(data)
  }

  async listGoals() {
    const { data, error } = await this.db.from('goals').select('*').order('sort_order').returns<GoalRow[]>()
    fail(error)
    return data.map(toGoal)
  }
  async saveGoal(g: GoalInput) {
    const row = { id: g.id, couple_id: await this.coupleId(), name: g.name, icon: g.icon, target: g.target, deadline: g.deadline, sort_order: g.sortOrder }
    const { data, error } = await this.db.from('goals').upsert(stripUndefined(row)).select().single<GoalRow>()
    fail(error)
    return toGoal(data)
  }
  async deleteGoal(id: string) {
    fail((await this.db.from('goals').delete().eq('id', id)).error)
  }

  async listCategories() {
    const { data, error } = await this.db.from('categories').select('*').order('sort_order').returns<CategoryRow[]>()
    fail(error)
    return data.map(toCategory)
  }
  async saveCategory(c: CategoryInput) {
    const row = { id: c.id, couple_id: await this.coupleId(), name: c.name, icon: c.icon, color: c.color ?? null, sort_order: c.sortOrder }
    const { data, error } = await this.db.from('categories').upsert(stripUndefined(row)).select().single<CategoryRow>()
    fail(error)
    return toCategory(data)
  }
  async deleteCategory(id: string) {
    fail((await this.db.from('categories').delete().eq('id', id)).error)
  }

  async listTransactions() {
    const { data, error } = await this.db
      .from('transactions').select('*').order('date', { ascending: false }).order('created_at', { ascending: false })
      .returns<TransactionRow[]>()
    fail(error)
    return data.map(toTransaction)
  }
  async saveTransaction(t: TransactionInput) {
    const row = {
      id: t.id, couple_id: await this.coupleId(), type: t.type, amount: t.amount, category_id: t.categoryId, goal_id: t.goalId,
      member_id: t.memberId, date: t.date, note: t.note, is_contribution: t.isContribution,
    }
    const { data, error } = await this.db.from('transactions').upsert(stripUndefined(row)).select().single<TransactionRow>()
    fail(error)
    return toTransaction(data)
  }
  async deleteTransaction(id: string) {
    fail((await this.db.from('transactions').delete().eq('id', id)).error)
  }

  async getMonthPlan(month: string) {
    const { data, error } = await this.db.from('month_plans').select('*').eq('month', month).maybeSingle<MonthPlanRow>()
    fail(error)
    return data ? toMonthPlan(data) : null
  }
  async saveMonthPlan(p: MonthPlanInput) {
    const row = {
      couple_id: await this.coupleId(), month: p.month, savings_target: p.savingsTarget, spending_limit: p.spendingLimit,
      incomes: p.incomes, category_limits: p.categoryLimits,
    }
    const { data, error } = await this.db.from('month_plans').upsert(row, { onConflict: 'couple_id,month' }).select().single<MonthPlanRow>()
    fail(error)
    return toMonthPlan(data)
  }

  async listWeddingItems() {
    const { data, error } = await this.db.from('wedding_items').select('*').order('sort_order').returns<WeddingItemRow[]>()
    fail(error)
    return data.map(toWeddingItem)
  }
  async saveWeddingItem(w: WeddingItemInput) {
    const row = { id: w.id, couple_id: await this.coupleId(), name: w.name, price: w.price, bought: w.bought, sort_order: w.sortOrder }
    const { data, error } = await this.db.from('wedding_items').upsert(stripUndefined(row)).select().single<WeddingItemRow>()
    fail(error)
    return toWeddingItem(data)
  }
  async deleteWeddingItem(id: string) {
    fail((await this.db.from('wedding_items').delete().eq('id', id)).error)
  }

  async listNeedLists() {
    const { data, error } = await this.db.from('need_lists').select('*').order('sort_order').returns<NeedListRow[]>()
    fail(error)
    return data.map(toNeedList)
  }
  async saveNeedList(l: NeedListInput) {
    const row = { id: l.id, couple_id: await this.coupleId(), name: l.name, icon: l.icon, category_id: l.categoryId, sort_order: l.sortOrder }
    const { data, error } = await this.db.from('need_lists').upsert(stripUndefined(row)).select().single<NeedListRow>()
    fail(error)
    return toNeedList(data)
  }
  async deleteNeedList(id: string) {
    // need_items.list_id cascades on delete.
    fail((await this.db.from('need_lists').delete().eq('id', id)).error)
  }
  async listNeedItems() {
    const { data, error } = await this.db.from('need_items').select('*').order('created_at').returns<NeedItemRow[]>()
    fail(error)
    return data.map(toNeedItem)
  }
  async saveNeedItem(i: NeedItemInput) {
    const row = {
      id: i.id, couple_id: await this.coupleId(), list_id: i.listId, name: i.name, price: i.price,
      requested_by: i.requestedBy, url: i.url, image_url: i.imageUrl, bought_at: i.boughtAt,
    }
    const { data, error } = await this.db.from('need_items').upsert(stripUndefined(row)).select().single<NeedItemRow>()
    fail(error)
    return toNeedItem(data)
  }
  async deleteNeedItem(id: string) {
    fail((await this.db.from('need_items').delete().eq('id', id)).error)
  }

  subscribe(onChange: (t: Table) => void) {
    // RLS filters realtime rows to the couple, so one channel over all tables is enough.
    let channel = this.db.channel('couple-changes')
    for (const table of TABLES) {
      channel = channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => onChange(table))
    }
    channel.subscribe()
    return () => void this.db.removeChannel(channel)
  }
}

function stripUndefined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>
}
