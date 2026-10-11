// Pixel StreakEmblem (scr/shell 2.2, scr/home 1.1, scr/celebrations 4): the flame.
// `scene` is the animated camp flame, `hud` a small static one beside the numbers, `celebration` the big one.
import { PixelSprite } from '../../_kit/PixelSprite'
import type { Grid } from '../../_kit/sprite'
import type { StreakEmblemProps } from '../../types'
import { Fire } from '../camp/Fire'

/** HUD flame, 9 x 12 cells drawn at 2 art px each (24 high). Level 1 is orange and red, 2 adds a yellow
 * core, 3 a white heart, 4 a second tongue on top. `dim` is the slate frame of a zero chain. */
export function hudFlame(level: number, dim: boolean): Grid {
  const rows: string[] = []
  for (let y = 0; y < 12; y++) {
    const t = y / 11
    const hw = 0.5 + 3.8 * Math.sin(Math.min(1, Math.pow(t, 0.75)) * 1.45 + 0.1)
    let row = ''
    for (let x = 0; x < 9; x++) {
      const d = Math.abs(x - 4)
      let ch = '.'
      if (d <= hw && y >= 1) {
        ch = d > hw - 1.2 || y === 11 ? 'R' : 'O'
        if (level >= 2 && d < hw * 0.5 && t > 0.35) ch = 'Y'
        if (level >= 3 && d < hw * 0.25 && t > 0.55) ch = 'W'
      }
      if (level >= 4 && y < 4 && Math.abs(x - 2) <= (y === 0 ? 0 : 1) && y >= 0)
        ch = y < 2 ? 'Y' : 'O'
      row += ch
    }
    rows.push(row)
  }
  return dim
    ? rows.map((r) => [...r].map((c) => (c === '.' ? c : c === 'R' ? 'I' : 'Z')).join(''))
    : rows
}

function StreakEmblem({
  days,
  best,
  flameLevel,
  size,
  labels
}: StreakEmblemProps): React.JSX.Element {
  const flame =
    size === 'hud' ? (
      <PixelSprite
        grid={hudFlame(flameLevel, days === 0)}
        style={{ width: 'calc(18 * var(--px))', height: 'calc(24 * var(--px))' }}
      />
    ) : (
      <Fire k={size === 'celebration' ? 2 : 1} dim={days === 0} />
    )
  return (
    <span
      data-testid="streak-emblem"
      data-size={size}
      data-level={flameLevel}
      data-days={days}
      className={days === 0 ? 'pq-emblem pq-emblem-dim' : 'pq-emblem'}
      title={size === 'scene' ? labels.flame : undefined}
      role={size === 'scene' ? 'img' : undefined}
      aria-label={size === 'scene' ? labels.flame : undefined}
    >
      <span className="pq-emblem-flame" aria-hidden="true">
        {flame}
      </span>
      {size === 'scene' ? null : (
        <span className="pq-emblem-text">
          <span className="pq-emblem-days" data-testid="streak-days">
            {labels.days}
          </span>
          {best != null && labels.best ? (
            <span className="pq-emblem-best" data-testid="streak-best">
              {labels.best}
            </span>
          ) : null}
        </span>
      )}
    </span>
  )
}

export const part = { name: 'StreakEmblem', component: StreakEmblem }
