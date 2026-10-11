// SKN-02b, SKN-03, APP-02, GRN-02, GRN-03: appearance with pixel skin plumbing.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { appearanceFromHash, applyAppearance, type Appearance } from './appearance'

/** Minimal pixel appearance for testing. */
function pixelAppearance(overrides: Partial<Appearance> = {}): Appearance {
  return {
    lang: 'en',
    theme: 'system',
    reduceMotion: 'system',
    uiScale: 1,
    skin: 'pixel',
    readableText: false,
    ...overrides
  }
}

describe('SKN-02b appearance: stored summit gives pixel', () => {
  it('a stored summit resolves to data-skin=pixel and pixel grain', () => {
    const root = document.createElement('html')
    const cleanup = applyAppearance(root, pixelAppearance({ skin: 'summit' }))
    // summit is not built, resolves to pixel
    expect(root.dataset.skin).toBe('pixel')
    // pixel grain: at dpr=1, uiScale=1, m=1, uiScaleCss=1
    expect(root.style.getPropertyValue('--ui-scale')).toBe('1')
    cleanup()
  })

  it('a stored pixel gives data-skin=pixel', () => {
    const root = document.createElement('html')
    const cleanup = applyAppearance(root, pixelAppearance({ skin: 'pixel' }))
    expect(root.dataset.skin).toBe('pixel')
    cleanup()
  })
})

describe('GRN-02 tier and short via applyAppearance', () => {
  it('writes data-tier based on viewport dimensions', () => {
    const root = document.createElement('html')
    // jsdom clientWidth/Height are 0, dpr=1, m=1 -> artW=0, artH=0 -> tight
    const cleanup = applyAppearance(root, pixelAppearance())
    expect(root.dataset.tier).toBe('tight')
    cleanup()
  })

  it('sets data-tier and data-short from stubbed dimensions', () => {
    const root = document.createElement('html')
    // 1280x800 at dpr=1, m=1 -> art 640x400 -> full, not short
    vi.spyOn(root, 'clientWidth', 'get').mockReturnValue(1280)
    vi.spyOn(root, 'clientHeight', 'get').mockReturnValue(800)
    const cleanup = applyAppearance(root, pixelAppearance())
    expect(root.dataset.tier).toBe('full')
    expect(root.dataset.short).toBeUndefined()
    cleanup()
  })

  it('sets data-short for short viewport (full width, short height)', () => {
    const root = document.createElement('html')
    // 1280x540 at dpr=1, m=1 -> art 640x270 -> full tier, short
    vi.spyOn(root, 'clientWidth', 'get').mockReturnValue(1280)
    vi.spyOn(root, 'clientHeight', 'get').mockReturnValue(540)
    const cleanup = applyAppearance(root, pixelAppearance())
    expect(root.dataset.tier).toBe('full')
    expect(root.dataset.short).toBe('')
    cleanup()
  })
})

describe('GRN-03 grain override via hash', () => {
  it('grain=2 in hash forces m=2 scale', () => {
    const a = appearanceFromHash('#/home?grain=2', 'en', { dev: true })
    expect(a.grainOverride).toBe(2)
    const root = document.createElement('html')
    const cleanup = applyAppearance(root, { ...pixelAppearance(), grainOverride: 2 })
    // dpr=1, forced m=2, uiScaleCss = 2/1 = 2
    expect(root.style.getPropertyValue('--ui-scale')).toBe('2')
    cleanup()
  })

  it('grain is ignored without dev mode', () => {
    const a = appearanceFromHash('#/home?grain=2', 'en')
    expect(a.grainOverride).toBeUndefined()
  })

  it('grain=4 is rejected (spec allows 1-3 only)', () => {
    const a = appearanceFromHash('#/home?grain=4', 'en', { dev: true })
    expect(a.grainOverride).toBeUndefined()
  })

  it('grain=5 is rejected (out of range)', () => {
    const a = appearanceFromHash('#/home?grain=5', 'en', { dev: true })
    expect(a.grainOverride).toBeUndefined()
  })

  it('grain=0 is rejected', () => {
    const a = appearanceFromHash('#/home?grain=0', 'en', { dev: true })
    expect(a.grainOverride).toBeUndefined()
  })
})

