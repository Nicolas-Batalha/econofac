import { useState, type FormEvent } from 'react'
import { formatBRL } from '../../domain/money'
import type { Cents } from '../../domain/types'
import { useDeleteWeddingItem, useSaveWeddingItem, useWeddingItems } from '../../data/queries'
import { Button, Field, MoneyInput, ProgressBar } from '../../ui/controls'
import { Icon } from '../../ui/Icon'
import s from './goals.module.css'

export function weddingTotals(items: { price: Cents; bought: boolean }[]) {
  const planned = items.reduce((t, i) => t + i.price, 0)
  const bought = items.filter((i) => i.bought).reduce((t, i) => t + i.price, 0)
  return { planned, bought }
}

export function WeddingList() {
  const items = useWeddingItems().data ?? []
  const save = useSaveWeddingItem()
  const remove = useDeleteWeddingItem()
  const [name, setName] = useState('')
  const [price, setPrice] = useState<Cents | null>(null)
  const [formKey, setFormKey] = useState(0)
  const totals = weddingTotals(items)

  async function add(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    await save.mutateAsync({ name: name.trim(), price: price ?? 0, bought: false, sortOrder: items.length })
    setName('')
    setPrice(null)
    setFormKey((k) => k + 1)
  }

  return (
    <section className={s.section} aria-labelledby="lista-casamento">
      <h2 id="lista-casamento">Lista do casamento</h2>
      <div className={s.wedTotals}>
        <span>Comprado {formatBRL(totals.bought)}</span>
        <span>Previsto {formatBRL(totals.planned)}</span>
      </div>
      <ProgressBar ratio={totals.planned ? totals.bought / totals.planned : 0} label="Comprado do previsto" />
      <ul style={{ listStyle: 'none', padding: 0, margin: 'var(--s-3) 0 0' }}>
        {items.map((i) => (
          <li key={i.id} className={s.item}>
            <button
              type="button"
              role="checkbox"
              aria-checked={i.bought}
              aria-label={`${i.name} comprado`}
              className={s.check}
              onClick={() => save.mutate({ ...i, bought: !i.bought })}
            >
              {i.bought && <Icon name="check" size={18} strokeWidth={2.6} />}
            </button>
            <span className={i.bought ? s.bought : undefined}>{i.name}</span>
            <span className="num">{formatBRL(i.price)}</span>
            <button type="button" className={s.iconBtn} style={{ width: 36, height: 36, background: 'transparent' }} aria-label={`Remover ${i.name}`} onClick={() => remove.mutate(i.id)}>
              <Icon name="trash" size={18} style={{ color: 'var(--c-text-soft)' }} />
            </button>
          </li>
        ))}
      </ul>
      <form className={s.addRow} onSubmit={add} key={formKey}>
        <Field label="Item" placeholder="Ex.: Bolo" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        <MoneyInput label="Preço" value={price} onChange={setPrice} />
        <Button type="submit" variant="secondary" aria-label="Adicionar item" disabled={!name.trim()} style={{ width: 52, padding: 0 }}>
          <Icon name="plus" size={22} />
        </Button>
      </form>
    </section>
  )
}
