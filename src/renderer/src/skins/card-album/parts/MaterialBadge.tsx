// MaterialBadge (card-album): the 11 materials as foils on a mini trading card (silver, gold, diamond prism, obsidian with
// red veins, crystal violet, starfield, red-gold master, ivory-gold grand master, phoenix flame, jade, holographic
// rainbow), with an emblem plate at the bottom-right corner. The base art always shows. `idle` is a slow foil shimmer
// that runs only while the badge is on screen; `promotion` is a card flip revealing the new foil plus a holographic
// burst, finite, and reports its end once. Reduce Motion and Quiet draw the base alone (a suppressed promotion ends
// at once).
import { useEffect, useRef, useState } from 'react'
import type { MaterialBadgeProps } from '../../types'
import { Glyph } from '../wall/art'
import { MaterialArt, MaterialSocket } from '../wall/material'

/** The promotion lasts 2.2 s in CSS (material.css); this is the safety net if no animation event comes. */
const PROMOTION_MS = 2600
const SPARKS = Array.from({ length: 10 }, (_, i) => i)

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
      className={`ca-mat ca-mat-${size}`}
    >
      {art === null ? <MaterialSocket /> : <MaterialArt art={art} emblem={emblem} />}
      {animated && (
        <span
          className={`ca-mat-fx ca-mat-${effective}`}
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
            <i className="ca-mat-glint" />
          ) : (
            <>
              <i className="ca-mat-back" />
              <i className="ca-mat-burst" />
              {SPARKS.map((n) => (
                <i
                  key={n}
                  className="ca-mat-spark"
                  style={{ '--n': n, '--d': `${0.5 + (n % 5) * 0.12}s` } as React.CSSProperties}
                />
              ))}
            </>
          )}
        </span>
      )}
      {emblem && (
        <span
          className="ca-mat-plate"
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
