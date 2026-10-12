// Card album DayRing: a ring meter. A mint arc fills a dark felt track with the day's progress, a thin lemon lap
// outside it once the target is passed, and a tick in the middle when the target is met.
import { dayRingDots } from '@core/views/questLists'
import type { DayRingProps } from '../../types'
import { ringFractions } from '../model'
import { CREAM, FELT_DEEP, INK, LEMON, MINT } from '../scene/palette'

function DayRing({ sec, targetSec, label }: DayRingProps): React.JSX.Element {
  const { done, bonus } = ringFractions(sec, targetSec)
  const { lit, bonus: bonusDots } = dayRingDots(sec, targetSec)
  const arc = (f: number): string => `${(100 * f).toFixed(2)} ${(100 - 100 * f).toFixed(2)}`
  return (
    <svg
      className="ca-ring"
      data-testid="day-ring"
      data-lit={lit}
      data-bonus={bonusDots}
      viewBox="0 0 48 48"
      role="img"
      aria-label={label}
    >
      <circle cx="24" cy="24" r="23" fill={CREAM} stroke={INK} strokeWidth="1.5" />
      <g transform="rotate(-90 24 24)" fill="none">
        <circle cx="24" cy="24" r="17" stroke={FELT_DEEP} strokeWidth="7" />
        {done > 0 ? (
          <circle
            cx="24"
            cy="24"
            r="17"
            pathLength="100"
            stroke={MINT}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={arc(done)}
          />
        ) : null}
        {bonus > 0 ? (
          <circle
            cx="24"
            cy="24"
            r="21.5"
            pathLength="100"
            stroke={LEMON}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray={arc(bonus)}
          />
        ) : null}
      </g>
      {done >= 1 ? (
        <path
          d="M17 25l5 5 9-11"
          fill="none"
          stroke={INK}
          strokeWidth="3.4"
          strokeLinecap="square"
          strokeLinejoin="round"
        />
      ) : null}
    </svg>
  )
}

export const part = { name: 'DayRing', component: DayRing }
