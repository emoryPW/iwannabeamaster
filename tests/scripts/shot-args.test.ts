// SHT-01: parseShotArgs for every flag (IMPLEMENTATION.md R1j Accept).
import { beforeAll, describe, expect, it } from 'vitest'
import { join } from 'node:path'

const ROOT = join(__dirname, '../..')

interface Step {
  type: 'click' | 'fill' | 'press' | 'wait'
  selector?: string
  text?: string
  key?: string
  ms?: number
}

interface ShotArgs {
  route: string
  name: string
  size: string
  width: number
  height: number
  lang: string | undefined
  theme: string | undefined
  skin: string | undefined
  grain: number | undefined
  readable: boolean
  now: string | undefined
  tz: number | undefined
  results: string | undefined
  dpr: number | undefined
  hash: string
  steps: Step[]
}

interface ShotArgsModule {
  parseShotArgs: (argv: string[], knownSkins: readonly string[]) => ShotArgs
}

let SKINS: readonly string[] = []
beforeAll(async () => {
  SKINS = ((await import(join(ROOT, 'src/shared/skins.ts'))) as { SKINS: readonly string[] }).SKINS
})

async function load(): Promise<ShotArgsModule> {
  return import(join(ROOT, 'scripts/lib/shot-args.mjs')) as Promise<ShotArgsModule>
}

