import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef } from 'react'
import { formatBRL } from '../domain/money'
import type { Cents } from '../domain/types'
import { ease, reducedMotion } from './motion'

interface Props {
  value: Cents
  className?: string
  duration?: number
  delay?: number
}

/** Money that counts from its previous value to the new one. Screen readers get the final value. */
export function AnimatedNumber({ value, className, duration = 1, delay = 0 }: Props) {
  const el = useRef<HTMLSpanElement>(null)
  const shown = useRef({ v: 0 })

  useGSAP(
    () => {
      const node = el.current
      if (!node) return
      if (reducedMotion()) {
        shown.current.v = value
        node.textContent = formatBRL(value)
        return
      }
      gsap.to(shown.current, {
        v: value,
        duration,
        delay,
        ease: ease.out,
        onUpdate: () => {
          node.textContent = formatBRL(Math.round(shown.current.v))
        },
      })
    },
    { dependencies: [value] },
  )

  return (
    <span className={`num ${className ?? ''}`} aria-label={formatBRL(value)}>
      <span ref={el} aria-hidden>
        {formatBRL(reducedMotion() ? value : 0)}
      </span>
    </span>
  )
}
