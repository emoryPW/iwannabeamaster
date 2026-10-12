import { useMemo, useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDuration } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { StatsView } from '@shared/views'
import { Button } from '@renderer/ui'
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

const tierSnapshot = (): string => document.documentElement.dataset.tier ?? ''
function subscribeTier(cb: () => void): () => void {
  const mo = new MutationObserver(cb)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tier'] })
  return () => mo.disconnect()
}

/** Tight shows the last 26 weeks until "Show the full year" (the table always has every day). */
const TIGHT_WEEKS = 26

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
  const tight = useSyncExternalStore(subscribeTier, tierSnapshot, () => '') === 'tight'
  const [fullYear, setFullYear] = useState(false)
  // Leaving Tight resets "Show the full year", so coming back starts from 26 weeks again.
  if (!tight && fullYear) setFullYear(false)
  const layout = useMemo(() => gardenLayout(cells, lang), [cells, lang])
  const trimmed = tight && !fullYear && cells.length > TIGHT_WEEKS * 7
  const plot = useMemo(
    () => (trimmed ? gardenLayout(cells.slice(-TIGHT_WEEKS * 7), lang) : layout),
    [trimmed, cells, lang, layout]
  )
  const weekdays = useMemo(() => weekdayNames(lang), [lang])
  const active = cells.filter((c) => c.sec > 0).length
  return (
    <div className="flex flex-col gap-2">
      <HeatmapPainter
        cells={plot.cells}
        cols={plot.cols}
        months={plot.months}
        weekdays={weekdays}
        label={t('heatmap.label', { days: active })}
        labels={{ less: t('heatmap.less'), more: t('heatmap.more'), rule: t('garden.rule'), units }}
      />
      {trimmed ? (
        <Button
          size="sm"
          variant="ghost"
          data-testid="heatmap-full-year"
          onClick={() => setFullYear(true)}
        >
          {t('heatmap.fullYear')}
        </Button>
      ) : null}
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
