// Card album RankTrack: the twelve rank cards in a row (a gentle fan at wide widths). Each card holds its own small
// landscape (scene/RankScene.tsx); collected cards show it in full colour, the current card is raised under a "Current" tab, the next one wears a dashed rim and a "Next" tab, and the
// rest lie face down with a padlock; every card keeps the real rank name and its hours. A horizon bar below holds the
// true-scale strip with a pawn at the position. The picture is aria-hidden; an ordered list of real text and, on
// request, a table (with the card state as an extra column) carry the same content.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import { ArtSlot } from '../../_kit/ArtSlot'
import type { RankTrackProps } from '../../types'
import { ARTWORK } from '../assets/artwork'
import { CARD_GLYPHS, candyOf, cardState, currentCard, markerPct, tintOf } from '../model'
import { Glyph } from '../scene/Glyph'
import { RankScene } from '../scene/RankScene'

function RankTrack({
  regions,
  position,
  trueScalePct,
  showTable,
  compact
}: RankTrackProps): React.JSX.Element {
  const { t, i18n } = useTranslation('home')
  const { t: ts } = useTranslation('stats')
  const { t: tk } = useTranslation('skin-card-album')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const unit = ts('unit.h')
  const hours = (n: number): string => `${formatNumber(lang, n)} ${unit}`
  const cur = currentCard(regions, position)
  const count = Math.max(regions.length, 1)

  const scroller = useRef<HTMLDivElement>(null)
  const [scrolls, setScrolls] = useState(false)
  useEffect(() => {
    // Bring the current card into view inside the scroller only (scrollIntoView would move the page), and give the
    // scroller a tab stop only when the row really overflows it.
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
      className="ca-rk-pic"
      aria-hidden="true"
      style={{
        ['--ca-n' as string]: count,
        ['--ca-col' as string]: lang === 'zh-CN' ? '4.2rem' : '4.7rem'
      }}
    >
      <ArtSlot
        id="card-album.route"
        src={ARTWORK.route}
        className="ca-rk-route"
        fallback={
          <svg
            viewBox="0 0 2048 320"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M0 250C240 190 360 280 600 230S980 170 1240 236 1700 280 2048 200"
              fill="none"
              stroke="#C8A65F"
              strokeOpacity=".28"
              strokeWidth="3"
              strokeDasharray="2 14"
              strokeLinecap="round"
            />
            <path
              d="M0 270C260 220 380 300 640 252S1000 196 1260 258 1720 300 2048 226"
              fill="none"
              stroke="#B9C9D0"
              strokeOpacity=".14"
              strokeWidth="2"
            />
          </svg>
        }
      />
      <div className="ca-rk-row">
        {regions.map((r) => {
          const state = cardState(r.index, cur)
          const locked = state === 'locked'
          return (
            <div
              key={r.index}
              className="ca-rank-card"
              data-state={state}
              data-fog={r.fogPercent}
              style={{
                ['--ca-i' as string]: r.index,
                ['--ca-tint' as string]: tintOf(r.fogPercent, !locked && state !== 'next')
              }}
            >
              {state === 'current' ? (
                <span className="ca-rank-card-tag" data-tag="current">
                  {tk('card.current')}
                </span>
              ) : state === 'next' ? (
                <span className="ca-rank-card-tag" data-tag="next">
                  {tk('card.next')}
                </span>
              ) : null}
              <span className="ca-rank-card-win" data-candy={candyOf(r.index)}>
                <RankScene
                  name={CARD_GLYPHS[r.index % CARD_GLYPHS.length]}
                  className="ca-rank-card-glyph"
                />
                {locked ? <Glyph name="lock" className="ca-rank-card-lock" /> : null}
              </span>
              <span className="ca-rank-card-name">{r.rankName[lang]}</span>
              <span className="ca-rank-card-hours" data-testid={`road-hours-${r.index}`}>
                {formatNumber(lang, r.minHours)}
                <small>{tk('road.hoursShort')}</small>
              </span>
            </div>
          )
        })}
      </div>
      <div className="ca-rk-scale" data-testid="road-strip" data-lit={Math.round(trueScalePct)}>
        <span style={{ width: `${Math.min(100, Math.max(0, trueScalePct)).toFixed(2)}%` }} />
      </div>
      {regions.length > 0 ? (
        <span
          className="ca-rk-marker"
          data-testid="road-marker"
          style={{ ['--ca-mp' as string]: markerPct(position, count).toFixed(3) }}
        >
          <Glyph name="hero" />
        </span>
      ) : null}
    </div>
  )

  const table = (
    <div
      className="ca-rk-table"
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
            <th scope="col">{tk('road.card')}</th>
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
                <td>{tk(`card.${cardState(r.index, cur)}`)}</td>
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
      className="ca-rk"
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
      className="ca-rk-scroll"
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
