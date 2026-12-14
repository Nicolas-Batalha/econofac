import { addMonths, monthKey, todayISO } from '../domain/dates'
import { CATEGORY_COLORS } from '../domain/colors'
import type { Category, Couple, Goal, Member, MonthPlan, NeedItem, NeedList, Transaction, WeddingItem } from '../domain/types'
import {
  RepoError,
  type CategoryInput,
  type GoalInput,
  type MemberUpdate,
  type MonthPlanInput,
  type NeedItemInput,
  type NeedListInput,
  type Repository,
  type Table,
  type TransactionInput,
  type WeddingItemInput,
} from './repository'

interface State {
  users: { id: string; email: string; password: string }[]
  session: string | null
  couples: Couple[]
  members: Member[]
  goals: Goal[]
  categories: Category[]
  transactions: Transaction[]
  plans: MonthPlan[]
  wedding: WeddingItem[]
  needLists: NeedList[]
  needItems: NeedItem[]
}

let idSeq = 0
const uid = (p: string) => `${p}_${++idSeq}`
const byOrder = <T extends { sortOrder: number }>(a: T, b: T) => a.sortOrder - b.sortOrder

/** In-memory Repository. Used by demo mode (VITE_DEMO=1) and UI tests. */
export class MemoryRepo implements Repository {
  private s: State
  private authListeners = new Set<(id: string | null) => void>()
  private changeListeners = new Set<(t: Table) => void>()

  constructor(seed: 'demo' | 'empty' = 'empty') {
    this.s = seed === 'demo' ? demoState() : emptyState()
  }

  private me(): Member {
    const m = this.s.members.find((x) => x.id === this.s.session)
    if (!m) throw new RepoError('unknown', 'no couple')
    return m
  }
  private couple = () => this.me().coupleId
  private emit(t: Table) {
    for (const l of this.changeListeners) l(t)
  }
  private setSession(id: string | null) {
    this.s.session = id
    for (const l of this.authListeners) l(id)
  }

  async getSessionUserId() {
    return this.s.session
  }
  onAuthChange(cb: (id: string | null) => void) {
    this.authListeners.add(cb)
    return () => void this.authListeners.delete(cb)
  }
  async signIn(email: string, password: string) {
    const u = this.s.users.find((x) => x.email === email.trim().toLowerCase() && x.password === password)
    if (!u) throw new RepoError('invalid_credentials')
    this.setSession(u.id)
  }
  async signUp(email: string, password: string) {
    const e = email.trim().toLowerCase()
    if (this.s.users.some((x) => x.email === e)) throw new RepoError('email_taken')
    if (password.length < 6) throw new RepoError('weak_password')
    const id = uid('u')
    this.s.users.push({ id, email: e, password })
    this.setSession(id)
    return { needsConfirmation: false }
  }
  async signInWithGoogle() {
    const email = 'google@juntinhos.app'
    let u = this.s.users.find((x) => x.email === email)
    if (!u) {
      u = { id: uid('u'), email, password: '' }
      this.s.users.push(u)
    }
    this.setSession(u.id)
  }
  async signOut() {
    this.setSession(null)
  }

  async getMe() {
    return this.s.members.find((x) => x.id === this.s.session) ?? null
  }
  async getCouple() {
    const m = await this.getMe()
    return m ? (this.s.couples.find((c) => c.id === m.coupleId) ?? null) : null
  }
  async listMembers() {
    const c = this.couple()
    return this.s.members.filter((m) => m.coupleId === c)
  }
  async updateMe(patch: MemberUpdate) {
    const old = this.me()
    const m = { ...old, ...patch }
    this.s.members[this.s.members.indexOf(old)] = m
    this.emit('members')
    return { ...m }
  }
  async createCouple(name: string, memberName: string) {
    if (!this.s.session) throw new RepoError('unknown', 'not_authenticated')
    if (await this.getMe()) throw new RepoError('already_member')
    const c: Couple = { id: uid('c'), name: name.trim(), inviteCode: 'DEMO42' }
    this.s.couples.push(c)
    this.s.members.push({ id: this.s.session, coupleId: c.id, name: memberName.trim(), color: '#C6F432' })
    this.s.goals.push(...defaultGoals(c.id))
    this.s.categories.push(...defaultCategories(c.id))
    this.s.needLists.push(...defaultNeedLists(c.id))
    return c
  }
  async joinCouple(code: string, memberName: string) {
    if (!this.s.session) throw new RepoError('unknown', 'not_authenticated')
    if (await this.getMe()) throw new RepoError('already_member')
    const c = this.s.couples.find((x) => x.inviteCode === code.trim().toUpperCase())
    if (!c) throw new RepoError('invalid_code')
    if (this.s.members.filter((m) => m.coupleId === c.id).length >= 2) throw new RepoError('couple_full')
    this.s.members.push({ id: this.s.session, coupleId: c.id, name: memberName.trim(), color: '#FFB38A' })
    this.emit('members')
    return c
  }

