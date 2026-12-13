import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef } from 'react'
import { ease, reducedMotion } from './motion'

export interface Slice {
  id: string
  value: number
  color: string
}

/** SVG donut; arcs grow in sequence on mount. Gaps between slices keep the categories legible. */
export function DonutChart({ slices, size = 168, stroke = 18, label }: { slices: Slice[]; size?: number; stroke?: number; label: string }) {
  const svg = useRef<SVGSVGElement>(null)
  const total = slices.reduce((s, x) => s + Math.max(0, x.value), 0)
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const gap = slices.filter((x) => x.value > 0).length > 1 ? 6 : 0
  const arcs = slices
    .filter((x) => x.value > 0)
    .reduce<(Slice & { len: number; offset: number })[]>((acc, x) => {
      const prev = acc[acc.length - 1]
      const offset = prev ? prev.offset + prev.len + gap : 0
      const len = (x.value / total) * circ
      return [...acc, { ...x, len: Math.max(0, len - gap), offset }]
    }, [])

  useGSAP(
    () => {
      if (reducedMotion() || !svg.current) return
      gsap.from(svg.current.querySelectorAll('[data-arc]'), {
        attr: { 'stroke-dasharray': `0 ${circ}` },
        duration: 0.7,
        stagger: 0.08,
        ease: ease.out,
      })
    },
    { dependencies: [total], scope: svg },
  )

  return (
    <svg ref={svg} width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--c-surface-2)" strokeWidth={stroke} />
      {arcs.map((a) => (
        <circle
          key={a.id}
          data-arc
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={a.color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${a.len} ${circ}`}
          strokeDashoffset={-a.offset}
        />
      ))}
    </svg>
  )
}
