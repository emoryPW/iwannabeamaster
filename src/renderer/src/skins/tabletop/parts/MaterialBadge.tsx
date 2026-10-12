// MaterialBadge (tabletop): the 11 materials as tabletop treasures (silver coin, gold coin, cut gem, obsidian shard,
// crystal geode, star chart, master seal, grand-master crest, phoenix feather, jade dragon, astrolabe), with an emblem plate at the bottom-right corner. The base art always shows. `idle` is a slow glint that runs only
// while the badge is on screen; `promotion` is a d20 roll that lands on 20 plus sparks, finite, and
// reports its end once. Reduce Motion and Quiet draw the base alone (a suppressed promotion ends at once).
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
      className={`tt-mat tt-mat-${size}`}
    >
      {art === null ? <MaterialSocket /> : <MaterialArt art={art} emblem={emblem} />}
      {animated && (
        <span
          className={`tt-mat-fx tt-mat-${effective}`}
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
            <i className="tt-mat-glint" />
          ) : (
            <>
              <span className="tt-mat-die">
                <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">
                  <path
                    className="tt-mat-die-body"
                    d="M20 3 L35 12 V28 L20 37 L5 28 V12 Z"
                    strokeLinejoin="round"
                  />
                  <path
                    className="tt-mat-die-edge"
                    d="M20 3 L12 22 H28 Z M5 12 L12 22 M35 12 L28 22 M5 28 L12 22 M35 28 L28 22 M12 22 L20 37 L28 22"
                    fill="none"
                    strokeLinejoin="round"
                  />
                  <text className="tt-mat-die-num" x="20" y="19.5" textAnchor="middle">
                    20
                  </text>
                </svg>
              </span>
              {SPARKS.map((n) => (
                <i
                  key={n}
                  className="tt-mat-spark"
                  style={{ '--n': n, '--d': `${1 + (n % 3) * 0.08}s` } as React.CSSProperties}
                />
              ))}
            </>
          )}
        </span>
      )}
      {emblem && (
        <span
          className="tt-mat-plate"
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