  async listGoals() {
    const c = this.couple()
    return this.s.goals.filter((g) => g.coupleId === c).sort(byOrder)
  }
  async saveGoal(g: GoalInput) {
    return this.upsert('goals', this.s.goals, g, 'g')
  }
  async deleteGoal(id: string) {
    this.s.goals = this.s.goals.filter((g) => g.id !== id)
    for (const t of this.s.transactions) if (t.goalId === id) t.goalId = null
    this.emit('goals')
    this.emit('transactions')
  }

  async listCategories() {
    const c = this.couple()
    return this.s.categories.filter((x) => x.coupleId === c).sort(byOrder)
  }
  async saveCategory(x: CategoryInput) {
    return this.upsert('categories', this.s.categories, { ...x, color: x.color ?? null }, 'k')
  }
  async deleteCategory(id: string) {
    this.s.categories = this.s.categories.filter((x) => x.id !== id)
    for (const t of this.s.transactions) if (t.categoryId === id) t.categoryId = null
    this.emit('categories')
    this.emit('transactions')
  }

  async listTransactions() {
    const c = this.couple()
    return this.s.transactions
      .filter((t) => t.coupleId === c)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  }
  async saveTransaction(t: TransactionInput) {
    const existing = t.id ? this.s.transactions.find((x) => x.id === t.id) : undefined
    const row: Transaction = {
      ...t,
      id: existing?.id ?? uid('t'),
      coupleId: this.couple(),
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    }
    if (existing) this.s.transactions[this.s.transactions.indexOf(existing)] = row
    else this.s.transactions.push(row)
    this.emit('transactions')
    return { ...row }
  }
  async deleteTransaction(id: string) {
    this.s.transactions = this.s.transactions.filter((t) => t.id !== id)
    this.emit('transactions')
  }

  async getMonthPlan(month: string) {
    const c = this.couple()
    const p = this.s.plans.find((x) => x.coupleId === c && x.month === month)
    return p ? structuredClone(p) : null
  }
  async saveMonthPlan(p: MonthPlanInput) {
    const c = this.couple()
    const existing = this.s.plans.find((x) => x.coupleId === c && x.month === p.month)
    const row: MonthPlan = { ...structuredClone(p), id: existing?.id ?? uid('p'), coupleId: c }
    if (existing) Object.assign(existing, row)
    else this.s.plans.push(row)
    this.emit('month_plans')
    return structuredClone(row)
  }

  async listWeddingItems() {
    const c = this.couple()
    return this.s.wedding.filter((w) => w.coupleId === c).sort(byOrder)
  }
  async saveWeddingItem(w: WeddingItemInput) {
    return this.upsert('wedding_items', this.s.wedding, w, 'w')
  }
  async deleteWeddingItem(id: string) {
    this.s.wedding = this.s.wedding.filter((w) => w.id !== id)
    this.emit('wedding_items')
  }

  async listNeedLists() {
    const c = this.couple()
    return this.s.needLists.filter((l) => l.coupleId === c).sort(byOrder)
  }
  async saveNeedList(l: NeedListInput) {
    return this.upsert('need_lists', this.s.needLists, l, 'nl')
  }
  async deleteNeedList(id: string) {
    this.s.needLists = this.s.needLists.filter((l) => l.id !== id)
    this.s.needItems = this.s.needItems.filter((i) => i.listId !== id)
    this.emit('need_lists')
    this.emit('need_items')
  }
  async listNeedItems() {
    const c = this.couple()
    return this.s.needItems.filter((i) => i.coupleId === c)
  }
  async saveNeedItem(i: NeedItemInput) {
    const existing = i.id ? this.s.needItems.find((x) => x.id === i.id) : undefined
    return this.upsert('need_items', this.s.needItems, { ...i, url: i.url ?? null, imageUrl: i.imageUrl ?? null, createdAt: existing?.createdAt ?? new Date().toISOString() }, 'ni')
  }
  async deleteNeedItem(id: string) {
    this.s.needItems = this.s.needItems.filter((i) => i.id !== id)
    this.emit('need_items')
  }

