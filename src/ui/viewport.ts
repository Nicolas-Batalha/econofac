/** The on-screen keyboard shrinks the visual viewport by far more than browser chrome does. */
export const isKeyboardOpen = (layoutHeight: number, visualHeight: number): boolean => layoutHeight - visualHeight > 150

/** Short tap feedback on phones that support it (Android); silent elsewhere. */
export function haptic(ms = 10): void {
  const nav = navigator as Navigator & { vibrate?: (p: number) => boolean }
  if (typeof nav.vibrate === 'function') nav.vibrate(ms)
}

/**
 * Mirrors the visual viewport into CSS:
 * --vvh / --vvt let bottom sheets sit above the iOS keyboard, and html[data-kb] hides the bottom nav while typing.
 */
export function trackVisualViewport(): () => void {
  const vv = window.visualViewport
  if (!vv) return () => {}
  const root = document.documentElement
  const update = () => {
    root.style.setProperty('--vvh', `${vv.height}px`)
    root.style.setProperty('--vvt', `${vv.offsetTop}px`)
    if (isKeyboardOpen(window.innerHeight, vv.height)) root.dataset.kb = 'open'
    else delete root.dataset.kb
  }
  update()
  vv.addEventListener('resize', update)
  vv.addEventListener('scroll', update)
  return () => {
    vv.removeEventListener('resize', update)
    vv.removeEventListener('scroll', update)
  }
}
