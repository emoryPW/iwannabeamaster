// The void behind the stage (scr/shell 1.3, wide windows): a seeded star field drawn once on a
// canvas and redrawn after a 200 ms resize debounce. Decorative: aria-hidden, no pointer events.
import { useEffect, useRef } from 'react'
import { hash32, rng } from '../../../visuals/svg'

export const STAR_SEED = 'pixel-quest-stars'
export const STAR_COUNT = 120
const DEBOUNCE_MS = 200

/** Star positions for a field of `cols` x `rows` art px: a fixed 120. */
export function starField(
  cols: number,
  rows: number,
  seed = STAR_SEED
): { x: number; y: number; tone: 0 | 1 | 2 }[] {
  const next = rng(hash32(seed))
  const count = STAR_COUNT
  const out: { x: number; y: number; tone: 0 | 1 | 2 }[] = []
  for (let i = 0; i < count; i++) {
    const x = Math.floor(next() * cols)
    const y = Math.floor(next() * rows)
    const r = next()
    out.push({ x, y, tone: r < 0.12 ? 2 : r < 0.5 ? 1 : 0 })
  }
  return out
}

function paint(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const root = document.documentElement
  const probe = document.createElement('div')
  probe.style.cssText =
    'position:fixed;visibility:hidden;pointer-events:none;width:var(--px,2px);height:0'
  root.appendChild(probe)
  const artPx = probe.getBoundingClientRect().width || 2
  probe.remove()
  const cols = Math.max(1, Math.ceil(root.clientWidth / artPx))
  const rows = Math.max(1, Math.ceil(root.clientHeight / artPx))
  canvas.width = cols
  canvas.height = rows
  canvas.style.width = `${String(cols * artPx)}px`
  canvas.style.height = `${String(rows * artPx)}px`
  const css = getComputedStyle(canvas)
  const tones = [
    css.getPropertyValue('--pq-slate').trim(),
    css.getPropertyValue('--pq-silver').trim(),
    css.getPropertyValue('--pq-white').trim()
  ]
  for (const s of starField(cols, rows)) {
    ctx.fillStyle = tones[s.tone]
    ctx.fillRect(s.x, s.y, 1, 1)
  }
}

export function StarBackdrop(): React.JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    paint(canvas)
    let timer: ReturnType<typeof setTimeout> | undefined
    const onResize = (): void => {
      clearTimeout(timer)
      timer = setTimeout(() => paint(canvas), DEBOUNCE_MS)
    }
    window.addEventListener('resize', onResize)
    const mo = new MutationObserver(onResize)
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-tier', 'data-grain']
    })
    return () => {
      mo.disconnect()
      clearTimeout(timer)
      window.removeEventListener('resize', onResize)
    }
  }, [])
  return <canvas ref={ref} className="pq-stars" data-testid="pq-stars" aria-hidden="true" />
}
