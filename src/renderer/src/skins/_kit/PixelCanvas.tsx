// PixelCanvas: renders pixel art on a <canvas> with image-rendering: pixelated.
// The draw function runs in useEffect only (never during render), reads CSS
// variables once through getComputedStyle, and repaints when `version` changes
// or when data-skin / data-theme changes on <html>.
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Ctx2D } from '../../visuals/mosaic'

export interface CssVars {
  /** Read a CSS custom property value from the canvas element. */
  get(name: string): string
}

export interface DrawArgs {
  w: number
  h: number
  css: CssVars
}

export type DrawFn = (ctx: Ctx2D, args: DrawArgs) => void

export interface PixelCanvasProps {
  /** Width in art pixels. */
  width: number
  /** Height in art pixels. */
  height: number
  /** The draw function; called once per version change, in useEffect only. */
  draw: DrawFn
  /**
   * Bump this to trigger a repaint. The draw function is called once per
   * distinct version value; changes to other props do not repaint.
   */
  version?: number
  /** Accessible label; when set the canvas has role="img", otherwise aria-hidden. */
  label?: string
  /** Extra CSS class. */
  className?: string
  /** Extra inline styles. */
  style?: React.CSSProperties
  /** Test id. */
  'data-testid'?: string
}

/**
 * A pixel-art canvas that draws at logical resolution and is scaled via CSS.
 *
 * Rules enforced by design:
 * - draw runs in useEffect only (react-hooks rule 7)
 * - getContext is guarded (jsdom returns null)
 * - only fillRect is used (the Ctx2D seam keeps working)
 * - image-rendering: pixelated
 * - CSS variables are read once per paint (one getComputedStyle call)
 * - repaints on data-skin / data-theme changes (DS 2.4)
 */
export const PixelCanvas = memo(function PixelCanvas(props: PixelCanvasProps) {
  const { width, height, draw, version = 0, label, className, style, 'data-testid': testId } = props
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawRef = useRef(draw)

  // Keep the latest draw in a ref (updated in a layout effect, before the paint effect).
  useLayoutEffect(() => {
    drawRef.current = draw
  })

  // Track skin/theme changes via MutationObserver.
  const [themeVersion, setThemeVersion] = useState(0)

  useEffect(() => {
    const root = document.documentElement
    const observer = new MutationObserver(() => {
      setThemeVersion((v) => v + 1)
    })
    observer.observe(root, {
      attributes: true,
      attributeFilter: ['data-skin', 'data-theme']
    })
    return () => observer.disconnect()
  }, [])

  // Paint effect: depends on version, dimensions and themeVersion only.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Read getComputedStyle once per paint; cache values in a map.
    const computed = getComputedStyle(canvas)
    const cache = new Map<string, string>()
    const css: CssVars = {
      get(name: string): string {
        let v = cache.get(name)
        if (v === undefined) {
          v = computed.getPropertyValue(name).trim()
          cache.set(name, v)
        }
        return v
      }
    }
    drawRef.current(ctx, { w: width, h: height, css })
  }, [width, height, version, themeVersion])

  const isLabelled = label != null && label.length > 0
  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{
        width: `calc(${width} * var(--px))`,
        height: `calc(${height} * var(--px))`,
        imageRendering: 'pixelated',
        ...style
      }}
      className={className}
      role={isLabelled ? 'img' : undefined}
      aria-label={isLabelled ? label : undefined}
      aria-hidden={isLabelled ? undefined : true}
      data-testid={testId}
    />
  )
})

/**
 * Run a draw function against a recording Ctx2D and return an SVG string
 * of the recorded fillRect calls. Useful for showing canvas art in galleries
 * where jsdom and renderToStaticMarkup never run effects.
 *
 * The optional `cssMap` provides values for css.get(); without it every
 * variable resolves to ''.
 */
function escapeAttr(v: string): string {
  return v
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export function recordPaint(
  draw: DrawFn,
  w: number,
  h: number,
  cssMap?: Readonly<Record<string, string>>
): string {
  const rects: Array<{
    x: number
    y: number
    w: number
    h: number
    fill: string
  }> = []
  let currentFill = '#000000'
  const ctx: Ctx2D = {
    get fillStyle() {
      return currentFill
    },
    set fillStyle(v: string | CanvasGradient | CanvasPattern) {
      if (typeof v === 'string') currentFill = v
    },
    fillRect(x: number, y: number, rw: number, rh: number) {
      rects.push({ x, y, w: rw, h: rh, fill: currentFill })
    }
  }

  const css: CssVars = {
    get(name: string): string {
      return cssMap?.[name] ?? ''
    }
  }
  draw(ctx, { w, h, css })

  const svgRects = rects
    .map(
      (r) =>
        `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${escapeAttr(r.fill)}"/>`
    )
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${svgRects}</svg>`
}
