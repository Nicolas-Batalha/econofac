import { Link } from 'react-router'
import type { GoalProgress } from '../../domain/goals'
import { paceText } from './goalText'
import { formatBRL } from '../../domain/money'
import type { Goal } from '../../domain/types'
import { Icon } from '../../ui/Icon'
import { Ring } from '../../ui/Ring'
import s from './goals.module.css'

export function GoalCard({ goal, progress, index }: { goal: Goal; progress: GoalProgress; index: number }) {
  const pace = paceText(goal, progress)
  return (
    <Link to={`/metas/${goal.id}`} className={s.card}>
      <Ring ratio={progress.ratio} size={76} stroke={7} delay={0.1 + index * 0.07} label={`${goal.name}: ${Math.round(progress.ratio * 100)}%`}>
        <Icon name={goal.icon} size={28} />
      </Ring>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
          <span className={s.name}>{goal.name}</span>
          {goal.target > 0 && <span className={s.pct}>{Math.round(progress.ratio * 100)}%</span>}
        </div>
        <p className={s.meta}>
          {goal.target > 0 ? `${formatBRL(progress.saved)} de ${formatBRL(goal.target)}` : `${formatBRL(progress.saved)} guardados, sem valor definido`}
        </p>
        {pace && <p className={s.pace}>{pace}</p>}
      </div>
    </Link>
  )
}
