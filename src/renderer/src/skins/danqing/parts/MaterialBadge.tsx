// MaterialBadge (danqing): the 11 materials as Eastern objects in their finish (silver ingot, gold bars, diamond-cut
// crystal, obsidian lacquer with red cracks, purple crystal, star map, cinnabar-and-gold seal, gilt jade, phoenix,
// jade dragon, prismatic armillary), with an emblem plate at the bottom-right corner. The base art always shows.
// `idle` is a slow glint that runs only while the badge is on screen; `promotion` is gilt flying ribbons plus a
// bell-like flash, finite, and reports its end once. Reduce Motion and Quiet draw the base alone (a suppressed
// promotion ends at once).
import { useEffect, useRef, useState } from 'react'
import type { MaterialBadgeProps } from '../../types'
import { Glyph } from '../wall/art'
import { MaterialArt, MaterialSocket } from '../wall/material'

/** The promotion lasts 2.2 s in CSS (material.css); this is the safety net if no animation event comes. */
const PROMOTION_MS = 2600
const RIBBONS = Array.from({ length: 6 }, (_, i) => i)

function MaterialBadge({
  art,
  mode,
  size,
  label,
  reduceMotion,
  quiet,
  emblem,
  onPromotionEnd
}: MaterialBadgeProps): React.JSX.Element {
  const still = reduceMotion || quiet
  const promoSuppressed = mode === 'promotion' && still
  const effective = still ? 'static' : mode
  // The callback lives in a ref so a new inline function never re-fires the effects.
  const endRef = useRef(onPromotionEnd)
  useEffect(() => {
    endRef.current = onPromotionEnd
  })
  const ended = useRef(false)
  const fireEnd = (): void => {
    if (ended.current) return
    ended.current = true
    endRef.current?.()
  }
  useEffect(() => {
    ended.current = false
    if (promoSuppressed) {
      fireEnd()
      return
    }
    if (effective !== 'promotion') return
    const id = window.setTimeout(fireEnd, PROMOTION_MS)
    return () => window.clearTimeout(id)
  }, [promoSuppressed, effective, art])

  // The idle glint runs only while the badge is on screen.
  const root = useRef<HTMLSpanElement>(null)
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const el = root.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((entries) => {
      const last = entries.at(-1)
      if (last) setVisible(last.isIntersecting)
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const animated = art !== null && effective !== 'static'
  return (
    <span
      ref={root}
      role="img"
      aria-label={label}
      data-testid="material-badge"
      data-art={art ?? 'none'}
      data-mode={effective}
      data-size={size}
      className={`dq-mat dq-mat-${size}`}
    >
      {art === null ? <MaterialSocket /> : <MaterialArt art={art} emblem={emblem} />}
      {animated && (
        <span
          className={`dq-mat-fx dq-mat-${effective}`}
          data-paused={visible ? undefined : ''}
          aria-hidden="true"
          onAnimationEnd={
            effective === 'promotion'
              ? (e) => {
                  if (e.target === e.currentTarget) fireEnd()
                }
              : undefined
          }
        >
          {effective === 'idle' ? (
            <i className="dq-mat-glint" />
          ) : (
            <>
              <i className="dq-mat-flash" />
              <i className="dq-mat-ring" />
              {RIBBONS.map((n) => (
                <i
                  key={n}
                  className="dq-mat-ribbon"
                  style={{ '--n': n, '--d': `${0.15 + n * 0.12}s` } as React.CSSProperties}
                />
              ))}
            </>
          )}
        </span>
      )}
      {emblem && (
        <span
          className="dq-mat-plate"
          data-testid="material-emblem"
          data-emblem={emblem}
          data-empty={art === null ? '' : undefined}
          aria-hidden="true"
        >
          <Glyph name={emblem} size={16} />
        </span>
      )}
    </span>
  )
}

export const part = { name: 'MaterialBadge', component: MaterialBadge }