describe('SKN-03 applyAppearance sets and removes attributes', () => {
  it('sets data-skin, data-readable, data-hidden and removes them', () => {
    const root = document.createElement('html')
    const cleanup1 = applyAppearance(root, pixelAppearance({ readableText: true }))
    expect(root.dataset.skin).toBe('pixel')
    expect(root.dataset.readable).toBe('')
    cleanup1()

    // Without skin and readable
    const cleanup2 = applyAppearance(root, {
      lang: 'en',
      theme: 'system',
      reduceMotion: 'system',
      uiScale: 1
    })
    expect(root.dataset.skin).toBeUndefined()
    expect(root.dataset.readable).toBeUndefined()
    cleanup2()
  })

  it('cleanup removes visibilitychange listener', () => {
    const root = document.createElement('html')
    const removeVis = vi.spyOn(document, 'removeEventListener')
    const cleanup = applyAppearance(root, pixelAppearance())
    cleanup()
    expect(removeVis).toHaveBeenCalledWith('visibilitychange', expect.any(Function))
    removeVis.mockRestore()
  })

  it('cleanup disconnects ResizeObserver', () => {
    const disconnectSpy = vi.fn()
    const observeSpy = vi.fn()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = observeSpy
        unobserve = vi.fn()
        disconnect = disconnectSpy
      }
    )
    const root = document.createElement('html')
    const cleanup = applyAppearance(root, pixelAppearance())
    expect(observeSpy).toHaveBeenCalledWith(root)
    cleanup()
    expect(disconnectSpy).toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('cleanup removes matchMedia change listener', () => {
    const removeListenerSpy = vi.fn()
    const addListenerSpy = vi.fn()
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: false,
      media: q,
      addEventListener: addListenerSpy,
      removeEventListener: removeListenerSpy,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      onchange: null,
      dispatchEvent: vi.fn()
    }))
    const root = document.createElement('html')
    const cleanup = applyAppearance(root, pixelAppearance())
    expect(addListenerSpy).toHaveBeenCalledWith('change', expect.any(Function))
    cleanup()
    expect(removeListenerSpy).toHaveBeenCalledWith('change', expect.any(Function))
    vi.unstubAllGlobals()
  })
})

const DPR_DESC = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio')
afterEach(() => {
  vi.unstubAllGlobals()
  if (DPR_DESC) Object.defineProperty(window, 'devicePixelRatio', DPR_DESC)
  else delete (window as unknown as Record<string, unknown>).devicePixelRatio
})

describe('SKN-03 data-hidden and cleanup', () => {
  it('toggles data-hidden on visibilitychange and stops after cleanup', () => {
    const root = document.documentElement
    let hidden = true
    const spy = vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden)
    const cleanup = applyAppearance(root, pixelAppearance())
    expect(root.dataset.hidden).toBe('')
    hidden = false
    document.dispatchEvent(new Event('visibilitychange'))
    expect(root.dataset.hidden).toBeUndefined()
    hidden = true
    document.dispatchEvent(new Event('visibilitychange'))
    expect(root.dataset.hidden).toBe('')
    cleanup()
    root.dataset.hidden = 'x'
    document.dispatchEvent(new Event('visibilitychange'))
    expect(root.dataset.hidden).toBe('x')
    delete root.dataset.hidden
    spy.mockRestore()
  })

  it('removes data-tier and data-short when there is no skin', () => {
    const root = document.createElement('html')
    const c1 = applyAppearance(root, pixelAppearance())
    expect(root.dataset.tier).toBeDefined()
    c1()
    const c2 = applyAppearance(root, pixelAppearance({ skin: undefined }))
    expect(root.dataset.tier).toBeUndefined()
    expect(root.dataset.short).toBeUndefined()
    c2()
  })
})

