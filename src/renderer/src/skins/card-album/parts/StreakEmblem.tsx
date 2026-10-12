// Card album StreakEmblem: the flame card. A candy flame (brighter with the flame level), unlit at zero days.
// `scene` is the flame on the camp's fire (no text), `hud` a small flame beside the numbers, `celebration` the big one.
import type { StreakEmblemProps } from '../../types'
import { FlameArt } from '../scene/Flame'

function StreakEmblem({
  days,
  best,
  flameLevel,
  size,
  labels
}: StreakEmblemProps): React.JSX.Element {
  const dim = days === 0
  const scene = size === 'scene'
  return (
    <span
      data-testid="streak-emblem"
      data-size={size}
      data-level={flameLevel}
      data-days={days}
      className={dim ? 'ca-streak ca-streak-dim' : 'ca-streak'}
      title={scene ? labels.flame : undefined}
      role={scene ? 'img' : undefined}
      aria-label={scene ? labels.flame : undefined}
    >
      <svg className="ca-chain-flame" viewBox="-2 0 36 40" aria-hidden="true" focusable="false">
        <FlameArt level={flameLevel} dim={dim} />
      </svg>
      {scene ? null : (
        <span className="ca-streak-text">
          <span className="ca-streak-days" data-testid="streak-days">
            {labels.days}
          </span>
          {best != null && labels.best ? (
            <span className="ca-streak-best" data-testid="streak-best">
              {labels.best}
            </span>
          ) : null}
        </span>
      )}
    </span>
  )
}

export const part = { name: 'StreakEmblem', component: StreakEmblem }
