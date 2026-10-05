import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDuration } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { StatsView } from '@shared/views'
import { dayLabel } from '../benchmarks/dates'
import { TableToggle } from './TableToggle'

const CELL = 11
const GAP = 2
const STEP = CELL + GAP
const MIX = [0, 28, 52, 76, 100]

export const levelFill = (level: number): string =>
  level <= 0
    ? 'var(--paper-sunken)'
    : `color-mix(in srgb, var(--jade) ${MIX[level] ?? 100}%, var(--paper-sunken))`

export function Heatmap({ cells }: { cells: StatsView['heatmap'] }): React.JSX.Element {
  const { t, i18n } = useTranslation('stats')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const units = { h: t('unit.h'), min: t('unit.min') }
  const [table, setTable] = useState(false)
  const offset = (cells[0]?.weekday ?? 1) - 1
  const cols = Math.ceil((cells.length + offset) / 7)
  const active = cells.filter((c) => c.sec > 0).length
  return (
    <div className="flex flex-col gap-2">
      <div className="overflow-x-auto">
        <svg
          role="img"
          data-testid="stats-heatmap"
          aria-label={t('heatmap.label', { days: active })}
          width={cols * STEP}
          height={7 * STEP}
          viewBox={`0 0 ${cols * STEP} ${7 * STEP}`}
        >
          {cells.map((c, i) => (
            <rect
              key={c.day}
              data-testid="heat-cell"
              data-day={c.day}
              data-level={c.level}
              x={Math.floor((i + offset) / 7) * STEP}
              y={(c.weekday - 1) * STEP}
              width={CELL}
              height={CELL}
              rx={2}
              fill={levelFill(c.level)}
            >
              <title>
                {`${dayLabel(lang, c.day)}: ${formatDuration(lang, c.sec / 60, units)}`}
              </title>
            </rect>
          ))}
        </svg>
      </div>
      <div className="flex items-center gap-1 text-sm text-ink-soft" aria-hidden="true">
        {t('heatmap.less')}
        {[0, 1, 2, 3, 4].map((l) => (
          <svg key={l} width={CELL} height={CELL}>
            <rect width={CELL} height={CELL} rx={2} fill={levelFill(l)} />
          </svg>
        ))}
        {t('heatmap.more')}
      </div>
      <TableToggle
        open={table}
        onToggle={setTable}
        testId="heatmap-table-toggle"
        label={t('heatmap.caption')}
      >
        <table data-testid="heatmap-table" className="w-full text-left text-sm">
          <caption className="sr-only">{t('heatmap.caption')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('table.day')}</th>
              <th scope="col">{t('table.time')}</th>
            </tr>
          </thead>
          <tbody>
            {[...cells]
              .reverse()
              .filter((c) => c.sec > 0)
              .map((c) => (
                <tr key={c.day}>
                  <td>{dayLabel(lang, c.day)}</td>
                  <td>{formatDuration(lang, c.sec / 60, units)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </TableToggle>
    </div>
  )
}
