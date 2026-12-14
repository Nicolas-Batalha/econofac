import gsap from 'gsap'
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon'
import { ease, reducedMotion } from './motion'
import s from './Sheet.module.css'

interface Props {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

/** Bottom sheet: slides up with GSAP, closes on backdrop, Esc or the close button, keeps focus inside. */
export function Sheet({ open, onClose, title, children }: Props) {
  const [mounted, setMounted] = useState(open)
  const backdrop = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const returnFocus = useRef<Element | null>(null)
  const drag = useRef<{ y: number; dy: number } | null>(null)
  const titleId = useId()

  if (open && !mounted) setMounted(true)

  useLayoutEffect(() => {
    if (!mounted) return
    const b = backdrop.current
    const p = panel.current
    if (!b || !p) return
    if (open) {
      returnFocus.current = document.activeElement
      const first = p.querySelector<HTMLElement>('[data-autofocus]') ?? p.querySelector<HTMLElement>(FOCUSABLE)
      first?.focus({ preventScroll: true })
      if (!reducedMotion()) {
        gsap.fromTo(b, { opacity: 0 }, { opacity: 1, duration: 0.25 })
        gsap.fromTo(p, { yPercent: 100 }, { yPercent: 0, duration: 0.45, ease: ease.out })
      }
      return
    }
    const done = () => {
      setMounted(false)
      ;(returnFocus.current as HTMLElement | null)?.focus?.()
    }
    if (reducedMotion()) return done()
    gsap.to(b, { opacity: 0, duration: 0.2 })
    gsap.to(p, { yPercent: 100, duration: 0.3, ease: ease.inOut, onComplete: done })
  }, [open, mounted])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  if (!mounted) return null

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose()
      return
    }
    if (e.key !== 'Tab' || !panel.current) return
    const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => !x.hasAttribute('disabled'))
    if (items.length === 0) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  // Keep the focused field visible once the keyboard has finished opening.
  const onFocus = (e: React.FocusEvent) => {
    const t = e.target as HTMLElement
    if (!t.matches('input:not([type=checkbox]):not([type=radio]), textarea, select')) return
    window.setTimeout(() => t.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' }), 300)
  }

  // Swipe the grip/header down to close, like native sheets.
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    drag.current = { y: e.clientY, dy: 0 }
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current || !panel.current) return
    drag.current.dy = Math.max(0, e.clientY - drag.current.y)
    panel.current.style.transform = `translateY(${drag.current.dy}px)`
  }
  const onPointerUp = () => {
    const d = drag.current
    drag.current = null
    if (!d || !panel.current) return
    if (d.dy > 90) {
      onClose()
      return
    }
    if (reducedMotion()) panel.current.style.transform = ''
    else gsap.to(panel.current, { y: 0, duration: 0.25, ease: ease.out, onComplete: () => panel.current && (panel.current.style.transform = '') })
  }

  return createPortal(
    <div ref={backdrop} className={s.backdrop} onMouseDown={(e) => e.target === e.currentTarget && onClose()} onKeyDown={onKeyDown}>
      <div ref={panel} className={s.panel} role="dialog" aria-modal="true" aria-labelledby={titleId} onFocus={onFocus}>
        <div className={s.dragZone} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
          <div className={s.grip} aria-hidden />
          <div className={s.head}>
            <h2 id={titleId} className={s.title}>
            {title}
          </h2>
            <button type="button" className={s.close} onClick={onClose} aria-label="Fechar">
              <Icon name="close" size={20} />
            </button>
          </div>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
