// The overworld picture: signs, terrain tiles, road band, hero token, hour labels, true-scale strip.
// Everything is SVG or HTML (no canvas), so it renders in jsdom and in the kit sheets. The picture is
// aria-hidden; the `<ol>` of real text and the table carry the content (scr/home 2).
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@shared/i18n/format'
import type { HeroView } from '@shared/questViews'
import type { Lang } from '@shared/types'
import type { IconName } from '@shared/iconNames'
import { Icon, MasteryPortrait } from '../../parts'
import { PixelSprite } from '../../_kit/PixelSprite'
import type { RankTrackProps } from '../../types'
import { RoadTable } from './RoadTable'
import {
  TOKEN,
  layoutFor,
  type RoadDensity,
  type RoadLayout,
  currentIndex,
  fogGrid,
  signBox,
  stripLit,
  terrainFor,
  tileCentre,
  tokenX,
  type RoadLabels
} from './tiles'

/** `RankTrackProps` plus what the pixel road can use: pre-translated labels and the hero for the token. */
export interface RoadProps extends RankTrackProps {
  labels?: RoadLabels
  hero?: HeroView | null
  /** Gallery framing only; the scroll depends on the measured width, not on this (D22). */
  density?: RoadDensity
}

const regionIcon = (i: number): IconName => `region.${i}` as IconName

const at = (n: number): React.CSSProperties => ({ ['--n' as string]: n })

const signVars = (i: number, l: RoadLayout): React.CSSProperties => {
  const b = signBox(i, l)
  return { ['--sl' as string]: b.left, ['--sw' as string]: b.width }
}

const rootVars = (l: RoadLayout): React.CSSProperties =>
  ({
    '--rw': l.width,
    '--rt': l.tile,
    '--top': l.top,
    '--band': l.band,
    '--hr': l.hours,
    '--st': l.strip,
    '--sth': l.stripH,
    '--rh': l.height,
    '--tk': l.tokenTop,
    '--pitch': l.pitch,
    '--lm': (l.tile - l.landmark) / 2
  }) as React.CSSProperties

function Picture({
  regions,
  position,
  trueScalePct,
  lang,
  labels,
  hero,
  cur,
  l
}: Omit<RoadProps, 'showTable' | 'compact' | 'density'> & {
  l: RoadLayout
  lang: Lang
  labels: RoadLabels
  cur: number
}): React.JSX.Element {
  return (
    <div className="pq-road-pic" aria-hidden="true">
      <div className="pq-road-signs">
        {regions.map((r) => (
          <span
            key={r.index}
            className="pq-road-sign pq-text"
            data-row={r.index % 2 === 0 ? 'a' : 'b'}
            data-state={r.index === cur ? 'current' : r.index === cur + 1 ? 'next' : 'other'}
            style={signVars(r.index, l)}
          >
            {r.rankName[lang]}
          </span>
        ))}
      </div>
      <div className="pq-road-band" />
      {regions.map((r) => {
        const fog = fogGrid(r.fogPercent, l.tile)
        return (
          <div
            key={r.index}
            className="pq-road-tile"
            data-fog={r.fogPercent}
            data-current={r.index === cur ? '' : undefined}
            style={at(tileCentre(r.index, l) - l.tile / 2)}
          >
            <PixelSprite grid={terrainFor(r.index, l.tile)} />
            <span className="pq-road-landmark">
              <Icon name={regionIcon(r.index)} size={l.landmark} />
            </span>
            {fog ? <PixelSprite className="pq-road-fog" grid={fog} /> : null}
          </div>
        )
      })}
      <span className="pq-road-token" style={at(tokenX(position, l) - TOKEN / 2)}>
        <MasteryPortrait hero={hero ?? null} size="token" />
      </span>
      {regions.map((r) => (
        <span
          key={r.index}
          className="pq-road-hours pq-figs"
          style={at(tileCentre(r.index, l))}
          data-edge={r.index === 0 ? 'start' : r.index === 11 ? 'end' : undefined}
          data-testid={`road-hours-${r.index}`}
        >
          {lang === 'zh-CN' ? formatNumber(lang, r.minHours) : labels.hoursShort(r.minHours)}
        </span>
      ))}
      <div className="pq-road-strip" data-testid="road-strip" data-lit={stripLit(trueScalePct, l)}>
        <span style={at(stripLit(trueScalePct, l))} />
      </div>
    </div>
  )
}

