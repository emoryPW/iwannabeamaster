// Menu keyboard (SK 6, map/shell-ui 7.3): roving focus over the nav links and digits 1 to 8.
import { useEffect, type RefObject } from 'react'
import { shortcutAllowed } from './keyGuards'
import { buildHash } from './router'

/** Next index for a menu key, or null when the key is not a menu key. */
export function rove(key: string, from: number, count: number): number | null {
  if (count <= 0) return null
  switch (key) {
    case 'ArrowDown':
    case 'ArrowRight':
      return (from + 1) % count
    case 'ArrowUp':
    case 'ArrowLeft':
      return (from - 1 + count) % count
    case 'Home':
      return 0
    case 'End':
      return count - 1
    default:
      return null
  }
}

/** Digit key "1".."8" to the zero-based entry, or null. */
export function digitIndex(key: string, count: number): number | null {
  if (!/^[1-9]$/.test(key)) return null
  const i = Number(key) - 1
  return i < count ? i : null
}

/**
 * Roving focus on the links of `navRef` (one Tab stop: the current link, or the first) and digits
 * through the same guards as Space. `routes` is the menu order.
 */
export function useMenuKeys(
  navRef: RefObject<HTMLElement | null>,
  routes: readonly string[]
): void {
  const joined = routes.join('|')
  useEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const links = (): HTMLAnchorElement[] => Array.from(nav.querySelectorAll('a[href]'))
    const stop = (focused: HTMLAnchorElement | null): void => {
      const all = links()
      const keep = focused ?? all.find((a) => a.getAttribute('aria-current') === 'page') ?? all[0]
      for (const a of all) a.tabIndex = a === keep ? 0 : -1
    }
    stop(null)
    const onKey = (e: KeyboardEvent): void => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented) return
      const all = links()
      const at = all.indexOf(document.activeElement as HTMLAnchorElement)
      if (at < 0) return
      const next = rove(e.key, at, all.length)
      if (next === null) return
      e.preventDefault()
      all[next].focus()
      stop(all[next])
    }
    const onFocusOut = (e: FocusEvent): void => {
      if (!nav.contains(e.relatedTarget as Node | null)) stop(null)
    }
    const onDigit = (e: KeyboardEvent): void => {
      const i = digitIndex(e.key, routes.length)
      if (i === null || !shortcutAllowed(e)) return
      e.preventDefault()
      window.location.hash = buildHash(routes[i])
    }
    // Current page changes (aria-current) move the stop too.
    const mo = new MutationObserver(() => {
      if (!nav.contains(document.activeElement)) stop(null)
    })
    mo.observe(nav, { attributes: true, attributeFilter: ['aria-current'], subtree: true })
    nav.addEventListener('keydown', onKey)
    nav.addEventListener('focusout', onFocusOut)
    window.addEventListener('keydown', onDigit)
    return () => {
      mo.disconnect()
      nav.removeEventListener('keydown', onKey)
      nav.removeEventListener('focusout', onFocusOut)
      window.removeEventListener('keydown', onDigit)
    }
  }, [navRef, joined]) // eslint-disable-line react-hooks/exhaustive-deps
}
