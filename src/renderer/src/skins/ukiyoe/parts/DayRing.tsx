// Ukiyo-e DayRing: an ink-brush circle (enso) filled by the day's progress, with a thin vermilion bonus lap outside
// it once the target is passed and a hanko dot in the middle that is inked when the target is met.
import { dayRingDots } from '@core/views/questLists'
import type { DayRingProps } from '../../types'
import { ringFractions } from '../model'
import { INK, OCHRE, SHU, WASHI2 } from '../scene/palette'

/** The ring is open by 4 percent at the top, like a brushed enso. */
const OPEN = 96

function DayRing({ sec, targetSec, label }: DayRingProps): React.JSX.Element {
  const { done, bonus } = ringFractions(sec, targetSec)
  const { lit, bonus: bonusDots } = dayRingDots(sec, targetSec)
  const arc = (f: number): string => `${(OPEN * f).toFixed(2)} ${(100 - OPEN * f).toFixed(2)}`
  return (
    <svg
      className="uk-ring"
      data-testid="day-ring"
      data-lit={lit}
      data-bonus={bonusDots}
      viewBox="0 0 64 64"
      role="img"
      aria-label={label}
    >
      <g transform="rotate(-88 32 32)" fill="none">
        <circle
          cx="32"
          cy="32"
          r="22"
          pathLength="100"
          stroke={OCHRE}
          strokeWidth="7"
          strokeDasharray={`${OPEN} ${100 - OPEN}`}
        />
        {done > 0 ? (
          <>
            <circle
              cx="32"
              cy="32"
              r="22"
              pathLength="100"
              stroke={SHU}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={arc(done)}
            />
            <circle
              cx="32"
              cy="32"
              r="19.6"
              pathLength="100"
              stroke={INK}
              strokeWidth="1"
              opacity=".4"
              strokeDasharray={arc(done)}
            />
          </>
        ) : null}
        {bonus > 0 ? (
          <circle
            cx="32"
            cy="32"
            r="28.4"
            pathLength="100"
            stroke={SHU}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeDasharray={arc(bonus)}
          />
        ) : null}
      </g>
      <circle cx="32" cy="32" r="9" fill={done >= 1 ? SHU : WASHI2} stroke={INK} strokeWidth="2" />
    </svg>
  )
}

export const part = { name: 'DayRing', component: DayRing }
