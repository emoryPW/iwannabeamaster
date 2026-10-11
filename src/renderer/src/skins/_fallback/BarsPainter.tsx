// Fallback BarsPainter: a copy of the classic Stats bar chart SVG (SK 4.3).
import { useTranslation } from 'react-i18next'
import { formatDuration, formatDate } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { BarsPainterProps } from '../types'

function useLang(): Lang {
  const { i18n } = useTranslation()
  return i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
}

function dayText(lang: Lang, day: string): string {
  const [y, m, d] = day.split('-').map(Number)
  return formatDate(lang, Date.UTC(y ?? 2000, (m ?? 1) - 1, d ?? 1), 0, 'medium')
}

const W = 560
const H = 120

// The fallback ignores targetSec and weekdayInitials: the table carries the data. labels.units
// replaces the stats unit words when the page passes them.
function BarsPainter({ bars, label, labels }: BarsPainterProps): React.JSX.Element {
  const { t } = useTranslation('stats')
  const lang = useLang()
  const units = labels?.units ?? { h: t('unit.h'), min: t('unit.min') }
  const max = Math.max(1, ...bars.map((b) => b.sec))
  const slot = W / Math.max(1, bars.length)
  const text = (b: { day: string; sec: number }): string =>
    `${dayText(lang, b.day)}: ${formatDuration(lang, b.sec / 60, units)}`
  return (
    <div>
      <svg
        role="img"
        data-testid="stats-bars"
        aria-label={label}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full max-w-2xl"
      >
        <line x1={0} y1={H - 0.5} x2={W} y2={H - 0.5} stroke="var(--line)" />
        {bars.map((b, i) => {
          const h = b.sec > 0 ? Math.max(2, (b.sec / max) * (H - 4)) : 0
          return (
            <rect
              key={b.day}
              data-testid="bar"
              data-day={b.day}
              x={i * slot + 2}
              y={H - h}
              width={slot - 4}
              height={h}
              rx={2}
              fill="var(--jade)"
            >
              <title>{text(b)}</title>
            </rect>
          )
        })}
      </svg>
      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{t('table.day')}</th>
            <th scope="col">{t('table.time')}</th>
          </tr>
        </thead>
        <tbody>
          {[...bars].reverse().map((b) => (
            <tr key={b.day}>
              <td>{dayText(lang, b.day)}</td>
              <td>{formatDuration(lang, b.sec / 60, units)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export const part = { name: 'BarsPainter', component: BarsPainter }
