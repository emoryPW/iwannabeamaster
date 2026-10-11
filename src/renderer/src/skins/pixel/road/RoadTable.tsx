// The table alternative of the road: 12 rows, a scrollable region (scr/home 2, "Table").
import type { RegionView } from '@shared/questViews'
import type { Lang } from '@shared/types'
import type { RoadLabels } from './tiles'

export interface RoadTableProps {
  regions: readonly RegionView[]
  lang: Lang
  labels: RoadLabels
  currentIndex: number
}

export function RoadTable({
  regions,
  lang,
  labels,
  currentIndex
}: RoadTableProps): React.JSX.Element {
  const { table, state } = labels
  return (
    <div className="pq-road-table" role="region" aria-label={table.caption} tabIndex={0}>
      <table className="pq-text" data-testid="overworld-table">
        <caption className="sr-only">{table.caption}</caption>
        <thead>
          <tr>
            <th scope="col">{table.rank}</th>
            <th scope="col">{table.region}</th>
            <th scope="col">{table.from}</th>
            <th scope="col">{table.state}</th>
          </tr>
        </thead>
        <tbody>
          {regions.map((r) => {
            const s =
              r.index === currentIndex ? 'current' : r.index < currentIndex ? 'reached' : 'ahead'
            return (
              <tr key={r.index} data-state={s}>
                <th scope="row">{r.rankName[lang]}</th>
                <td>{r.regionName[lang]}</td>
                <td>{labels.hours(r.minHours)}</td>
                <td>{state[s]}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
