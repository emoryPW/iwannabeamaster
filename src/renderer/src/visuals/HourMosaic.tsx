import { useEffect, useRef } from 'react'
import { drawMosaic, mosaicSize, mosaicTotals, type MosaicData } from './mosaic'
import { usePalette } from './usePalette'

export interface HourMosaicProps {
  data: MosaicData
  /** Accessible name of the figure. */
  label: string
  /** Table text, already translated. */
  table: { caption: string; goal: string; hours: string }
}

/** Canvas mosaic with a visually hidden table as its text alternative. */
export function HourMosaic({ data, label, table }: HourMosaicProps): React.JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null)
  const palette = usePalette()
  const { width, height } = mosaicSize(data)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (ctx) drawMosaic(ctx, data, palette)
  }, [data, palette])
  return (
    <figure className="m-0">
      <canvas
        ref={ref}
        width={width}
        height={height}
        role="img"
        aria-label={label}
        style={{ maxWidth: '100%', height: 'auto' }}
      />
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
