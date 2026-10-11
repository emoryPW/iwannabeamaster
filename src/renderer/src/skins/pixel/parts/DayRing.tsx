// DayRing: 30 inner dots on radius 12 for the day target and up to 15 cyan bonus dots on radius 18 (scr/home 2).
import { dayRingDots } from '@core/views/questLists'
import { dotsOnCircle } from '../../_kit/geometry'
import type { DayRingProps } from '../../types'

const SIZE = 38
const C = SIZE / 2
const INNER = dotsOnCircle(12, 30)
const OUTER = dotsOnCircle(18, 15)

function DayRing({ sec, targetSec, label }: DayRingProps): React.JSX.Element {
  const { lit, bonus } = dayRingDots(sec, targetSec)
  return (
    <svg
      className="pq-day-ring"
      data-testid="day-ring"
      data-lit={lit}
      data-bonus={bonus}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${String(SIZE)} ${String(SIZE)}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
      style={{
        width: `calc(${String(SIZE)} * var(--px))`,
        height: `calc(${String(SIZE)} * var(--px))`
      }}
    >
      {INNER.map((p, i) => (
        <rect
          key={`i${String(i)}`}
          data-dot={i < lit ? 'lit' : 'dim'}
          x={C + p.x - 1}
          y={C + p.y - 1}
          width={2}
          height={2}
          fill={i < lit ? 'var(--pq-yellow)' : 'var(--pq-ink-blue)'}
        />
      ))}
      {OUTER.slice(0, bonus).map((p, i) => (
        <rect
          key={`b${String(i)}`}
          data-dot="bonus"
          x={C + p.x - 1}
          y={C + p.y - 1}
          width={2}
          height={2}
          fill="var(--pq-cyan)"
        />
      ))}
    </svg>
  )
}

export const part = { name: 'DayRing', component: DayRing }
