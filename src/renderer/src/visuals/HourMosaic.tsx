import { useMemo } from 'react'
import type { MosaicBranchView, MosaicCellView } from '@shared/views'
import { MosaicPainter } from '../skins/parts'
import { mosaicTotals, type MosaicData } from './mosaic'

export interface HourMosaicProps {
  data: MosaicData
  /** Accessible name of the figure. */
  label: string
  /** Table text, already translated. */
  table: { caption: string; goal: string; hours: string }
  /** The painter's own view model (cells, branches, level); derived from `data` when absent. */
  view?: { cells: readonly MosaicCellView[]; branches: readonly MosaicBranchView[]; level: number }
}

/**
 * Mosaic with a visually hidden table as its text alternative. Painting goes through the
 * `MosaicPainter` facade (the skin decides: classic canvas or fog map); the painter's own text
 * alternative is hidden from assistive tech here because this component supplies the label and table.
 */
export function HourMosaic({ data, label, table, view }: HourMosaicProps): React.JSX.Element {
  const derived = useMemo(
    () => ({
      cells: data.cells.map((branch) => ({ branch, fraction: 1 })),
      branches: data.goals.map((g, i) => ({
        id: null,
        title: g.label,
        color: null,
        index: i,
        hours: g.hours
      })),
      level: Math.floor(Math.sqrt(data.cells.length))
    }),
    [data]
  )
  const v = view ?? derived
  return (
    <figure className="m-0">
      <div role="img" aria-label={label} style={{ maxWidth: '100%' }}>
        <div aria-hidden="true">
          <MosaicPainter
            cells={v.cells}
            branches={v.branches}
            level={v.level}
            order="square"
            label={label}
          />
        </div>
      </div>
      <table className="sr-only">
        <caption>{table.caption}</caption>
        <thead>
          <tr>
            <th scope="col">{table.goal}</th>
            <th scope="col">{table.hours}</th>
          </tr>
        </thead>
        <tbody>
          {mosaicTotals(data).map((r) => (
            <tr key={r.color}>
              <th scope="row">{r.label}</th>
              <td>{r.hours}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
