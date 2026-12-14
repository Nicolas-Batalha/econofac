import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef } from 'react'
import { yearlyPlan } from '../../domain/goals'
import { formatBRL } from '../../domain/money'
import type { Cents, Goal } from '../../domain/types'
import { Icon } from '../../ui/Icon'
import { ease, reducedMotion } from '../../ui/motion'
import { categoryColor } from '../palette'
import s from './goals.module.css'

/** "How much per year" for every dated goal, so the couple sees the road to the wedding, the car… */
export function YearlyPlan({ goals, savedByGoal, today }: { goals: Goal[]; savedByGoal: Record<string, Cents>; today: string }) {
  const root = useRef<HTMLElement>(null)
  const { years, undated } = yearlyPlan(goals, savedByGoal, today)
  const colorOf = (id: string) => categoryColor(Math.max(0, goals.findIndex((g) => g.id === id)))
  const nameOf = (id: string) => goals.find((g) => g.id === id)?.name ?? ''

  useGSAP(
    () => {
      if (reducedMotion() || !root.current) return
      gsap.from(root.current.querySelectorAll('[data-seg]'), { scaleX: 0, transformOrigin: 'left center', duration: 0.6, stagger: 0.04, ease: ease.out })
    },
    { dependencies: [years.length], scope: root },
  )

  if (years.length === 0 && undated.length === 0) return null
  return (
    <section ref={root} className={s.yearly} aria-labelledby="plano-ano">
      <h2 id="plano-ano" className={s.yearlyTitle}>
        Plano por ano
      </h2>
      <p className={s.meta}>Quanto juntar em cada ano para chegar em todas as metas no prazo.</p>
      {years.map((y) => (
        <article key={y.year} className={s.yearCard} aria-labelledby={`ano-${y.year}`}>
          <div className={s.yearHead}>
            <h3 id={`ano-${y.year}`}>{y.year}</h3>
            <div className={s.yearTotal}>
              <strong className="num">{formatBRL(y.total)}</strong>
              <span>
                {y.months === 1
                  ? 'em 1 mês'
                  : `≈ ${formatBRL(Math.ceil(y.total / y.months))} por mês${y.months < 12 ? ` · ${y.months} meses` : ''}`}
              </span>
            </div>
          </div>
          <div className={s.stack} aria-hidden>
            {y.byGoal.map((b) => (
              <span key={b.goalId} data-seg style={{ flexGrow: b.amount, background: colorOf(b.goalId) }} />
            ))}
          </div>
          <ul className={s.legend}>
            {y.byGoal.map((b) => (
              <li key={b.goalId}>
                <span className={s.dot} style={{ background: colorOf(b.goalId) }} />
                <span className={s.legendName}>{nameOf(b.goalId)}</span>
                <span className="num">{formatBRL(b.amount)}</span>
              </li>
            ))}
          </ul>
        </article>
      ))}
      {undated.length > 0 && (
        <p className={s.undated}>
          <Icon name="calendar" size={18} />
          <span>
            Sem prazo, fora do plano: {undated.map(nameOf).join(', ')}. Defina uma data na meta para ela entrar aqui.
          </span>
        </p>
      )}
    </section>
  )
}
