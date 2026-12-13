import { formatBRL } from '../../domain/money'
import type { Cents, TxType } from '../../domain/types'

/** First problem with a transaction draft, in the user's words; null when it can be saved. */
export function validateTx(
  d: { type: TxType; amount: Cents | null; goalId: string | null; categoryId: string | null },
  goalBalance: Cents,
): string | null {
  if (d.amount == null || d.amount <= 0) return 'Informe um valor maior que zero.'
  if ((d.type === 'goal_in' || d.type === 'goal_out') && !d.goalId) return 'Escolha a meta.'
  if (d.type === 'expense' && !d.categoryId) return 'Escolha a categoria.'
  if (d.type === 'goal_out' && d.amount > goalBalance) return `A meta só tem ${formatBRL(goalBalance)}.`
  return null
}