describe('SKN-03 matchMedia re-arms on DPR change', () => {
  it('rebuilds the query after the first DPR change so a second change fires', () => {
    let changeHandler: (() => void) | undefined
    const removeListenerCalls: string[] = []

    // Track the DPR value
    let fakeDpr = 1
    vi.stubGlobal('devicePixelRatio', fakeDpr)
    Object.defineProperty(window, 'devicePixelRatio', {
      get: () => fakeDpr,
      configurable: true
    })

    const queries: Array<{ media: string; handler?: () => void }> = []
    vi.stubGlobal('matchMedia', (q: string) => {
      const entry: (typeof queries)[number] = { media: q }
      queries.push(entry)
      return {
        matches: false,
        media: q,
        addEventListener: (_ev: string, fn: () => void) => {
          entry.handler = fn
          changeHandler = fn
        },
        removeEventListener: (_ev: string, _fn: () => void) => {
          removeListenerCalls.push(entry.media)
        },
        addListener: vi.fn(),
        removeListener: vi.fn(),
        onchange: null,
        dispatchEvent: vi.fn()
      }
    })

    const root = document.createElement('html')
    const cleanup = applyAppearance(root, pixelAppearance())

    // The initial query is for 1dppx
    expect(queries[0].media).toBe('(resolution: 1dppx)')
    expect(root.style.getPropertyValue('--ui-scale')).toBe('1')

    // Simulate moving to a 2x monitor
    fakeDpr = 2
    changeHandler!()

    // The old query was unlistened; a new query for 2dppx was created
    expect(removeListenerCalls).toContain('(resolution: 1dppx)')
    expect(queries.some((q) => q.media === '(resolution: 2dppx)')).toBe(true)
    // --ui-scale updated: m=2 at dpr=2 => uiScaleCss = 1
    expect(root.style.getPropertyValue('--ui-scale')).toBe('1')

    // Simulate moving to a 1.5x monitor
    fakeDpr = 1.5
    changeHandler!()

    // The 2dppx query was removed; a new 1.5dppx query was created
    expect(removeListenerCalls).toContain('(resolution: 2dppx)')
    expect(queries.some((q) => q.media === '(resolution: 1.5dppx)')).toBe(true)

    cleanup()
    vi.unstubAllGlobals()
  })
})

describe('SKN-03 a DPR change whose media event is missed is caught on resize', () => {
  it('re-reads the live DPR on resize: 1 -> 1.5 gives 4/3 and Medium, back to 1 gives 1 and Full', () => {
    let dpr = 1
    Object.defineProperty(window, 'devicePixelRatio', { get: () => dpr, configurable: true })
    // The media query never fires: no handler is ever called.
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: false,
      media: q,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      onchange: null,
      dispatchEvent: vi.fn()
    }))
    const root = document.createElement('html')
    vi.spyOn(root, 'clientWidth', 'get').mockReturnValue(1280)
    vi.spyOn(root, 'clientHeight', 'get').mockReturnValue(800)
    const cleanup = applyAppearance(root, pixelAppearance())
    expect(root.style.getPropertyValue('--ui-scale')).toBe('1')
    expect(root.dataset.tier).toBe('full')

    dpr = 1.5 // grainFor: m = 2, --ui-scale = 2 / 1.5; art width 1280 * 1.5 / 4 = 480
    window.dispatchEvent(new Event('resize'))
    expect(Number(root.style.getPropertyValue('--ui-scale'))).toBeCloseTo(4 / 3, 10)
    expect(root.dataset.tier).toBe('medium')

    dpr = 1
    window.dispatchEvent(new Event('resize'))
    expect(root.style.getPropertyValue('--ui-scale')).toBe('1')
    expect(root.dataset.tier).toBe('full')

    // After cleanup a resize no longer writes anything
    cleanup()
    dpr = 1.5
    window.dispatchEvent(new Event('resize'))
    expect(root.style.getPropertyValue('--ui-scale')).toBe('1')
    vi.unstubAllGlobals()
  })
})

