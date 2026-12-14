import { useState } from 'react'
import type { NeedList } from '../../domain/types'
import { useCategories, useDeleteNeedList, useNeedItems, useNeedLists, useSaveNeedList } from '../../data/queries'
import { ChipGroup } from '../../ui/controls'
import { Icon } from '../../ui/Icon'
import { IconPicker } from '../../ui/IconPicker'
import { Sheet } from '../../ui/Sheet'
import s from './needs.module.css'

const NONE = 'none'

/** Add, rename, restyle and delete the couple's lists. */
export function ListsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const lists = useNeedLists().data ?? []
  const items = useNeedItems().data ?? []
  const save = useSaveNeedList()
  const del = useDeleteNeedList()
  const [expanded, setExpanded] = useState<string | null>(null)
  const [name, setName] = useState('')

  const remove = (l: NeedList) => {
    const n = items.filter((i) => i.listId === l.id).length
    if (window.confirm(`Apagar a lista ${l.name} e ${n} ${n === 1 ? 'item' : 'itens'}?`)) del.mutate(l.id)
  }

  return (
    <Sheet open={open} onClose={onClose} title="Listas">
      <div className={s.form}>
        {lists.map((l) => (
          <ListRow
            key={l.id}
            list={l}
            expanded={expanded === l.id}
            onToggle={() => setExpanded(expanded === l.id ? null : l.id)}
            onDelete={() => remove(l)}
          />
        ))}
        <form
          className={s.listRow}
          onSubmit={async (e) => {
            e.preventDefault()
            if (!name.trim()) return
            await save.mutateAsync({ name: name.trim(), icon: 'dots', categoryId: null, sortOrder: lists.length })
            setName('')
          }}
        >
          <span className={s.listIcon}>
            <Icon name="plus" size={20} />
          </span>
          <input className={s.listInput} aria-label="Nova lista" placeholder="Nova lista" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
          <button type="submit" className={s.iconBtn} aria-label="Adicionar lista" disabled={!name.trim()}>
            <Icon name="check" size={18} />
          </button>
        </form>
      </div>
    </Sheet>
  )
}

function ListRow({ list, expanded, onToggle, onDelete }: { list: NeedList; expanded: boolean; onToggle: () => void; onDelete: () => void }) {
  const save = useSaveNeedList()
  const categories = useCategories().data ?? []
  const [name, setName] = useState(list.name)
  return (
    <div className={s.listBlock}>
      <div className={s.listRow}>
        <button type="button" className={s.listIcon} aria-label={`Ajustar lista ${list.name}`} aria-expanded={expanded} onClick={onToggle}>
          <Icon name={list.icon} size={20} />
        </button>
        <input
          className={s.listInput}
          aria-label={`Nome da lista ${list.name}`}
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name.trim() && name.trim() !== list.name && save.mutate({ ...list, name: name.trim() })}
        />
        <button type="button" className={s.iconBtn} aria-label={`Excluir lista ${list.name}`} onClick={onDelete}>
          <Icon name="trash" size={18} />
        </button>
      </div>
      {expanded && (
        <div className={s.listMore}>
          <IconPicker value={list.icon} onChange={(icon) => save.mutate({ ...list, icon })} />
          <ChipGroup
            label="Categoria do gasto"
            value={list.categoryId ?? NONE}
            onChange={(v) => save.mutate({ ...list, categoryId: v === NONE ? null : v })}
            options={[{ value: NONE, label: 'Nenhuma' }, ...categories.map((c) => ({ value: c.id, label: c.name, icon: c.icon }))]}
          />
        </div>
      )}
    </div>
  )
}
