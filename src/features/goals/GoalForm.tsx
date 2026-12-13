import { useState, type FormEvent } from 'react'
import type { Cents, Goal, GoalIcon } from '../../domain/types'
import { errorMessage } from '../../data/errors'
import { useSaveGoal } from '../../data/queries'
import { Button, Field, MoneyInput } from '../../ui/controls'
import { Icon } from '../../ui/Icon'
import { Sheet } from '../../ui/Sheet'
import s from './goals.module.css'

const ICONS: { value: GoalIcon; label: string }[] = [
  { value: 'house', label: 'Casa' },
  { value: 'car', label: 'Carro' },
  { value: 'license', label: 'Documento' },
  { value: 'sofa', label: 'Móveis' },
  { value: 'rings', label: 'Casamento' },
  { value: 'plane', label: 'Viagem' },
  { value: 'piggy', label: 'Reserva' },
]

export function GoalForm({ open, onClose, goal, nextOrder }: { open: boolean; onClose: () => void; goal?: Goal; nextOrder: number }) {
  const save = useSaveGoal()
  const [name, setName] = useState(goal?.name ?? '')
  const [icon, setIcon] = useState<GoalIcon>(goal?.icon ?? 'piggy')
  const [target, setTarget] = useState<Cents | null>(goal?.target || null)
  const [deadline, setDeadline] = useState(goal?.deadline ?? '')
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setError('Dê um nome para a meta.')
    try {
      await save.mutateAsync({
        id: goal?.id,
        name: name.trim(),
        icon,
        target: target ?? 0,
        deadline: deadline || null,
        sortOrder: goal?.sortOrder ?? nextOrder,
      })
      onClose()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={goal ? 'Editar meta' : 'Nova meta'}>
      <form className={s.form} onSubmit={submit} noValidate>
        <Field label="Nome" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} data-autofocus="" />
        <div role="radiogroup" aria-label="Ícone" className={s.icons}>
          {ICONS.map((i) => (
            <button key={i.value} type="button" role="radio" aria-checked={icon === i.value} aria-label={i.label} onClick={() => setIcon(i.value)}>
              <Icon name={i.value} size={24} />
            </button>
          ))}
        </div>
        <MoneyInput key={goal?.id ?? 'new'} label="Quanto precisam juntar" value={target} onChange={setTarget} />
        <Field label="Até quando (opcional)" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        {error && (
          <p role="alert" style={{ color: 'var(--c-danger)', fontSize: 'var(--t-14)' }}>
            {error}
          </p>
        )}
        <Button type="submit" block disabled={save.isPending}>
          {goal ? 'Salvar meta' : 'Criar meta'}
        </Button>
      </form>
    </Sheet>
  )
}

