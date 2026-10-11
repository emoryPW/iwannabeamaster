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
  steps: Record<string, unknown>[]
}
interface Mod {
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

describe('shot-flow flows', () => {
  it('builds the start hash and size like npm run shot', () => {
    const [f] = mod.parseFlows(
      {
        name: 'home-zh',
        route: 'home',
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
        demo: true,
        steps: [shot()]
      },
      SKINS
    )
    expect(f).toMatchObject({ name: 'home-zh', width: 960, height: 640, dpr: 1.5, demo: true })
    expect(f.hash).toBe(
      '#/home?lang=zh-CN&theme=dark&skin=pixel&grain=2&readable=1&now=2026-10-05T14%3A20%3A00Z&tz=0&results=always'
    )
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
