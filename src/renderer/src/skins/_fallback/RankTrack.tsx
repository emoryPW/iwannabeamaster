// Fallback RankTrack: an ordered list of the regions, plus a table when asked (SK 4.3).
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { RankTrackProps } from '../types'

function useLang(): Lang {
  const { i18n } = useTranslation()
  return i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
}

function RankTrack({
  regions,
  position,
  trueScalePct,
  showTable,
  compact
}: RankTrackProps): React.JSX.Element {
  const { t } = useTranslation('stats')
  const lang = useLang()
  const h = t('unit.h')
  const hours = (n: number): string => `${formatNumber(lang, n)} ${h}`
  return (
    <div data-position={position} data-true-scale={trueScalePct}>
      <ol aria-label={t('road.title')}>
        {regions.map((r) => (
          <li
            key={r.index}
            id={compact ? undefined : `region-${r.index}`}
            data-testid={`region-${r.index}`}
            data-fog={r.fogPercent}
            aria-current={r.current ? 'location' : undefined}
          >
            {r.rankName[lang]}, {r.regionName[lang]}, {hours(r.minHours)}
          </li>
        ))}
      </ol>
      {showTable ? (
        <table data-testid="overworld-table">
          <caption className="sr-only">{t('road.title')}</caption>
          <tbody>
            {regions.map((r) => (
              <tr key={r.index}>
                <th scope="row">{r.rankName[lang]}</th>
                <td>{r.regionName[lang]}</td>
                <td>{hours(r.minHours)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </div>
  )
}

export const part = { name: 'RankTrack', component: RankTrack }
