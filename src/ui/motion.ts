import gsap from 'gsap'

export const reducedMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

export const ease = {
  out: 'power3.out',
  inOut: 'power2.inOut',
  spring: 'back.out(1.6)',
} as const

/** A short confirmation pulse on an element that just changed. */
export function pulse(el: Element | null) {
  if (!el || reducedMotion()) return
  gsap.fromTo(el, { scale: 0.96 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.5)' })
}
