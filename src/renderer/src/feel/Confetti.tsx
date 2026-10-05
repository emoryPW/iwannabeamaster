import { useEffect, useRef, type ReactElement } from 'react'
import { ParticleSystem, type Draw2D } from './particles'
import { useReducedMotion } from './useReducedMotion'

export interface ConfettiProps {
  /** Number of pieces (capped at 400 by the system). */
  count?: number
  seed?: number
  width?: number
  height?: number
  /** Increment to fire another burst. */
  burst?: number
  colors?: readonly string[]
  /** The player's Reduce Motion setting; the OS setting also applies. */
  reduceMotion?: boolean
}

/** A canvas burst from the bottom centre. Draws nothing under Reduce Motion. */
export function Confetti({
  count = 120,
  seed = 1,
  width = 640,
  height = 360,
  burst = 0,
  colors,
  reduceMotion = false
}: ConfettiProps): ReactElement | null {
  const reduced = useReducedMotion(reduceMotion)
  const ref = useRef<HTMLCanvasElement>(null)
  const colorKey = colors ? JSON.stringify(colors) : undefined
  useEffect(() => {
    const canvas = ref.current
    const g = canvas?.getContext('2d') as Draw2D | null | undefined
    if (reduced || !canvas || !g) return undefined
    const system = new ParticleSystem({ seed })
    system.emit(count, {
      x: width / 2,
      y: height,
      speed: 520,
      spread: Math.PI / 3,
      colors: colorKey ? (JSON.parse(colorKey) as string[]) : undefined
    })
    let last: number | null = null
    let raf = 0
    const tick = (now: number): void => {
      system.step(last === null ? 0 : (now - last) / 1000)
      last = now
      system.draw(g, width, height)
      if (system.count > 0) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [reduced, count, seed, width, height, burst, colorKey])
  if (reduced) return null
  return (
    <canvas ref={ref} width={width} height={height} aria-hidden="true" data-testid="confetti" />
  )
}
