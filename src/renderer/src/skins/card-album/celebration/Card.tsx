// A trading card of the stage: a cream card with an ink rim, a candy window and a number plate. With `flip` it
// starts face down (the felt-green back) and turns over once (CSS, under .ca-anim); without it, it is the final
// face-up frame. A card back alone is the locked next card.
import type { CSSProperties, ReactNode } from 'react'
import { LockGlyph } from './glyphs'

export function Card({
  size = 'lg',
  candy,
  flip = false,
  face,
  plate,
  className = '',
  testid,
  style
}: {
  size?: 'sm' | 'lg'
  candy: string
  flip?: boolean
  face: ReactNode
  plate?: ReactNode
  className?: string
  testid?: string
  style?: CSSProperties
}): React.JSX.Element {
  return (
    <div
      className={`ca-card ca-card--${size} ${className}`}
      data-candy={candy}
      data-testid={testid}
      style={style}
    >
      <div className={`ca-card-inner${flip ? ' ca-flip' : ''}`}>
        <div className="ca-card-front">
          <span className="ca-card-win">{face}</span>
          {plate !== undefined && <span className="ca-card-plate">{plate}</span>}
        </div>
        {flip && (
          <div className="ca-card-back">
            <LockGlyph />
          </div>
        )}
      </div>
    </div>
  )
}

/** A face-down card on the felt: the locked next card. */
export function CardBack({
  size = 'sm',
  className = ''
}: {
  size?: 'sm' | 'lg'
  className?: string
}): React.JSX.Element {
  return (
    <div className={`ca-card ca-card--${size} ${className}`} data-testid="celebration-back">
      <div className="ca-card-inner">
        <div className="ca-card-back ca-card-back--still">
          <LockGlyph />
        </div>
      </div>
    </div>
  )
}
