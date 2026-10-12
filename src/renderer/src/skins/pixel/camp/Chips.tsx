// Chips over the camp scene (scr/home 1.1): solid fills, so the text contrast is decidable.
// All text comes from the labels the page passes in; nothing is drawn on the canvas.
import type { CSSProperties } from 'react'

export interface ChipLine {
  text: string
  tone?: 'white' | 'silver' | 'ink' | 'lime'
  testId?: string
  heading?: boolean
}

export interface CampChipProps {
  /** Position of the anchor in art px from the scene's top left. */
  x: number
  y: number
  /** `start`: x is the left edge; `center`: x is the middle; `bottom`: y is the bottom edge. */
  align?: 'start' | 'center'
  valign?: 'top' | 'bottom'
  tone: 'panel' | 'sign'
  lines: readonly ChipLine[]
  testId?: string
  maxWidth?: number
}

const art = (n: number): string => `calc(${n} * var(--px))`

export function CampChip({
  x,
  y,
  align = 'start',
  valign = 'top',
  tone,
  lines,
  testId,
  maxWidth
}: CampChipProps): React.JSX.Element | null {
  const shown = lines.filter((l) => l.text.length > 0)
  if (shown.length === 0) return null
  const style: CSSProperties = { left: art(x), maxWidth: maxWidth ? art(maxWidth) : undefined }
  if (valign === 'bottom') style.bottom = art(y)
  else style.top = art(y)
  if (align === 'center') style.transform = 'translateX(-50%)'
  return (
    <div className="pq-chip-camp" data-tone={tone} data-testid={testId} style={style}>
      {shown.map((l, i) => {
        const Tag = l.heading ? 'h3' : 'span'
        return (
          <Tag
            key={i}
            className="pq-chip-line"
            data-tone={l.tone ?? 'white'}
            data-testid={l.testId}
          >
            {l.text}
          </Tag>
        )
      })}
    </div>
  )
}