  subscribe(onChange: (t: Table) => void) {
    this.changeListeners.add(onChange)
    return () => void this.changeListeners.delete(onChange)
  }

  /** Replaces rather than mutates, so cached lists holding the old object see a new reference. */
  private upsert<T extends { id: string; coupleId: string }>(
    table: Table,
    list: T[],
    input: Omit<T, 'id' | 'coupleId'> & { id?: string },
    prefix: string,
  ): T {
    const existing = input.id ? list.find((x) => x.id === input.id) : undefined
    const row = { ...input, id: existing?.id ?? uid(prefix), coupleId: this.couple() } as T
    if (existing) list[list.indexOf(existing)] = row
    else list.push(row)
    this.emit(table)
    return { ...row }
  }
}

function emptyState(): State {
  return { users: [], session: null, couples: [], members: [], goals: [], categories: [], transactions: [], plans: [], wedding: [], needLists: [], needItems: [] }
}

function defaultGoals(coupleId: string): Goal[] {
  const g = (name: string, icon: Goal['icon'], i: number): Goal => ({
    id: uid('g'), coupleId, name, icon, target: 0, deadline: null, sortOrder: i,
  })
  return [g('Casa', 'house', 0), g('Carro', 'car', 1), g('Habilitação', 'license', 2), g('Móveis', 'sofa', 3), g('Casamento', 'rings', 4)]
}

function defaultNeedLists(coupleId: string): NeedList[] {
  return [
    { id: uid('nl'), coupleId, name: 'Casa', icon: 'house', categoryId: null, sortOrder: 0 },
    { id: uid('nl'), coupleId, name: 'Maquiagem', icon: 'makeup', categoryId: null, sortOrder: 1 },
  ]
}

function defaultCategories(coupleId: string): Category[] {
  const k = (name: string, icon: Category['icon'], i: number): Category => ({ id: uid('k'), coupleId, name, icon, color: CATEGORY_COLORS[i], sortOrder: i })
  return [k('Mercado', 'cart', 0), k('Contas da casa', 'bolt', 1), k('Lazer', 'party', 2), k('Transporte', 'bus', 3), k('Outros', 'dots', 4)]
}

