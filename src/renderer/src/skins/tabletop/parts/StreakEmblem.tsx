// Tabletop StreakEmblem: a torch. Lit while a chain runs (a bigger flame with the flame level), unlit at zero days.
// `scene` is the torch planted by the camp (no text), `hud` a small one beside the numbers, `celebration` the big one.
import type { StreakEmblemProps } from '../../types'
import { TorchArt } from '../scene/Torch'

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
      className={dim ? 'tt-streak tt-streak-dim' : 'tt-streak'}
      title={scene ? labels.flame : undefined}
      role={scene ? 'img' : undefined}
      aria-label={scene ? labels.flame : undefined}
    >
      <svg className="tt-torch" viewBox="-2 -8 32 50" aria-hidden="true" focusable="false">
        <TorchArt state={dim ? 'dim' : 'lit'} level={flameLevel} />
      </svg>
      {scene ? null : (
        <span className="tt-streak-text">
          <span className="tt-streak-days" data-testid="streak-days">
            {labels.days}
          </span>
          {best != null && labels.best ? (
            <span className="tt-streak-best" data-testid="streak-best">
              {labels.best}
            </span>
          ) : null}
        </span>
      )}
    </span>
  )
}

export const part = { name: 'StreakEmblem', component: StreakEmblem }
