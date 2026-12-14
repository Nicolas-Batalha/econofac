import { Link } from 'react-router'
import { capitalize, monthKey, monthLabel, todayISO } from '../../domain/dates'
import { goalProgress } from '../../domain/goals'
import { formatBRL } from '../../domain/money'
import { monthSummary } from '../../domain/plan'
import { useBalances, useGoals, useMe, useMembers, useMonthPlan, useNeedItems, useTransactions } from '../../data/queries'
import { needsSummary } from '../../domain/needs'
import { AnimatedNumber } from '../../ui/AnimatedNumber'
import { Avatar } from '../../ui/Avatar'
import { EmptyState, ProgressBar } from '../../ui/controls'
import { Icon } from '../../ui/Icon'
import { Ring } from '../../ui/Ring'
import { TransactionRow } from '../transactions/TransactionRow'
import s from './home.module.css'

export function HomePage() {
  const today = todayISO()
  const month = monthKey(today)
  const me = useMe().data
  const members = useMembers().data ?? []
  const goals = useGoals().data ?? []
  const txs = useTransactions().data
  const plan = useMonthPlan(month).data ?? null
  const balances = useBalances()

  const summary = txs ? monthSummary(plan, txs, month) : null
  const reserved = balances ? balances.total - balances.free : 0

  return (
    <>
      <div className={s.top}>
        <p className={s.hello}>
          Olá,
          <strong>{me?.name}</strong>
        </p>
        <Link to="/ajustes" className={s.pair} aria-label="Ajustes">
          {members.map((m) => (
            <Avatar key={m.id} member={m} size={40} />
          ))}
        </Link>
      </div>

      <section aria-labelledby="saldo">
        <p id="saldo" className={s.balanceLabel}>
          Saldo do casal
        </p>
        <AnimatedNumber value={balances?.total ?? 0} className={s.balance} duration={1.2} />
        <div className={s.split}>
          <p>
            Livre
            <b>{formatBRL(balances?.free ?? 0)}</b>
          </p>
          <p>
            Separado nas metas
            <b>{formatBRL(reserved)}</b>
          </p>
        </div>
        {balances && balances.free < 0 && (
          <p className={s.warn} role="status">
            <Icon name="warning" size={20} style={{ color: 'var(--c-danger)', flex: 'none' }} />
            Os gastos passaram do saldo livre. Tire de uma meta para cobrir.
          </p>
        )}
      </section>

      <section className={s.section} aria-labelledby="mes">
        <div className={s.sectionHead}>
          <h2 id="mes">
            {capitalize(monthLabel(month))}
          </h2>
          <Link to="/mes" className={s.more}>
            Ver mês
          </Link>
        </div>
        {plan && summary ? (
          <div className={s.month}>
            <Link to="/mes" className={s.tile}>
              <span className={s.tileLabel}>Pode gastar</span>
              <span className={s.tileValue} style={{ color: (summary.remainingToSpend ?? 0) < 0 ? 'var(--c-danger)' : undefined }}>
                {formatBRL(summary.remainingToSpend ?? 0)}
              </span>
              <ProgressBar ratio={plan.spendingLimit ? summary.spent / plan.spendingLimit : 0} color="var(--c-peach)" label="Gasto do limite" />
              <span className={s.tileOf}>
                {formatBRL(summary.spent)} gastos
              </span>
            </Link>
            <Link to="/mes" className={s.tile}>
              <span className={s.tileLabel}>Guardado</span>
              <span className={s.tileValue}>{formatBRL(summary.saved)}</span>
              <ProgressBar ratio={plan.savingsTarget ? summary.saved / plan.savingsTarget : 0} label="Guardado da meta do mês" />
              <span className={s.tileOf}>meta de {formatBRL(plan.savingsTarget)}</span>
            </Link>
          </div>
        ) : (
          <Link to="/mes" className={`${s.tile} ${s.plan}`}>
            <span>
              <span className={s.tileValue} style={{ display: 'block' }}>
                Planejar {monthLabel(month)}
              </span>
              <span className={s.tileLabel}>Quanto cada um ganhou, quanto guardar e quanto gastar.</span>
            </span>
            <Icon name="chevronRight" />
          </Link>
        )}
      </section>

      <NeedsCard />

      <section className={s.section} aria-labelledby="metas">
        <div className={s.sectionHead}>
          <h2 id="metas">Metas</h2>
          <Link to="/metas" className={s.more}>
            Ver todas
          </Link>
        </div>
        <div className={s.goals}>
          {goals.map((g, i) => {
            const p = goalProgress(g, balances?.byGoal[g.id] ?? 0, today)
            return (
              <Link key={g.id} to={`/metas/${g.id}`} className={s.goal}>
                <Ring ratio={p.ratio} size={72} stroke={7} delay={0.25 + i * 0.08} label={`${g.name}: ${Math.round(p.ratio * 100)}%`}>
                  <Icon name={g.icon} size={26} />
                </Ring>
                <span>
                  <span className={s.goalName} style={{ display: 'block' }}>
                    {g.name}
                  </span>
                  <span className={s.goalSub} style={{ display: 'block' }}>
                    {g.target > 0 ? `Faltam ${formatBRL(p.remaining)}` : 'Defina o valor'}
                  </span>
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      <section className={s.section} aria-labelledby="recentes">
        <div className={s.sectionHead}>
          <h2 id="recentes">Últimas movimentações</h2>
          <Link to="/historico" className={s.more}>
            Histórico
          </Link>
        </div>
        {txs && txs.length === 0 ? (
          <EmptyState icon="plus" title="Nada lançado ainda">
            <p>Toque no botão verde para registrar o primeiro depósito.</p>
          </EmptyState>
        ) : (
          txs?.slice(0, 5).map((t) => <TransactionRow key={t.id} tx={t} />)
        )}
      </section>
    </>
  )
}

function NeedsCard() {
  const items = useNeedItems().data
  if (!items) return null
  const { pending, estimate } = needsSummary(items)
  return (
    <Link to="/precisamos" className={s.needs}>
      <Icon name="list" size={22} />
      <span className={s.needsText}>
        <b>Precisamos</b>
        <span>
          {pending === 0 ? 'Nada pendente' : `${pending} ${pending === 1 ? 'item' : 'itens'}`}
          {estimate > 0 && ` · ~${formatBRL(estimate)}`}
        </span>
      </span>
      <Icon name="chevronRight" size={18} />
    </Link>
  )
}
