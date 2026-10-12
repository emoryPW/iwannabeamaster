// Card Album bars: 28 candy bars (a bar per day) on a base line; today is mint, the target a dashed coral line.
import { useTranslation } from 'react-i18next'
import { formatDuration } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { BarsPainterProps } from '../../types'
import { DEFAULT_UNITS, shortDay } from './days'

const PITCH = 20
const BAR_W = 14
const MAX_H = 104
const LEFT = 8
const TOP = 22
const LABEL_H = 22

export const barHeight = (sec: number, max: number): number =>
  sec > 0 && max > 0 ? Math.max(3, Math.round((sec / max) * MAX_H)) : 0

/** The target line is drawn only when it lies inside the scale (0 < target <= tallest day). */
export const targetY = (targetSec: number | null, max: number): number | null =>
  targetSec !== null && targetSec > 0 && targetSec <= max
    ? MAX_H - Math.round((targetSec / max) * MAX_H)
    : null

const weekdayIndex = (day: string): number => {
  const [y, m, d] = day.split('-').map(Number)
  return (new Date(Date.UTC(y ?? 2000, (m ?? 1) - 1, d ?? 1)).getUTCDay() + 6) % 7
}

export function Candy({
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
  const w = LEFT * 2 + Math.max(0, bars.length - 1) * PITCH + BAR_W
  const h = TOP + MAX_H + LABEL_H
  const ty = targetY(targetSec, max)
  const last = bars.length - 1
  return (
    <div className="cac-bars">
      <svg
        role="img"
        data-testid="stats-bars"
        aria-label={label}
        className="cac-bars-svg"
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
      >
        <text className="cac-label" aria-hidden="true" x={LEFT} y={12}>
          {max > 0 ? formatDuration(lang, max / 60, units) : ''}
        </text>
        <line className="cab-base" x1={0} x2={w} y1={TOP + MAX_H + 1} y2={TOP + MAX_H + 1} />
        {bars.map((b, i) => {
          const bh = barHeight(b.sec, max)
          const x = LEFT + i * PITCH
          const today = i === last
          return (
            <g key={b.day}>
              <rect
                data-testid="bar"
                data-day={b.day}
                className={today ? 'cab-bar cab-today' : 'cab-bar'}
                x={x}
                y={TOP + MAX_H - bh}
                width={BAR_W}
                height={bh}
                rx={5}
              >
                <title>{`${shortDay(lang, b.day)}: ${formatDuration(lang, b.sec / 60, units)}`}</title>
              </rect>
              {bh > 10 ? (
                <rect
                  className="cab-shine"
                  aria-hidden="true"
                  x={x + 3}
                  y={TOP + MAX_H - bh + 3}
                  width={3}
                  height={bh - 8}
                  rx={1.5}
                />
              ) : null}
              <text
                className="cac-label cac-label-mid"
                aria-hidden="true"
                x={x + BAR_W / 2}
                y={TOP + MAX_H + 17}
              >
                {weekdayInitials[weekdayIndex(b.day)] ?? ''}
              </text>
            </g>
          )
        })}
        {ty !== null ? (
          <line
            data-testid="stats-bars-target"
            className="cab-target"
            x1={0}
            x2={w}
            y1={TOP + ty}
            y2={TOP + ty}
          />
        ) : null}
      </svg>
    </div>
  )
}
