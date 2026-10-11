import { afterEach, describe, expect, it, vi } from 'vitest'
import { FALLBACK_ART_PX, measureArtPx } from './artPx'

describe('measureArtPx', () => {
  afterEach(() => vi.restoreAllMocks())

  it('falls back to 2 when nothing is laid out (jsdom)', () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    expect(measureArtPx(host)).toBe(FALLBACK_ART_PX)
    expect(host.childElementCount).toBe(0)
  })

  it('reads the probe box width and removes the probe', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 4
    } as DOMRect)
    const host = document.createElement('div')
    document.body.appendChild(host)
    expect(measureArtPx(host)).toBe(4)
    expect(host.childElementCount).toBe(0)
  })
})
