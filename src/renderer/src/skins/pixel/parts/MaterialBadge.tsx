// Pixel MaterialBadge: the baked material art (skins/pixel/sprites/materials, PNG strips of token colours).
// The base image always shows. `idle` loops the fx strip, `promotion` plays the promo strip once; both are a
// CSS steps() slide of a strip inside a 64 art px window. Reduced motion and quiet give the base alone.
import { useEffect, useRef, type CSSProperties } from 'react'
import type { MaterialBadgeProps } from '../../types'
import { MATERIAL_ART } from '../sprites/materials/index.generated'

function MaterialBadge({
  art,
  mode,
  size,
  label,
  reduceMotion,
  quiet,
  onPromotionEnd
}: MaterialBadgeProps): React.JSX.Element {
  const still = reduceMotion || quiet
  // A suppressed promotion never animates; the caller still hears that it is over.
  const promoSuppressed = mode === 'promotion' && still
  // The callback lives in a ref so a new inline function never re-fires the effect.
  const endRef = useRef(onPromotionEnd)
  useEffect(() => {
    endRef.current = onPromotionEnd
  })
  useEffect(() => {
    if (promoSuppressed) endRef.current?.()
  }, [promoSuppressed, art])

  const effective = still ? 'static' : mode
  const data = art === null ? null : MATERIAL_ART[art]
  const strip =
    data === null || effective === 'static' ? null : effective === 'idle' ? data.loop : data.promo
  const style = strip
    ? ({ '--mat-n': strip.frames, '--mat-dur': `${strip.durMs}ms` } as CSSProperties)
    : undefined

  return (
    <span
      role="img"
      aria-label={label}
      data-testid="material-badge"
      data-art={art ?? 'none'}
      data-mode={effective}
      data-size={size}
      className={`pq-mat pq-mat-${size}`}
    >
      {data === null ? (
        <span className="pq-mat-socket" aria-hidden="true" />
      ) : (
        <img className="pq-mat-base" src={data.base} alt="" aria-hidden="true" draggable={false} />
      )}
      {strip && (
        <span
          className={`pq-mat-fx pq-anim pq-mat-${effective}`}
          style={style}
          aria-hidden="true"
          onAnimationEnd={effective === 'promotion' ? () => onPromotionEnd?.() : undefined}
        >
          <img className="pq-mat-sheet" src={strip.src} alt="" draggable={false} />
        </span>
      )}
    </span>
  )
}

export const part = { name: 'MaterialBadge', component: MaterialBadge }
