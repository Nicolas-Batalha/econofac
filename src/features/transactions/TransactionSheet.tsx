import { useState, type FormEvent } from 'react'
import { todayISO } from '../../domain/dates'
import { formatBRL } from '../../domain/money'
import type { Cents, Transaction, TxType } from '../../domain/types'
import { errorMessage } from '../../data/errors'
import { useBalances, useCategories, useDeleteTransaction, useGoals, useMe, useMembers, useSaveTransaction } from '../../data/queries'
import { Button, ChipGroup, Field, MoneyInput, Segmented } from '../../ui/controls'
import { Sheet } from '../../ui/Sheet'
import { txTypeLabel } from './describe'
import s from './sheet.module.css'
import type { TxPreset } from './TxSheetContext'

interface Props {
  open: boolean
  preset: TxPreset
  onClose: () => void
}

/** Validation lives here so it can be unit-tested apart from the form. */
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

export function TransactionSheet({ open, preset, onClose }: Props) {
  const edit = preset.edit
  const me = useMe().data
  const members = useMembers().data ?? []
  const goals = useGoals().data ?? []
  const categories = useCategories().data ?? []
  const balances = useBalances()
  const save = useSaveTransaction()
  const remove = useDeleteTransaction()

  const [type, setType] = useState<TxType>(edit?.type ?? preset.type ?? 'expense')
  const [amount, setAmount] = useState<Cents | null>(edit?.amount ?? preset.amount ?? null)
  const [goalId, setGoalId] = useState<string | null>(edit?.goalId ?? preset.goalId ?? null)
  const [categoryId, setCategoryId] = useState<string | null>(edit?.categoryId ?? preset.categoryId ?? null)
  const [memberId, setMemberId] = useState<string | null>(edit?.memberId ?? null)
  const [date, setDate] = useState(edit?.date ?? todayISO())
  const [note, setNote] = useState(edit?.note ?? '')
  const [isContribution, setIsContribution] = useState(edit?.isContribution ?? true)
  const [error, setError] = useState<string | null>(null)

  const who = memberId ?? me?.id ?? null
  const goalBalance = goalId ? (balances?.byGoal[goalId] ?? 0) + (edit?.type === 'goal_out' && edit.goalId === goalId ? edit.amount : 0) : 0

  async function submit(e: FormEvent) {
    e.preventDefault()
    const problem = validateTx({ type, amount, goalId, categoryId }, goalBalance)
    if (problem || !who || amount == null) {
      setError(problem ?? 'Algo deu errado. Tente de novo.')
      return
    }
    const input: Omit<Transaction, 'id' | 'coupleId' | 'createdAt'> & { id?: string } = {
      id: edit?.id,
      type,
      amount,
      goalId: type === 'goal_in' || type === 'goal_out' ? goalId : null,
      categoryId: type === 'expense' ? categoryId : null,
      memberId: who,
      date,
      note: note.trim() || null,
      isContribution: type === 'deposit' && isContribution,
    }
    try {
      await save.mutateAsync(input)
      onClose()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function onDelete() {
    if (!edit) return
    try {
      await remove.mutateAsync(edit.id)
      onClose()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  const isGoalMove = type === 'goal_in' || type === 'goal_out'

  return (
    <Sheet open={open} onClose={onClose} title={edit ? 'Editar movimentação' : 'Nova movimentação'}>
      <form className={s.form} onSubmit={submit} noValidate>
        <Segmented
          label="Tipo"
          value={type}
          onChange={(t) => {
            setType(t)
            setError(null)
          }}
          options={[
            { value: 'expense', label: 'Gasto' },
            { value: 'deposit', label: 'Depósito' },
            { value: 'goal_in', label: 'Guardar' },
            { value: 'goal_out', label: 'Tirar' },
          ]}
        />
        <MoneyInput label={txTypeLabel[type]} value={amount} onChange={setAmount} big autoFocus />

        {type === 'expense' && (
          <ChipGroup
            label="Categoria"
            value={categoryId}
            onChange={setCategoryId}
            options={categories.map((c) => ({ value: c.id, label: c.name, icon: c.icon }))}
          />
        )}
        {isGoalMove && (
          <>
            <ChipGroup label="Meta" value={goalId} onChange={setGoalId} options={goals.map((g) => ({ value: g.id, label: g.name, icon: g.icon }))} />
            {goalId && <p className={s.available}>Na meta agora: {formatBRL(goalBalance)}</p>}
          </>
        )}
        {type !== 'goal_out' && type !== 'goal_in' && balances && (
          <p className={s.available}>Saldo livre: {formatBRL(balances.free)}</p>
        )}

        {members.length > 1 && (
          <ChipGroup
            label="Quem fez"
            value={who}
            onChange={setMemberId}
            options={members.map((m) => ({ value: m.id, label: m.id === me?.id ? `${m.name} (você)` : m.name }))}
            colorFor={(id) => members.find((m) => m.id === id)?.color ?? 'var(--c-line)'}
          />
        )}

        <div className={s.row}>
          <Field label="Data" type="date" value={date} onChange={(e) => setDate(e.target.value || todayISO())} />
          <Field label="Descrição" placeholder="Opcional" value={note} maxLength={140} onChange={(e) => setNote(e.target.value)} />
        </div>

        {type === 'deposit' && (
          <label className={s.toggle}>
            <input type="checkbox" checked={isContribution} onChange={(e) => setIsContribution(e.target.checked)} />
            Conta como contribuição do mês
          </label>
        )}

        {error && (
          <p role="alert" style={{ color: 'var(--c-danger)', fontSize: 'var(--t-14)' }}>
            {error}
          </p>
        )}

        <div className={s.actions}>
          <Button type="submit" block disabled={save.isPending}>
            Salvar
          </Button>
          {edit && (
            <Button variant="danger" block onClick={onDelete} disabled={remove.isPending}>
              Excluir
            </Button>
          )}
        </div>
      </form>
    </Sheet>
  )
}
