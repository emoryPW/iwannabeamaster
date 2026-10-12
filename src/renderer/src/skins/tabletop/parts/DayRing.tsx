// Tabletop DayRing: a compass dial. A forest-green arc fills clockwise with the day's progress, a thin brass bonus lap
// runs outside it once the target is passed, and the red needle turns with the progress; the hub turns brass when the
// target is met.
import { dayRingDots } from '@core/views/questLists'
import type { DayRingProps } from '../../types'
import { ringFractions } from '../model'
import { BRASS, BRASS_LT, FOREST, INK, LEATHER, OXBLOOD, PAPER_DK, PARCH } from '../scene/palette'

function DayRing({ sec, targetSec, label }: DayRingProps): React.JSX.Element {
  const { done, bonus } = ringFractions(sec, targetSec)
  const { lit, bonus: bonusDots } = dayRingDots(sec, targetSec)
  const arc = (f: number): string => `${(100 * f).toFixed(2)} ${(100 - 100 * f).toFixed(2)}`
  return (
    <svg
      className="tt-ring"
      data-testid="day-ring"
      data-lit={lit}
      data-bonus={bonusDots}
      viewBox="0 0 64 64"
      role="img"
      aria-label={label}
    >
      <circle cx="32" cy="32" r="30" fill={PARCH} stroke={INK} strokeWidth="2.5" />
      <g transform="rotate(-90 32 32)" fill="none">
        <circle cx="32" cy="32" r="22.6" stroke={PAPER_DK} strokeWidth="5" />
        {done > 0 ? (
          <circle
            data-arc="done"
            cx="32"
            cy="32"
            r="22.6"
            pathLength="100"
            stroke={FOREST}
            strokeWidth="5"
            strokeDasharray={arc(done)}
          />
        ) : null}
        {bonus > 0 ? (
          <circle
            data-arc="bonus"
            cx="32"
            cy="32"
            r="27"
            pathLength="100"
            stroke={BRASS}
            strokeWidth="2.4"
            strokeDasharray={arc(bonus)}
          />
        ) : null}
      </g>
      <circle
        cx="32"
        cy="32"
        r="14.4"
        fill="none"
        stroke={LEATHER}
        strokeWidth="1"
        strokeDasharray="2 3"
      />
      <path d="M32 9.4v4M32 50.6v4M9.4 32h4M50.6 32h4" stroke={INK} strokeWidth="1.8" />
      <g transform={`rotate(${(done * 360).toFixed(1)} 32 32)`}>
        <path
          d="M32 17l3 15h-6z"
          fill={OXBLOOD}
          stroke={INK}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <path
          d="M32 47l-3-15h6z"
          fill={PARCH}
          stroke={INK}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </g>
      <circle
        cx="32"
        cy="32"
        r="3.4"
        fill={done >= 1 ? BRASS_LT : BRASS}
        stroke={INK}
        strokeWidth="1.2"
      />
    </svg>
  )
}

export const part = { name: 'DayRing', component: DayRing }
