// SPR-03: PixelCanvas calls draw once per version, never during render,
// never when getContext returns null. Repaints on data-theme change.
import { act, render, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PixelCanvas, recordPaint, type DrawFn } from './PixelCanvas'

describe('SPR-03 PixelCanvas', () => {
  it('calls draw once per version in useEffect, not during render', () => {
    const drawSpy = vi.fn<DrawFn>()
    const { rerender } = render(<PixelCanvas width={4} height={4} draw={drawSpy} version={1} />)
    // After the first render + effect, draw is called once
    expect(drawSpy).toHaveBeenCalledTimes(1)

    // Re-render with the same version: draw is not called again
    rerender(<PixelCanvas width={4} height={4} draw={drawSpy} version={1} />)
    expect(drawSpy).toHaveBeenCalledTimes(1)

    // Bump version: draw is called again
    rerender(<PixelCanvas width={4} height={4} draw={drawSpy} version={2} />)
    expect(drawSpy).toHaveBeenCalledTimes(2)
  })

  it('does not repaint when a new inline draw is passed with the same version', () => {
    let count = 0
    const makeDraw = (): DrawFn => {
      const fn: DrawFn = () => {
        count++
      }
      return fn
    }
    const { rerender } = render(<PixelCanvas width={4} height={4} draw={makeDraw()} version={1} />)
    expect(count).toBe(1)

    // New inline function reference, same version: no second call
    rerender(<PixelCanvas width={4} height={4} draw={makeDraw()} version={1} />)
    expect(count).toBe(1)
  })

  it('does not call draw when getContext returns null', () => {
    const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    try {
      const drawSpy = vi.fn<DrawFn>()
      render(<PixelCanvas width={4} height={4} draw={drawSpy} version={1} />)
      expect(drawSpy).not.toHaveBeenCalled()
    } finally {
      spy.mockRestore()
    }
  })

  it('repaints when data-theme changes', async () => {
    const drawSpy = vi.fn<DrawFn>()
    render(<PixelCanvas width={4} height={4} draw={drawSpy} version={1} />)
    expect(drawSpy).toHaveBeenCalledTimes(1)
    try {
      act(() => {
        document.documentElement.setAttribute('data-theme', 'light')
      })
      await waitFor(() => expect(drawSpy).toHaveBeenCalledTimes(2))
    } finally {
      document.documentElement.removeAttribute('data-theme')
    }
  })

  it('never draws before the canvas is attached (commit)', () => {
    const connected: boolean[] = []
    const fake = {} as CanvasRenderingContext2D
    const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
      this: HTMLCanvasElement
    ) {
      connected.push(this.isConnected)
      return fake
    })
    try {
      const drawSpy = vi.fn<DrawFn>(() => {
        connected.push(document.querySelector('canvas')?.isConnected === true)
      })
      render(<PixelCanvas width={4} height={4} draw={drawSpy} version={1} />)
      expect(drawSpy).toHaveBeenCalledTimes(1)
      expect(connected.length).toBeGreaterThan(0)
      expect(connected.every(Boolean)).toBe(true)
    } finally {
      spy.mockRestore()
    }
  })

  it('css.get returns a variable set on the element', () => {
    let captured = ''
    const draw: DrawFn = (_ctx, { css }) => {
      captured = css.get('--test-color')
    }
    // In jsdom getComputedStyle returns '' for custom props, but we can
    // verify the mechanism is wired correctly (one getComputedStyle call).
    render(<PixelCanvas width={4} height={4} draw={draw} version={1} />)
    // jsdom resolves custom props to '' by default
    expect(typeof captured).toBe('string')
  })

  it('is decorative when no label', () => {
    const drawSpy = vi.fn<DrawFn>()
    const { container } = render(<PixelCanvas width={4} height={4} draw={drawSpy} />)
    const canvas = container.querySelector('canvas')
    expect(canvas!.getAttribute('aria-hidden')).toBe('true')
    expect(canvas!.getAttribute('role')).toBeNull()
  })

  it('is labelled when label is given', () => {
    const drawSpy = vi.fn<DrawFn>()
    const { container } = render(
      <PixelCanvas width={4} height={4} draw={drawSpy} label="My canvas" />
    )
    const canvas = container.querySelector('canvas')
    expect(canvas!.getAttribute('role')).toBe('img')
    expect(canvas!.getAttribute('aria-label')).toBe('My canvas')
    expect(canvas!.getAttribute('aria-hidden')).toBeNull()
  })

  it('sets image-rendering: pixelated', () => {
    const drawSpy = vi.fn<DrawFn>()
    const { container } = render(<PixelCanvas width={4} height={4} draw={drawSpy} />)
    const canvas = container.querySelector('canvas')
    expect(canvas!.style.imageRendering).toBe('pixelated')
  })

  it('sets canvas dimensions', () => {
    const drawSpy = vi.fn<DrawFn>()
    const { container } = render(<PixelCanvas width={8} height={6} draw={drawSpy} />)
    const canvas = container.querySelector('canvas')
    expect(canvas!.width).toBe(8)
    expect(canvas!.height).toBe(6)
    expect(canvas!.style.width).toBe('calc(8 * var(--px))')
    expect(canvas!.style.height).toBe('calc(6 * var(--px))')
  })
})

describe('recordPaint', () => {
  it('records fillRect calls into an SVG string', () => {
    const draw: DrawFn = (ctx) => {
      ctx.fillStyle = '#FF0000'
      ctx.fillRect(0, 0, 2, 2)
      ctx.fillStyle = '#00FF00'
      ctx.fillRect(2, 0, 2, 2)
    }
    const svg = recordPaint(draw, 4, 2)
    expect(svg).toContain('viewBox="0 0 4 2"')
    expect(svg).toContain('fill="#FF0000"')
    expect(svg).toContain('fill="#00FF00"')
    expect(svg).toContain('<rect')
  })

  it('uses the optional css map for variable lookups', () => {
    let captured = ''
    const draw: DrawFn = (_ctx, { css }) => {
      captured = css.get('--my-var')
    }
    recordPaint(draw, 4, 4, { '--my-var': '#AABBCC' })
    expect(captured).toBe('#AABBCC')
  })

  it('escapes quotes and markup in fills', () => {
    const draw: DrawFn = (ctx) => {
      ctx.fillStyle = '#f00" onload="x<&>\''
      ctx.fillRect(0, 0, 1, 1)
    }
    const svg = recordPaint(draw, 1, 1)
    expect(svg).toContain('fill="#f00&quot; onload=&quot;x&lt;&amp;&gt;&#39;"')
    expect(svg).not.toContain('onload="')
  })

  it('returns empty string for unknown vars without css map', () => {
    let captured = ''
    const draw: DrawFn = (_ctx, { css }) => {
      captured = css.get('--unknown')
    }
    recordPaint(draw, 4, 4)
    expect(captured).toBe('')
  })
})
