// Pixel RestTokens (scr/shell 2.2, scr/home 1.1): one bedroll per slot of the cap.
// A rolled bedroll is an available token, a flat slate one a spent slot; `data-full` says which.
import { PixelSprite } from '../../_kit/PixelSprite'
import type { RestTokensProps } from '../../types'
import type { Grid } from '../../_kit/sprite'
import { BEDROLL_H, BEDROLL_OUT, BEDROLL_ROLLED, BEDROLL_W } from '../sprites/world'

/** HUD tent, 10 x 8: filled yellow with a door when lit, a slate outline when unused. */
export function tentGrid(lit: boolean): Grid {
  const rows: string[] = []
  for (let y = 0; y < 8; y++) {
    const half = 0.5 + (y * 4) / 7
    let row = ''
    for (let x = 0; x < 10; x++) {
      const d = Math.abs(x - 4.5)
      let ch = '.'
      if (d <= half) {
        const edge = d > half - 1 || y === 7
        ch = edge ? (lit ? 'O' : 'Z') : lit ? (y > 4 && d < 1 ? 'R' : 'Y') : '.'
      }
      row += ch
    }
    rows.push(row)
  }
  return rows
}

function RestTokens({ count, cap, size, label }: RestTokensProps): React.JSX.Element {
  const hud = size === 'hud'
  return (
    <span
      data-testid="rest-pips"
      data-size={size}
      role="img"
      aria-label={label}
      title={label}
      className="pq-rest"
    >
      {Array.from({ length: cap }, (_, i) => {
        const full = i < count
        return (
          <span
            key={i}
            data-testid="rest-pip"
            data-full={full ? 'true' : 'false'}
            aria-hidden="true"
            className="pq-rest-pip"
          >
            <PixelSprite
              grid={hud ? tentGrid(full) : full ? BEDROLL_ROLLED : BEDROLL_OUT}
              style={{
                width: `calc(${hud ? 10 : BEDROLL_W} * var(--px))`,
                height: `calc(${hud ? 8 : BEDROLL_H} * var(--px))`
              }}
            />
          </span>
        )
      })}
    </span>
  )
}

export const part = { name: 'RestTokens', component: RestTokens }
