import type { NeedItem, NeedList } from '../../domain/types'
import { formatBRL } from '../../domain/money'
import { Button } from '../../ui/controls'
import { Sheet } from '../../ui/Sheet'
import s from './needs.module.css'

/** Asks whether a purchase should also be recorded as an expense. */
export function BoughtSheet({
  item, list, onRecord, onJustMark, onClose,
}: { item: NeedItem | null; list: NeedList | undefined; onRecord: () => void; onJustMark: () => void; onClose: () => void }) {
  return (
    <Sheet open={item != null} onClose={onClose} title={item ? `Comprou ${item.name}?` : ''}>
      {item && (
        <div className={s.form}>
          <p className={s.soft}>
            Lançar como gasto coloca a compra na tela Gastos{item.price != null ? ` com ${formatBRL(item.price)}` : ''}
            {list?.categoryId ? ', já na categoria da lista' : ''}. Você pode ajustar antes de salvar.
          </p>
          <Button block onClick={onRecord}>
            Lançar como gasto
          </Button>
          <Button variant="secondary" block onClick={onJustMark}>
            Só marcar como comprado
          </Button>
        </div>
      )}
    </Sheet>
  )
}
