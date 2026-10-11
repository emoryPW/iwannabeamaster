// Pixel MosaicPainter: the fog-of-war map (200 x 200 art px canvas) plus its legend and sr-only table.
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@shared/i18n/format'
import { PixelCanvas, type DrawFn } from '../../_kit/PixelCanvas'
import type { Ctx2D } from '../../../visuals/mosaic'
import { SPRITE_PALETTE } from '../../_kit/palette'
import type { MosaicPainterProps } from '../../types'
import { FogLegend } from '../fog/FogLegend'
import { FOG_SIZE, paintFog, type BiomeKey, type TileFill } from '../fog/paintFog'

/** Real canvases tile each biome through a CanvasPattern (one fillRect per run); recorders do not. */
function tileFill(ctx: Ctx2D): TileFill | undefined {
  const real = ctx as unknown as CanvasRenderingContext2D
  if (typeof real.createPattern !== 'function' || typeof document === 'undefined') return undefined
  const cache = new Map<string, CanvasPattern | null>()
  return (key, grid) => {
    const id = String(key)
    const hit = cache.get(id)
    if (hit !== undefined) return hit
    const tile = document.createElement('canvas')
    tile.width = grid[0].length
    tile.height = grid.length
    const t = tile.getContext('2d')
    let pattern: CanvasPattern | null = null
    if (t) {
      grid.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          t.fillStyle = SPRITE_PALETTE[row[x]] ?? '#000'
          t.fillRect(x, y, 1, 1)
        }
      })
      pattern = real.createPattern.call(ctx, tile, 'repeat')
    }
    cache.set(id, pattern)
    return pattern
  }
}

/** Stable 32-bit FNV-1a hash of everything the painter draws. */
export function mosaicKey(
  args: Pick<MosaicPainterProps, 'cells' | 'branches' | 'level' | 'order'>
): number {
  let h = 0x811c9dc5
  const mix = (str: string): void => {
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 0x01000193)
    h = Math.imul(h ^ 0x7c, 0x01000193)
  }
  mix(`${args.order}|${String(args.level)}|${String(args.cells.length)}`)
  for (const b of args.branches) mix(`${String(b.index)}:${b.color ?? ''}`)
  let run = ''
  let n = 0
  for (const c of args.cells) {
    const k = String(c.branch)
    if (k === run) n++
    else {
      if (n > 0) mix(`${run}x${String(n)}`)
      run = k
      n = 1
    }
  }
  if (n > 0) mix(`${run}x${String(n)}`)
  return h >>> 0
}

function MosaicPainter({
  cells,
  branches,
  level,
  order,
  label
}: MosaicPainterProps): React.JSX.Element {
  const { t, i18n } = useTranslation(['mastery', 'stats'])
  const lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const [highlight, setHighlight] = useState<BiomeKey | null>(null)
  const draw = useCallback<DrawFn>(
    (ctx) => {
      paintFog(ctx, { cells, branches, level, order, highlight }, tileFill(ctx))
    },
    [cells, branches, level, order, highlight]
  )
  const version = useMemo(
    () =>
      (mosaicKey({ cells, branches, level, order }) ^
        (highlight === null
          ? 0
          : Math.imul(highlight === 'baseline' ? 9 : highlight + 1, 0x9e3779b1))) >>>
      0,
    [cells, branches, level, order, highlight]
  )
  const rows = useMemo(() => {
    const counts = new Map<string, { label: string; hours: number }>()
    for (const c of cells) {
      const k = c.branch < 0 ? 'baseline' : String(c.branch)
      const label =
        c.branch < 0 ? t('mosaic.baseline', { ns: 'mastery' }) : (branches[c.branch]?.title ?? '')
      const prev = counts.get(k)
      counts.set(k, { label, hours: (prev?.hours ?? 0) + 1 })
    }
    return [...counts.entries()].map(([k, v]) => ({ key: k, ...v }))
  }, [cells, branches, t])
  return (
    <figure className="pq-fog" data-testid="fog-map">
      <PixelCanvas
        width={FOG_SIZE}
        height={FOG_SIZE}
        draw={draw}
        version={version}
        label={label}
        className="pq-fog-canvas"
      />
      <FogLegend cells={cells} branches={branches} onHover={setHighlight} />
      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{t('table.goal', { ns: 'mastery' })}</th>
            <th scope="col">{t('table.hours', { ns: 'mastery' })}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <th scope="row">{r.label}</th>
              <td>
                {formatNumber(lang, r.hours)} {t('unit.h', { ns: 'stats' })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

export const part = { name: 'MosaicPainter', component: MosaicPainter }
