import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDuration } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { StatsView } from '@shared/views'
import { dayLabel } from '../benchmarks/dates'
import { TableToggle } from './TableToggle'

const W = 560
const H = 120

export function Bars({ bars }: { bars: StatsView['bars'] }): React.JSX.Element {
  const { t, i18n } = useTranslation('stats')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const units = { h: t('unit.h'), min: t('unit.min') }
  const [table, setTable] = useState(false)
  const max = Math.max(1, ...bars.map((b) => b.sec))
  const slot = W / Math.max(1, bars.length)
  const total = bars.reduce((s, b) => s + b.sec, 0)
  return (
    <div className="flex flex-col gap-2">
      <svg
        role="img"
        data-testid="stats-bars"
        aria-label={t('bars.label', { time: formatDuration(lang, total / 60, units) })}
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
              <title>{`${dayLabel(lang, b.day)}: ${formatDuration(lang, b.sec / 60, units)}`}</title>
            </rect>
          )
        })}
      </svg>
      <TableToggle
        open={table}
        onToggle={setTable}
        testId="bars-table-toggle"
        label={t('bars.caption')}
      >
        <table data-testid="bars-table" className="w-full text-left text-sm">
          <caption className="sr-only">{t('bars.caption')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('table.day')}</th>
              <th scope="col">{t('table.time')}</th>
            </tr>
          </thead>
          <tbody>
            {[...bars].reverse().map((b) => (
              <tr key={b.day}>
                <td>{dayLabel(lang, b.day)}</td>
                <td>{formatDuration(lang, b.sec / 60, units)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableToggle>
    </div>
  )
}
