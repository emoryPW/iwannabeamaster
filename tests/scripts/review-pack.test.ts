// R10: the plan of scripts/review-pack.mjs (no Electron here): counts, names, unique flows, pinned state.
import { describe, expect, it } from 'vitest'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

interface Flow {
  name: string
  size: string
  now: string
  tz: number
  grain: number
  lang: string
  route: string
  steps: Record<string, unknown>[]
}
interface Planned {
  flow: string
  shot: string
  dest: string
  width: number
  height: number
}
interface Mod {
  buildPlan(sets?: string[]): { flows: Flow[]; map: Planned[] }
  indexMarkdown(map: Planned[]): string
}
const mod = (await import(
  pathToFileURL(join(__dirname, '../../scripts/review-pack.mjs')).href
)) as Mod

describe('review pack plan', () => {
  it('writes 26 + 8 review images, 13 extra images and 16 store images', () => {
    const count = (set: string) => mod.buildPlan([set]).map.length
    expect(count('review')).toBe(34)
    expect(count('extra')).toBe(13)
    expect(count('store')).toBe(16)
  })

  it('names the 13 screens in both languages and the four 960x640 pairs', () => {
    const dests = mod.buildPlan(['review']).map.map((m) => m.dest)
    for (const lang of ['en', 'zh-CN']) {
      expect(dests.filter((d) => new RegExp(`/${lang}-\\d\\d-`).test(d))).toHaveLength(13)
      expect(dests.filter((d) => d.includes(`/${lang}-960-`))).toHaveLength(4)
    }
    expect(dests).toContain('docs/release/review/en-07-results.png')
    expect(new Set(dests).size).toBe(dests.length)
  })

  it('pins now and tz in every flow and keeps flow names unique', () => {
    const { flows } = mod.buildPlan()
    expect(new Set(flows.map((f) => f.name)).size).toBe(flows.length)
    for (const f of flows) {
      expect(f.now).toBe('2026-10-05T14:20:00Z')
      expect(f.tz).toBe(0)
      expect(f.route).toContain('demo=1')
    }
  })

  it('has one shot step per planned image and sizes that match the flow', () => {
    const { flows, map } = mod.buildPlan()
    for (const f of flows) {
      const shots = f.steps.filter((s) => 'shot' in s).map((s) => s.shot)
      const planned = map.filter((m) => m.flow === f.name)
      expect(planned.map((m) => m.shot).sort()).toEqual([...shots].sort())
      for (const m of planned) expect(`${m.width}x${m.height}`).toBe(f.size)
    }
  })

  it('lists every review and extra image in the generated index', () => {
    const { map } = mod.buildPlan()
    const text = mod.indexMarkdown(map)
    for (const m of map.filter((x) => x.dest.startsWith('docs/release/review/'))) {
      expect(text).toContain(`](${m.dest.slice('docs/release/review/'.length)})`)
    }
    expect(text).not.toContain('steam/art')
  })
})
