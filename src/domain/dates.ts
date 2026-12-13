/** "2026-12-13" -> "2026-12" */
export function monthKey(date: string): string {
  return date.slice(0, 7)
}

/** Whole calendar months from today's month to the deadline's month (can be negative). */
export function monthsUntil(today: string, deadline: string): number {
  const [y1, m1] = today.split('-').map(Number)
  const [y2, m2] = deadline.split('-').map(Number)
  return (y2 - y1) * 12 + (m2 - m1)
}

/** "2026-12" + 1 -> "2027-01" */
export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number)
  const idx = y * 12 + (m - 1) + delta
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, '0')}`
}

/** Local date as YYYY-MM-DD. */
export function todayISO(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`
}

const monthNames = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/** "dezembro" -> "Dezembro" */
export const capitalize = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1)

/** "2026-12" -> "dezembro" (with year when asked: "dezembro de 2026") */
export function monthLabel(month: string, withYear = false): string {
  const [y, m] = month.split('-').map(Number)
  return withYear ? `${monthNames[m - 1]} de ${y}` : monthNames[m - 1]
}

/** "2027-06-30" -> "jun/2027" */
export function shortMonthYear(date: string): string {
  const [y, m] = date.split('-').map(Number)
  return `${monthNames[m - 1].slice(0, 3)}/${y}`
}

/** "2026-12-13" -> "13 de dezembro" */
export function dayLabel(date: string): string {
  const [, m, d] = date.split('-').map(Number)
  return `${d} de ${monthNames[m - 1]}`
}
