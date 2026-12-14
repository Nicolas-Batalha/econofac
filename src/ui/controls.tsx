import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { centsToInput, parseBRL } from '../domain/money'
import type { Cents } from '../domain/types'
import { Icon, type IconName } from './Icon'
import { clampRatio, ease, reducedMotion } from './motion'
import s from './controls.module.css'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

export function Button({
  variant = 'primary',
  block,
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; block?: boolean }) {
  return <button type="button" className={`${s.btn} ${s[variant]} ${block ? s.block : ''} ${className ?? ''}`} {...rest} />
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
  error?: string | null
}

/** Keyboard hints phones use: capitalise prose, never addresses; "done" instead of a bare return key. */
function keyboardDefaults(type: string | undefined): Partial<InputHTMLAttributes<HTMLInputElement>> {
  if (type === 'email' || type === 'url' || type === 'password') return { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false, enterKeyHint: 'done' }
  if (type === 'date') return {}
  return { autoCapitalize: 'sentences', enterKeyHint: 'done' }
}

export function Field({ label, hint, error, id, ...rest }: FieldProps) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <div className={s.field}>
      <label htmlFor={fid} className={s.label}>
        {label}
      </label>
      <input id={fid} className={s.input} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${fid}-m` : undefined} {...keyboardDefaults(rest.type)} {...rest} />
      {error ? (
        <p id={`${fid}-m`} className={s.error} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${fid}-m`} className={s.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}

interface MoneyInputProps {
  label: string
  value: Cents | null
  onChange: (cents: Cents | null) => void
  big?: boolean
  autoFocus?: boolean
  error?: string | null
}

/** Free-typed Brazilian money ("1.234,56"). Reports cents, or null while empty/invalid. */
export function MoneyInput({ label, value, onChange, big, autoFocus, error }: MoneyInputProps) {
  const id = useId()
  const [text, setText] = useState(value != null && value > 0 ? centsToInput(value) : '')
  const [touched, setTouched] = useState(false)
  const parsed = text.trim() === '' ? null : parseBRL(text)
  const invalid = text.trim() !== '' && parsed === null
  const message = invalid && touched ? 'Valor inválido' : error

  return (
    <div className={s.field}>
      <label htmlFor={id} className={s.label}>
        {label}
      </label>
      <div className={`${s.money} ${big ? s.moneyBig : ''}`}>
        <span className={s.currency} aria-hidden>
          R$
        </span>
        <input
          id={id}
          className={s.moneyInput}
          inputMode="decimal"
          enterKeyHint="done"
          autoComplete="off"
          placeholder="0,00"
          value={text}
          data-autofocus={autoFocus ? '' : undefined}
          aria-invalid={message ? true : undefined}
          aria-describedby={message ? `${id}-e` : undefined}
          onChange={(e) => {
            const next = e.target.value.replace(/[^\d.,]/g, (ch) => (ch.trim() ? ch : ''))
            setText(next)
            onChange(next.trim() === '' ? null : parseBRL(next))
          }}
          onBlur={() => setTouched(true)}
        />
      </div>
      {message && (
        <p id={`${id}-e`} className={s.error} role="alert">
          {message}
        </p>
      )}
    </div>
  )
}

interface Option<T extends string> {
  value: T
  label: string
  icon?: IconName
}

export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: Option<T>[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className={s.segment}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  colorFor,
}: {
  label: string
  options: Option<T>[]
  value: T | null
  onChange: (v: T) => void
  colorFor?: (v: T) => string
}) {
  const id = useId()
  return (
    <div className={s.field}>
      <span id={id} className={s.label}>
        {label}
      </span>
      <div role="radiogroup" aria-labelledby={id} className={s.chips}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            className={s.chip}
            onClick={() => onChange(o.value)}
          >
            {o.icon && <Icon name={o.icon} size={18} style={{ color: colorFor?.(o.value) }} />}
            {!o.icon && colorFor && <span aria-hidden style={{ width: 10, height: 10, borderRadius: 99, background: colorFor(o.value) }} />}
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function ProgressBar({ ratio, color = 'var(--c-lime)', label }: { ratio: number; color?: string; label?: string }) {
  const fill = useRef<HTMLDivElement>(null)
  const v = clampRatio(ratio)
  useGSAP(
    () => {
      if (!fill.current) return
      if (reducedMotion()) gsap.set(fill.current, { scaleX: v })
      else gsap.to(fill.current, { scaleX: v, duration: 0.9, ease: ease.out })
    },
    { dependencies: [v] },
  )
  return (
    <div className={s.bar} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)}>
      <div ref={fill} className={s.barFill} style={{ background: color, transform: 'scaleX(0)' }} />
    </div>
  )
}

export function EmptyState({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 'var(--s-3)', padding: 'var(--s-6) var(--s-4)', textAlign: 'center', color: 'var(--c-text-soft)' }}>
      <Icon name={icon} size={36} />
      <p style={{ color: 'var(--c-text)', fontWeight: 600 }}>{title}</p>
      {children}
    </div>
  )
}
