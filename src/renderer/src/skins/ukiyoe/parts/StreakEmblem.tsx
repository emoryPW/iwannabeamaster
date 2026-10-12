// Ukiyo-e StreakEmblem: a paper lantern. Lit while a chain runs (brighter with the flame level), unlit at zero days.
// `scene` is the lantern by the teahouse door (no text), `hud` a small one beside the numbers, `celebration` the big one.
import type { StreakEmblemProps } from '../../types'
import { LanternArt } from '../scene/Lantern'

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
      className={dim ? 'uk-streak uk-streak-dim' : 'uk-streak'}
      title={scene ? labels.flame : undefined}
      role={scene ? 'img' : undefined}
      aria-label={scene ? labels.flame : undefined}
    >
      <svg className="uk-lantern" viewBox="-4 -2 42 44" aria-hidden="true" focusable="false">
        <LanternArt state={dim ? 'dim' : 'lit'} level={flameLevel} />
      </svg>
      {scene ? null : (
        <span className="uk-streak-text">
          <span className="uk-streak-days" data-testid="streak-days">
            {labels.days}
          </span>
          {best != null && labels.best ? (
            <span className="uk-streak-best" data-testid="streak-best">
              {labels.best}
            </span>
          ) : null}
        </span>
      )}
    </span>
  )
}

export const part = { name: 'StreakEmblem', component: StreakEmblem }
