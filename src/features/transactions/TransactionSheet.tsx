import { Sheet } from '../../ui/Sheet'
import type { TxPreset } from './TxSheetContext'

// Placeholder until Task 8.
export function TransactionSheet({ open, onClose }: { open: boolean; preset: TxPreset; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Nova movimentação">
      <p />
    </Sheet>
  )
}
