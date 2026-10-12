// Campfire pieces (scr/home 1.1, 7): the animated flame, the logs and the pit.
import { useEffect, useState, useSyncExternalStore } from 'react'
import { PixelSprite } from '../../_kit/PixelSprite'
import { overlay, type Grid } from '../../_kit/sprite'
import {
  FLAME_BASE,
  FLAME_FRAMES,
  FLAME_H,
  FLAME_W,
  LOG_H,
  LOG_W,
  logGrid,
  snapAngle,
  tipiLogs,
  type LogRect
} from '../sprites/world'
import { ANCHORS, FEET_Y, GROUND_Y, PIT_Y, anchorX } from './drawCamp'

const art = (n: number): string => `calc(${n} * var(--px))`

function subscribeMotion(cb: () => void): () => void {
  if (typeof MutationObserver === 'undefined') return () => undefined
  const mo = new MutationObserver(cb)
  mo.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-reduce-motion']
  })
  let mql: MediaQueryList | null = null
  try {
    mql = window.matchMedia('(prefers-reduced-motion: reduce)')
    mql.addEventListener('change', cb)
  } catch {
    mql = null
  }
  return () => {
    mo.disconnect()
    mql?.removeEventListener('change', cb)
  }
}

function motionSnapshot(): boolean {
  const v = document.documentElement.dataset.reduceMotion
  if (v === 'on') return true
  if (v === 'off') return false
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/** True when the player's Reduce Motion setting (or, on `system`, the OS) asks for stillness. */
export function useStill(): boolean {
  return useSyncExternalStore(subscribeMotion, motionSnapshot, () => false)
}

/** The arc: rings on the upper half circle around the pit (the real radii 54 and 66, then wider). */
const ARC_RADII = [54, 66, 78, 90, 102]
const ARC_STEP = 12.6

const DIM: Readonly<Record<string, string>> = { Y: 'S', W: 'S', O: 'Z', R: 'I' }
const dimGrid = (g: Grid): Grid => g.map((r) => [...r].map((c) => DIM[c] ?? c).join(''))

const sheetOf = (dim: boolean): Grid => {
  const g: Grid = FLAME_BASE.map((_, y) => FLAME_FRAMES.map((f) => f[y]).join(''))
  return dim ? dimGrid(g) : g
}
const SHEET = sheetOf(false)
const SHEET_DIM = sheetOf(true)

/** One flame frame every 500 ms: the 3 frames loop in 1.5 s, as the old CSS steps(3) did. */
const FLAME_STEP_MS = 500

export interface FireProps {
  /** Size multiplier of the art pixel (1 in the camp, 2 for a celebration). */
  k?: number
  testId?: string
  /** A slate flame frame for a zero chain: no animation. */
  dim?: boolean
}

/** The flame: three frames of 22 x 30 on one sheet, shifted by a slow interval; frame 1 is the base. */
export function Fire({ k = 1, testId, dim = false }: FireProps): React.JSX.Element {
  const still = useStill()
  const animated = !still && !dim
  const [frame, setFrame] = useState(0)
  useEffect(() => {
    if (!animated) return
    const id = setInterval(() => {
      if (!document.hidden) setFrame((f) => (f + 1) % 3)
    }, FLAME_STEP_MS)
    return () => clearInterval(id)
  }, [animated])
  return (
    <span
      data-testid={testId}
      className="pq-flame"
      style={{ width: art(FLAME_W * k), height: art(FLAME_H * k) }}
      aria-hidden="true"
    >
      <PixelSprite
        grid={dim ? SHEET_DIM : SHEET}
        className={still || dim ? 'pq-flame-sheet' : 'pq-flame-sheet pq-anim'}
        style={{
          width: art(FLAME_W * 3 * k),
          height: art(FLAME_H * k),
          ...(animated && frame ? { transform: `translateX(${(-frame * 100) / 3}%)` } : {})
        }}
      />
    </span>
  )
}

/** Half a log: the left half lit, the right half an outline. */
function halfGrid(angle: LogRect['angle']): Grid {
  const lit = logGrid(angle, true)
  const ghost = logGrid(angle, false)
  const cut = Math.floor(lit[0].length / 2)
  return overlay([ghost, lit.map((r) => r.slice(0, cut).padEnd(r.length, '.'))])
}

export type LogState = 'lit' | 'half' | 'ghost' | 'pit'

export interface PlacedLog extends LogRect {
  state: LogState
}

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** Where arc logs may stand, relative to the pit centre (art px). */
export interface LogRegion {
  /** Scene edges, so arc logs never leave the picture. */
  left: number
  right: number
  /** Highest allowed row: the hill line (default: the ground band, 32 art px above the pit). */
  top?: number
  /** Lowest allowed edge (default 4, just under the pit line). */
  bottom?: number
  /** Boxes the arc must keep clear of, for example the hero. */
  avoid?: readonly Box[]
}

/** The hero's box (48 x 72 art px standing on the feet line, 2 px margin) relative to the pit centre. */
function heroBox(region: LogRegion): Box {
  const fireX = -region.left
  const w = region.right + fireX
  const x = anchorX(w, ANCHORS.hero) - 24 - 2 - fireX
  return { x, y: FEET_Y - 72 - PIT_Y, w: 52, h: 72 + 4 }
}

const hit = (a: Box, b: Box): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

export interface LogPlacement {
  logs: PlacedLog[]
  /** Logs of the chain that found no allowed slot; the page shows this number instead. */
  overflow: number
}

/**
 * Where every log goes: the first 7 stand as a tipi, the rest sit on the arc, but only inside the
 * allowed region (ground band, scene edges, clear of the avoid boxes and of each other). What does
 * not fit is counted as overflow. Positions are relative to the pit centre. With fewer than 7
 * logs the tipi is filled with plain unlit logs (state `pit`), which carry no meaning.
 */
export function placeLogsWithOverflow(
  lit: number,
  half: number,
  ghost: number,
  region?: LogRegion
): LogPlacement {
  const seq: LogState[] = [
    ...Array<LogState>(lit).fill('lit'),
    ...Array<LogState>(half).fill('half'),
    ...Array<LogState>(ghost).fill('ghost')
  ]
  const tipi = tipiLogs(7)
  const out: PlacedLog[] = []
  tipi.forEach((p, i) => {
    out.push({ ...p, x: p.x - 19, y: p.y - 24, state: seq[i] ?? 'pit' })
  })
  const rest = seq.slice(7)
  const top = region?.top ?? GROUND_Y - PIT_Y
  const bottom = region?.bottom ?? 4
  const taken: Box[] = [...out, ...(region ? (region.avoid ?? [heroBox(region)]) : [])]
  let n = 0
  for (const radius of ARC_RADII) {
    const step = ARC_STEP / radius
    for (let a = Math.PI + step / 2; a < 2 * Math.PI && n < rest.length; a += step) {
      const px = Math.round(radius * Math.cos(a))
      const py = Math.round(radius * Math.sin(a))
      const angle = snapAngle(px, py)
      const w = angle === 0 ? LOG_W : angle === 90 ? LOG_H : 8
      const h = angle === 0 ? LOG_H : angle === 90 ? LOG_W : 8
      const box: Box = { x: px - Math.floor(w / 2), y: py - Math.floor(h / 2), w, h }
      if (region && (box.x < region.left || box.x + w > region.right)) continue
      if (box.y < top || box.y + h > bottom) continue
      if (taken.some((t) => hit(t, box))) continue
      taken.push(box)
      out.push({ ...box, angle, state: rest[n++] })
    }
  }
  return { logs: out, overflow: rest.length - n }
}

export function placeLogs(
  lit: number,
  half: number,
  ghost: number,
  region?: LogRegion
): PlacedLog[] {
  return placeLogsWithOverflow(lit, half, ghost, region).logs
}

export interface FireSiteProps {
  lit: number
  half: number
  ghost: number
  /** Where arc logs may stand (scene edges, ground band, hero box), relative to the pit centre. */
  bounds?: LogRegion
  /** The flame (the page passes the StreakEmblem through the facade); shown when a log is lit. */
  children?: React.ReactNode
}

/** The pit with its logs and flame; the box is 0 x 0 at the pit centre so the parent positions it. */
export function FireSite({ lit, half, ghost, bounds, children }: FireSiteProps): React.JSX.Element {
  const { logs, overflow } = placeLogsWithOverflow(lit, half, ghost, bounds)
  return (
    <span className="pq-fire-site" data-testid="camp-fire-site">
      {logs.map((l, i) => {
        const grid = l.state === 'half' ? halfGrid(l.angle) : logGrid(l.angle, l.state === 'lit')
        return (
          <span
            key={i}
            data-testid="camp-log"
            data-state={l.state}
            className="pq-log"
            style={{ left: art(l.x), top: art(l.y), width: art(l.w), height: art(l.h) }}
          >
            <PixelSprite grid={grid} style={{ width: art(l.w), height: art(l.h) }} />
          </span>
        )
      })}
      {overflow > 0 ? (
        <span className="pq-fire-more" data-testid="camp-log-more">
          +{overflow}
        </span>
      ) : null}
      {children ? <span className="pq-fire-flame">{children}</span> : null}
    </span>
  )
}

export const LOG_SIZE = { w: LOG_W, h: LOG_H }
