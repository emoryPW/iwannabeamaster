// R8c: the flow-file validation of scripts/shot-flow.mjs.
import { describe, expect, it } from 'vitest'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

interface Flow {
  name: string
  width: number
  height: number
  dpr?: number
  hash: string
  demo: boolean
  lang?: string
  skin?: string
  steps: Record<string, unknown>[]
}
interface Mod {
  pageSelector(route: string): string
  navigateRoute(page: unknown, route: string): Promise<void>
  assertAppearance(
    flow: { name: string; lang?: string; skin?: string },
    actual: { lang: string | null | undefined; skin: string | null | undefined }
  ): void
  parseStep(raw: unknown, where: string): Record<string, unknown>
  parseFlows(json: unknown, skins: readonly string[]): Flow[]
}
const mod = (await import(
  pathToFileURL(join(__dirname, '../../scripts/shot-flow.mjs')).href
)) as Mod
const SKINS = ['pixel', 'classic']
const shot = (name = 'a') => ({ shot: name })

describe('shot-flow steps', () => {
  it('accepts every step kind', () => {
    expect(mod.parseStep({ route: '#/mastery/@first' }, 'w')).toEqual({
      type: 'route',
      route: 'mastery/@first'
    })
    expect(mod.parseStep({ click: '#x' }, 'w')).toEqual({ type: 'click', selector: '#x' })
    expect(mod.parseStep({ fill: '#x', text: '' }, 'w')).toEqual({
      type: 'fill',
      selector: '#x',
      text: ''
    })
    expect(mod.parseStep({ press: 'Enter' }, 'w')).toEqual({ type: 'press', key: 'Enter' })
    expect(mod.parseStep({ wait: 0 }, 'w')).toEqual({ type: 'wait', ms: 0 })
    expect(mod.parseStep({ waitFor: '#y' }, 'w')).toEqual({ type: 'waitFor', selector: '#y' })
    expect(mod.parseStep({ shot: '03-outline' }, 'w')).toEqual({ type: 'shot', name: '03-outline' })
  })

  it('accepts scroll and time steps', () => {
    expect(mod.parseStep({ scroll: { by: 240 } }, 'w')).toEqual({ type: 'scroll', by: 240 })
    expect(mod.parseStep({ scroll: { selector: 'main', to: 0 } }, 'w')).toEqual({
      type: 'scroll',
      selector: 'main',
      to: 0
    })
    expect(mod.parseStep({ time: 60000 }, 'w')).toEqual({ type: 'time', ms: 60000 })
    for (const bad of [
      { scroll: 5 },
      { scroll: {} },
      { scroll: { by: 1, to: 2 } },
      { scroll: { by: 'x' } },
      { scroll: { to: -1 } },
      { scroll: { by: 1, nope: 1 } },
      { scroll: { selector: '', by: 1 } },
      { time: -5 },
      { time: '5' }
    ]) {
      expect(() => mod.parseStep(bad, 'w')).toThrow(/^w:/)
    }
  })

  it('rejects malformed steps', () => {
    for (const bad of [
      null,
      [],
      {},
      { click: '#x', press: 'a' },
      { click: '' },
      { fill: '#x' },
      { click: '#x', text: 'a' },
      { wait: -1 },
      { wait: '5' },
      { shot: '../x' },
      { jump: 1 }
    ]) {
      expect(() => mod.parseStep(bad, 'w')).toThrow(/^w:/)
    }
  })
})

