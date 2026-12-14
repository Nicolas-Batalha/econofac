import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Transaction } from '../../domain/types'
import { TransactionSheet } from './TransactionSheet'

/** Fields the caller may pre-fill (e.g. "Guardar" on a goal) or a full transaction to edit. */
export type TxPreset = Partial<Pick<Transaction, 'type' | 'goalId' | 'categoryId' | 'amount'>> & {
  edit?: Transaction
  /** Pre-fills Descrição. */
  note?: string
  /** Runs after the transaction is saved (not when the sheet is closed without saving). */
  onSaved?: () => void
}

interface Ctx {
  open: (preset?: TxPreset) => void
}

const TxSheetCtx = createContext<Ctx>({ open: () => {} })

export function TxSheetProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ open: boolean; preset: TxPreset; key: number }>({ open: false, preset: {}, key: 0 })
  const open = useCallback((preset: TxPreset = {}) => setState((s) => ({ open: true, preset, key: s.key + 1 })), [])
  const value = useMemo(() => ({ open }), [open])
  return (
    <TxSheetCtx.Provider value={value}>
      {children}
      <TransactionSheet key={state.key} open={state.open} preset={state.preset} onClose={() => setState((s) => ({ ...s, open: false }))} />
    </TxSheetCtx.Provider>
  )
}

export const useTxSheet = () => useContext(TxSheetCtx)
