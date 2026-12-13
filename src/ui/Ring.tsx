import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef, type ReactNode } from 'react'
import { ease, reducedMotion } from './motion'

interface Props {
  ratio: number
  size?: number
  stroke?: number
  color?: string
  /** Delay for the fill animation, to stagger rings in a row. */
  delay?: number
  children?: ReactNode
  label?: string
}

export const clampRatio = (r: number) => (Number.isFinite(r) ? Math.min(1, Math.max(0, r)) : 0)

/** Progress ring; the fill sweeps in with GSAP when the ratio changes. */
export function Ring({ ratio, size = 88, stroke = 8, color = 'var(--c-lime)', delay = 0, children, label }: Props) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const value = clampRatio(ratio)
  const arc = useRef<SVGCircleElement>(null)
  const target = circ * (1 - value)

  useGSAP(
    () => {
      if (!arc.current) return
      if (reducedMotion()) {
        gsap.set(arc.current, { strokeDashoffset: target })
        return
      }
      gsap.to(arc.current, { strokeDashoffset: target, duration: 1.1, delay, ease: ease.out })
    },
    { dependencies: [target] },
  )

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      data-ratio={value}
      style={{ position: 'relative', width: size, height: size, flex: 'none' }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--c-surface-2)" strokeWidth={stroke} />
        <circle
          ref={arc}
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ}
          opacity={value === 0 ? 0 : 1}
        />
      </svg>
      {children && (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>{children}</div>
      )}
    </div>
  )
}
