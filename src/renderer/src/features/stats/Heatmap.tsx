import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDuration } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { StatsView } from '@shared/views'
import { heatPercent } from '@renderer/skins'
import { HeatmapPainter } from '@renderer/skins/parts'
import { dayLabel } from '../benchmarks/dates'
import { gardenLayout } from './garden'
import { TableToggle } from './TableToggle'

const weekdayNames = (lang: Lang): string[] => {
  const fmt = new Intl.DateTimeFormat(lang, { weekday: 'short', timeZone: 'UTC' })
  // 2024-01-01 was a Monday.
  return Array.from({ length: 7 }, (_, i) => fmt.format(Date.UTC(2024, 0, 1 + i)))
}

export const HEATMAP_TABLE_REGION = 'stats-heatmap-table-region'

/**
 * With `table` and `onTableChange` the table state is controlled and the toggle
 * button is the caller's (the Garden window title bar); otherwise the heatmap
 * keeps its own toggle below the picture.
 */
export function Heatmap({
  cells,
  table: tableProp,
  onTableChange
}: {
  cells: StatsView['heatmap']
  table?: boolean
  onTableChange?: (open: boolean) => void
}): React.JSX.Element {
  const { t, i18n } = useTranslation('stats')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const units = { h: t('unit.h'), min: t('unit.min') }
  const [own, setOwn] = useState(false)
  const controlled = tableProp !== undefined
  const table = controlled ? tableProp : own
  const setTable = onTableChange ?? setOwn
  const layout = useMemo(() => gardenLayout(cells, lang), [cells, lang])
  const weekdays = useMemo(() => weekdayNames(lang), [lang])
  const active = cells.filter((c) => c.sec > 0).length
  return (
    <div className="flex flex-col gap-2">
      <HeatmapPainter
        cells={layout.cells}
        cols={layout.cols}
        months={layout.months}
        weekdays={weekdays}
        label={t('heatmap.label', { days: active })}
        labels={{ less: t('heatmap.less'), more: t('heatmap.more'), rule: t('garden.rule'), units }}
      />
      <TableToggle
        open={table}
        onToggle={setTable}
        testId="heatmap-table-toggle"
        label={t('heatmap.caption')}
        hideButton={controlled}
        regionId={controlled ? HEATMAP_TABLE_REGION : undefined}
      >
        <table data-testid="heatmap-table" className="w-full text-left text-sm">
          <caption className="sr-only">{t('heatmap.caption')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('table.day')}</th>
              <th scope="col">{t('table.time')}</th>
              <th scope="col">{t('heat.column')}</th>
            </tr>
          </thead>
          <tbody>
            {[...layout.cells]
              .reverse()
              .filter((c) => c.sec > 0)
              .map((c) => (
                <tr key={c.day}>
                  <td>{dayLabel(lang, c.day)}</td>
                  <td>{formatDuration(lang, c.sec / 60, units)}</td>
                  <td>
                    {heatPercent(c.intensity)}%{c.clipped ? ` · ${t('heat.capped')}` : ''}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </TableToggle>
    </div>
  )
}
