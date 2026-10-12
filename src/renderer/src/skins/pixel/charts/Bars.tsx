// Pixel bars: 28 bars at pitch 14 (10 wide), up to 56 art px high (scr/stats 1.1, 2).
import { useTranslation } from 'react-i18next'
import { formatDuration } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { BarsPainterProps } from '../../types'
import { DEFAULT_UNITS, shortDay } from './crops'

const PITCH = 14
const BAR_W = 10
const MAX_H = 56
const LEFT = 36
const LABEL_H = 8

const art = (n: number): string => `calc(${n} * var(--px))`

export const barHeight = (sec: number, max: number): number =>
  sec > 0 && max > 0 ? Math.max(2, Math.round((sec / max) * MAX_H)) : 0

/** The target line is drawn only when it lies inside the scale (0 < target <= tallest day). */
export const targetY = (targetSec: number | null, max: number): number | null =>
  targetSec !== null && targetSec > 0 && targetSec <= max
    ? MAX_H - Math.round((targetSec / max) * MAX_H)
    : null

const weekdayIndex = (day: string): number => {
  const [y, m, d] = day.split('-').map(Number)
  return (new Date(Date.UTC(y ?? 2000, (m ?? 1) - 1, d ?? 1)).getUTCDay() + 6) % 7
}

export function Bars({
  bars,
  targetSec,
  label,
  weekdayInitials,
  labels
}: BarsPainterProps): React.JSX.Element {
  const { i18n } = useTranslation('common')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const units = labels?.units ?? DEFAULT_UNITS
  const max = Math.max(0, ...bars.map((b) => b.sec))
  const w = Math.max(0, bars.length - 1) * PITCH + BAR_W
  const ty = targetY(targetSec, max)
  const last = bars.length - 1
  return (
    <div className="pq-bars" style={{ width: art(LEFT + w), height: art(MAX_H + LABEL_H) }}>
      <span className="pq-chart-label pq-bars-max" aria-hidden="true" style={{ top: 0, left: 0 }}>
        {max > 0 ? formatDuration(lang, max / 60, units) : ''}
      </span>
      {bars.map((b, i) => (
        <span
          key={b.day}
          className="pq-chart-label pq-bars-wd"
          aria-hidden="true"
          style={{ left: art(LEFT + i * PITCH), top: art(MAX_H), width: art(BAR_W) }}
        >
          {weekdayInitials[weekdayIndex(b.day)] ?? ''}
        </span>
      ))}
      <svg
        role="img"
        data-testid="stats-bars"
        aria-label={label}
        className="pq-bars-svg"
        style={{ left: art(LEFT), width: art(w), height: art(MAX_H) }}
        viewBox={`0 0 ${w} ${MAX_H}`}
        shapeRendering="crispEdges"
      >
        {bars.map((b, i) => {
          const h = barHeight(b.sec, max)
          const x = i * PITCH
          const today = i === last
          return (
            <g key={b.day}>
              <rect
                data-testid="bar"
                data-day={b.day}
                x={x}
                y={MAX_H - h}
                width={BAR_W}
                height={h}
                fill="var(--jade)"
              >
                <title>{`${shortDay(lang, b.day)}: ${formatDuration(lang, b.sec / 60, units)}`}</title>
              </rect>
              {today && h > 0 ? (
                <rect
                  x={x}
                  y={MAX_H - h}
                  width={BAR_W}
                  height={1}
                  fill="var(--cyan)"
                  data-testid="bar-today"
                />
              ) : null}
            </g>
          )
        })}
        {ty !== null ? (
          <line
            data-testid="stats-bars-target"
            x1={0}
            x2={w}
            y1={ty + 0.5}
            y2={ty + 0.5}
            stroke="var(--cyan)"
            strokeWidth={1}
            strokeDasharray="1 2"
          />
        ) : null}
      </svg>
    </div>
  )
}
