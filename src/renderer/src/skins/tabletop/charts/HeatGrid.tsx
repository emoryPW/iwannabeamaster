// Tabletop heat grid: one rounded square per day on parchment, inked from pale to deep by continuous relative heat.
// One tab stop (a listbox); the arrow keys move the active day; hover and focus show the same readout.
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDuration } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { HeatmapPainterProps } from '../../types'
import { heatMixPercent, heatPercent, withHeat } from '../../_kit/heatScale'
import { DEFAULT_UNITS, shortDay } from './days'
import { heatKey, scrollTarget } from './heatNav'

export const CELL = 14
export const PITCH = 17
export const LEFT = 34
export const TOP = 20
const ROWS = 7

/** Zero days are an empty well; otherwise ink from 15% to 100% of the heat, never a bucket. */
export const inkFill = (heat: number): string =>
  heat > 0
    ? `color-mix(in srgb, var(--ink) ${(15 + 0.85 * Number(heatMixPercent(heat))).toFixed(2)}%, var(--paper-sunken))`
    : 'var(--paper-sunken)'

export function HeatGrid({
  cells: given,
  cols,
  months,
  weekdays,
  label,
  onHover,
  labels
}: HeatmapPainterProps): React.JSX.Element {
  const { t, i18n } = useTranslation('stats')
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
  // Exact day and time first, then the relative heat and the cap notice.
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
  const pointed = byDay(hover) ?? (focused ? byDay(active) : undefined)
  const shown = byDay(hover) ?? byDay(active) ?? best
  const w = LEFT + cols * PITCH
  const h = TOP + ROWS * PITCH
  const idOf = (day: string): string => `tth-${uid}-${day}`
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
    const next = heatKey(e.key, at < 0 ? cells.length - 1 : at, cells.length)
    const target = next === null ? undefined : cells[next]
    if (!target) return
    e.preventDefault()
    setHover(null)
    select(target.day)
  }
  // Show the latest weeks first: the strip starts scrolled to its right end.
  useEffect(() => {
    const box = scroller.current
    if (box) box.scrollLeft = box.scrollWidth
  }, [cols])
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
    <div className="ttc-grid">
      <div ref={scroller} className="ttc-grid-scroll">
        <div
          ref={plot}
          className="ttc-grid-plot"
          style={{ width: w, height: h }}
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
          <svg
            data-testid="stats-heatmap"
            role="presentation"
            width={w}
            height={h}
            viewBox={`0 0 ${w} ${h}`}
            onMouseLeave={() => enter(null)}
          >
            <defs>
              {/* One static ink-bleed filter over the whole grid: a faint turbulence displaces the edges. */}
              <filter id={`tth-bleed-${uid}`} x="-2%" y="-2%" width="104%" height="104%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.35"
                  numOctaves="2"
                  seed="7"
                  result="n"
                />
                <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" />
              </filter>
            </defs>
            {[0, 2, 4].map((r) => (
              <text
                key={r}
                className="ttc-label"
                aria-hidden="true"
                x={0}
                y={TOP + r * PITCH + CELL - 2}
              >
                {weekdays[r] ?? ''}
              </text>
            ))}
            {months.map((m) => (
              <text
                key={m.col}
                className="ttc-label"
                aria-hidden="true"
                x={LEFT + m.col * PITCH}
                y={TOP - 7}
              >
                {m.label}
              </text>
            ))}
            <g filter={`url(#tth-bleed-${uid})`}>
              {cells.map((c) => (
                <rect
                  key={c.day}
                  id={idOf(c.day)}
                  role="option"
                  aria-selected={active === c.day}
                  aria-label={text(c)}
                  className={c.sec > 0 ? 'tth-cell' : 'tth-cell tth-zero'}
                  style={{ fill: inkFill(c.sec > 0 ? c.intensity : 0) }}
                  data-testid="heat-cell"
                  data-day={c.day}
                  data-heat={c.intensity.toFixed(4)}
                  data-clipped={c.clipped ? 'true' : 'false'}
                  x={LEFT + c.col * PITCH}
                  y={TOP + c.row * PITCH}
                  width={CELL}
                  height={CELL}
                  rx={3}
                  onMouseEnter={() => enter(c.day)}
                  onClick={() => select(c.day)}
                >
                  <title>{text(c)}</title>
                </rect>
              ))}
            </g>
            {/* A day far beyond the usual range carries a wax seal dot in its corner. */}
            {cells
              .filter((c) => c.sec > 0 && c.clipped)
              .map((c) => (
                <circle
                  key={c.day}
                  className="tth-cap"
                  data-testid="heat-cap"
                  aria-hidden="true"
                  cx={LEFT + c.col * PITCH + CELL - 2.5}
                  cy={TOP + c.row * PITCH + 2.5}
                  r={2.6}
                />
              ))}
            {pointed ? (
              <rect
                className="tth-frame"
                data-testid="heat-frame"
                x={LEFT + pointed.col * PITCH - 2}
                y={TOP + pointed.row * PITCH - 2}
                width={CELL + 4}
                height={CELL + 4}
                rx={5}
              />
            ) : null}
          </svg>
        </div>
      </div>
      <div className="ttc-grid-side">
        <div className="ttc-grid-legend" aria-hidden="true">
          <span className="ttc-label-html">{labels?.less ?? ''}</span>
          <span className="ttc-grid-gradient" data-testid="heat-gradient" />
          <span className="ttc-label-html">{labels?.more ?? ''}</span>
        </div>
        {labels?.rule ? (
          <p className="ttc-grid-rule" aria-hidden="true">
            {labels.rule}
          </p>
        ) : null}
        <p className="ttc-grid-readout" data-testid="stats-garden-readout">
          {shown ? text(shown) : ''}
        </p>
      </div>
    </div>
  )
}
