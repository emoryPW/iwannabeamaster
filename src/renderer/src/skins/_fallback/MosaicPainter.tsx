// Fallback MosaicPainter: the classic canvas (drawMosaic) with its sr-only table (SK 4.3).
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@shared/i18n/format'
import { useEffect, useMemo, useRef } from 'react'
// Direct paths, not the visuals barrel: the barrel re-exports TreeGraph, which imports skin parts (import cycle).
import { drawMosaic, mosaicSize, mosaicTotals, type MosaicData } from '@renderer/visuals/mosaic'
import { usePalette } from '@renderer/visuals/usePalette'
import type { MosaicPainterProps } from '../types'

const TOTAL = 10000

// `order` and `level` are deliberately ignored: the fallback always draws the classic square grid.

function MosaicPainter({ cells, branches, label }: MosaicPainterProps): React.JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null)
  const palette = usePalette()
  const { t, i18n } = useTranslation(['mastery', 'stats'])
  const lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const hasBase = cells.some((c) => c.branch < 0)
  const data = useMemo<MosaicData>(() => {
    const shift = hasBase ? 1 : 0
    const base = hasBase ? [{ label: t('mosaic.baseline', { ns: 'mastery' }), hours: 0 }] : []
    return {
      // Branch -1 (baseline) takes slot 0 only when present, like the classic MosaicTab.
      cells: cells.map((c) => c.branch + shift),
      total: TOTAL,
      goals: [...base, ...branches.map((b) => ({ label: b.title, hours: b.hours }))]
    }
  }, [cells, branches, hasBase, t])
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
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{t('table.goal', { ns: 'mastery' })}</th>
            <th scope="col">{t('table.hours', { ns: 'mastery' })}</th>
          </tr>
        </thead>
        <tbody>
          {mosaicTotals(data).map((r) => (
            <tr key={r.color}>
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