describe('shot-flow navigation', () => {
  it('waits for the target page after changing the hash, not the first-route ready flag', async () => {
    const calls: unknown[] = []
    const page = {
      evaluate: (_fn: unknown, route: string) => {
        calls.push(['route', route])
        return Promise.resolve()
      },
      waitForSelector: (selector: string, options: unknown) => {
        calls.push(['wait', selector, options])
        return Promise.resolve()
      }
    }
    await mod.navigateRoute(page, 'achievements')
    expect(calls).toEqual([
      ['route', 'achievements'],
      ['wait', '[data-testid="page-achievements"]', { timeout: 10_000 }],
      ['wait', '[data-testid="page-loading"]', { timeout: 10_000, state: 'hidden' }]
    ])
    expect(mod.pageSelector('#/mastery/demo-m1?demo=1')).toBe('[data-testid="page-mastery"]')
    expect(mod.pageSelector('')).toBe('[data-testid="page-home"]')
  })

  it('fails when the target page never renders', async () => {
    const error = new Error('target page did not render')
    const page = {
      evaluate: () => Promise.resolve(),
      waitForSelector: () => Promise.reject(error)
    }
    await expect(mod.navigateRoute(page, 'achievements')).rejects.toBe(error)
  })
})

describe('shot-flow flows', () => {
  it('builds the start hash and size like npm run shot', () => {
    const [f] = mod.parseFlows(
      {
        name: 'home-zh',
        route: 'home?demo=1',
        size: '960x640',
        lang: 'zh-CN',
        theme: 'dark',
        skin: 'pixel',
        grain: 2,
        readable: true,
        now: '2026-10-05T14:20:00Z',
        tz: 0,
        results: 'always',
        dpr: 1.5,
        steps: [shot()]
      },
      SKINS
    )
    expect(f).toMatchObject({
      name: 'home-zh',
      width: 960,
      height: 640,
      dpr: 1.5,
      demo: false,
      lang: 'zh-CN',
      skin: 'pixel'
    })
    expect(f.hash).toBe(
      '#/home?demo=1&lang=zh-CN&theme=dark&skin=pixel&grain=2&readable=1&now=2026-10-05T14%3A20%3A00Z&tz=0&results=always'
    )
  })

  it('keeps legacy bridge demo flows and returns the requested lang and skin', () => {
    const [a] = mod.parseFlows(
      { demo: true, theme: 'dark', timeScale: 10, steps: [{ route: 'mastery/@first' }, shot()] },
      SKINS
    )
    expect(a).toMatchObject({ demo: true, lang: undefined, skin: undefined })
    const [b] = mod.parseFlows(
      { demo: true, skin: 'classic', size: '960x640', steps: [shot()] },
      SKINS
    )
    expect(b).toMatchObject({ demo: true, skin: 'classic' })
  })

  it('rejects bridge demo:true with startup flags the bridge ignores', () => {
    for (const f of [
      { lang: 'zh-CN' },
      { now: '2026-10-05T14:20:00Z' },
      { tz: 0 },
      { results: 'never' }
    ]) {
      expect(() => mod.parseFlows({ demo: true, steps: [shot()], ...f }, SKINS)).toThrow(
        /demo:true.*ignores.*renderer demo.*home\?demo=1/s
      )
    }
    for (const route of ['home?demo=1', 'home?empty=1', 'home?x=1&demo=1']) {
      expect(() =>
        mod.parseFlows({ demo: true, route, lang: 'en', steps: [shot()] }, SKINS)
      ).not.toThrow()
    }
    expect(() =>
      mod.parseFlows({ demo: true, route: 'home?demo=10', lang: 'en', steps: [shot()] }, SKINS)
    ).toThrow(/demo:true/)
  })

  it('keeps @first and @title for bridge flows but not for renderer demo or empty flows', () => {
    const steps = [{ route: 'mastery/@title:X' }, shot()]
    expect(() => mod.parseFlows({ demo: true, steps }, SKINS)).not.toThrow()
    expect(() => mod.parseFlows({ steps }, SKINS)).not.toThrow()
    for (const route of ['home?demo=1', 'home?empty=1']) {
      expect(() => mod.parseFlows({ route, steps }, SKINS)).toThrow(/literal renderer id/)
      expect(() =>
        mod.parseFlows({ route, steps: [{ route: 'mastery/demo-m1' }, shot()] }, SKINS)
      ).not.toThrow()
    }
  })

  it('checks the page appearance against the requested lang and skin', () => {
    const flow = { name: 'pixel-zh', lang: 'zh-CN', skin: 'pixel' }
    expect(() => mod.assertAppearance(flow, { lang: 'zh-CN', skin: 'pixel' })).not.toThrow()
    expect(() => mod.assertAppearance({ name: 'x' }, { lang: 'en', skin: undefined })).not.toThrow()
    expect(() => mod.assertAppearance(flow, { lang: 'en', skin: 'pixel' })).toThrow(
      /pixel-zh.*lang zh-CN.*lang en/
    )
    expect(() => mod.assertAppearance(flow, { lang: 'zh-CN', skin: undefined })).toThrow(
      /pixel-zh.*skin pixel.*\(none\)/
    )
    expect(() => mod.assertAppearance(flow, { lang: 'zh-CN', skin: 'classic' })).toThrow(
      /skin pixel.*skin classic/
    )
  })

  it('tracked verification flows parse as 30 renderer-demo flows over 11 pages', async () => {
    const { readFileSync } = await import('node:fs')
    const json: unknown = JSON.parse(
      readFileSync(join(__dirname, '../../docs/design/art-v4/verification.flows.json'), 'utf8')
    )
    const fs = mod.parseFlows(json, ['pixel', 'ukiyoe', 'danqing', 'tabletop', 'card-album'])
    expect(fs).toHaveLength(30)
    for (const f of fs) {
      expect(f.demo).toBe(false)
      expect(f.hash.startsWith('#/home?demo=1&')).toBe(true)
      expect(f.steps.filter((s) => s.type === 'shot')).toHaveLength(11)
      expect(f.steps).toContainEqual({ type: 'route', route: 'mastery/demo-m1' })
    }
  })

  it('takes timeScale from 1 to 100 and defaults it to 1', () => {
    expect(mod.parseFlows({ steps: [shot()] }, SKINS)[0]).toMatchObject({ timeScale: 1 })
    expect(mod.parseFlows({ timeScale: 30, steps: [shot()] }, SKINS)[0]).toMatchObject({
      timeScale: 30
    })
    for (const bad of [0, 101, '30']) {
      expect(() => mod.parseFlows({ timeScale: bad, steps: [shot()] }, SKINS)).toThrow(/timeScale/)
    }
  })

  it('accepts an array, a single flow and defaults', () => {
    expect(
      mod.parseFlows([{ steps: [shot()] }, { steps: [shot()] }], SKINS).map((f) => f.name)
    ).toEqual(['flow-1', 'flow-2'])
    expect(mod.parseFlows({ steps: [shot()] }, SKINS)).toHaveLength(1)
    const fs = mod.parseFlows(
      {
        defaults: { lang: 'en', size: '1280x800' },
        flows: [{ name: 'a', route: 'plan', steps: [shot()] }]
      },
      SKINS
    )
    expect(fs[0].hash).toBe('#/plan?lang=en')
    expect(fs[0].demo).toBe(false)
  })

  it('rejects bad flows with a located message', () => {
    const one = (f: object) => () => mod.parseFlows({ steps: [shot()], ...f }, SKINS)
    expect(one({ lang: 'fr' })).toThrow(/flow 1.*--lang/)
    expect(one({ skin: 'nope' })).toThrow(/Unknown skin/)
    expect(one({ size: 'big' })).toThrow(/--size/)
    expect(one({ nope: 1 })).toThrow(/unknown key nope/)
    expect(one({ name: 'a/b' })).toThrow(/name/)
    expect(one({ demo: 'yes' })).toThrow(/demo/)
    expect(one({ readable: 1 })).toThrow(/readable/)
    expect(one({ steps: [] })).toThrow(/no shot step/)
    expect(one({ steps: [shot('x'), shot('x')] })).toThrow(/duplicate shot/)
    expect(one({ steps: {} })).toThrow(/steps must be an array/)
    expect(() => mod.parseFlows([], SKINS)).toThrow(/no flows/)
    expect(() =>
      mod.parseFlows(
        [
          { name: 'a', steps: [shot()] },
          { name: 'a', steps: [shot()] }
        ],
        SKINS
      )
    ).toThrow(/duplicate flow name/)
  })
})
