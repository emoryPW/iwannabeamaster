// Flashy-outline sheen scheduler (skins-v3 K0). While html[data-flashy] is present, the window is visible and
// Reduce Motion is off, it marks ONE window ([data-ui='panel'] intersecting the viewport) with data-sheen for
// SHEEN_MS every SHEEN_EVERY_MS, rotating in document order. One setTimeout chain, no requestAnimationFrame.
// Skins only style [data-sheen]; this file knows nothing about any skin.

export const SHEEN_EVERY_MS = 10000
export const SHEEN_MS = 1000
const PANEL = "[data-ui='panel']"
const WATCHED = ['data-flashy', 'data-hidden', 'data-reduce-motion', 'data-skin']
/** The skins with event-driven motion instead of an idle sheen (skins-v4); Pixel and the un-skinned frame keep the schedule. */
const NO_IDLE_SHEEN = new Set(['ukiyoe', 'danqing', 'tabletop', 'card-album'])

export interface SheenOptions {
  root?: HTMLElement
  everyMs?: number
  sheenMs?: number
}

/** Reduce Motion as the page sees it: the explicit html[data-reduce-motion] first, else the OS query. */
export function reduced(root: HTMLElement): boolean {
  const s = root.dataset.reduceMotion
  if (s === 'on') return true
  if (s === 'off') return false
  return typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false
}

/** Starts the scheduler; the returned function stops it and removes every trace. */
export function startSheen(opts: SheenOptions = {}): () => void {
  const root = opts.root ?? document.documentElement
  const everyMs = opts.everyMs ?? SHEEN_EVERY_MS
  const sheenMs = opts.sheenMs ?? SHEEN_MS
  const doc = root.ownerDocument
  const mql =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null

  let timer: ReturnType<typeof setTimeout> | null = null
  let io: IntersectionObserver | null = null
  const visible = new Set<Element>()
  let marked: Element | null = null
  let last: Element | null = null

  const eligible = (): boolean =>
    root.hasAttribute('data-flashy') &&
    !NO_IDLE_SHEEN.has(root.dataset.skin ?? '') &&
    !doc.hidden &&
    !root.hasAttribute('data-hidden') &&
    !reduced(root)

  const unmark = (): void => {
    for (const e of doc.querySelectorAll('[data-sheen]')) e.removeAttribute('data-sheen')
    marked = null
  }

  const pick = (): Element | null => {
    for (const e of visible) if (!e.isConnected) visible.delete(e)
    const list = [...doc.querySelectorAll(PANEL)].filter((e) => visible.has(e))
    if (list.length === 0) return null
    if (last && last.isConnected) {
      const l = last
      return (
        list[list.indexOf(l) + 1] ??
        list.find((e) => l.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) ??
        list[0]
      )
    }
    return list[0]
  }

  const observeAll = (): void => {
    if (!io) return
    for (const e of doc.querySelectorAll(PANEL)) io.observe(e)
  }

  const schedule = (ms: number, fn: () => void): void => {
    timer = setTimeout(fn, ms)
  }

  const tick = (): void => {
    observeAll() // windows that mounted since the last round report in time for the next one
    const next = pick()
    if (!next) return schedule(everyMs, tick)
    next.setAttribute('data-sheen', '')
    marked = next
    last = next
    schedule(sheenMs, () => {
      marked?.removeAttribute('data-sheen')
      marked = null
      schedule(Math.max(0, everyMs - sheenMs), tick)
    })
  }

  const activate = (): void => {
    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver((entries) => {
        for (const en of entries) {
          if (en.isIntersecting) visible.add(en.target)
          else visible.delete(en.target)
        }
      })
      observeAll()
    }
    schedule(everyMs, tick)
  }

  const deactivate = (): void => {
    if (timer !== null) clearTimeout(timer)
    timer = null
    io?.disconnect()
    io = null
    visible.clear()
    unmark()
  }

  const sync = (): void => {
    const on = eligible()
    const running = timer !== null
    if (on && !running) activate()
    else if (!on && running) deactivate()
  }

  const mo = new MutationObserver(sync)
  mo.observe(root, { attributes: true, attributeFilter: WATCHED })
  doc.addEventListener('visibilitychange', sync)
  mql?.addEventListener?.('change', sync)
  sync()

  return () => {
    mo.disconnect()
    doc.removeEventListener('visibilitychange', sync)
    mql?.removeEventListener?.('change', sync)
    deactivate()
  }
}
