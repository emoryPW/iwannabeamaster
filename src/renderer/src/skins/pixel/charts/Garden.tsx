// Pixel garden: one <use> per day over five plot symbols (scr/stats 1.1, 2). One tab stop; the
// arrow keys move the active day, and hover and focus show the same readout.
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDuration } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { HeatmapPainterProps } from '../../types'
import { heatFill, heatPercent, withHeat } from '../../_kit/heatScale'
import { DEFAULT_UNITS, shortDay, tileId, tileKind } from './crops'
import { Frame, PITCH, Symbols } from './gardenArt'
import { gardenKey, scrollTarget } from './gardenNav'

const LEFT = 18
const TOP = 9
const ROWS = 7

const art = (n: number): string => `calc(${n} * var(--px))`

export function Garden({
  cells: given,
  cols,
  months,
  weekdays,
  label,
  onHover,
  labels
}: HeatmapPainterProps): React.JSX.Element {
  const { i18n } = useTranslation('common')
  const { t } = useTranslation('stats')
  const cells = useMemo(() => withHeat(given), [given])
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const units = labels?.units ?? DEFAULT_UNITS
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const plot = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const byMouse = useRef(false)
  const [hover, setHover] = useState<string | null>(null)
  const [focused, setFocused] = useState(false)
  const [active, setActive] = useState<string | null>(null)
  // Exact day and time first, then the relative heat and the cap notice, so the 10 h day is never hidden.
  const text = (c: (typeof cells)[number]): string =>
    [
      `${shortDay(lang, c.day)}: ${formatDuration(lang, c.sec / 60, units)}`,
      c.sec > 0 ? t('heat.relative', { percent: heatPercent(c.intensity) }) : '',
      c.sec > 0 && c.clipped ? t('heat.capped') : ''
    ]
      .filter(Boolean)
      .join(' · ')
  const best = cells.reduce<(typeof cells)[number] | null>(
    (b, c) => (c.sec > 0 && (!b || c.sec > b.sec) ? c : b),
    null
  )
  const byDay = (day: string | null): (typeof cells)[number] | undefined =>
    day === null ? undefined : cells.find((c) => c.day === day)
  // Hover wins only until a key or a click moves the selection; the selection outlives the pointer.
  const pointed = byDay(hover) ?? (focused ? byDay(active) : undefined)
  const shown = byDay(hover) ?? byDay(active) ?? best
  const w = LEFT + cols * PITCH
  const h = TOP + ROWS * PITCH
  const idOf = (day: string): string => `pq-heat-${uid}-${day}`
  const enter = (day: string | null): void => {
    setHover(day)
    onHover?.(day)
  }
  const select = (day: string): void => {
    setActive(day)
    onHover?.(day)
  }
  const onKey = (e: React.KeyboardEvent): void => {
    const at = cells.findIndex((c) => c.day === active)
    const next = gardenKey(e.key, at < 0 ? cells.length - 1 : at, cells.length)
    const target = next === null ? undefined : cells[next]
    if (!target) return
    e.preventDefault()
    // A stationary pointer must not override the keyboard selection.
    setHover(null)
    select(target.day)
  }
  // Keep the active day visible by scrolling only the chart's own strip, never the page.
  useEffect(() => {
    const box = scroller.current
    const el = active ? plot.current?.querySelector(`[id="${idOf(active)}"]`) : null
    if (!box || !el) return
    const b = box.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    if (r.width === 0) return
    const left = r.left - b.left + box.scrollLeft
    box.scrollLeft = scrollTarget(box.scrollLeft, box.clientWidth, left, r.width)
  }, [active]) // eslint-disable-line react-hooks/exhaustive-deps
  const onFocus = (): void => {
    setFocused(true)
    if (byMouse.current) return
    const start = byDay(active) ?? best ?? cells[cells.length - 1]
    if (start) select(start.day)
  }
  const onBlur = (): void => {
    setFocused(false)
    onHover?.(null)
  }
  return (
    <div className="pq-garden">
      <div ref={scroller} className="pq-garden-scroll">
        <div
          ref={plot}
          className="pq-garden-plot"
          style={{ width: art(w), height: art(h) }}
          role="listbox"
          aria-label={label}
          tabIndex={0}
          aria-activedescendant={focused && active ? idOf(active) : undefined}
          onKeyDown={onKey}
          onMouseDown={() => {
            byMouse.current = true
          }}
          onMouseUp={() => {
            byMouse.current = false
          }}
          onFocus={onFocus}
          onBlur={onBlur}
        >
          {[0, 2, 4].map((r) => (
            <span
              key={r}
              className="pq-chart-label"
              aria-hidden="true"
              style={{ left: 0, top: art(TOP + r * PITCH) }}
            >
              {weekdays[r] ?? ''}
            </span>
          ))}
          {months.map((m) => (
            <span
              key={m.col}
              className="pq-chart-label"
              aria-hidden="true"
              style={{ left: art(LEFT + m.col * PITCH), top: 0 }}
            >
              {m.label}
            </span>
          ))}
          <svg
            data-testid="stats-heatmap"
            role="presentation"
            width="100%"
            height="100%"
            viewBox={`0 0 ${w} ${h}`}
            shapeRendering="crispEdges"
            onMouseLeave={() => enter(null)}
          >
            <Symbols uid={uid} />
            {cells.map((c) => (
              <use
                key={c.day}
                id={idOf(c.day)}
                role="option"
                aria-selected={active === c.day}
                aria-label={text(c)}
                href={`#${tileId(tileKind(c), uid)}`}
                style={c.sec > 0 ? { color: heatFill(c.intensity) } : undefined}
                data-testid="heat-cell"
                data-day={c.day}
                data-heat={c.intensity.toFixed(4)}
                data-clipped={c.clipped ? 'true' : 'false'}
                x={LEFT + c.col * PITCH}
                y={TOP + c.row * PITCH}
                width={PITCH}
                height={PITCH}
                onMouseEnter={() => enter(c.day)}
                onClick={() => select(c.day)}
              >
                <title>{text(c)}</title>
              </use>
            ))}
            {pointed ? (
              <Frame x={LEFT + pointed.col * PITCH} y={TOP + pointed.row * PITCH} />
            ) : null}
          </svg>
        </div>
      </div>
      <div className="pq-garden-side">
        <div className="pq-garden-legend" aria-hidden="true">
          <span className="pq-chart-label">{labels?.less ?? ''}</span>
          <span
            className="pq-garden-gradient"
            data-testid="garden-gradient"
            style={{
              background: 'linear-gradient(to right, var(--pq-heat-low), var(--pq-heat-high))'
            }}
          />
          <span className="pq-chart-label">{labels?.more ?? ''}</span>
        </div>
        {labels?.rule ? (
          <p className="pq-garden-rule" aria-hidden="true">
            {labels.rule}
          </p>
        ) : null}
        <p className="pq-garden-readout pq-figs" data-testid="stats-garden-readout">
          {shown ? text(shown) : ''}
        </p>
      </div>
    </div>
  )
}
