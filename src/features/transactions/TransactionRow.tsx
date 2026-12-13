import { dayLabel } from '../../domain/dates'
import { formatBRL } from '../../domain/money'
import type { Transaction } from '../../domain/types'
import { Avatar } from '../../ui/Avatar'
import { Icon } from '../../ui/Icon'
import { useLookups } from '../lookups'
import { describeTx } from './describe'
import s from './TransactionRow.module.css'
import { useTxSheet } from './TxSheetContext'

export function TransactionRow({ tx, showDate = true }: { tx: Transaction; showDate?: boolean }) {
  const look = useLookups()
  const sheet = useTxSheet()
  const member = look.member.get(tx.memberId)
  const category = tx.categoryId ? look.category.get(tx.categoryId) : undefined
  const d = describeTx(tx, tx.goalId ? look.goal.get(tx.goalId) : undefined, category)
  const sub = [tx.type === 'expense' && tx.note ? category?.name : null, member?.name, showDate ? dayLabel(tx.date) : null]
    .filter(Boolean)
    .join(', ')

  return (
    <button type="button" className={s.row} onClick={() => sheet.open({ edit: tx })} aria-label={`${d.title}, ${formatBRL(tx.amount)}. Editar`}>
      <span className={s.badge}>
        <Icon name={d.icon} size={22} style={{ color: d.tone === 'in' ? 'var(--c-lime)' : d.tone === 'move' ? 'var(--c-text-soft)' : 'var(--c-text)' }} />
        {member && (
          <span className={s.who}>
            <Avatar member={member} size={16} />
          </span>
        )}
      </span>
      <span style={{ minWidth: 0 }}>
        <span className={s.title} style={{ display: 'block' }}>
          {d.title}
        </span>
        <span className={s.sub} style={{ display: 'block' }}>
          {sub}
        </span>
      </span>
      <span className={`${s.amount} ${s[d.tone]}`}>
        {d.sign}
        {formatBRL(tx.amount)}
      </span>
    </button>
  )
}
