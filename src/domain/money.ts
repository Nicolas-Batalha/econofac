import type { Cents } from './types'

const fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const AMOUNT = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/

/** 123456 -> "R$ 1.234,56" (regular spaces, "-R$ 5,00" for negatives). */
export function formatBRL(cents: Cents): string {
  return fmt.format(cents / 100).replace(/\s/g, ' ')
}

/** Parses Brazilian money text ("R$ 1.234,56", "10,5", "10") into cents; null when invalid or negative. */
export function parseBRL(input: string): Cents | null {
  let clean = input.replace(/R\$/i, '').trim()
  // Phone keypads often only offer ".": "12.50" means 12,50, while "1.234" stays a thousands separator.
  if (/^\d+\.\d{1,2}$/.test(clean)) clean = clean.replace('.', ',')
  const m = AMOUNT.exec(clean)
  if (!m) return null
  const reais = Number(m[1].replace(/\./g, ''))
  const cents = Number((m[2] ?? '0').padEnd(2, '0'))
  return reais * 100 + cents
}

/** Cents -> editable text without the currency symbol ("1234,5" style is accepted back by parseBRL). */
export function centsToInput(cents: Cents): string {
  return (cents / 100).toFixed(2).replace('.', ',')
}
