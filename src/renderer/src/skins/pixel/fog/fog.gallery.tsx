// Gallery: the fog map at 0, 273 and 10,000 hours plus the eight branch marks (dev and capture only).
import { recordPaint } from '../../_kit/PixelCanvas'
import { FogLegend } from './FogLegend'
import { FOG_SIZE, paintFog } from './paintFog'
import { part as branchMark } from '../parts/BranchMark'

const COLORS = [
  '#e69f00',
  '#56b4e9',
  '#009e73',
  '#f0e442',
  '#0072b2',
  '#d55e00',
  '#cc79a7',
  '#4a4a4a'
]
const BranchMark = branchMark.component

export const branches = COLORS.map((color, i) => ({
  id: `b${String(i)}`,
  title: `Branch ${String(i + 1)}`,
  color,
  index: i,
  hours: 0
}))

export function fogCells(n: number): { branch: number; fraction: number }[] {
  return Array.from({ length: n }, (_, i) => ({
    branch: i < 2 ? -1 : Math.min(7, Math.floor(((i - 2) / Math.max(1, n - 2)) * 8)),
    fraction: 1
  }))
}

const level = (n: number): number => Math.floor(Math.sqrt(n))

function Fog({ n }: { n: number }): React.JSX.Element {
  const cells = fogCells(n)
  const svg = recordPaint(
    (ctx) => paintFog(ctx, { cells, branches, level: level(n), order: 'square' }),
    FOG_SIZE,
    FOG_SIZE
  )
  return (
    <div style={{ display: 'flex', gap: 'calc(6 * var(--px))', alignItems: 'flex-start' }}>
      <div
        style={{ width: `calc(${FOG_SIZE} * var(--px))`, height: `calc(${FOG_SIZE} * var(--px))` }}
        dangerouslySetInnerHTML={{
          __html: svg.replace('<svg ', '<svg width="100%" height="100%" ')
        }}
      />
      <FogLegend cells={cells} branches={branches.map((b) => ({ ...b, hours: n / 8 }))} />
    </div>
  )
}

export function FogGallery(): React.JSX.Element {
  return (
    <div style={{ padding: 16, background: 'var(--paper, #14213d)', display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', gap: 'calc(8 * var(--px))', flexWrap: 'wrap' }}>
        <Fog n={0} />
        <Fog n={273} />
        <Fog n={10000} />
      </div>
      <div style={{ display: 'flex', gap: 'calc(4 * var(--px))', flexWrap: 'wrap' }}>
        <BranchMark branch={{ index: 0, title: 'None', color: null }} />
        {branches.map((b) => (
          <BranchMark key={b.id} branch={b} />
        ))}
        {branches.slice(0, 6).map((b) => (
          <BranchMark key={`r${b.id}`} branch={b} size="row" />
        ))}
      </div>
    </div>
  )
}