/** A believable couple a few months into saving, signed in as the first member. */
function demoState(): State {
  const s = emptyState()
  const today = todayISO()
  const month = monthKey(today)
  const coupleId = 'c_demo'
  s.users.push({ id: 'm_eu', email: 'demo@juntinhos.app', password: 'demo123' })
  s.session = 'm_eu'
  s.couples.push({ id: coupleId, name: 'Nós dois', inviteCode: 'DEMO42' })
  s.members.push(
    { id: 'm_eu', coupleId, name: 'Nicolas', color: '#C6F432' },
    { id: 'm_ela', coupleId, name: 'Amor', color: '#FFB38A' },
  )
  const goals = defaultGoals(coupleId)
  const [casa, carro, cnh, moveis, casamento] = goals
  const y = Number(today.slice(0, 4))
  Object.assign(casa, { target: 6000000, deadline: `${y + 3}-12-31` })
  Object.assign(carro, { target: 4500000, deadline: `${y + 2}-06-30` })
  Object.assign(cnh, { target: 320000, deadline: `${addMonths(month, 4)}-28` })
  Object.assign(moveis, { target: 1800000, deadline: null })
  Object.assign(casamento, { target: 3500000, deadline: `${y + 1}-11-30` })
  s.goals = goals
  s.categories = defaultCategories(coupleId)
  const [mercado, contas, lazer, transporte] = s.categories

  const day = (m: string, d: number) => `${m}-${String(d).padStart(2, '0')}`
  let n = 0
  const add = (p: Partial<Transaction> & Pick<Transaction, 'type' | 'amount' | 'date'>) =>
    s.transactions.push({
      id: uid('t'), coupleId, categoryId: null, goalId: null, memberId: 'm_eu', note: null, isContribution: false,
      createdAt: `${p.date}T12:${String(n++ % 60).padStart(2, '0')}:00Z`, ...p,
    })

  for (let back = 3; back >= 1; back--) {
    const m = addMonths(month, -back)
    add({ type: 'deposit', amount: 210000, date: day(m, 5), isContribution: true })
    add({ type: 'deposit', amount: 140000, date: day(m, 6), memberId: 'm_ela', isContribution: true })
    add({ type: 'goal_in', amount: 80000, date: day(m, 7), goalId: casa.id })
    add({ type: 'goal_in', amount: 50000, date: day(m, 7), goalId: casamento.id, memberId: 'm_ela' })
    add({ type: 'goal_in', amount: 40000, date: day(m, 7), goalId: cnh.id })
    add({ type: 'goal_in', amount: 30000, date: day(m, 8), goalId: carro.id })
    add({ type: 'expense', amount: 68000, date: day(m, 12), categoryId: mercado.id, note: 'Compra do mês' })
    add({ type: 'expense', amount: 31000, date: day(m, 15), categoryId: contas.id, note: 'Luz e internet' })
  }
  const d = Math.min(Number(today.slice(8, 10)), 28)
  add({ type: 'deposit', amount: 210000, date: day(month, Math.min(5, d)), isContribution: true })
  add({ type: 'deposit', amount: 140000, date: day(month, Math.min(6, d)), memberId: 'm_ela', isContribution: true })
  add({ type: 'goal_in', amount: 80000, date: day(month, Math.min(7, d)), goalId: casa.id })
  add({ type: 'goal_in', amount: 50000, date: day(month, Math.min(7, d)), goalId: casamento.id, memberId: 'm_ela' })
  add({ type: 'expense', amount: 42350, date: day(month, Math.min(9, d)), categoryId: mercado.id, memberId: 'm_ela', note: 'Feira e mercado' })
  add({ type: 'expense', amount: 31000, date: day(month, Math.min(10, d)), categoryId: contas.id, note: 'Luz e internet' })
  add({ type: 'expense', amount: 18900, date: day(month, Math.min(11, d)), categoryId: lazer.id, memberId: 'm_ela', note: 'Cinema e jantar' })
  add({ type: 'expense', amount: 9600, date: day(month, d), categoryId: transporte.id, note: 'Uber' })

  s.plans.push({
    id: 'p_demo', coupleId, month, savingsTarget: 200000, spendingLimit: 150000,
    incomes: [
      { memberId: 'm_eu', income: 420000, contribution: 210000 },
      { memberId: 'm_ela', income: 280000, contribution: 140000 },
    ],
    categoryLimits: [
      { categoryId: mercado.id, limit: 70000 },
      { categoryId: contas.id, limit: 35000 },
      { categoryId: lazer.id, limit: 25000 },
      { categoryId: transporte.id, limit: 15000 },
    ],
  })
  const w = (name: string, price: number, bought: boolean, i: number): WeddingItem => ({ id: uid('w'), coupleId, name, price, bought, sortOrder: i })
  s.wedding = [
    w('Alianças', 380000, true, 0),
    w('Buffet', 1500000, false, 1),
    w('Vestido', 450000, false, 2),
    w('Fotógrafo', 520000, false, 3),
    w('Decoração', 400000, false, 4),
  ]
  s.needLists = defaultNeedLists(coupleId)
  const [casaList, maqList] = s.needLists
  const need = (listId: string, name: string, price: number | null, requestedBy: string, boughtAt: string | null = null): NeedItem => ({
    id: uid('ni'), coupleId, listId, name, price, requestedBy, url: null, imageUrl: null, boughtAt, createdAt: `${today}T09:00:00.000Z`,
  })
  s.needItems = [
    need(casaList.id, 'Toalha de banho', 8000, 'm_ela'),
    need(casaList.id, 'Panela de pressão', 13000, 'm_eu'),
    need(maqList.id, 'Base', 9000, 'm_ela'),
    need(maqList.id, 'Protetor solar', 6500, 'm_ela', `${today}T15:00:00.000Z`),
  ]
  return s
}
