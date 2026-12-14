import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useMemo, useRef, useState } from 'react'
import { PageHeader } from '../../app/chrome'
import { formatBRL } from '../../domain/money'
import { needsSummary, visibleItems } from '../../domain/needs'
import type { NeedItem } from '../../domain/types'
import { useMembers, useNeedItems, useNeedLists, useSaveNeedItem } from '../../data/queries'
import { Button, ChipGroup, EmptyState } from '../../ui/controls'
import { Icon } from '../../ui/Icon'
import { ease, reducedMotion } from '../../ui/motion'
import { haptic } from '../../ui/viewport'
import { useTxSheet } from '../transactions/TxSheetContext'
import { BoughtSheet } from './BoughtSheet'
import { ItemSheet } from './ItemSheet'
import { ListsSheet } from './ListsSheet'
import s from './needs.module.css'

const ALL = 'all'

export function NeedsPage() {
  const lists = useNeedLists().data
  const items = useNeedItems().data
  const members = useMembers().data ?? []
  const save = useSaveNeedItem()
  const tx = useTxSheet()
  const [filter, setFilter] = useState(ALL)
  const [editing, setEditing] = useState<{ item: NeedItem | null; key: number } | null>(null)
  const [buying, setBuying] = useState<NeedItem | null>(null)
  const [managing, setManaging] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  const [now] = useState(() => new Date())
  const shown = useMemo(() => visibleItems(items ?? [], now), [items, now])
  const sections = (lists ?? [])
    .filter((l) => filter === ALL || l.id === filter)
    .map((l) => {
      const its = shown.filter((i) => i.listId === l.id)
      return { list: l, items: its, summary: needsSummary(its) }
    })

  useGSAP(
    () => {
      if (reducedMotion() || !root.current) return
      gsap.from(root.current.querySelectorAll('[data-section]'), { y: 10, autoAlpha: 0, duration: 0.35, stagger: 0.06, ease: ease.out })
    },
    { dependencies: [filter, lists?.length], scope: root },
  )

  const markBought = (item: NeedItem, bought: boolean) => {
    if (bought) haptic()
    save.mutate({ ...item, boughtAt: bought ? new Date().toISOString() : null })
  }

  const newItem = () => setEditing({ item: null, key: Date.now() })

  return (
    <div ref={root}>
      <PageHeader
        title="Precisamos"
        back="/"
        action={
          <button type="button" className={`${s.pill} ${s.pillMain}`} onClick={newItem} disabled={!lists?.length}>
            + Item
          </button>
        }
      />

      {lists && lists.length === 0 && (
        <EmptyState icon="list" title="Nenhuma lista ainda.">
          <Button onClick={() => setManaging(true)}>Criar lista</Button>
        </EmptyState>
      )}

      {lists && lists.length > 0 && (
        <div className={s.filters}>
          {lists.length > 1 && (
            <ChipGroup
              label="Lista"
              value={filter}
              onChange={setFilter}
              options={[{ value: ALL, label: 'Tudo' }, ...lists.map((l) => ({ value: l.id, label: l.name, icon: l.icon }))]}
            />
          )}
          <button type="button" className={s.editLists} onClick={() => setManaging(true)}>
            <Icon name="edit" size={16} /> Editar listas
          </button>
        </div>
      )}

      {sections.map(({ list, items: its, summary }) => (
        <section key={list.id} className={s.section} data-section aria-labelledby={`lista-${list.id}`}>
          <div className={s.sectionHead}>
            <Icon name={list.icon} size={20} />
            <h2 id={`lista-${list.id}`}>{list.name}</h2>
            {summary.estimate > 0 && <span className={`${s.estimate} num`}>~{formatBRL(summary.estimate)}</span>}
          </div>
          {its.length === 0 ? (
            <p className={s.soft}>Nada por aqui. Toque em “+ Item”.</p>
          ) : (
            <ul className={s.items}>
              {its.map((i) => {
                const who = members.find((m) => m.id === i.requestedBy)
                const bought = i.boughtAt != null
                return (
                  <li key={i.id} className={`${s.item} ${bought ? s.bought : ''}`}>
                    <button
                      type="button"
                      className={s.check}
                      aria-label={bought ? `Desmarcar ${i.name}` : `Marcar ${i.name} como comprado`}
                      onClick={() => (bought ? markBought(i, false) : setBuying(i))}
                    >
                      {bought && <Icon name="check" size={16} strokeWidth={2.6} />}
                    </button>
                    {i.imageUrl && (
                      <img className={s.thumb} src={i.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => (e.currentTarget.style.display = 'none')} />
                    )}
                    <button type="button" className={s.itemName} onClick={() => setEditing({ item: i, key: Date.now() })}>
                      <span className={s.itemTitle}>{i.name}</span>
                      {(i.price != null || who) && (
                        <span className={s.itemMeta}>
                          {i.price != null && <span className="num">{formatBRL(i.price)}</span>}
                          {who && <span>{who.name}</span>}
                        </span>
                      )}
                    </button>
                    {i.url && (
                      <a className={s.open} href={i.url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir link de ${i.name}`}>
                        <Icon name="external" size={18} />
                      </a>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      ))}

      {editing && lists && (
        <ItemSheet
          key={editing.key}
          open
          item={editing.item}
          lists={lists}
          defaultListId={filter === ALL ? null : filter}
          onClose={() => setEditing(null)}
        />
      )}
      <BoughtSheet
        item={buying}
        list={lists?.find((l) => l.id === buying?.listId)}
        onClose={() => setBuying(null)}
        onJustMark={() => {
          if (buying) markBought(buying, true)
          setBuying(null)
        }}
        onRecord={() => {
          const item = buying
          const list = lists?.find((l) => l.id === item?.listId)
          setBuying(null)
          if (!item) return
          tx.open({
            type: 'expense',
            amount: item.price ?? undefined,
            categoryId: list?.categoryId ?? undefined,
            note: item.name,
            onSaved: () => markBought(item, true),
          })
        }}
      />
      <ListsSheet open={managing} onClose={() => setManaging(false)} />
    </div>
  )
}
