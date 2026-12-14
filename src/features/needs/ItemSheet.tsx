import { useRef, useState, type FormEvent } from 'react'
import { isSafeUrl } from '../../domain/linkPreview'
import type { Cents, NeedItem, NeedList } from '../../domain/types'
import { errorMessage } from '../../data/errors'
import { fetchLinkPreview } from '../../data/linkPreview'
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
  const [url, setUrl] = useState(item?.url ?? '')
  const [imageUrl, setImageUrl] = useState<string | null>(item?.imageUrl ?? null)
  const [preview, setPreview] = useState<'idle' | 'loading' | 'none'>('idle')
  const [priceKey, setPriceKey] = useState(0)
  const lastLooked = useRef(item?.url ?? '')

  async function lookUp(raw: string) {
    const link = raw.trim()
    if (!link || link === lastLooked.current) return
    lastLooked.current = link
    setImageUrl(null)
    if (!isSafeUrl(link)) return setPreview('none')
    setPreview('loading')
    const found = await fetchLinkPreview(link)
    if (lastLooked.current !== link) return
    setImageUrl(found?.image ?? null)
    setPreview(found?.image ? 'idle' : 'none')
    if (found?.price != null && price == null) {
      setPrice(found.price)
      setPriceKey((k) => k + 1)
    }
    if (found?.title && !name.trim()) setName(found.title.slice(0, 60))
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setError('Dê um nome ao item.')
    if (!listId) return setError('Escolha a lista.')
    if (!me) return
    try {
      await save.mutateAsync({
        id: item?.id,
        listId,
        name: name.trim(),
        price,
        url: url.trim() || null,
        imageUrl: url.trim() ? imageUrl : null,
        requestedBy: item?.requestedBy ?? me.id,
        boughtAt: item?.boughtAt ?? null,
      })
      onClose()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={item ? 'Editar item' : 'Novo item'}>
      <form className={s.form} onSubmit={submit} noValidate>
        <Field
          label="Nome"
          value={name}
          maxLength={60}
          autoFocus
          autoCapitalize="sentences"
          enterKeyHint="next"
          placeholder="Ex.: Toalha de banho"
          onChange={(e) => setName(e.target.value)}
        />
        <Field
          label="Link do produto (opcional)"
          type="url"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="done"
          placeholder="Cole o link da loja"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onBlur={(e) => void lookUp(e.target.value)}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData('text')
            if (pasted) setTimeout(() => void lookUp(pasted), 0)
          }}
        />
        {url.trim() !== '' && (
          <div className={s.preview} aria-live="polite">
            {preview === 'loading' && <span className={s.soft}>Buscando foto…</span>}
            {preview === 'none' && <span className={s.soft}>Não achamos foto neste link.</span>}
            {imageUrl && preview !== 'loading' && (
              <img src={imageUrl} alt={`Foto de ${name.trim() || 'produto'}`} referrerPolicy="no-referrer" onError={() => setImageUrl(null)} />
            )}
          </div>
        )}
        <MoneyInput key={priceKey} label="Preço estimado (opcional)" value={price} onChange={setPrice} />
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
