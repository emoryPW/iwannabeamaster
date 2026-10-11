import { useMemo } from 'react'
import type { MosaicBranchView, MosaicCellView } from '@shared/views'
import { MosaicPainter } from '../skins/parts'
import type { MosaicData } from './mosaic'

export interface HourMosaicProps {
  data: MosaicData
  /** Accessible name of the figure. */
  label: string
  /** The painter's own view model (cells, branches, level); derived from `data` when absent. */
  view?: { cells: readonly MosaicCellView[]; branches: readonly MosaicBranchView[]; level: number }
}

/**
 * Mosaic through the `MosaicPainter` facade (the skin decides: classic canvas or fog map). The painter
 * owns the whole text alternative: a labelled canvas, a legend outside any hidden subtree (its rows
 * may take focus) and a table. Nothing focusable sits inside an aria-hidden or role="img" wrapper.
 */
export function HourMosaic({ data, label, view }: HourMosaicProps): React.JSX.Element {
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
    <figure className="m-0" style={{ maxWidth: '100%' }}>
      <MosaicPainter
        cells={v.cells}
        branches={v.branches}
        level={v.level}
        order="square"
        label={label}
      />
    </figure>
  )
}
