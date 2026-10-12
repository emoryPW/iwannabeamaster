// SKN-05: the palette re-reads on data-skin change.
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { usePalette } from './usePalette'
import { PAPER_PALETTE } from './palette'

describe('SKN-05 usePalette observes data-skin', () => {
  afterEach(() => {
    delete document.documentElement.dataset.skin
    delete document.documentElement.dataset.readable
    vi.restoreAllMocks()
  })

  it('returns a palette on initial render', () => {
    const { result } = renderHook(() => usePalette())
    // In jsdom without CSS variables the fallback is PAPER_PALETTE
    expect(result.current.paper).toBe(PAPER_PALETTE.paper)
  })

  it('re-reads when data-skin changes (verified by spy)', async () => {
    const spy = vi.spyOn(await import('./palette'), 'readPalette')
    renderHook(() => usePalette())
    const callsAfterMount = spy.mock.calls.length

    // Simulate a skin change by setting data-skin
    await act(async () => {
      document.documentElement.dataset.skin = 'pixel'
      // MutationObserver is async in jsdom; give it a tick
      await new Promise((r) => setTimeout(r, 0))
    })

    // readPalette was called again after the mutation
    expect(spy.mock.calls.length).toBeGreaterThan(callsAfterMount)

    // Clean up
    delete document.documentElement.dataset.skin
    spy.mockRestore()
  })

  it('re-reads when data-readable changes (verified by spy)', async () => {
    const spy = vi.spyOn(await import('./palette'), 'readPalette')

    renderHook(() => usePalette())
    const callsAfterMount = spy.mock.calls.length

    await act(async () => {
      document.documentElement.dataset.readable = ''
      await new Promise((r) => setTimeout(r, 0))
    })

    expect(spy.mock.calls.length).toBeGreaterThan(callsAfterMount)

    delete document.documentElement.dataset.readable
    spy.mockRestore()
  })
})
