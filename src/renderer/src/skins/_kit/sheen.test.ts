// SKN-FLASHY: the sheen scheduler marks one visible window at a time, rotates, and stops cleanly.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SHEEN_EVERY_MS, SHEEN_MS, startSheen } from './sheen'

let ioCallback: IntersectionObserverCallback
const observed = new Set<Element>()
let disconnects = 0

class FakeIO {
  constructor(cb: IntersectionObserverCallback) {
    ioCallback = cb
  }
  observe(e: Element): void {
    observed.add(e)
  }
  disconnect(): void {
    disconnects++
    observed.clear()
  }
  unobserve(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return []
  }
}

const root = document.documentElement
const panels = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>("[data-ui='panel']")]
const show = (els: Element[], on = true): void =>
  ioCallback(
    els.map((target) => ({ target, isIntersecting: on }) as unknown as IntersectionObserverEntry),
    {} as IntersectionObserver
  )
const marked = (): number => document.querySelectorAll('[data-sheen]').length
const tick = async (ms: number): Promise<void> => {
  await vi.advanceTimersByTimeAsync(ms)
}
// let MutationObserver callbacks run (they are microtasks, not timers)
const flush = async (): Promise<void> => {
  await tick(0)
}

let stop: () => void
let raf: { mock: { calls: unknown[] } }

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('IntersectionObserver', FakeIO)
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {}
  }))
  raf = vi.spyOn(window, 'requestAnimationFrame')
  observed.clear()
  disconnects = 0
  document.body.innerHTML =
    '<div data-ui="panel" id="a"></div><div data-ui="panel" id="b"></div><div data-ui="panel" id="c"></div>'
  root.setAttribute('data-flashy', '')
})

afterEach(() => {
  stop?.()
  root.removeAttribute('data-flashy')
  root.removeAttribute('data-hidden')
  root.removeAttribute('data-reduce-motion')
  root.removeAttribute('data-skin')
  vi.unstubAllGlobals()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('sheen scheduler', () => {
  it('marks one window for 1 s every 10 s and rotates through the visible ones', async () => {
    stop = startSheen()
    show(panels().slice(0, 2)) // c is out of view
    expect(marked()).toBe(0)
    await tick(SHEEN_EVERY_MS)
    expect(panels().map((p) => p.hasAttribute('data-sheen'))).toEqual([true, false, false])
    await tick(SHEEN_MS)
    expect(marked()).toBe(0)
    await tick(SHEEN_EVERY_MS - SHEEN_MS)
    expect(panels().map((p) => p.hasAttribute('data-sheen'))).toEqual([false, true, false])
    await tick(SHEEN_EVERY_MS)
    expect(panels().map((p) => p.hasAttribute('data-sheen'))).toEqual([true, false, false])
  })

  it('skips a round when no window is visible', async () => {
    stop = startSheen()
    await tick(SHEEN_EVERY_MS)
    expect(marked()).toBe(0)
    show(panels())
    await tick(SHEEN_EVERY_MS)
    expect(marked()).toBe(1)
  })

  it('pauses while hidden (data-hidden and document.hidden) and resumes after', async () => {
    stop = startSheen()
    show(panels())
    await tick(SHEEN_EVERY_MS)
    expect(marked()).toBe(1)
    root.setAttribute('data-hidden', '')
    await flush()
    expect(marked()).toBe(0)
    await tick(SHEEN_EVERY_MS * 3)
    expect(marked()).toBe(0)
    root.removeAttribute('data-hidden')
    await flush()
    show(panels())
    await tick(SHEEN_EVERY_MS)
    expect(marked()).toBe(1)

    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(marked()).toBe(0)
    await tick(SHEEN_EVERY_MS * 2)
    expect(marked()).toBe(0)
  })

  it('stays off under Reduce Motion (setting and OS) and stops when it turns on', async () => {
    root.setAttribute('data-reduce-motion', 'on')
    stop = startSheen()
    show(panels())
    await tick(SHEEN_EVERY_MS * 2)
    expect(marked()).toBe(0)
    expect(observed.size).toBe(0)
    root.setAttribute('data-reduce-motion', 'off')
    await flush()
    show(panels())
    await tick(SHEEN_EVERY_MS)
    expect(marked()).toBe(1)
    root.setAttribute('data-reduce-motion', 'on')
    await flush()
    expect(marked()).toBe(0)
  })

  it('honours the OS reduced-motion query when the setting is system', async () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {}
    }))
    stop = startSheen()
    show(panels())
    await tick(SHEEN_EVERY_MS * 2)
    expect(marked()).toBe(0)
  })

  it('stops and cleans up when flashy is removed, and starts when it is added', async () => {
    root.removeAttribute('data-flashy')
    stop = startSheen()
    await tick(SHEEN_EVERY_MS * 2)
    expect(observed.size).toBe(0)
    root.setAttribute('data-flashy', '')
    await flush()
    expect(observed.size).toBe(3)
    show(panels())
    await tick(SHEEN_EVERY_MS)
    expect(marked()).toBe(1)
    root.removeAttribute('data-flashy')
    await flush()
    expect(marked()).toBe(0)
    expect(disconnects).toBe(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('the returned stop function leaves no timer, observer or mark behind', async () => {
    stop = startSheen()
    show(panels())
    await tick(SHEEN_EVERY_MS)
    stop()
    expect(marked()).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
    expect(disconnects).toBe(1)
  })

  it('never uses requestAnimationFrame and keeps a single timer', async () => {
    stop = startSheen()
    show(panels())
    for (let i = 0; i < 4; i++) {
      await tick(SHEEN_EVERY_MS)
      expect(vi.getTimerCount()).toBe(1)
    }
    expect(raf.mock.calls).toHaveLength(0)
  })

  it('has no idle sheen on the four non-Pixel skins, and keeps the schedule for Pixel', async () => {
    for (const skin of ['ukiyoe', 'danqing', 'tabletop', 'card-album']) {
      root.setAttribute('data-skin', skin)
      stop = startSheen()
      show(panels())
      await tick(SHEEN_EVERY_MS * 2)
      expect(marked(), skin).toBe(0)
      expect(vi.getTimerCount(), skin).toBe(0)
      stop()
    }
    root.setAttribute('data-skin', 'pixel')
    stop = startSheen()
    show(panels())
    await tick(SHEEN_EVERY_MS)
    expect(marked()).toBe(1)
    // switching to a non-Pixel skin stops it, switching back resumes
    root.setAttribute('data-skin', 'danqing')
    await flush()
    expect(marked()).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
    root.setAttribute('data-skin', 'pixel')
    await flush()
    show(panels())
    await tick(SHEEN_EVERY_MS)
    expect(marked()).toBe(1)
  })
})
