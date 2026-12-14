import { useState } from 'react'
import { PageHeader } from '../../app/chrome'
import type { Category } from '../../domain/types'
import { isDemo } from '../../data/createRepo'
import { useCategories, useCouple, useDeleteCategory, useMe, useMembers, useSaveCategory, useUpdateMe } from '../../data/queries'
import { useRepo } from '../../data/RepoProvider'
import { Avatar } from '../../ui/Avatar'
import { Button, Field } from '../../ui/controls'
import { Icon } from '../../ui/Icon'
import { colorOf } from '../palette'
import { CategoryAppearance } from './CategoryAppearance'
import s from './settings.module.css'

const COLORS = ['#C6F432', '#FFB38A', '#8FD3FF', '#C9A7FF', '#F5E07A', '#FF8FB1']

export function SettingsPage() {
  const repo = useRepo()
  const me = useMe().data
  const couple = useCouple().data
  const members = useMembers().data ?? []
  const categories = useCategories().data ?? []
  const [styling, setStyling] = useState<string | null>(null)
  const updateMe = useUpdateMe()
  const [name, setName] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  async function copy() {
    if (!couple) return
    try {
      await navigator.clipboard.writeText(couple.inviteCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard blocked: the code is on screen to type */
    }
  }

  return (
    <>
      <PageHeader title="Ajustes" back="/" />

      <section className={s.block} aria-labelledby="perfil" style={{ marginTop: 0 }}>
        <h2 id="perfil">Você</h2>
        {me && (
          <div className={s.card}>
            <Field
              label="Seu nome"
              value={name ?? me.name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => name?.trim() && name.trim() !== me.name && updateMe.mutate({ name: name.trim(), color: me.color })}
            />
            <div>
              <p className={s.soft} id="cor" style={{ marginBottom: 'var(--s-2)' }}>
                Sua cor
              </p>
              <div role="radiogroup" aria-labelledby="cor" className={s.colors}>
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={me.color.toUpperCase() === c}
                    aria-label={`Cor ${c}`}
                    style={{ background: c }}
                    onClick={() => updateMe.mutate({ name: me.name, color: c })}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      <section className={s.block} aria-labelledby="casal">
        <h2 id="casal">{couple?.name ?? 'Espaço do casal'}</h2>
        <div className={s.card}>
          <div className={s.members}>
            {members.map((m) => (
              <span key={m.id} className={s.member}>
                <Avatar member={m} size={32} />
                {m.name}
                {m.id === me?.id && <span className={s.soft}>(você)</span>}
              </span>
            ))}
          </div>
          {couple && members.length < 2 && (
            <>
              <p className={s.soft}>Envie este código para seu par entrar no espaço:</p>
              <div className={s.code}>
                <span className={s.codeValue}>{couple.inviteCode}</span>
                <Button variant="secondary" onClick={copy}>
                  <Icon name={copied ? 'check' : 'copy'} size={20} />
                  {copied ? 'Copiado' : 'Copiar'}
                </Button>
              </div>
            </>
          )}
        </div>
      </section>

      <section className={s.block} aria-labelledby="categorias">
        <h2 id="categorias">Categorias de gasto</h2>
        <div className={s.card}>
          {categories.map((c, i) => (
            <CategoryRow key={c.id} category={c} index={i} onAppearance={() => setStyling(c.id)} />
          ))}
          <AddCategory nextOrder={categories.length} />
        </div>
        <CategoryAppearance
          category={categories.find((c) => c.id === styling) ?? null}
          index={categories.findIndex((c) => c.id === styling)}
          onClose={() => setStyling(null)}
        />
      </section>

      <div className={s.block}>
        <Button variant="secondary" block onClick={() => void repo.signOut()}>
          <Icon name="logout" size={20} /> Sair
        </Button>
        {isDemo() && <p className={s.soft} style={{ textAlign: 'center', marginTop: 'var(--s-4)' }}>Modo demonstração: os dados ficam só nesta aba.</p>}
      </div>
    </>
  )
}

function CategoryRow({ category, index, onAppearance }: { category: Category; index: number; onAppearance: () => void }) {
  const save = useSaveCategory()
  const del = useDeleteCategory()
  const [name, setName] = useState(category.name)
  return (
    <div className={s.cat}>
      <button
        type="button"
        className={s.catBadge}
        style={{ background: colorOf(category, index) }}
        aria-label={`Aparência de ${category.name}`}
        onClick={onAppearance}
      >
        <Icon name={category.icon} size={20} />
      </button>
      <input
        aria-label={`Nome da categoria ${category.name}`}
        value={name}
        maxLength={30}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => name.trim() && name.trim() !== category.name && save.mutate({ ...category, name: name.trim() })}
      />
      <button type="button" className={s.iconBtn} aria-label={`Excluir ${category.name}`} onClick={() => del.mutate(category.id)}>
        <Icon name="trash" size={18} />
      </button>
    </div>
  )
}

function AddCategory({ nextOrder }: { nextOrder: number }) {
  const save = useSaveCategory()
  const [name, setName] = useState('')
  return (
    <form
      className={s.cat}
      onSubmit={async (e) => {
        e.preventDefault()
        if (!name.trim()) return
        await save.mutateAsync({ name: name.trim(), icon: 'dots', sortOrder: nextOrder })
        setName('')
      }}
    >
      <Icon name="plus" size={22} />
      <input aria-label="Nova categoria" placeholder="Nova categoria" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />
      <button type="submit" className={s.iconBtn} aria-label="Adicionar categoria" disabled={!name.trim()}>
        <Icon name="check" size={18} />
      </button>
    </form>
  )
}
