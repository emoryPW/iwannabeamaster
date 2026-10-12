// Danqing confetti: gilt petals and ribbon flecks (飘带) drifting down from the top, on one canvas.
// Finite (every piece dies after about 4 s, then the loop stops), seeded, capped at 90 pieces,
// stopped and cleared when the window is hidden. Reduce Motion draws nothing at all (no canvas).
import { useEffect, useRef, type ReactElement } from 'react'
import { createRng } from '@renderer/feel/rng'
import { useReducedMotion } from '@renderer/feel/useReducedMotion'
import type { ConfettiProps } from '@renderer/feel/Confetti'

export const MAX_PIECES = 90
const LIFE = 4.2 // seconds
const RIBBONS = ['#c2412d', '#d9b45a', '#3e9c7a', '#f6e3a0']
const DEFAULT_COLORS = ['#d9b45a', '#f6e3a0', '#d9b45a', '#c2412d', '#eae2cf']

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
  ribbon: boolean
  color: string
}

/** The pieces for one burst: every third is a ribbon fleck, the rest are petals in the given colours. */
export function emit(
  count: number,
  seed: number,
  width: number,
  colors: readonly string[]
): Piece[] {
  const rng = createRng(seed)
  const n = Math.max(0, Math.min(MAX_PIECES, Math.floor(count)))
  const palette = colors.length > 0 ? colors : DEFAULT_COLORS
  const out: Piece[] = []
  for (let i = 0; i < n; i++) {
    const ribbon = i % 3 === 2
    out.push({
      x: rng() * width,
      y: -10,
      vx: (rng() - 0.35) * 24,
      vy: 70 + rng() * 70,
      swayAmp: 10 + rng() * 22,
      swayRate: 1.2 + rng() * 1.6,
      phase: rng() * Math.PI * 2,
      rot: rng() * Math.PI * 2,
      spin: (rng() - 0.5) * 6,
      size: ribbon ? 8 + rng() * 6 : 6 + rng() * 5,
      delay: rng() * 0.9,
      age: 0,
      ribbon,
      color: ribbon ? RIBBONS[i % RIBBONS.length] : palette[Math.floor(rng() * palette.length)]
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
  fillRect(x: number, y: number, w: number, h: number): void
  beginPath(): void
  moveTo(x: number, y: number): void
  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void
  closePath(): void
  fill(): void
  globalAlpha: number
  fillStyle: string | CanvasGradient | CanvasPattern
}

/** One clear, then one petal (two curves) or one ribbon fleck (a thin rectangle) per live piece. */
export function draw(g: Draw, ps: readonly Piece[], width: number, height: number): void {
  g.clearRect(0, 0, width, height)
  for (const p of ps) {
    if (p.age < p.delay) continue
    const sway = Math.sin(p.age * p.swayRate + p.phase) * p.swayAmp
    g.save()
    g.translate(p.x + sway, p.y)
    g.rotate(p.rot)
    g.globalAlpha = Math.max(0, Math.min(1, (LIFE - p.age) / 0.8))
    g.fillStyle = p.color
    if (p.ribbon) {
      g.fillRect(-p.size * 0.14, -p.size, p.size * 0.28, p.size * 2)
    } else {
      const s = p.size
      g.beginPath()
      g.moveTo(0, -s)
      g.quadraticCurveTo(s * 0.9, -s * 0.3, 0, s * 0.8)
      g.quadraticCurveTo(-s * 0.9, -s * 0.3, 0, -s)
      g.closePath()
      g.fill()
    }
    g.restore()
  }
  g.globalAlpha = 1
}

export function DanqingConfetti({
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
