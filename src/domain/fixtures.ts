import type { Goal, MonthPlan, Transaction } from './types'

let seq = 0
export function tx(p: Partial<Transaction>): Transaction {
  seq += 1
  return {
    id: `t${seq}`,
    coupleId: 'c1',
    type: 'deposit',
    amount: 0,
    categoryId: null,
    goalId: null,
    memberId: 'm1',
    date: '2026-12-10',
    note: null,
    isContribution: false,
    createdAt: '2026-12-10T12:00:00Z',
    ...p,
  }
}

export function goal(p: Partial<Goal>): Goal {
  return { id: 'g1', coupleId: 'c1', name: 'Casa', icon: 'house', target: 1000, deadline: null, sortOrder: 0, ...p }
}

export function plan(p: Partial<MonthPlan>): MonthPlan {
  return {
    id: 'p1',
    coupleId: 'c1',
    month: '2026-12',
    savingsTarget: 0,
    spendingLimit: 0,
    incomes: [],
    categoryLimits: [],
    ...p,
  }
}
