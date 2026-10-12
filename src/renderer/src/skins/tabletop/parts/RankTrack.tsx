// Tabletop RankTrack: the journey map, drawn over the replaceable `tabletop.route` plate. Twelve rank shields joined by a dotted road (solid green up to the current room),
// the real rank name under each tile and its hours below, the hero token on the corridor at the current position. The
// picture is aria-hidden; an ordered list of real text and, on request, a table (with the themed floor names as an extra
// column) carry the same content.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import { useSkin } from '../../context'
import type { RankTrackProps } from '../../types'
import { adventurerLook, currentRoom, markerAt, pathY, roomOpacity, roomState } from '../model'
import { ArtSlot } from '../../_kit/ArtSlot'
import { ARTWORK } from '../assets/artwork'
import { AdventurerBust } from '../scene/Adventurer'
import { RouteArt } from '../scene/RouteArt'
import { RoomTile } from '../scene/RoomTile'
import { FOREST, INK2 } from '../scene/palette'

const MAP_W = 1040
const MAP_H = 104

/** A corridor through the room centres: gentle S-curves between neighbours. */
function corridor(count: number, from: number, to: number): string {
  const cw = MAP_W / count
  const pt = (i: number): [number, number] => [cw * i + cw / 2, 4 + 27 + (pathY(i) - 31)]
  let d = `M${pt(from)[0].toFixed(1)} ${pt(from)[1]}`
  for (let k = from + 1; k <= to; k++) {
    const a = pt(k - 1)
    const b = pt(k)
    const mx = ((a[0] + b[0]) / 2).toFixed(1)
    d += ` C${mx} ${a[1]} ${mx} ${b[1]} ${b[0].toFixed(1)} ${b[1]}`
  }
  return d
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
  const { t: tk } = useTranslation('skin-tabletop')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const unit = ts('unit.h')
  const hours = (n: number): string => `${formatNumber(lang, n)} ${unit}`
  const cur = currentRoom(regions, position)
  const look = adventurerLook(useSkin().cosmetics ?? undefined)
  const tier = hero?.outfit.tier ?? 1
  const count = Math.max(regions.length, 1)
  const mark = markerAt(position, count)

  const scroller = useRef<HTMLDivElement>(null)
  const [scrolls, setScrolls] = useState(false)
  useEffect(() => {
    // Bring the current room into view inside the scroller only (scrollIntoView would move the page), and give the
    // scroller a tab stop only when the picture really overflows it.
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
  const floorTitle = (i: number): string =>
    `${tk('floor.label', { n: i + 1, total: count })}: ${tk(`floor.name.${i % 12}`)}`

  const picture = (
    <div
      className="tt-map-pic"
      aria-hidden="true"
      style={{
        ['--tt-n' as string]: count,
        ['--tt-col' as string]: lang === 'zh-CN' ? '4.4rem' : '5rem'
      }}
    >
      <ArtSlot
        id="tabletop.route"
        src={ARTWORK.route}
        fallback={<RouteArt />}
        className="tt-map-art"
      />
      <svg
        className="tt-map-line"
        viewBox={`0 0 ${MAP_W} ${MAP_H}`}
        preserveAspectRatio="none"
        focusable="false"
      >
        <path
          d={corridor(count, 0, count - 1)}
          fill="none"
          stroke={INK2}
          strokeWidth="2.5"
          strokeDasharray="5 5"
          vectorEffect="non-scaling-stroke"
        />
        {cur > 0 ? (
          <path
            d={corridor(count, 0, Math.min(cur, count - 1))}
            fill="none"
            stroke={FOREST}
            strokeWidth="4"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
      </svg>
      <div className="tt-map-rooms">
        {regions.map((r) => {
          const state = roomState(r.index, cur)
          return (
            <div
              key={r.index}
              className="tt-room"
              data-state={state}
              data-fog={r.fogPercent}
              data-even={r.index % 2 === 0 ? '' : undefined}
              title={floorTitle(r.index)}
              style={{
                ['--tt-tint' as string]: roomOpacity(
                  r.fogPercent,
                  state === 'done' || state === 'current'
                )
              }}
            >
              <RoomTile index={r.index} state={state} />
              <span className="tt-room-rank">{r.rankName[lang]}</span>
              <span className="tt-room-hours" data-testid={`road-hours-${r.index}`}>
                {formatNumber(lang, r.minHours)}
                <small>{tk('map.hoursShort')}</small>
              </span>
            </div>
          )
        })}
      </div>
      {regions.length > 0 ? (
        <span
          className="tt-map-token"
          data-testid="road-marker"
          style={{ left: `${mark.xPct.toFixed(3)}%`, ['--tt-y' as string]: mark.y.toFixed(2) }}
        >
          <AdventurerBust look={look} tier={tier} />
        </span>
      ) : null}
      <div className="tt-map-scale" data-testid="road-strip" data-lit={Math.round(trueScalePct)}>
        <span style={{ width: `${Math.min(100, Math.max(0, trueScalePct)).toFixed(2)}%` }} />
      </div>
    </div>
  )

  const table = (
    <div
      className="tt-map-table"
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
            <th scope="col">{tk('map.floor')}</th>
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
                <td>{tk(`floor.name.${r.index % 12}`)}</td>
                <td>{hours(r.minHours)}</td>
                <td>{t(`home.road.state.${s}`)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )

  const map = (
    <div
      className="tt-map"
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
    map
  ) : (
    <div
      ref={scroller}
      className="tt-map-scroll"
      role="group"
      aria-label={title}
      tabIndex={scrolls ? 0 : undefined}
      data-testid="road-scroll"
    >
      {map}
    </div>
  )
}

export const part = { name: 'RankTrack', component: RankTrack }
