import { useSearchParams } from 'react-router'
import { monthKey, todayISO } from '../../domain/dates'

/** Route id for expenses without a category. */
export const NO_CATEGORY = 'sem'

/** Month and person live in the URL so the category detail and its back link keep them. */
export function useSpendingFilters() {
  const [params, setParams] = useSearchParams()
  const thisMonth = monthKey(todayISO())
  const raw = params.get('mes')
  const month = raw && /^\d{4}-\d{2}$/.test(raw) && raw <= thisMonth ? raw : thisMonth
  const memberId = params.get('pessoa')
  const update = (next: { mes?: string; pessoa?: string | null }) => {
    const p = new URLSearchParams(params)
    if (next.mes !== undefined) p.set('mes', next.mes)
    if (next.pessoa !== undefined) {
      if (next.pessoa) p.set('pessoa', next.pessoa)
      else p.delete('pessoa')
    }
    setParams(p, { replace: true })
  }
  return {
    thisMonth,
    month,
    memberId,
    setMonth: (mes: string) => update({ mes }),
    setMemberId: (pessoa: string | null) => update({ pessoa }),
    query: params.toString() ? `?${params.toString()}` : '',
  }
}
