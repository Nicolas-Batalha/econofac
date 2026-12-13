import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { PageHeader } from '../../app/chrome'
import { shortMonthYear, todayISO } from '../../domain/dates'
import { goalProgress } from '../../domain/goals'
import { formatBRL } from '../../domain/money'
import { useBalances, useDeleteGoal, useGoals, useTransactions } from '../../data/queries'
import { AnimatedNumber } from '../../ui/AnimatedNumber'
import { Button, EmptyState } from '../../ui/controls'
import { Icon } from '../../ui/Icon'
import { Ring } from '../../ui/Ring'
import { Sheet } from '../../ui/Sheet'
import { TransactionRow } from '../transactions/TransactionRow'
import { useTxSheet } from '../transactions/TxSheetContext'
import { paceText } from './GoalCard'
import { GoalForm } from './GoalForm'
import s from './goals.module.css'
import { WeddingList } from './WeddingList'

export function GoalDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const goals = useGoals().data
  const balances = useBalances()
  const txs = useTransactions().data ?? []
  const sheet = useTxSheet()
  const del = useDeleteGoal()
  const [editing, setEditing] = useState(0)
  const [confirm, setConfirm] = useState(false)

  const goal = goals?.find((g) => g.id === id)
  if (goals && !goal) {
    return (
      <>
        <PageHeader title="Meta" back="/metas" />
        <EmptyState icon="target" title="Essa meta não existe mais." />
      </>
    )
  }
  if (!goal) return null

  const saved = balances?.byGoal[goal.id] ?? 0
  const p = goalProgress(goal, saved, todayISO())
  const pace = paceText(goal, p)
  const history = txs.filter((t) => t.goalId === goal.id)

  async function onDelete() {
    await del.mutateAsync(goal!.id)
    navigate('/metas', { replace: true })
  }

  return (
    <>
      <PageHeader
        title={goal.name}
        back="/metas"
        action={
          <button type="button" className={s.iconBtn} onClick={() => setEditing((n) => n + 1)} aria-label="Editar meta">
            <Icon name="edit" size={20} />
          </button>
        }
      />
      <div className={s.hero}>
        <Ring ratio={p.ratio} size={184} stroke={14} label={`${goal.name}: ${Math.round(p.ratio * 100)}%`}>
          <Icon name={goal.icon} size={56} strokeWidth={1.4} />
        </Ring>
        <AnimatedNumber value={saved} className={s.heroSaved} />
        <p className={s.heroOf}>{goal.target > 0 ? `de ${formatBRL(goal.target)}` : 'Defina quanto precisam juntar'}</p>
        {pace && <p className={s.pace}>{pace}</p>}
      </div>

      <div className={s.stats}>
        <div className={s.stat}>
          <span>Falta</span>
          <b className="num">{formatBRL(p.remaining)}</b>
        </div>
        <div className={s.stat}>
          <span>Prazo</span>
          <b className="num">{goal.deadline ? shortMonthYear(goal.deadline) : 'Sem prazo'}</b>
        </div>
      </div>

      <div className={s.actions}>
        <Button onClick={() => sheet.open({ type: 'goal_in', goalId: goal.id })}>
          <Icon name="moveIn" size={20} /> Guardar
        </Button>
        <Button variant="secondary" onClick={() => sheet.open({ type: 'goal_out', goalId: goal.id })} disabled={saved <= 0}>
          <Icon name="moveOut" size={20} /> Tirar
        </Button>
      </div>

      {goal.icon === 'rings' && <WeddingList />}

      <section className={s.section} aria-labelledby="hist-meta">
        <h2 id="hist-meta">Movimentações da meta</h2>
        {history.length === 0 ? (
          <EmptyState icon="piggy" title="Nada guardado aqui ainda" />
        ) : (
          history.map((t) => <TransactionRow key={t.id} tx={t} />)
        )}
      </section>

      <div style={{ marginTop: 'var(--s-7)' }}>
        <Button variant="danger" block onClick={() => setConfirm(true)}>
          <Icon name="trash" size={20} /> Excluir meta
        </Button>
      </div>

      {editing > 0 && <GoalForm key={editing} open goal={goal} onClose={() => setEditing(0)} nextOrder={goal.sortOrder} />}
      <Sheet open={confirm} onClose={() => setConfirm(false)} title={`Excluir ${goal.name}?`}>
        <p style={{ color: 'var(--c-text-soft)', marginBottom: 'var(--s-5)' }}>
          {saved > 0 ? `Os ${formatBRL(saved)} desta meta voltam para o saldo livre.` : 'A meta some da lista. O histórico continua.'}
        </p>
        <div style={{ display: 'grid', gap: 'var(--s-2)' }}>
          <Button variant="danger" block onClick={onDelete} disabled={del.isPending}>
            Excluir meta
          </Button>
          <Button variant="ghost" block onClick={() => setConfirm(false)}>
            Manter
          </Button>
        </div>
      </Sheet>
    </>
  )
}
