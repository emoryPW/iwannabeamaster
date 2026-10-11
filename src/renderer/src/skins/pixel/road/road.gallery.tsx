// Sheets of the road and the day ring for the kit screenshot tool (dev and capture only).
import type { IconName } from '@shared/iconNames'
import { I18nextProvider } from 'react-i18next'
import { createI18n } from '@renderer/app/i18n'
import { REGIONS, fogPercent } from '@shared/regions'
import type { RegionView } from '@shared/questViews'
import { PixelSprite } from '../../_kit/PixelSprite'
import { SkinProvider } from '../../SkinProvider'
import { Icon } from '../../parts'
import { terrainFor } from './tiles'
import { DayRing } from '../../parts'
import { Road } from './Road'

export function demoRegions(rank = 4): RegionView[] {
  return REGIONS.map((r) => ({
    index: r.index,
    rankName: r.rankName,
    regionName: r.regionName,
    minHours: r.minHours,
    reached: r.index <= rank,
    current: r.index === rank,
    fogPercent: fogPercent(r.index, rank)
  }))
}

interface SheetProps {
  lang?: 'en' | 'zh-CN'
  showTable?: boolean
  compact?: boolean
  density?: 'full' | 'medium'
}

/** The body widths of the real tiers (scr/home 1.1 and 1.2): Full 504 and Medium 344 art px, Compact 344. */
const frame = (density?: 'full' | 'medium'): React.CSSProperties => ({
  padding: 'calc(3 * var(--px))',
  background: 'var(--pq-navy)',
  boxSizing: 'content-box',
  width: `calc(${density === 'medium' ? 344 : 504} * var(--px))`
})

export function RoadGallery({
  lang = 'en',
  showTable,
  compact,
  density: given
}: SheetProps): React.JSX.Element {
  // Compact shares the 344 art px body of Medium, so it shows the same scrolling window (D22).
  const density = given ?? (compact ? 'medium' : undefined)
  return (
    <I18nextProvider i18n={createI18n(lang)}>
      <SkinProvider skin="pixel">
        <div style={frame(density)}>
          <Road
            regions={demoRegions()}
            position={4.092}
            trueScalePct={2.73}
            showTable={showTable ?? false}
            compact={compact}
            density={density}
          />
          <div
            style={{
              display: 'flex',
              gap: 'calc(6 * var(--px))',
              marginTop: 'calc(6 * var(--px))'
            }}
          >
            <DayRing sec={2700} targetSec={1800} label="45 min of 30 min" />
            <DayRing sec={900} targetSec={1800} label="15 min of 30 min" />
            <DayRing sec={0} targetSec={1800} label="0 min of 30 min" />
          </div>
        </div>
      </SkinProvider>
    </I18nextProvider>
  )
}

/** The 24 art px landmarks on their terrain at true size and twice that, for the D22 look. */
export function LandmarkSheet(): React.JSX.Element {
  const row: React.CSSProperties = {
    display: 'flex',
    gap: 'calc(2 * var(--px))',
    marginBottom: 'calc(4 * var(--px))'
  }
  const cell = (i: number, size: 24 | 32): React.JSX.Element => (
    <div
      key={i}
      style={{
        position: 'relative',
        width: `calc(${size + 4} * var(--px))`,
        height: `calc(${size + 4} * var(--px))`,
        overflow: 'hidden'
      }}
    >
      <PixelSprite
        grid={terrainFor(i)
          .slice(0, size + 4)
          .map((r) => r.slice(0, size + 4))}
      />
      <span
        style={{
          position: 'absolute',
          left: 'calc(2 * var(--px))',
          top: 'calc(2 * var(--px))',
          lineHeight: 0
        }}
      >
        <Icon name={`region.${i}` as IconName} size={size} />
      </span>
    </div>
  )
  const all = Array.from({ length: 12 }, (_, i) => i)
  return (
    <I18nextProvider i18n={createI18n('en')}>
      <SkinProvider skin="pixel">
        <div style={{ background: 'var(--pq-void)', padding: 8 }}>
          <div style={row}>{all.map((i) => cell(i, 24))}</div>
          <div style={row}>{all.map((i) => cell(i, 32))}</div>
          <div style={{ ...row, zoom: 2 }}>{all.map((i) => cell(i, 24))}</div>
        </div>
      </SkinProvider>
    </I18nextProvider>
  )
}

/** Full (504 art px, whole road), Medium and Compact (344 art px windows that scroll to the current region). */
export function RoadTiers({ lang = 'en' }: { lang?: 'en' | 'zh-CN' }): React.JSX.Element {
  const gap: React.CSSProperties = { marginBottom: 'calc(4 * var(--px))' }
  return (
    <div style={{ background: 'var(--pq-void)', padding: 8 }}>
      <div style={gap}>
        <RoadGallery lang={lang} />
      </div>
      <div style={gap}>
        <RoadGallery lang={lang} density="medium" />
      </div>
      <RoadGallery lang={lang} compact />
    </div>
  )
}
