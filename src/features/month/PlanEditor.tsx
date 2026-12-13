import { useState, type FormEvent } from 'react'
import { monthLabel } from '../../domain/dates'
import { formatBRL } from '../../domain/money'
import { suggestContributions } from '../../domain/plan'
import type { Category, Cents, Member, MonthPlan } from '../../domain/types'
import { errorMessage } from '../../data/errors'
import { useSaveMonthPlan } from '../../data/queries'
import { Button, MoneyInput } from '../../ui/controls'
import { Sheet } from '../../ui/Sheet'
import s from './month.module.css'

interface Props {
  month: string
  /** Plan being edited, or the previous month's plan to start from. */
  base: MonthPlan | null
  members: Member[]
  categories: Category[]
  onClose: () => void
}

type Money = Record<string, Cents | null>

export function PlanEditor({ month, base, members, categories, onClose }: Props) {
  const save = useSaveMonthPlan()
  const incomeOf = (id: string) => base?.incomes.find((i) => i.memberId === id)
  const [income, setIncome] = useState<Money>(() => Object.fromEntries(members.map((m) => [m.id, incomeOf(m.id)?.income ?? null])))
  const [contrib, setContrib] = useState<Money>(() => Object.fromEntries(members.map((m) => [m.id, incomeOf(m.id)?.contribution ?? null])))
  const [total, setTotal] = useState<Cents | null>(() => base?.incomes.reduce((t, i) => t + i.contribution, 0) || null)
  const [savings, setSavings] = useState<Cents | null>(base?.savingsTarget || null)
  const [spending, setSpending] = useState<Cents | null>(base?.spendingLimit || null)
  const [limits, setLimits] = useState<Money>(() =>
    Object.fromEntries(categories.map((c) => [c.id, base?.categoryLimits.find((l) => l.categoryId === c.id)?.limit ?? null])),
  )
  /** Bumped to re-seed MoneyInputs after "Dividir pela renda". */
  const [seed, setSeed] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const contribSum = members.reduce((t, m) => t + (contrib[m.id] ?? 0), 0)
  const limitsSum = categories.reduce((t, c) => t + (limits[c.id] ?? 0), 0)
  const overCommitted = (savings ?? 0) + (spending ?? 0) > contribSum && contribSum > 0
  const limitsOver = spending != null && limitsSum > spending

  function split() {
    const r = suggestContributions(
      members.map((m) => ({ memberId: m.id, income: income[m.id] ?? 0 })),
      total ?? 0,
    )
    setContrib(Object.fromEntries(r.map((x) => [x.memberId, x.contribution])))
    setSeed((n) => n + 1)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    try {
      await save.mutateAsync({
        month,
        savingsTarget: savings ?? 0,
        spendingLimit: spending ?? 0,
        incomes: members.map((m) => ({ memberId: m.id, income: income[m.id] ?? 0, contribution: contrib[m.id] ?? 0 })),
        categoryLimits: categories.filter((c) => (limits[c.id] ?? 0) > 0).map((c) => ({ categoryId: c.id, limit: limits[c.id]! })),
      })
      onClose()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Sheet open onClose={onClose} title={`Plano de ${monthLabel(month)}`}>
      <form className={s.form} onSubmit={submit} noValidate>
        <div className={s.group} style={{ borderTop: 0, paddingTop: 0 }}>
          <h3>Quanto cada um ganhou</h3>
          <div className={s.pair}>
            {members.map((m) => (
              <MoneyInput key={m.id} label={m.name} value={income[m.id]} onChange={(v) => setIncome((x) => ({ ...x, [m.id]: v }))} />
            ))}
          </div>
        </div>

        <div className={s.group}>
          <h3>Quanto vai para o casal</h3>
          <MoneyInput label="Total do mês" value={total} onChange={setTotal} />
          <Button variant="secondary" onClick={split} disabled={!total}>
            Dividir pela renda
          </Button>
          <div className={s.pair}>
            {members.map((m) => (
              <MoneyInput
                key={`${m.id}-${seed}`}
                label={`Parte de ${m.name}`}
                value={contrib[m.id]}
                onChange={(v) => setContrib((x) => ({ ...x, [m.id]: v }))}
              />
            ))}
          </div>
          <p className={s.note}>Juntos: {formatBRL(contribSum)}</p>
        </div>

        <div className={s.group}>
          <h3>Como usar esse dinheiro</h3>
          <div className={s.pair}>
            <MoneyInput label="Guardar nas metas" value={savings} onChange={setSavings} />
            <MoneyInput label="Limite de gastos" value={spending} onChange={setSpending} />
          </div>
          {overCommitted && <p className={s.warn}>Guardar e gastar somam mais do que vocês vão juntar ({formatBRL(contribSum)}).</p>}
        </div>

        <div className={s.group}>
          <h3>Limite por categoria</h3>
          <div className={s.pair}>
            {categories.map((c) => (
              <MoneyInput key={c.id} label={c.name} value={limits[c.id]} onChange={(v) => setLimits((x) => ({ ...x, [c.id]: v }))} />
            ))}
          </div>
          {limitsOver && <p className={s.warn}>As categorias somam {formatBRL(limitsSum)}, acima do limite de gastos.</p>}
        </div>

        {error && (
          <p role="alert" style={{ color: 'var(--c-danger)', fontSize: 'var(--t-14)' }}>
            {error}
          </p>
        )}
        <Button type="submit" block disabled={save.isPending}>
          Salvar plano
        </Button>
      </form>
    </Sheet>
  )
}
