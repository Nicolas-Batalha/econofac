import { formatBRL } from '../../domain/money'
import type { MonthSummary } from '../../domain/plan'
import type { Category, Member, MonthPlan } from '../../domain/types'
import { Avatar } from '../../ui/Avatar'
import { ProgressBar } from '../../ui/controls'
import { DonutChart } from '../../ui/DonutChart'
import { categoryColor, NONE_COLOR } from '../palette'
import s from './month.module.css'

interface Props {
  plan: MonthPlan
  summary: MonthSummary
  members: Member[]
  categories: Category[]
}

export function MonthProgress({ plan, summary, members, categories }: Props) {
  const incomeTotal = plan.incomes.reduce((t, i) => t + i.income, 0)
  const rows = [
    ...categories.map((c, i) => ({
      id: c.id,
      name: c.name,
      color: categoryColor(i),
      spent: summary.spentByCategory[c.id] ?? 0,
      limit: plan.categoryLimits.find((l) => l.categoryId === c.id)?.limit ?? 0,
    })),
    { id: 'none', name: 'Sem categoria', color: NONE_COLOR, spent: summary.spentByCategory.none ?? 0, limit: 0 },
  ].filter((r) => r.spent > 0 || r.limit > 0)
  const remaining = summary.remainingToSpend ?? 0

  return (
    <>
      <section className={s.block} aria-labelledby="contrib">
        <h2 id="contrib">Contribuições</h2>
        <div className={s.card}>
          {members.map((m) => {
            const agreed = plan.incomes.find((i) => i.memberId === m.id)?.contribution ?? 0
            const done = summary.contributedBy[m.id] ?? 0
            return (
              <div key={m.id} className={s.line}>
                <div className={s.lineTop}>
                  <span className={s.who}>
                    <Avatar member={m} size={24} />
                    {m.name}
                  </span>
                  <span>
                    <b>{formatBRL(done)}</b> <span className={s.soft}>de {formatBRL(agreed)}</span>
                  </span>
                </div>
                <ProgressBar ratio={agreed ? done / agreed : 0} color={m.color} label={`Contribuição de ${m.name}`} />
              </div>
            )
          })}
          {incomeTotal > 0 && (
            <p className={s.income}>
              <span>Renda dos dois</span>
              <span className="num">{formatBRL(incomeTotal)}</span>
            </p>
          )}
        </div>
      </section>

      <section className={s.block} aria-labelledby="guardado">
        <h2 id="guardado">Guardado nas metas</h2>
        <div className={s.card}>
          <div className={s.line}>
            <div className={s.lineTop}>
              <b style={{ fontSize: 'var(--t-20)' }}>{formatBRL(summary.saved)}</b>
              <span className={s.soft}>meta de {formatBRL(plan.savingsTarget)}</span>
            </div>
            <ProgressBar ratio={plan.savingsTarget ? summary.saved / plan.savingsTarget : 0} label="Guardado do mês" />
          </div>
        </div>
      </section>

      <section className={s.block} aria-labelledby="gastos">
        <h2 id="gastos">Gastos</h2>
        <div className={s.card}>
          <div className={s.donutWrap}>
            <DonutChart
              label={`Gastos por categoria: ${formatBRL(summary.spent)}`}
              slices={rows.map((r) => ({ id: r.id, value: r.spent, color: r.color }))}
            />
            <div className={s.donutCenter}>
              <b style={{ color: remaining < 0 ? 'var(--c-danger)' : undefined }}>{formatBRL(remaining)}</b>
              <span>{remaining < 0 ? 'acima do limite' : 'pode gastar'}</span>
            </div>
          </div>
          <div className={s.lineTop}>
            <span className={s.soft}>Gasto</span>
            <span>
              <b>{formatBRL(summary.spent)}</b> <span className={s.soft}>de {formatBRL(plan.spendingLimit)}</span>
            </span>
          </div>
          {rows.map((r) => (
            <div key={r.id} className={s.line}>
              <div className={s.lineTop}>
                <span className={s.who}>
                  <span className={s.dot} style={{ background: r.color }} />
                  {r.name}
                </span>
                <span>
                  <b>{formatBRL(r.spent)}</b> {r.limit > 0 && <span className={s.soft}>de {formatBRL(r.limit)}</span>}
                </span>
              </div>
              {r.limit > 0 && (
                <ProgressBar ratio={r.spent / r.limit} color={r.spent > r.limit ? 'var(--c-danger)' : r.color} label={`${r.name}: gasto do limite`} />
              )}
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
