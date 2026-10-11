// The menu window (scr/shell 2.1): a 104 x 241 window whose body is the `<nav>` built by `Shell`.
// The title bar is a plain bar, not a heading: pages own the headings. At Compact and Tight the
// window becomes an icon rail (labels stay in the DOM as sr-only text; hover/focus tooltip renders
// outside the clipping rail scroll container, and the rail status mount sits as the last cell).
import { useCallback, useId, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useFrameLayout } from '../../FrameLayout'
import { Panel } from '../../parts'

interface StandaloneTip {
  label: string
  anchor: HTMLElement
  left: number
  top: number
}

function computeCoords(anchor: HTMLElement, tier: string | null): { left: number; top: number } {
  const r = anchor.getBoundingClientRect()
  if (tier === 'tight') {
    return { left: Math.round(r.left + r.width / 2), top: Math.round(r.bottom + 4) }
  }
  return { left: Math.round(r.right + 4), top: Math.round(r.top + r.height / 2) }
}

export function Menu({ nav }: { nav: React.ReactNode }): React.JSX.Element {
  const { t } = useTranslation('hud')
  const { tier, setRailStatusTarget } = useFrameLayout()
  const tipId = useId()
  const [tip, setTip] = useState<StandaloneTip | null>(null)

  const effectiveTier =
    tier ??
    (typeof document !== 'undefined' ? (document.documentElement.dataset.tier ?? null) : null)
  const isRail = effectiveTier === 'compact' || effectiveTier === 'tight'
  // A tier change invalidates any open tip: its coords and placement belong to the old tier.
  const [tipTier, setTipTier] = useState(effectiveTier)
  if (tipTier !== effectiveTier) {
    setTipTier(effectiveTier)
    setTip(null)
  }

  const handleEnter = useCallback(
    (target: EventTarget | null) => {
      if (!isRail || !(target instanceof Element)) return
      const link = target.closest<HTMLElement>('a[data-label]')
      if (!link || link.closest('nav[data-nav-tooltip="managed"]')) return
      const label = link.getAttribute('data-label')
      if (!label) return
      const coords = computeCoords(link, effectiveTier)
      setTip({ label, anchor: link, ...coords })
    },
    [isRail, effectiveTier]
  )

  const handleLeave = useCallback((target: EventTarget | null) => {
    if (!(target instanceof Element)) return
    const link = target.closest<HTMLElement>('a[data-label]')
    if (!link || link.closest('nav[data-nav-tooltip="managed"]')) return
    setTip((prev) => (prev?.anchor === link ? null : prev))
  }, [])

  useLayoutEffect(() => {
    if (!isRail || !tip) return
    tip.anchor.setAttribute('aria-describedby', tipId)
    const onMove = (): void => {
      const coords = computeCoords(tip.anchor, effectiveTier)
      setTip((prev) => (prev ? { ...prev, ...coords } : null))
    }
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setTip(null)
    }
    window.addEventListener('scroll', onMove, true)
    window.addEventListener('resize', onMove)
    window.addEventListener('keydown', onKey)
    return () => {
      tip.anchor.removeAttribute('aria-describedby')
      window.removeEventListener('scroll', onMove, true)
      window.removeEventListener('resize', onMove)
      window.removeEventListener('keydown', onKey)
    }
  }, [isRail, tip, tipId, effectiveTier])

  return (
    <Panel
      as="div"
      level="none"
      win="menu"
      className="pq-menu"
      testId="menu-window"
      title={t('menu.title')}
    >
      <div
        className="pq-menu-nav"
        onMouseOver={(e) => handleEnter(e.target)}
        onMouseOut={(e) => handleLeave(e.target)}
        onFocus={(e) => handleEnter(e.target)}
        onBlur={(e) => handleLeave(e.target)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setTip(null)
        }}
      >
        {nav}
      </div>
      <div ref={setRailStatusTarget} className="pq-menu-status" data-testid="menu-rail-status" />
      {isRail && tip && tipTier === effectiveTier && typeof document !== 'undefined'
        ? createPortal(
            <span
              id={tipId}
              role="tooltip"
              data-ui="tooltip"
              data-testid="nav-tooltip"
              data-placement={effectiveTier === 'tight' ? 'down' : 'right'}
              className="pq-nav-tooltip pointer-events-none fixed z-40 rounded bg-ink px-2 py-1 text-xs whitespace-nowrap text-paper"
              style={{
                left: `${String(tip.left)}px`,
                top: `${String(tip.top)}px`,
                transform: effectiveTier === 'tight' ? 'translateX(-50%)' : 'translateY(-50%)'
              }}
            >
              {tip.label}
            </span>,
            document.body
          )
        : null}
    </Panel>
  )
}