export function Road(props: RoadProps): React.JSX.Element {
  const { regions, position, trueScalePct, showTable, compact, hero, density } = props
  const l = layoutFor(density, compact)
  const { t, i18n } = useTranslation('home')
  const { t: ts } = useTranslation('stats')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const unit = ts('unit.h')
  const labels: RoadLabels = props.labels ?? {
    title: t('home.road.list'),
    tile: (rank, region, hours) => t('home.road.tile', { rank, region, hours }),
    here: t('home.road.current'),
    scale: t('home.road.scale'),
    hours: (h) => `${formatNumber(lang, h)} ${unit}`,
    hoursShort: (h) => `${formatNumber(lang, h)} ${unit}`,
    table: {
      caption: t('home.road.table.caption'),
      rank: t('home.road.table.rank'),
      region: t('home.road.table.region'),
      from: t('home.road.table.from'),
      state: t('home.road.table.state')
    },
    state: {
      reached: t('home.road.state.reached'),
      current: t('home.road.state.current'),
      ahead: t('home.road.state.ahead')
    }
  }
  const cur = currentIndex(regions, position)
  const scroller = useRef<HTMLDivElement>(null)
  const [scrolls, setScrolls] = useState(false)
  useEffect(() => {
    // Bring the current region into view inside the scroller only (scrollIntoView would move the page),
    // and give the scroller a tab stop only when the picture really overflows it.
    const box = scroller.current
    if (!box) return
    const fit = (): void => {
      const over = box.scrollWidth > box.clientWidth
      setScrolls(over)
      const tile = box.querySelector<HTMLElement>('.pq-road-tile[data-current]')
      if (!over || !tile) return
      const max = Math.max(0, box.scrollWidth - box.clientWidth)
      const want = tile.offsetLeft + tile.offsetWidth / 2 - box.clientWidth / 2
      box.scrollLeft = Math.min(max, Math.max(0, want))
    }
    fit()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(fit)
    ro.observe(box)
    return () => ro.disconnect()
  }, [cur, compact, showTable])
  const road = (
    <div
      className="pq-road"
      data-testid="rank-track"
      data-compact={compact ? '' : undefined}
      data-density={density ?? 'full'}
      style={rootVars(l)}
      data-position={position}
      data-true-scale={trueScalePct}
    >
      <ol className="sr-only" aria-label={showTable ? labels.title : undefined}>
        {regions.map((r) => (
          <li
            key={r.index}
            id={compact ? undefined : `region-${r.index}`}
            data-testid={`region-${r.index}`}
            data-fog={r.fogPercent}
            aria-current={r.index === cur ? 'location' : undefined}
          >
            {labels.tile(r.rankName[lang], r.regionName[lang], labels.hours(r.minHours))}
          </li>
        ))}
      </ol>
      {showTable ? (
        <RoadTable regions={regions} lang={lang} labels={labels} currentIndex={cur} />
      ) : (
        <Picture
          regions={regions}
          position={position}
          trueScalePct={trueScalePct}
          lang={lang}
          labels={labels}
          hero={hero}
          cur={cur}
          l={l}
        />
      )}
    </div>
  )
  return showTable ? (
    road
  ) : (
    <div
      ref={scroller}
      className="pq-road-scroll"
      role="group"
      aria-label={labels.title}
      tabIndex={scrolls ? 0 : undefined}
      data-testid="road-scroll"
    >
      {road}
    </div>
  )
}
