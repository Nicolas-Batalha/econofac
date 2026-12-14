import { Sheet } from '../../ui/Sheet'

export function ListsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Listas">
      <div />
    </Sheet>
  )
}