describe('SHT-01 parseShotArgs', () => {
  // ---- Basic positional and defaults ----

  it('parses route and name with default size', async () => {
    const { parseShotArgs } = await load()
    const r = parseShotArgs(['home?demo=1', 'myshot'], SKINS)
    expect(r.route).toBe('home?demo=1')
    expect(r.name).toBe('myshot')
    expect(r.size).toBe('1280x800')
    expect(r.width).toBe(1280)
    expect(r.height).toBe(800)
    expect(r.lang).toBeUndefined()
    expect(r.theme).toBeUndefined()
    expect(r.skin).toBeUndefined()
    expect(r.grain).toBeUndefined()
    expect(r.readable).toBe(false)
    expect(r.now).toBeUndefined()
    expect(r.tz).toBeUndefined()
    expect(r.results).toBeUndefined()
    expect(r.dpr).toBeUndefined()
    expect(r.steps).toEqual([])
  })

  it('hash without new flags matches old behaviour', async () => {
    const { parseShotArgs } = await load()
    // Old command: npm run shot -- "home?demo=1" myshot --lang en --theme dark
    const r = parseShotArgs(['home?demo=1', 'myshot', '--lang', 'en', '--theme', 'dark'], SKINS)
    expect(r.hash).toBe('#/home?demo=1&lang=en&theme=dark')
  })

  // ---- Size ----

  it('accepts --size', async () => {
    const { parseShotArgs } = await load()
    const r = parseShotArgs(['home', 'shot', '--size', '1920x1080'], SKINS)
    expect(r.size).toBe('1920x1080')
    expect(r.width).toBe(1920)
    expect(r.height).toBe(1080)
  })

  // ---- Skin ----

  it('accepts --skin pixel', async () => {
    const { parseShotArgs } = await load()
    const r = parseShotArgs(['home?demo=1', 'shot', '--skin', 'pixel'], SKINS)
    expect(r.skin).toBe('pixel')
    expect(r.hash).toContain('skin=pixel')
  })

  it('rejects unknown skin', async () => {
    const { parseShotArgs } = await load()
    expect(() => parseShotArgs(['home', 'shot', '--skin', 'neon'], SKINS)).toThrow(
      /Unknown skin.*neon/
    )
  })

  // ---- Grain ----

  it('accepts --grain 1, 2, 3', async () => {
    const { parseShotArgs } = await load()
    for (const g of [1, 2, 3]) {
      const r = parseShotArgs(['home', 'shot', '--grain', String(g)], SKINS)
      expect(r.grain).toBe(g)
      expect(r.hash).toContain(`grain=${g}`)
    }
  })

  it('rejects --grain 4', async () => {
    const { parseShotArgs } = await load()
    expect(() => parseShotArgs(['home', 'shot', '--grain', '4'], SKINS)).toThrow(/Invalid --grain/)
  })

  // ---- Readable ----

  it('accepts --readable', async () => {
    const { parseShotArgs } = await load()
    const r = parseShotArgs(['home', 'shot', '--readable'], SKINS)
    expect(r.readable).toBe(true)
    expect(r.hash).toContain('readable=1')
  })

  // ---- Now ----

  it('accepts --now ISO', async () => {
    const { parseShotArgs } = await load()
    const r = parseShotArgs(['home?demo=1', 'shot', '--now', '2026-10-05T14:20:00Z'], SKINS)
    expect(r.now).toBe('2026-10-05T14:20:00Z')
    expect(r.hash).toContain('now=2026-10-05T14%3A20%3A00Z')
  })

  // ---- TZ ----

  it('accepts --tz numeric', async () => {
    const { parseShotArgs } = await load()
    const r = parseShotArgs(['home', 'shot', '--tz', '480'], SKINS)
    expect(r.tz).toBe(480)
    expect(r.hash).toContain('tz=480')
  })

  it('accepts --tz 0', async () => {
    const { parseShotArgs } = await load()
    const r = parseShotArgs(['home', 'shot', '--tz', '0'], SKINS)
    expect(r.tz).toBe(0)
    expect(r.hash).toContain('tz=0')
  })

  it('rejects non-numeric --tz', async () => {
    const { parseShotArgs } = await load()
    expect(() => parseShotArgs(['home', 'shot', '--tz', 'abc'], SKINS)).toThrow(/Invalid --tz/)
  })

  // ---- Results ----

  it('accepts --results always|events|never', async () => {
    const { parseShotArgs } = await load()
    for (const mode of ['always', 'events', 'never']) {
      const r = parseShotArgs(['home', 'shot', '--results', mode], SKINS)
      expect(r.results).toBe(mode)
      expect(r.hash).toContain(`results=${mode}`)
    }
  })

  it('rejects invalid --results', async () => {
    const { parseShotArgs } = await load()
    expect(() => parseShotArgs(['home', 'shot', '--results', 'sometimes'], SKINS)).toThrow(
      /Invalid --results/
    )
  })

  // ---- DPR ----

  it('accepts --dpr 1, 1.25, 1.5, 2', async () => {
    const { parseShotArgs } = await load()
    for (const d of [1, 1.25, 1.5, 2]) {
      const r = parseShotArgs(['home', 'shot', '--dpr', String(d)], SKINS)
      expect(r.dpr).toBe(d)
      // dpr is NOT a hash param
      expect(r.hash).not.toContain('dpr')
    }
  })

  it('rejects --dpr 3', async () => {
    const { parseShotArgs } = await load()
    expect(() => parseShotArgs(['home', 'shot', '--dpr', '3'], SKINS)).toThrow(/Invalid --dpr/)
  })

  // ---- Scripted steps ----

  it('collects --click, --fill, --press, --wait in order', async () => {
    const { parseShotArgs } = await load()
    const r = parseShotArgs(
      [
        'home',
        'shot',
        '--click',
        '[data-testid="start"]',
        '--wait',
        '500',
        '--fill',
        'input[name="q"]=hello',
        '--press',
        'Enter',
        '--click',
        '.done'
      ],
      SKINS
    )
    expect(r.steps).toEqual([
      { type: 'click', selector: '[data-testid="start"]' },
      { type: 'wait', ms: 500 },
      { type: 'fill', selector: 'input[name="q"]', text: 'hello' },
      { type: 'press', key: 'Enter' },
      { type: 'click', selector: '.done' }
    ])
  })

  // ---- Hash string composition ----

  it('builds a complete hash with all params in order', async () => {
    const { parseShotArgs } = await load()
    const r = parseShotArgs(
      [
        'home?demo=1',
        'shot',
        '--lang',
        'zh-CN',
        '--theme',
        'dark',
        '--skin',
        'pixel',
        '--grain',
        '2',
        '--readable',
        '--now',
        '2026-10-05T14:20:00Z',
        '--tz',
        '0',
        '--results',
        'always'
      ],
      SKINS
    )
    expect(r.hash).toBe(
      '#/home?demo=1&lang=zh-CN&theme=dark&skin=pixel&grain=2&readable=1' +
        '&now=2026-10-05T14%3A20%3A00Z&tz=0&results=always'
    )
  })

  // ---- Validation errors ----

  it('throws when no route given', async () => {
    const { parseShotArgs } = await load()
    expect(() => parseShotArgs([], SKINS)).toThrow(/usage/)
  })

  it('throws when no name given', async () => {
    const { parseShotArgs } = await load()
    expect(() => parseShotArgs(['home'], SKINS)).toThrow(/usage/)
  })

  it('throws on invalid --size', async () => {
    const { parseShotArgs } = await load()
    expect(() => parseShotArgs(['home', 'shot', '--size', 'big'], SKINS)).toThrow(/Invalid --size/)
  })

  // ---- New validation ----

  it('rejects a flag given as the last argument without a value', async () => {
    const { parseShotArgs } = await load()
    for (const f of [
      '--size',
      '--lang',
      '--theme',
      '--skin',
      '--grain',
      '--now',
      '--tz',
      '--results',
      '--dpr',
      '--click',
      '--fill',
      '--press',
      '--wait'
    ]) {
      expect(() => parseShotArgs(['home', 'shot', f], SKINS)).toThrow(/Missing/)
    }
  })

  it('rejects a malformed --fill', async () => {
    const { parseShotArgs } = await load()
    expect(() => parseShotArgs(['home', 'shot', '--fill', 'noequals'], SKINS)).toThrow(/--fill/)
    expect(() => parseShotArgs(['home', 'shot', '--fill', '=text'], SKINS)).toThrow(/--fill/)
  })

  it('rejects a negative or non-numeric --wait', async () => {
    const { parseShotArgs } = await load()
    expect(() => parseShotArgs(['home', 'shot', '--wait', '-5'], SKINS)).toThrow(/--wait/)
    expect(() => parseShotArgs(['home', 'shot', '--wait', 'soon'], SKINS)).toThrow(/--wait/)
  })

  it('rejects invalid --lang and --theme', async () => {
    const { parseShotArgs } = await load()
    expect(() => parseShotArgs(['home', 'shot', '--lang', 'fr'], SKINS)).toThrow(/Invalid --lang/)
    expect(() => parseShotArgs(['home', 'shot', '--theme', 'sepia'], SKINS)).toThrow(
      /Invalid --theme/
    )
  })

  it('rejects a malformed --now and a non-integer --tz', async () => {
    const { parseShotArgs } = await load()
    expect(() => parseShotArgs(['home', 'shot', '--now', 'yesterday'], SKINS)).toThrow(
      /Invalid --now/
    )
    expect(() => parseShotArgs(['home', 'shot', '--now', '2026-13-45T99:00:00Z'], SKINS)).toThrow(
      /Invalid --now/
    )
    expect(() => parseShotArgs(['home', 'shot', '--tz', '1.5'], SKINS)).toThrow(/Invalid --tz/)
    expect(() => parseShotArgs(['home', 'shot', '--tz', ''], SKINS)).toThrow(/Invalid --tz/)
  })

  it('accepts a negative integer --tz', async () => {
    const { parseShotArgs } = await load()
    expect(parseShotArgs(['home', 'shot', '--tz', '-300'], SKINS).tz).toBe(-300)
  })
})
