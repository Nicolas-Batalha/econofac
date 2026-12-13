import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { errorMessage } from '../../data/errors'
import { useRepo } from '../../data/RepoProvider'
import { Button, Field, Segmented } from '../../ui/controls'
import s from '../auth/auth.module.css'

type Mode = 'create' | 'join'

export function CouplePage() {
  const repo = useRepo()
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [mode, setMode] = useState<Mode>('create')
  const [coupleName, setCoupleName] = useState('')
  const [code, setCode] = useState('')
  const [myName, setMyName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (mode === 'create') await repo.createCouple(coupleName, myName)
      else await repo.joinCouple(code, myName)
      await qc.invalidateQueries()
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  const ready = myName.trim() && (mode === 'create' ? coupleName.trim() : code.trim().length === 6)

  return (
    <div className={s.page}>
      <div>
        <h1 className={s.hero}>Agora, o espaço de vocês.</h1>
        <p className={s.lead}>Quem chega primeiro cria o espaço e recebe um código. O outro entra com esse código.</p>
      </div>
      <form className={s.form} onSubmit={submit} noValidate>
        <Segmented
          label="Como começar"
          value={mode}
          onChange={(m) => {
            setMode(m)
            setError(null)
          }}
          options={[
            { value: 'create', label: 'Criar espaço' },
            { value: 'join', label: 'Tenho um código' },
          ]}
        />
        <Field label="Seu nome" autoComplete="given-name" value={myName} onChange={(e) => setMyName(e.target.value)} maxLength={40} />
        {mode === 'create' ? (
          <Field label="Nome do espaço" placeholder="Ex.: Nós dois" value={coupleName} onChange={(e) => setCoupleName(e.target.value)} maxLength={60} error={error} />
        ) : (
          <Field
            label="Código de convite"
            placeholder="6 letras"
            autoCapitalize="characters"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
            error={error}
          />
        )}
        <Button type="submit" block disabled={busy || !ready}>
          {mode === 'create' ? 'Criar espaço' : 'Entrar no espaço'}
        </Button>
      </form>
    </div>
  )
}
