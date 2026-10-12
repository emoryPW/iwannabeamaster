// Tabletop bars: 28 ink tally strokes (a bar per day) on a ruled base line; today is forest green, the target a dashed wax-red line.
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

export function Tally({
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
    <div className="ttc-bars">
      <svg
        role="img"
        data-testid="stats-bars"
        aria-label={label}
        className="ttc-bars-svg"
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
      >
        <text className="ttc-label" aria-hidden="true" x={LEFT} y={12}>
          {max > 0 ? formatDuration(lang, max / 60, units) : ''}
        </text>
        <line className="ttb-base" x1={0} x2={w} y1={TOP + MAX_H + 1} y2={TOP + MAX_H + 1} />
        {bars.map((b, i) => {
          const bh = barHeight(b.sec, max)
          const x = LEFT + i * PITCH
          const today = i === last
          return (
            <g key={b.day}>
              <rect
                data-testid="bar"
                data-day={b.day}
                className={today ? 'ttb-bar ttb-today' : 'ttb-bar'}
                x={x}
                y={TOP + MAX_H - bh}
                width={BAR_W}
                height={bh}
                rx={2}
              >
                <title>{`${shortDay(lang, b.day)}: ${formatDuration(lang, b.sec / 60, units)}`}</title>
              </rect>
              {bh > 14 ? (
                <line
                  className="ttb-streak"
                  aria-hidden="true"
                  x1={x + 4}
                  x2={x + 4}
                  y1={TOP + MAX_H - bh + 5}
                  y2={TOP + MAX_H - 5}
                />
              ) : null}
              <text
                className="ttc-label ttc-label-mid"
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
            className="ttb-target"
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
