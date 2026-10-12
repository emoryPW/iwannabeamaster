// Danqing RankTrack: the mountain road, a painted band (a replaceable art slot). Twelve gates (paifang) climb a blue-green ridge along a pale road, the real
// rank name under each and its hours below, the current gate marked "you are here". The picture is aria-hidden; an
// ordered list of real text and, on request, a table (with the themed gate names as an extra column) carry the same
// content.
import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { RankTrackProps } from '../../types'
import { GATE_COUNT, ROAD_H, currentGate, gateOpacity, gateState, roadPoint } from '../model'
import { ArtSlot } from '../../_kit/ArtSlot'
import { ARTWORK } from '../assets/artwork'
import { GateArt, RoadRibbon, RoadScenery } from '../scene/Gate'

function RankTrack({
  regions,
  position,
  trueScalePct,
  showTable,
  compact
}: RankTrackProps): React.JSX.Element {
  const { t, i18n } = useTranslation('home')
  const { t: ts } = useTranslation('stats')
  const { t: tk } = useTranslation('skin-danqing')
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const unit = ts('unit.h')
  const hours = (n: number): string => `${formatNumber(lang, n)} ${unit}`
  const cur = currentGate(regions, position)
  const count = Math.max(regions.length, 1)

  const scroller = useRef<HTMLDivElement>(null)
  const [scrolls, setScrolls] = useState(false)
  useEffect(() => {
    // Bring the current gate into view inside the scroller only (scrollIntoView would move the page), and give the
    // scroller a tab stop only when the picture really overflows it.
    const el = scroller.current
    if (!el) return undefined
    const fit = (): void => {
      const over = el.scrollWidth > el.clientWidth
      setScrolls(over)
      const st = el.querySelector<HTMLElement>('.dq-st[data-state="current"]')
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
      className="dq-road-pic"
      aria-hidden="true"
      data-lang={lang}
      style={{ ['--dq-n' as string]: count }}
    >
      <div className="dq-road-art">
        <ArtSlot
          id="danqing.route"
          src={ARTWORK.route}
          fallback={<RoadScenery uid={uid} />}
          className="dq-road-slot"
        />
        <RoadRibbon n={count} />
        <div className="dq-road-gates">
          {regions.map((r) => {
            const state = gateState(r.index, cur)
            const p = roadPoint(r.index, count)
            return (
              <span
                key={r.index}
                className="dq-gate-spot"
                data-state={state}
                style={{
                  left: `${((p.x / 1200) * 100).toFixed(3)}%`,
                  top: `${((p.y / ROAD_H) * 100).toFixed(3)}%`,
                  ['--dq-tint' as string]: gateOpacity(
                    r.fogPercent,
                    state === 'done' || state === 'current'
                  )
                }}
              >
                {state === 'current' ? <span className="dq-gate-halo" /> : null}
                <GateArt state={state} />
                {state === 'current' ? (
                  <span className="dq-road-marker" data-testid="road-marker">
                    {tk('road.here')}
                  </span>
                ) : null}
              </span>
            )
          })}
        </div>
      </div>
      <div className="dq-road-names">
        {regions.map((r) => {
          const state = gateState(r.index, cur)
          return (
            <div key={r.index} className="dq-st" data-state={state} data-fog={r.fogPercent}>
              <span className="dq-st-rank">{r.rankName[lang]}</span>
              <span className="dq-st-hours" data-testid={`road-hours-${r.index}`}>
                {formatNumber(lang, r.minHours)}
                <small>{tk('road.hoursShort')}</small>
              </span>
            </div>
          )
        })}
      </div>
      <div className="dq-road-scale" data-testid="road-strip" data-lit={Math.round(trueScalePct)}>
        <span style={{ width: `${Math.min(100, Math.max(0, trueScalePct)).toFixed(2)}%` }} />
      </div>
    </div>
  )

  const table = (
    <div
      className="dq-road-table"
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
            <th scope="col">{tk('road.gate')}</th>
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
                <td>{tk(`gate.name.${r.index % GATE_COUNT}`)}</td>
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
      className="dq-road"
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
      className="dq-road-scroll"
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
