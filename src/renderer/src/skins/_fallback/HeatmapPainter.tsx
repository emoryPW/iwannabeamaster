// Fallback HeatmapPainter: a copy of the classic Stats heatmap SVG (SK 4.3).
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDuration, formatDate } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { HeatmapPainterProps } from '../types'
import { heatPercent, withHeat } from '../_kit/heatScale'

function useLang(): Lang {
  const { i18n } = useTranslation()
  return i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
}

function dayText(lang: Lang, day: string): string {
  const [y, m, d] = day.split('-').map(Number)
  return formatDate(lang, Date.UTC(y ?? 2000, (m ?? 1) - 1, d ?? 1), 0, 'medium')
}

const CELL = 11
const GAP = 2
const STEP = CELL + GAP
// Continuous: the share of jade is 15% plus 85% of the relative heat, never a tier.
const fill = (heat: number): string =>
  heat <= 0
    ? 'var(--paper-sunken)'
    : `color-mix(in srgb, var(--jade) ${(15 + 85 * heat).toFixed(2)}%, var(--paper-sunken))`

// The fallback deliberately omits the month/weekday labels and the less/more legend (aria-hidden
// decoration); the table carries the data. dayText should move to @shared (see requests).
function HeatmapPainter({
  cells: given,
  cols,
  label,
  onHover,
  labels
}: HeatmapPainterProps): React.JSX.Element {
  const { t } = useTranslation('stats')
  const lang = useLang()
  const cells = useMemo(() => withHeat(given), [given])
  const units = labels?.units ?? { h: t('unit.h'), min: t('unit.min') }
  const text = (c: (typeof cells)[number]): string =>
    [
      `${dayText(lang, c.day)}: ${formatDuration(lang, c.sec / 60, units)}`,
      c.sec > 0 ? t('heat.relative', { percent: heatPercent(c.intensity) }) : '',
      c.sec > 0 && c.clipped ? t('heat.capped') : ''
    ]
      .filter(Boolean)
      .join(' · ')
  return (
    <div>
      <div className="overflow-x-auto">
        <svg
          role="img"
          data-testid="stats-heatmap"
          aria-label={label}
          width={cols * STEP}
          height={7 * STEP}
          viewBox={`0 0 ${cols * STEP} ${7 * STEP}`}
        >
          {cells.map((c) => (
            <rect
              key={c.day}
              data-testid="heat-cell"
              data-day={c.day}
              data-heat={c.intensity.toFixed(4)}
              data-clipped={c.clipped ? 'true' : 'false'}
              x={c.col * STEP}
              y={c.row * STEP}
              width={CELL}
              height={CELL}
              rx={2}
              fill={fill(c.intensity)}
              onMouseEnter={() => onHover?.(c.day)}
              onMouseLeave={() => onHover?.(null)}
            >
              <title>{text(c)}</title>
            </rect>
          ))}
        </svg>
      </div>
      {labels?.less || labels?.more || labels?.rule ? (
        <p className="text-xs" aria-hidden="true">
          {[labels.less, labels.more, labels.rule].filter(Boolean).join(' · ')}
        </p>
      ) : null}
      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{t('table.day')}</th>
            <th scope="col">{t('table.time')}</th>
            <th scope="col">{t('heat.column')}</th>
          </tr>
        </thead>
        <tbody>
          {[...cells]
            .reverse()
            .filter((c) => c.sec > 0)
            .map((c) => (
              <tr key={c.day}>
                <td>{dayText(lang, c.day)}</td>
                <td>{formatDuration(lang, c.sec / 60, units)}</td>
                <td>{heatPercent(c.intensity)}%</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  )
}

export const part = { name: 'HeatmapPainter', component: HeatmapPainter }
