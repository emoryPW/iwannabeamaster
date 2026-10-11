// Results, "How far it moved" window (scr/results 2): level, rank and master scales with the delta of the shown values.
import { useTranslation } from 'react-i18next'
import { deltaPoints, resultsZoom, type ZoomRow } from '@core/views/questResults'
import { formatNumber, formatPercentSpaced } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { ResultsView } from '@shared/views'
import { Panel } from '@renderer/skins'
import { Chip } from '@renderer/ui/Chip'
import { ProgressBar } from '@renderer/ui/ProgressBar'

function Row({ row, lang }: { row: ZoomRow; lang: Lang }): React.JSX.Element {
  const { t } = useTranslation('results')
  // A scale that wrapped (a level or rank was crossed) counts the part left of the old one: before - 100.
  const wrapped = row.afterPct < row.beforePct
  const d = deltaPoints(wrapped ? row.beforePct - 100 : row.beforePct, row.afterPct, row.decimals)
  const scale = t(`zoom.${row.kind}`)
  const after = formatPercentSpaced(lang, row.afterPct / 100, row.decimals)
  const fixed = { minimumFractionDigits: row.decimals, maximumFractionDigits: row.decimals }
  const min = formatNumber(lang, 10 ** -row.decimals, fixed)
  return (
    <li data-testid={`results-zoom-${row.kind}`} className="pq-res-zrow">
      <span className="pq-text pq-res-zlabel">{scale}</span>
      <ProgressBar
        variant="blocks"
        segments={10}
        size="S"
        value={row.afterPct}
        max={100}
        label={t('zoom.bar', { scale, after })}
      />
      <span className="pq-figs pq-res-zafter">{after}</span>
      <span title={t('zoom.deltaHint')}>
        <Chip tone="lime">
          <span
            className={d.tiny ? undefined : 'pq-figs'}
            data-testid={`results-delta-${row.kind}`}
          >
            {d.tiny
              ? t('zoom.deltaTiny', { min })
              : t('zoom.delta', { delta: formatNumber(lang, d.delta, fixed) })}
          </span>
        </Chip>
      </span>
    </li>
  )
}

export function ZoomWindow({ view, lang }: { view: ResultsView; lang: Lang }): React.JSX.Element {
  const { t } = useTranslation('results')
  return (
    <Panel
      level={3}
      title={t('zoom.heading')}
      testId="results-zoom"
      win="results-zoom"
      className="pq-res-zoom"
    >
      <ul className="pq-res-zlist">
        {resultsZoom(view).map((row) => (
          <Row key={row.kind} row={row} lang={lang} />
        ))}
      </ul>
    </Panel>
  )
}
