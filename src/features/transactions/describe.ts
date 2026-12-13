import type { Category, Goal, Transaction } from '../../domain/types'
import type { IconName } from '../../ui/Icon'

export const txTypeLabel: Record<Transaction['type'], string> = {
  deposit: 'Depósito',
  expense: 'Gasto',
  goal_in: 'Guardar na meta',
  goal_out: 'Tirar da meta',
}

/** Title, icon and sign for a transaction row. */
export function describeTx(t: Transaction, goal?: Goal, category?: Category) {
  switch (t.type) {
    case 'deposit':
      return { title: t.note || 'Depósito', icon: 'arrowDown' as IconName, sign: '+', tone: 'in' as const }
    case 'expense':
      return { title: t.note || category?.name || 'Gasto', icon: (category?.icon ?? 'dots') as IconName, sign: '−', tone: 'out' as const }
    case 'goal_in':
      return { title: `Guardado em ${goal?.name ?? 'meta excluída'}`, icon: (goal?.icon ?? 'piggy') as IconName, sign: '', tone: 'move' as const }
    case 'goal_out':
      return { title: `Tirado de ${goal?.name ?? 'meta excluída'}`, icon: 'moveOut' as IconName, sign: '', tone: 'move' as const }
  }
}
