import { useState, type FormEvent } from 'react'
import { errorMessage } from '../../data/errors'
import { useRepo } from '../../data/RepoProvider'
import { Button, Field, Segmented } from '../../ui/controls'
import { GoogleLogo } from './GoogleLogo'
import s from './auth.module.css'

type Mode = 'signin' | 'signup'

export function AuthPage() {
  const repo = useRepo()
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [googleError, setGoogleError] = useState<string | null>(null)

  async function google() {
    setGoogleError(null)
    setBusy(true)
    try {
      await repo.signInWithGoogle()
    } catch (err) {
      setGoogleError(errorMessage(err))
      setBusy(false)
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (mode === 'signin') await repo.signIn(email, password)
      else if ((await repo.signUp(email, password)).needsConfirmation) setSent(true)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={s.page}>
      <div className={s.brand}>
        <img src="/icon.svg" width={36} height={36} alt="" />
        Juntinhos
      </div>
      <div>
        <h1 className={s.hero}>O dinheiro de vocês dois, rumo aos mesmos sonhos.</h1>
        <p className={s.lead}>Uma conta conjunta para guardar para a casa, o carro e o casamento, e saber quanto ainda podem gastar no mês.</p>
      </div>

      {sent ? (
        <p className={s.note} role="status">
          Enviamos um link de confirmação para {email}. Abra o e-mail, confirme e volte aqui para entrar.
        </p>
      ) : (
        <div className={s.form}>
          <Button variant="secondary" block onClick={google} disabled={busy} className={s.google}>
            <GoogleLogo />
            Entrar com Google
          </Button>
          {googleError && (
            <p role="alert" className={s.error}>
              {googleError}
            </p>
          )}
          <p className={s.divider}>
            <span>ou com e-mail</span>
          </p>
          <form className={s.form} onSubmit={submit} noValidate>
            <Segmented
              label="Acesso"
              value={mode}
              onChange={(m) => {
                setMode(m)
                setError(null)
              }}
              options={[
                { value: 'signin', label: 'Entrar' },
                { value: 'signup', label: 'Criar conta' },
              ]}
            />
            <Field label="E-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Field
              label="Senha"
              type="password"
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              hint={mode === 'signup' ? 'Pelo menos 6 caracteres.' : undefined}
              error={error}
              required
            />
            <Button type="submit" block disabled={busy || !email || !password}>
              {mode === 'signin' ? 'Entrar' : 'Criar conta'}
            </Button>
          </form>
        </div>
      )}
    </div>
  )
}
