// Danqing DayRing: a lotus caisson. Eight jade petals light one after the other as the day fills, inside a dotted gilt
// ring whose gilt arc follows the progress; a thin cinnabar bonus lap outside it once the target is passed, and a gilt
// heart that fills when the target is met.
import { dayRingDots } from '@core/views/questLists'
import type { DayRingProps } from '../../types'
import { PETALS, petalLight, ringFractions } from '../model'
import { CIN, JADE, OCHRE, OCHRE_DEEP, SILK_DEEP } from '../scene/palette'

function DayRing({ sec, targetSec, label }: DayRingProps): React.JSX.Element {
  const { done, bonus } = ringFractions(sec, targetSec)
  const { lit, bonus: bonusDots } = dayRingDots(sec, targetSec)
  const arc = (f: number): string => `${(100 * f).toFixed(2)} ${(100 - 100 * f).toFixed(2)}`
  return (
    <svg
      className="dq-ring"
      data-testid="day-ring"
      data-lit={lit}
      data-bonus={bonusDots}
      viewBox="0 0 64 64"
      role="img"
      aria-label={label}
    >
      <g transform="rotate(-90 32 32)" fill="none">
        <circle
          cx="32"
          cy="32"
          r="27"
          pathLength="100"
          stroke={OCHRE_DEEP}
          strokeWidth="2.5"
          strokeDasharray="0.3 1.7"
          strokeLinecap="round"
        />
        {done > 0 ? (
          <circle
            cx="32"
            cy="32"
            r="27"
            pathLength="100"
            stroke={OCHRE}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={arc(done)}
          />
        ) : null}
        {bonus > 0 ? (
          <circle
            cx="32"
            cy="32"
            r="30.6"
            pathLength="100"
            stroke={CIN}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray={arc(bonus)}
          />
        ) : null}
      </g>
      <circle cx="32" cy="32" r="21" fill={SILK_DEEP} stroke={CIN} strokeWidth="2" />
      {Array.from({ length: PETALS }, (_, k) => {
        const on = petalLight(done, k)
        return (
          <ellipse
            key={k}
            data-petal={on >= 1 ? 'lit' : on > 0 ? 'half' : 'off'}
            cx="32"
            cy="19"
            rx="3.8"
            ry="7.4"
            fill={on > 0 ? JADE : 'none'}
            fillOpacity={on > 0 ? 0.35 + 0.65 * on : 0}
            stroke={on > 0 ? JADE : OCHRE_DEEP}
            strokeWidth="1.2"
            strokeDasharray={on > 0 ? undefined : '2 2'}
            transform={`rotate(${(k * 360) / PETALS} 32 32)`}
          />
        )
      })}
      <circle
        cx="32"
        cy="32"
        r="6"
        fill={done >= 1 ? OCHRE : SILK_DEEP}
        stroke={OCHRE}
        strokeWidth="1.6"
      />
    </svg>
  )
}

export const part = { name: 'DayRing', component: DayRing }
