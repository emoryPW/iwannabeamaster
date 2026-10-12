// Fog map legend: one entry per branch, an 8 x 8 biome swatch plus `{{label}}: {{hours}} h` as one text node.
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@shared/i18n/format'
import type { MosaicBranchView, MosaicCellView } from '@shared/views'
import { PixelSprite } from '../../_kit/PixelSprite'
import type { Grid } from '../../_kit/sprite'
import { biomePattern } from '../sprites/world/biomes'
import { cellBiome, type BiomeKey } from './paintFog'

/** The 2 x 2 pattern at 4x: an 8 x 8 swatch grid. */
export function swatchGrid(key: BiomeKey): Grid {
  const p = biomePattern(key)
  return Array.from({ length: 8 }, (_, y) =>
    Array.from({ length: 8 }, (_, x) => p[y >> 2][x >> 2]).join('')
  )
}

export interface FogLegendProps {
  cells: readonly MosaicCellView[]
  branches: readonly MosaicBranchView[]
  /** Pointer or focus over an entry (its biome), or null when it leaves. */
  onHover?: (biome: BiomeKey | null) => void
}

export function FogLegend({ cells, branches, onHover }: FogLegendProps): React.JSX.Element {
  const { t, i18n } = useTranslation('mastery')
  const lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const baseline = cells.reduce((n, c) => (c.branch < 0 ? n + 1 : n), 0)
  const entries: { key: string; biome: BiomeKey; label: string; hours: number }[] = []
  if (baseline > 0) {
    entries.push({
      key: 'baseline',
      biome: 'baseline',
      label: t('mosaic.baseline'),
      hours: baseline
    })
  }
  branches.forEach((b, i) => {
    entries.push({
      key: `b${String(i)}`,
      biome: cellBiome({ branch: i, fraction: 1 }, branches),
      label: b.title,
      hours: b.hours
    })
  })
  return (
    <ul className="pq-fog-legend" data-testid="fog-legend" aria-label={t('mosaic.legend')}>
      {entries.map((e) => (
        <li
          key={e.key}
          tabIndex={0}
          data-testid="fog-legend-item"
          onFocus={() => onHover?.(e.biome)}
          onBlur={() => onHover?.(null)}
          onMouseEnter={() => onHover?.(e.biome)}
          onMouseLeave={() => onHover?.(null)}
        >
          <PixelSprite grid={swatchGrid(e.biome)} />
          {t('mosaic.legendItem', {
            label: e.label,
            hours: formatNumber(lang, Math.round(e.hours))
          })}
        </li>
      ))}
    </ul>
  )
}
