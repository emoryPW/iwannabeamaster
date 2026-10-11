import { makeCtx } from '@shared/testing'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createDemoWorld } from '../demo'
import { RULES } from '@shared/constants'
import { node } from '@shared/testing'
import { aiWorld } from './testkit'
import { nextItem } from './quest'
import { achievementEntries } from './achievements'
import { homeSceneView } from './quest'
import { hudView } from './questHud'

const NOW = Date.parse('2026-10-05T14:20:00Z')
const ctx = makeCtx({ now: NOW })
const world = createDemoWorld({ lang: 'en', now: NOW, scale: 'normal', tzOffsetMin: 0 })
const heroId = [...world.nodes.values()].find(
  (n) => n.parentId === null && n.title.startsWith('Artificial')
)!.id

const seen = vi.hoisted((): unknown[] => [])
vi.mock('../tree/rollup', async (orig) => {
  const m = await orig<typeof import('../tree/rollup')>()
  return {
    ...m,
    rollup: (...args: Parameters<typeof m.rollup>) => {
      seen.push(args[0])
      return m.rollup(...args)
    }
  }
})

beforeEach(() => {
  seen.length = 0
})

describe('QST-02 hud goldens', () => {
  const v = hudView(world, ctx, { heroId })
  it('practice level and rings', () => {
    expect(v.practice.level.level).toBe(22)
    expect(v.practice.rings).toBe(2)
    expect(v.practice.allSec / 3600).toBeCloseTo(492.28, 2)
  })
  it('others', () => {
    const guitar = v.others.find((o) => o.title === 'Guitar')!
    expect(guitar.level).toBe(14)
    expect(guitar.toNextRankSec! / 3600).toBeCloseTo(43.25, 2)
    const jp = v.others.find((o) => o.title === 'Japanese')!
    expect(jp.archived).toBe(true)
    expect(jp.level).toBe(3)
    expect(v.others.some((o) => o.id === heroId)).toBe(false)
  })
  it('today, goals, streak', () => {
    expect(v.today).toEqual({ sec: 2700, targetSec: 1800, met: true, bonusSec: 900 })
    expect(v.goals.nextRankSec! / 3600).toBeCloseTo(226.97, 2)
    expect(v.goals.nextItem?.family).toBe('HOURS')
    expect(v.streak).toEqual({ days: 7, best: 24 })
    expect(v.tokens).toEqual({ count: 1, cap: 3 })
    expect(homeSceneView(world, ctx, {})!.streak.flameLevel).toBe(2)
    expect(v.goals.nextItem?.key).toBe('HOURS_300')
    expect(v.goals.nextItem?.name.en).toBe('Three Hundred Strong')
  })
})

describe('QST-05 one rollup', () => {
  it('rolls the state up once per hudView', () => {
    hudView(world, ctx, { heroId })
    // hudView rolls up once; computeMetrics (reached via achievementEntries) accepts one more on its credited view.
    expect(seen.filter((st) => st === world)).toHaveLength(1)
    expect(seen).toHaveLength(2)
  })
})

describe('QST-06 branches', () => {
  it('lists archived roots last whatever the sort key', () => {
    const st = aiWorld({
      nodes: [
        node({ id: 'a0', parentId: null, title: 'Old', sortKey: -5, archivedAt: 1 }),
        node({ id: 'a1', parentId: null, title: 'New', sortKey: 9000 })
      ]
    })
    const o = hudView(st, ctx, { heroId: 'm1' }).others
    expect(o[o.length - 1].id).toBe('a0')
    expect(o.findIndex((x) => x.id === 'a1')).toBeLessThan(o.findIndex((x) => x.id === 'a0'))
  })
  it('STREAK fallback skips hidden and in-game-only', () => {
    const base = achievementEntries(world, ctx)[0]
    const mk = (key: string, thr: number, extra: object) => ({
      ...base,
      key,
      family: 'STREAK' as const,
      earned: false,
      inGameOnly: false,
      hidden: false,
      masked: false,
      progress: { value: 1, threshold: thr, ratio: 0 },
      ...extra
    })
    const n = nextItem([
      mk('h', 2, { hidden: true }),
      mk('g', 3, { inGameOnly: true }),
      mk('ok', 10, {})
    ])
    expect(n?.key).toBe('ok')
    expect(n?.remainingDays).toBe(9)
    expect(n?.remainingSec).toBeNull()
  })
  it('Master rank has no next rank; tokens off gives null', () => {
    const st = aiWorld({
      nodes: [node({ id: 'big', parentId: null, title: 'Big', sortKey: 1, targetMin: 1 })],
      sessions: [
        {
          id: 'sb',
          nodeId: 'big',
          durationSec: 10000 * 3600,
          credit: 'full',
          deletedAt: null
        } as never
      ]
    })
    const v = hudView(st, ctx, { heroId: 'big' })
    expect(v.goals.nextRankSec).toBeNull()
    const r = { ...(st.settings as object) }
    void r
    const off = hudView(st, ctx, {
      heroId: 'big',
      rules: { ...RULES, restTokens: { enabled: false, every: 6, cap: 3 } }
    })
    expect(off.tokens).toBeNull()
  })
})
