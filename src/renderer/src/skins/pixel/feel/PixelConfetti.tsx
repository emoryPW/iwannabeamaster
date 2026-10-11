// PixelConfetti (scr/celebrations 6): the Confetti data contract in whole art pixels.
// 1 or 2 art px squares, no rotation, no alpha, 15 frames per second from one rAF loop that
// skips frames, stops when the last particle dies or the page is hidden. Only fillRect.
import { useEffect, useRef, type ReactElement } from 'react'
import { createRng } from '@renderer/feel/rng'
import { useReducedMotion } from '@renderer/feel/useReducedMotion'
import type { ConfettiProps } from '@renderer/feel/Confetti'
import { SPRITE_PALETTE } from '../../_kit/palette'

export const FPS = 15
export const FRAME_MS = 1000 / FPS
export const MAX_PIXEL_PARTICLES = 120
const LIFE_FRAMES = 22 // 1.5 s at 15 fps

const DEFAULT_COLORS = [
  SPRITE_PALETTE.Y,
  SPRITE_PALETTE.C,
  SPRITE_PALETTE.L,
  SPRITE_PALETTE.W,
  SPRITE_PALETTE.O
]

export interface PixelParticle {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  size: 1 | 2
  color: string
}

export interface Draw {
  clearRect(x: number, y: number, w: number, h: number): void
  fillRect(x: number, y: number, w: number, h: number): void
  fillStyle: string | CanvasGradient | CanvasPattern
}

/** Emit `count` particles (at most 120) from the bottom centre, deterministic per seed. */
export function emitPixels(
  count: number,
  seed: number,
  width: number,
  height: number,
  colors: readonly string[]
): PixelParticle[] {
  const rng = createRng(seed)
  const n = Math.max(0, Math.min(MAX_PIXEL_PARTICLES, Math.floor(count)))
  const palette = colors.length > 0 ? colors : DEFAULT_COLORS
  const out: PixelParticle[] = []
  for (let i = 0; i < n; i++) {
    out.push({
      x: Math.floor(width / 2),
      y: height - 1,
      vx: Math.floor(rng() * 7) - 3,
      vy: -(2 + Math.floor(rng() * 4)),
      age: 0,
      size: rng() < 0.5 ? 1 : 2,
      color: palette[Math.floor(rng() * palette.length)]
    })
  }
  return out
}

/** Advance one frame in whole art px: gravity of 1 every 4 frames; returns the survivors. */
export function stepPixels(ps: PixelParticle[], height: number): PixelParticle[] {
  const live: PixelParticle[] = []
  for (const p of ps) {
    p.age += 1
    p.x += p.vx
    p.y += p.vy
    if (p.age % 4 === 0) p.vy += 1
    if (p.age < LIFE_FRAMES && p.y < height) live.push(p)
  }
  return live
}

/** One clear, then one fillRect per live particle. */
export function drawPixels(g: Draw, ps: readonly PixelParticle[], width: number, height: number) {
  g.clearRect(0, 0, width, height)
  for (const p of ps) {
    g.fillStyle = p.color
    g.fillRect(p.x, p.y, p.size, p.size)
  }
}

export function PixelConfetti({
  count = 90,
  seed = 1,
  width = 210,
  height = 100,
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
    let ps = emitPixels(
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
    }
    const tick = (now: number): void => {
      if (stopped) return
      if (document.hidden) {
        g.clearRect(0, 0, width, height)
        stop()
        return
      }
      if (last === null || now - last >= FRAME_MS - 1) {
        last = now
        drawPixels(g, ps, width, height)
        ps = stepPixels(ps, height)
        if (ps.length === 0) {
          g.clearRect(0, 0, width, height)
          stop()
          return
        }
      }
      raf = requestAnimationFrame(tick)
    }
    const onVisibility = (): void => {
      if (document.hidden) {
        g.clearRect(0, 0, width, height)
        stop()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    raf = requestAnimationFrame(tick)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [reduced, count, seed, width, height, burst, colorKey])
  if (reduced) return null
  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      aria-hidden="true"
      data-testid="confetti"
      style={{
        width: `calc(${width} * var(--px))`,
        height: `calc(${height} * var(--px))`,
        imageRendering: 'pixelated'
      }}
    />
  )
}