describe('APP-02 appearance without skin still clamps --ui-scale', () => {
  it('clamps uiScale to 0.8 and 2 without a skin', () => {
    const root = document.createElement('html')
    const cleanup1 = applyAppearance(root, {
      lang: 'zh-CN',
      theme: 'light',
      reduceMotion: 'on',
      uiScale: 3
    })
    expect(root.dataset.theme).toBe('light')
    expect(root.dataset.reduceMotion).toBe('on')
    expect(root.style.getPropertyValue('--ui-scale')).toBe('2')
    cleanup1()

    const cleanup2 = applyAppearance(root, {
      lang: 'en',
      theme: 'system',
      reduceMotion: 'system',
      uiScale: 0.1
    })
    expect(root.dataset.theme).toBeUndefined()
    expect(root.dataset.reduceMotion).toBeUndefined()
    expect(root.style.getPropertyValue('--ui-scale')).toBe('0.8')
    cleanup2()
  })
})

describe('flashy outlines attribute', () => {
  it('sets and removes html[data-flashy]', () => {
    const root = document.createElement('html')
    const on = applyAppearance(root, pixelAppearance({ flashyOutline: true }))
    expect(root.dataset.flashy).toBe('')
    on()
    const off = applyAppearance(root, pixelAppearance({ flashyOutline: false }))
    expect(root.dataset.flashy).toBeUndefined()
    off()
  })

  it('the flashy hash param is honoured in dev mode only', () => {
    expect(appearanceFromHash('#/home?flashy=1', 'en', { dev: true }).flashyOutline).toBe(true)
    expect(appearanceFromHash('#/home?flashy=1', 'en').flashyOutline).toBeUndefined()
  })
})

describe('DAT-08 prefs to appearance includes the skin', () => {
  it('appearanceFromHash accepts skin only in dev mode', () => {
    const a = appearanceFromHash('#/home?skin=pixel&readable=1', 'en', { dev: true })
    expect(a.skin).toBe('pixel')
    expect(a.readableText).toBe(true)
  })

  it('appearanceFromHash rejects unknown skin even in dev mode', () => {
    const a = appearanceFromHash('#/home?skin=zzz', 'en', { dev: true })
    expect(a.skin).toBeUndefined()
  })

  it('appearanceFromHash ignores skin and readable without dev mode', () => {
    const a = appearanceFromHash('#/home?skin=pixel&readable=1', 'en')
    expect(a.skin).toBeUndefined()
    expect(a.readableText).toBeUndefined()
  })
})

describe('SKN-05 palette re-reads on data-skin (the hook test is in usePalette.test.tsx)', () => {
  it('applyAppearance writes data-skin that triggers MutationObserver', () => {
    const root = document.createElement('html')
    const cleanup = applyAppearance(root, pixelAppearance())
    expect(root.dataset.skin).toBe('pixel')
    cleanup()
  })
})

describe('Readable text writes --text-scale (DS 2.2)', () => {
  it('follows the preference smoothly at R=1.25, S=1', () => {
    vi.stubGlobal('devicePixelRatio', 1.25)
    const root = document.createElement('html')
    const cleanup = applyAppearance(root, pixelAppearance({ readableText: true }))
    expect(root.style.getPropertyValue('--ui-scale')).toBe('0.8')
    expect(root.style.getPropertyValue('--text-scale')).toBe('1')
    cleanup()
  })

  it('sets --text-scale when readableText is on', () => {
    const root = document.createElement('html')
    const cleanup = applyAppearance(root, pixelAppearance({ readableText: true }))
    // dpr=1, m=1, uiScaleCss=1, clamp(1, 0.8, 2) = 1
    expect(root.style.getPropertyValue('--text-scale')).toBe('1')
    cleanup()
  })

  it('removes --text-scale when readableText is off', () => {
    const root = document.createElement('html')
    const cleanup = applyAppearance(root, pixelAppearance({ readableText: false }))
    expect(root.style.getPropertyValue('--text-scale')).toBe('')
    cleanup()
  })
})
