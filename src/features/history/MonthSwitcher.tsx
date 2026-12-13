import { addMonths, capitalize, monthLabel } from '../../domain/dates'
import { Icon } from '../../ui/Icon'
import s from './history.module.css'

export function MonthSwitcher({ month, onChange, max }: { month: string; onChange: (m: string) => void; max?: string }) {
  return (
    <div className={s.monthNav}>
      <button type="button" onClick={() => onChange(addMonths(month, -1))} aria-label="Mês anterior">
        <Icon name="chevronLeft" size={20} />
      </button>
      <span className={s.monthName} aria-live="polite">
        {capitalize(monthLabel(month, true))}
      </span>
      <button type="button" onClick={() => onChange(addMonths(month, 1))} aria-label="Próximo mês" disabled={max != null && month >= max}>
        <Icon name="chevronRight" size={20} />
      </button>
    </div>
  )
}
