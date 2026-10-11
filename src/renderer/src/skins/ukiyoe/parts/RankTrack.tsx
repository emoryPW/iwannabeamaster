// Ukiyo-e RankTrack: the Tokaido. Twelve station tiles along a zig-zag road, the real rank name above each and its
// hours below, the traveller on the road at the current position. The picture is aria-hidden; an ordered list of real
// text and, on request, a table (with the themed station names as an extra column) carry the same content.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import { useSkin } from '../../context'
import type { RankTrackProps } from '../../types'
import {
  STATION_COUNT,
  currentStation,
  markerAt,
  roadY,
  stationOpacity,
  stationState,
  travellerLook
} from '../model'
import { StationTile } from '../scene/StationTile'
import { TravellerFigure } from '../scene/Traveller'
import { INK, SAND } from '../scene/palette'

const ROAD_W = 1200
const ROAD_H = 60

function roadPath(count: number): string {
  const step = ROAD_W / count
  return (
    'M' +
    Array.from({ length: count }, (_, i) => `${((i + 0.5) * step).toFixed(1)},${roadY(i)}`).join(
      ' L'
    )
  )
}

function RankTrack({
  regions,
  position,
  trueScalePct,
  showTable,
  compact,
  hero
}: RankTrackProps): React.JSX.Element {
  const { t, i18n } = useTranslation('home')
  const { t: ts } = useTranslation('stats')
  const { t: tk } = useTranslation('skin-ukiyoe')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const unit = ts('unit.h')
  const hours = (n: number): string => `${formatNumber(lang, n)} ${unit}`
  const cur = currentStation(regions, position)
  const look = travellerLook(useSkin().cosmetics ?? undefined)
  const tier = hero?.outfit.tier ?? 1
  const count = Math.max(regions.length, 1)
  const mark = markerAt(position, count)

  const scroller = useRef<HTMLDivElement>(null)
  const [scrolls, setScrolls] = useState(false)
  useEffect(() => {
    // Bring the current station into view inside the scroller only (scrollIntoView would move the page), and give
    // the scroller a tab stop only when the picture really overflows it.
    const el = scroller.current
    if (!el) return undefined
    const fit = (): void => {
      const over = el.scrollWidth > el.clientWidth
      setScrolls(over)
      const st = el.querySelector<HTMLElement>('[data-state="current"]')
      if (!over || !st) return
      const max = Math.max(0, el.scrollWidth - el.clientWidth)
      const want = st.offsetLeft + st.offsetWidth / 2 - el.clientWidth / 2
      el.scrollLeft = Math.min(max, Math.max(0, want))
    }
    fit()
    if (typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [cur, compact, showTable])

  const title = t('home.road.list')
  const tile = (rank: string, region: string, from: string): string =>
    t('home.road.tile', { rank, region, hours: from })

  const picture = (
    <div
      className="uk-road-pic"
      aria-hidden="true"
      style={{
        ['--uk-n' as string]: count,
        ['--uk-col' as string]: lang === 'zh-CN' ? '4.2rem' : '5rem'
      }}
    >
      <svg
        className="uk-road-line"
        viewBox={`0 0 ${ROAD_W} ${ROAD_H}`}
        preserveAspectRatio="none"
        focusable="false"
      >
        <path
          d={roadPath(count)}
          fill="none"
          stroke={INK}
          strokeWidth="11"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={roadPath(count)}
          fill="none"
          stroke={SAND}
          strokeWidth="7"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={roadPath(count)}
          fill="none"
          stroke={INK}
          strokeWidth="1.4"
          strokeDasharray="6 7"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="uk-road-stations">
        {regions.map((r) => {
          const state = stationState(r.index, cur)
          return (
            <div
              key={r.index}
              className="uk-st"
              data-state={state}
              data-fog={r.fogPercent}
              data-even={r.index % 2 === 0 ? '' : undefined}
              style={{
                ['--uk-tint' as string]: stationOpacity(
                  r.fogPercent,
                  state === 'done' || state === 'current'
                )
              }}
            >
              <span className="uk-st-rank">{r.rankName[lang]}</span>
              <StationTile index={r.index} state={state} />
              <span className="uk-st-hours" data-testid={`road-hours-${r.index}`}>
                {formatNumber(lang, r.minHours)}
                <small>{tk('road.hoursShort')}</small>
              </span>
            </div>
          )
        })}
      </div>
      {regions.length > 0 ? (
        <span
          className="uk-road-marker"
          data-testid="road-marker"
          style={{ left: `${mark.xPct.toFixed(3)}%`, ['--uk-y' as string]: mark.y.toFixed(2) }}
        >
          <TravellerFigure look={look} tier={tier} />
        </span>
      ) : null}
      <div className="uk-road-scale" data-testid="road-strip" data-lit={Math.round(trueScalePct)}>
        <span style={{ width: `${Math.min(100, Math.max(0, trueScalePct)).toFixed(2)}%` }} />
      </div>
    </div>
  )

  const table = (
    <div
      className="uk-road-table"
      role="region"
      aria-label={t('home.road.table.caption')}
      tabIndex={0}
    >
      <table data-testid="overworld-table">
        <caption className="sr-only">{t('home.road.table.caption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('home.road.table.rank')}</th>
            <th scope="col">{t('home.road.table.region')}</th>
            <th scope="col">{tk('road.station')}</th>
            <th scope="col">{t('home.road.table.from')}</th>
            <th scope="col">{t('home.road.table.state')}</th>
          </tr>
        </thead>
        <tbody>
          {regions.map((r) => {
            const s = r.index === cur ? 'current' : r.index < cur ? 'reached' : 'ahead'
            return (
              <tr key={r.index} data-state={s}>
                <th scope="row">{r.rankName[lang]}</th>
                <td>{r.regionName[lang]}</td>
                <td>{tk(`station.name.${r.index % STATION_COUNT}`)}</td>
                <td>{hours(r.minHours)}</td>
                <td>{t(`home.road.state.${s}`)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )

  const road = (
    <div
      className="uk-road"
      data-testid="rank-track"
      data-compact={compact ? '' : undefined}
      data-position={position}
      data-true-scale={trueScalePct}
    >
      <ol className="sr-only" aria-label={showTable ? title : undefined}>
        {regions.map((r) => (
          <li
            key={r.index}
            id={compact ? undefined : `region-${r.index}`}
            data-testid={`region-${r.index}`}
            data-fog={r.fogPercent}
            aria-current={r.index === cur ? 'location' : undefined}
          >
            {tile(r.rankName[lang], r.regionName[lang], hours(r.minHours))}
          </li>
        ))}
      </ol>
      {showTable ? table : picture}
    </div>
  )
  return showTable ? (
    road
  ) : (
    <div
      ref={scroller}
      className="uk-road-scroll"
      role="group"
      aria-label={title}
      tabIndex={scrolls ? 0 : undefined}
      data-testid="road-scroll"
    >
      {road}
    </div>
  )
}

export const part = { name: 'RankTrack', component: RankTrack }
