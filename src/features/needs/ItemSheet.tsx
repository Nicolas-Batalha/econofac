import { useState, type FormEvent } from 'react'
import type { Cents, NeedItem, NeedList } from '../../domain/types'
import { errorMessage } from '../../data/errors'
import { useDeleteNeedItem, useMe, useSaveNeedItem } from '../../data/queries'
import { Button, ChipGroup, Field, MoneyInput } from '../../ui/controls'
import { Sheet } from '../../ui/Sheet'
import s from './needs.module.css'

/** Create or edit one item. `item` null with `open` = new item, optionally in `defaultListId`. */
export function ItemSheet({
  open, item, lists, defaultListId, onClose,
}: { open: boolean; item: NeedItem | null; lists: NeedList[]; defaultListId: string | null; onClose: () => void }) {
  const me = useMe().data
  const save = useSaveNeedItem()
  const remove = useDeleteNeedItem()
  const [name, setName] = useState(item?.name ?? '')
  const [price, setPrice] = useState<Cents | null>(item?.price ?? null)
  const [listId, setListId] = useState<string | null>(item?.listId ?? defaultListId ?? lists[0]?.id ?? null)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setError('Dê um nome ao item.')
    if (!listId) return setError('Escolha a lista.')
    if (!me) return
    try {
      await save.mutateAsync({
        id: item?.id, listId, name: name.trim(), price, requestedBy: item?.requestedBy ?? me.id, boughtAt: item?.boughtAt ?? null,
      })
      onClose()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={item ? 'Editar item' : 'Novo item'}>
      <form className={s.form} onSubmit={submit} noValidate>
        <Field label="Nome" value={name} maxLength={60} autoFocus placeholder="Ex.: Toalha de banho" onChange={(e) => setName(e.target.value)} />
        <MoneyInput label="Preço estimado (opcional)" value={price} onChange={setPrice} />
        <ChipGroup label="Lista" value={listId} onChange={setListId} options={lists.map((l) => ({ value: l.id, label: l.name, icon: l.icon }))} />
        {error && (
          <p role="alert" className={s.error}>
            {error}
          </p>
        )}
        <Button type="submit" block disabled={save.isPending}>
          Salvar
        </Button>
        {item && (
          <Button
            variant="danger"
            block
            disabled={remove.isPending}
            onClick={async () => {
              await remove.mutateAsync(item.id)
              onClose()
            }}
          >
            Excluir
          </Button>
        )}
      </form>
    </Sheet>
  )
}
