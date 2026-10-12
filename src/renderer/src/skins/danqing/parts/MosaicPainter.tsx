// Danqing MosaicPainter: a lattice print of 10,000 tiles (one pattern per goal), its legend and a table.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@shared/i18n/format'
import type { MosaicPainterProps } from '../../types'
import { MOSAIC_SIZE, paintLattice } from '../charts/paintLattice'
import { makeFillFor } from '../charts/tiles'
import { Swatch } from '../charts/Swatch'
import { cellSlot, type Slot } from '../charts/lattice'

function MosaicPainter({
  cells,
  branches,
  level,
  order,
  label
}: MosaicPainterProps): React.JSX.Element {
  const { t, i18n } = useTranslation(['mastery', 'stats'])
  const lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const ref = useRef<HTMLCanvasElement>(null)
  const [highlight, setHighlight] = useState<Slot | null>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const computed = getComputedStyle(canvas)
    const fill = makeFillFor(ctx, { get: (n) => computed.getPropertyValue(n).trim() })
    paintLattice(ctx, { cells, branches, level, order, highlight }, fill)
  }, [cells, branches, level, order, highlight])
  const entries = useMemo(() => {
    const counts = new Map<string, { key: string; slot: Slot; label: string; hours: number }>()
    for (const c of cells) {
      const slot = cellSlot(c, branches)
      const key = c.branch < 0 ? 'baseline' : String(c.branch)
      const prev = counts.get(key)
      counts.set(key, {
        key,
        slot,
        label:
          c.branch < 0
            ? t('mosaic.baseline', { ns: 'mastery' })
            : (branches[c.branch]?.title ?? ''),
        hours: (prev?.hours ?? 0) + 1
      })
    }
    return [...counts.values()]
  }, [cells, branches, t])
  // Legend rows take focus and highlight their region like hover does (the host no longer hides this subtree).
  // The legend shows each branch's own hours (as the pixel legend), plus the baseline cells.
  const legend = useMemo(() => {
    const base = entries.find((e) => e.key === 'baseline')
    const rows: { key: string; slot: Slot; label: string; hours: number }[] = []
    if (base) rows.push(base)
    branches.forEach((b, i) =>
      rows.push({
        key: `b${String(i)}`,
        slot: cellSlot({ branch: i }, branches),
        label: b.title,
        hours: b.hours
      })
    )
    return rows
  }, [entries, branches])
  return (
    <figure className="dqc-mosaic" data-testid="mosaic-print">
      <div className="dqc-mosaic-frame">
        <canvas
          ref={ref}
          className="dqc-mosaic-canvas"
          width={MOSAIC_SIZE}
          height={MOSAIC_SIZE}
          role="img"
          aria-label={label}
        />
        <span className="dqc-mosaic-grid" aria-hidden="true" />
      </div>
      <ul
        className="dqc-legend"
        data-testid="mosaic-legend"
        aria-label={t('mosaic.legend', { ns: 'mastery' })}
      >
        {legend.map((e) => (
          <li
            key={e.key}
            data-testid="mosaic-legend-item"
            tabIndex={0}
            onFocus={() => setHighlight(e.slot)}
            onBlur={() => setHighlight(null)}
            onMouseEnter={() => setHighlight(e.slot)}
            onMouseLeave={() => setHighlight(null)}
          >
            <Swatch slot={e.slot} />
            <span>
              {t('mosaic.legendItem', {
                ns: 'mastery',
                label: e.label,
                hours: formatNumber(lang, Math.round(e.hours))
              })}
            </span>
          </li>
        ))}
      </ul>
      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{t('table.goal', { ns: 'mastery' })}</th>
            <th scope="col">{t('table.hours', { ns: 'mastery' })}</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((r) => (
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
