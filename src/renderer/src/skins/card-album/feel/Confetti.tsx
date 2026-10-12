// Card Album confetti: candy sparks and candy strips thrown up from the foot of the card, and cream card scraps
// drifting down, on one canvas. Finite (every piece dies after about 4 s, then the loop stops), seeded, capped at 90 pieces,
// stopped and cleared when the window is hidden. Reduce Motion draws nothing at all (no canvas).
import { useEffect, useRef, type ReactElement } from 'react'
import { createRng } from '@renderer/feel/rng'
import { useReducedMotion } from '@renderer/feel/useReducedMotion'
import type { ConfettiProps } from '@renderer/feel/Confetti'

export const MAX_PIECES = 90
const LIFE = 4.2 // seconds
const GRAVITY = 240 // px/s^2, sparks only
const SCRAPS = ['#f4ecda', '#e4d9bc', '#fbf6e9']
const DEFAULT_COLORS = ['#f06a5a', '#f3c53a', '#46b890', '#b09dee', '#f08a2c']

export interface Piece {
  x: number
  y: number
  vx: number
  vy: number
  swayAmp: number
  swayRate: number
  phase: number
  rot: number
  spin: number
  size: number
  delay: number
  age: number
  scrap: boolean
  strip: boolean
  color: string
}

/** The pieces for one burst: every third is a cream scrap, the rest are sparks in the given colours. */
export function emit(
  count: number,
  seed: number,
  width: number,
  height: number,
  colors: readonly string[]
): Piece[] {
  const rng = createRng(seed)
  const n = Math.max(0, Math.min(MAX_PIECES, Math.floor(count)))
  const palette = colors.length > 0 ? colors : DEFAULT_COLORS
  const out: Piece[] = []
  for (let i = 0; i < n; i++) {
    const scrap = i % 3 === 2
    const strip = !scrap && i % 2 === 1
    out.push({
      x: rng() * width,
      y: scrap ? -10 : height - 6,
      vx: scrap ? (rng() - 0.35) * 24 : (rng() - 0.5) * 120,
      vy: scrap ? 60 + rng() * 60 : -(190 + rng() * 150),
      swayAmp: scrap ? 10 + rng() * 22 : 0,
      swayRate: 1.2 + rng() * 1.6,
      phase: rng() * Math.PI * 2,
      rot: rng() * Math.PI * 2,
      spin: (rng() - 0.5) * (scrap ? 6 : 3),
      size: scrap ? 6 + rng() * 5 : 3 + rng() * 3,
      delay: rng() * 0.9,
      age: 0,
      scrap,
      strip,
      color: scrap ? SCRAPS[i % SCRAPS.length] : palette[Math.floor(rng() * palette.length)]
    })
  }
  return out
}

/** Advance by `dt` seconds; returns the survivors (alive while younger than LIFE and above the floor). */
export function step(ps: Piece[], dt: number, height: number): Piece[] {
  const live: Piece[] = []
  for (const p of ps) {
    p.age += dt
    if (p.age >= p.delay) {
      if (!p.scrap) p.vy += GRAVITY * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.rot += p.spin * dt
    }
    if (p.age < LIFE && p.y < height + 12) live.push(p)
  }
  return live
}

export interface Draw {
  clearRect(x: number, y: number, w: number, h: number): void
  save(): void
  restore(): void
  translate(x: number, y: number): void
  rotate(a: number): void
  beginPath(): void
  moveTo(x: number, y: number): void
  lineTo(x: number, y: number): void
  closePath(): void
  fill(): void
  globalAlpha: number
  fillStyle: string | CanvasGradient | CanvasPattern
}

/** One clear, then one path per live piece: a four-point spark or a torn five-sided scrap. */
export function draw(g: Draw, ps: readonly Piece[], width: number, height: number): void {
  g.clearRect(0, 0, width, height)
  for (const p of ps) {
    if (p.age < p.delay) continue
    const sway = p.scrap ? Math.sin(p.age * p.swayRate + p.phase) * p.swayAmp : 0
    g.save()
    g.translate(p.x + sway, p.y)
    g.rotate(p.rot)
    g.globalAlpha = Math.max(0, Math.min(1, (LIFE - p.age) / 0.8))
    g.fillStyle = p.color
    const s = p.size
    g.beginPath()
    if (p.scrap) {
      g.moveTo(-s, -s * 0.7)
      g.lineTo(s * 0.9, -s * 0.5)
      g.lineTo(s, s * 0.6)
      g.lineTo(-s * 0.2, s * 0.8)
      g.lineTo(-s * 0.9, s * 0.2)
    } else if (p.strip) {
      g.moveTo(-s * 0.45, -s * 1.5)
      g.lineTo(s * 0.45, -s * 1.5)
      g.lineTo(s * 0.45, s * 1.5)
      g.lineTo(-s * 0.45, s * 1.5)
    } else {
      g.moveTo(0, -s * 1.6)
      g.lineTo(s * 0.4, -s * 0.4)
      g.lineTo(s * 1.6, 0)
      g.lineTo(s * 0.4, s * 0.4)
      g.lineTo(0, s * 1.6)
      g.lineTo(-s * 0.4, s * 0.4)
      g.lineTo(-s * 1.6, 0)
      g.lineTo(-s * 0.4, -s * 0.4)
    }
    g.closePath()
    g.fill()
    g.restore()
  }
  g.globalAlpha = 1
}

export function CardAlbumConfetti({
  count = 60,
  seed = 1,
  width = 360,
  height = 240,
  burst = 0,
  colors,
  reduceMotion = false
}: ConfettiProps): ReactElement | null {
  const reduced = useReducedMotion(reduceMotion)
  const ref = useRef<HTMLCanvasElement>(null)
  const colorKey = colors ? JSON.stringify(colors) : undefined
  useEffect(() => {
    const canvas = ref.current
    const g = (canvas?.getContext ? canvas.getContext('2d') : null) as Draw | null
    if (reduced || !canvas || !g) return undefined
    let ps = emit(
      count,
      seed + burst * 7919,
      width,
      height,
      colorKey ? (JSON.parse(colorKey) as string[]) : DEFAULT_COLORS
    )
    let last: number | null = null
    let raf = 0
    let stopped = false
    const stop = (): void => {
      stopped = true
      cancelAnimationFrame(raf)
      g.clearRect(0, 0, width, height)
    }
    const tick = (now: number): void => {
      if (stopped) return
      if (document.hidden) {
        stop()
        return
      }
      const dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000)
      last = now
      ps = step(ps, dt, height)
      draw(g, ps, width, height)
      if (ps.length === 0) {
        stop()
        return
      }
      raf = requestAnimationFrame(tick)
    }
    const onVisibility = (): void => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', onVisibility)
    raf = requestAnimationFrame(tick)
    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [reduced, count, seed, width, height, burst, colorKey])
  if (reduced) return null
  return (
    <canvas ref={ref} width={width} height={height} aria-hidden="true" data-testid="confetti" />
  )
}
