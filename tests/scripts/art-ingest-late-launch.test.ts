// The decode deadline can fire while chromium.launch is still pending. The browser that launches afterwards must
// still be closed (no orphan process), and the caller gets the timeout error, not a leaked browser.
import { describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  launch: null as null | (() => Promise<unknown>)
}))
vi.mock('playwright', () => ({ chromium: { launch: () => state.launch!() } }))

import { decodeAndReencode } from '../../scripts/ingest-art.mjs'

describe('decodeAndReencode deadline during launch', () => {
  it('closes a browser that launches after the deadline and reports the timeout', async () => {
    let closed = 0
    let newContextCalls = 0
    const browser = {
      close: () => {
        closed++
        return Promise.resolve()
      },
      newContext: () => {
        newContextCalls++
        return Promise.reject(new Error('must not be used after the deadline'))
      }
    }
    state.launch = () => new Promise((res) => setTimeout(() => res(browser), 150))
    await expect(decodeAndReencode(Buffer.from('x'), 'png', 0.9, 40)).rejects.toThrow(
      /decode timed out after .* while starting the sandboxed Chromium/
    )
    expect(closed).toBe(0) // the deadline fired first: nothing to close yet
    await new Promise((r) => setTimeout(r, 300))
    expect(closed).toBe(1)
    expect(newContextCalls).toBe(0)
  })

  it('closes the browser once when the deadline fires during a later stage', async () => {
    let closed = 0
    const browser = {
      close: () => {
        closed++
        return Promise.resolve()
      },
      newContext: () => new Promise(() => {})
    }
    state.launch = () => Promise.resolve(browser)
    await expect(decodeAndReencode(Buffer.from('x'), 'png', 0.9, 40)).rejects.toThrow(
      /decode timed out/
    )
    expect(closed).toBe(1)
  })
})
