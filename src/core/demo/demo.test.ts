import { describe, expect, it } from 'vitest'
import { dayKey } from '../time/days'
import { PlanBlockSchema, BenchmarkSchema, GoalNodeSchema, SessionSchema } from '@shared/schema'
import { at } from '@shared/testing'
import { allocatePlanDay, blockDaySupply, planStatus } from '../time/plan'
import { validateTree } from '../tree'
import { DEMO_SENTINEL, createDemoWorld } from './index'
import {
  BENCHMARK_LABELS,
  MASTERY_TITLES,
  AREAS,
  SUBS,
  EXERCISE,
  DEMO_NOTE
} from './titles'
import {
  BAN_EN,
  BAN_ZH,
  STRICT_EN,
  STRICT_ZH,
  GLOSSARY_ZH_FORBIDDEN
} from '../../../tests/i18n/copyLint'

const NOW = at('2026-03-05T12:00')
const world = createDemoWorld({ lang: 'en', now: NOW, scale: 'normal' })

describe('createDemoWorld', () => {
  it('passes validateTree and the entity schemas', () => {
    expect(validateTree(world)).toEqual([])
    for (const n of world.nodes.values()) expect(GoalNodeSchema.safeParse(n).success).toBe(true)
    for (const s of world.sessions.values()) expect(SessionSchema.safeParse(s).success).toBe(true)
    for (const b of world.benchmarks.values())
      expect(BenchmarkSchema.safeParse(b).success).toBe(true)
  })

  it('is deterministic and registers the sentinel', () => {
    const again = createDemoWorld({ lang: 'en', now: NOW, scale: 'normal' })
    expect([...again.sessions.values()]).toEqual([...world.sessions.values()])
    expect([...again.nodes.values()]).toEqual([...world.nodes.values()])
    expect([...again.planBlocks.values()]).toEqual([...world.planBlocks.values()])
    expect((globalThis as { __iwbamSentinels?: string[] }).__iwbamSentinels).toContain(
      DEMO_SENTINEL
    )
  })

  it('has three masteries, about 400 nodes, fixed ids', () => {
    const roots = [...world.nodes.values()].filter((n) => n.parentId === null)
    expect(roots.map((r) => r.id)).toEqual(['demo-m1', 'demo-m2', 'demo-m3'])
    expect(world.nodes.size).toBe(399)
    expect(world.nodes.has('demo-m1-n1')).toBe(true)
    expect(world.nodes.get('demo-m3')?.archivedAt).not.toBeNull()
  })

  it('has unlock records, all synced to Steam except the most recent', () => {
    const list = [...world.unlocks.values()]
    expect(list.length).toBeGreaterThan(10)
    const waiting = list.filter((u) => u.steamSyncedAt === null)
    expect(waiting).toHaveLength(1)
    expect(waiting[0]).toBe(list[list.length - 1])
    for (const u of list.slice(0, -1)) expect(u.steamSyncedAt).toBe(u.unlockedAt)
  })

  it('switches titles with lang', () => {
    const zh = createDemoWorld({ lang: 'zh-CN', now: NOW, scale: 'normal' })
    expect(world.nodes.get('demo-m2')?.title).toBe('Guitar')
    expect(zh.nodes.get('demo-m2')?.title).toBe('吉他')
  })

  it('spans 18 months with two gaps and an archived mastery of 10+ hours', () => {
    const days = new Set<number>()
    let archivedSec = 0
    let first = Infinity
    for (const s of world.sessions.values()) {
      days.add(Math.floor(s.startedAt / 86_400_000))
      first = Math.min(first, s.startedAt)
      if (s.nodeId.startsWith('demo-m3')) archivedSec += s.durationSec
    }
    expect(archivedSec).toBeGreaterThanOrEqual(36_000)
    expect((NOW - first) / 86_400_000).toBeGreaterThan(520)
    const today = Math.floor(NOW / 86_400_000)
    const run = (a: number, b: number): boolean =>
      [...days].every((d) => d < today - b || d > today - a)
    expect(run(151, 157)).toBe(true)
    expect(run(401, 411)).toBe(true)
    expect(world.sessions.size).toBeGreaterThan(400)
  })

  it('has benchmarks in every state', () => {
    const list = [...world.benchmarks.values()]
    const today = '2026-03-05'
    expect(list.some((b) => b.reachedAt !== null && b.targetDate !== null)).toBe(true)
    expect(list.some((b) => b.reachedAt !== null && b.targetDate === null)).toBe(false)
    expect(list.some((b) => b.reachedAt === null && b.targetDate === null)).toBe(true)
    expect(
      list.some((b) => b.reachedAt === null && (b.targetDate ?? '') < today && b.targetDate)
    ).toBe(true)
    expect(list.some((b) => b.reachedAt === null && (b.targetDate ?? '') > today)).toBe(true)
  })

  it('has about 20 plan blocks on live nodes that parse', () => {
    const blocks = [...world.planBlocks.values()]
    expect(blocks.length).toBe(20)
    for (const b of blocks) {
      expect(PlanBlockSchema.safeParse(b).success).toBe(true)
      const n = world.nodes.get(b.nodeId)
      expect(n?.deletedAt).toBeNull()
      expect(world.nodes.get(n?.masteryId ?? '')?.archivedAt).toBeNull()
    }
    const batch = blocks.filter((b) => b.batchId !== null)
    expect(batch.length).toBe(9)
    expect(new Set(batch.map((b) => b.batchId)).size).toBe(1)
  })

  it('plans today as met, partly done, open and the past mostly met', () => {
    const supply = blockDaySupply(world, { dsh: 4, creditedOnly: false })
    const status = (day: string): string[] =>
      allocatePlanDay(world, day, supply, { creditedOnly: false }).map((r) =>
        planStatus({ day, met: r.met, allocatedSec: r.allocatedSec }, '2026-03-05')
      )
    expect(status('2026-03-05')).toEqual(['done', 'inProgress', 'planned'])
    const past = [
      '2026-03-04',
      '2026-03-03',
      '2026-03-02',
      '2026-03-01',
      '2026-02-28',
      '2026-02-27'
    ]
    expect(past.flatMap(status).sort()).toEqual(['done', 'done', 'done', 'done', 'done', 'notDone'])
  })

  it('has 20,000 sessions at the 20k scale', () => {
    const big = createDemoWorld({ lang: 'en', now: NOW, scale: '20k' })
    expect(big.sessions.size).toBe(20_000)
    expect(validateTree(big)).toEqual([])
  })

  it('has no overlapping sessions at either scale', () => {
    for (const w of [world, createDemoWorld({ lang: 'en', now: NOW, scale: '20k' })]) {
      const list = [...w.sessions.values()].sort((a, b) => a.startedAt - b.startedAt)
      let end = -Infinity
      for (const s of list) {
        expect(s.startedAt).toBeGreaterThanOrEqual(end)
        end = s.startedAt + s.durationSec * 1000
      }
    }
  })

  it('never dates a session after now, even just after the day start', () => {
    for (const iso of ['2026-03-05T04:30:00Z', '2026-03-05T07:10:00Z', '2026-03-05T04:00:00Z']) {
      const now = Date.parse(iso)
      const w = createDemoWorld({ lang: 'en', now, scale: 'normal' })
      for (const s of w.sessions.values()) {
        expect(s.startedAt + s.durationSec * 1000).toBeLessThanOrEqual(now)
        expect(s.updatedAt).toBeLessThanOrEqual(now)
      }
    }
  })

  it('stamps benchmarks consistently with the sessions', () => {
    for (const b of world.benchmarks.values()) {
      if (b.reachedAt !== null) expect(b.reachedAt).toBeGreaterThan(b.createdAt)
      expect(b.creditedAtCreationSec).toBeGreaterThanOrEqual(0)
    }
    expect([...world.benchmarks.values()].some((b) => b.creditedAtCreationSec > 0)).toBe(true)
  })

  it('shifts the practice day with tzOffsetMin', () => {
    const now = Date.parse('2026-03-05T01:00:00Z')
    for (const [tz, day] of [
      [480, '2026-03-05'],
      [0, '2026-03-04']
    ] as const) {
      const w = createDemoWorld({ lang: 'en', now, scale: 'normal', tzOffsetMin: tz })
      for (const id of ['demo-p1', 'demo-p2', 'demo-p3'])
        expect(w.planBlocks.get(id)?.day).toBe(day)
      for (const s of w.sessions.values()) expect(s.tzOffsetMin).toBe(tz)
    }
    const w = createDemoWorld({ lang: 'en', now, scale: 'normal', tzOffsetMin: 480 })
    const todays = [...w.sessions.values()].filter((s) => s.startedAt > now - 86_400_000)
    expect(todays.length).toBeGreaterThan(0)
    for (const s of todays) expect(dayKey(s.startedAt, 480, 4)).toBe('2026-03-05')
  })

  it('logs progress-only manual sessions more than 72 h after they ended', () => {
    const manual = [...world.sessions.values()].filter((s) => s.source === 'manual')
    expect(manual.length).toBeGreaterThan(0)
    for (const s of manual) {
      expect(s.credit).toBe('progress')
      expect(s.createdAt - (s.startedAt + s.durationSec * 1000)).toBeGreaterThan(72 * 3_600_000)
    }
  })

  it('stores creditedAtCreationSec over fully credited sessions only', () => {
    let differs = false
    for (const b of world.benchmarks.values()) {
      const inside = (id: string): boolean => {
        for (
          let n = world.nodes.get(id);
          n;
          n = n.parentId ? world.nodes.get(n.parentId) : undefined
        )
          if (n.id === b.nodeId) return true
        return false
      }
      let sum = 0
      let all = 0
      for (const s of world.sessions.values()) {
        if (s.startedAt >= b.createdAt || !inside(s.nodeId)) continue
        if (s.createdAt > b.createdAt) continue
        all += s.durationSec
        if (s.credit === 'full') sum += s.durationSec
      }
      expect(b.creditedAtCreationSec).toBe(sum)
      if (all !== sum) differs = true
    }
    expect(differs).toBe(true)
  })

  it('leaves out a credited session still running at benchmark creation', () => {
    const w = createDemoWorld({
      lang: 'en',
      now: Date.parse('2026-03-10T07:20:00Z'),
      scale: 'normal'
    })
    const b3 = w.benchmarks.get('demo-b-3')
    const s = w.sessions.get('demo-s110')
    expect(b3 && s).toBeTruthy()
    if (!b3 || !s) return
    expect(s.startedAt).toBeLessThan(b3.createdAt)
    expect(s.createdAt).toBeGreaterThan(b3.createdAt)
    let sum = 0
    for (const x of w.sessions.values()) {
      if (x.credit !== 'full' || x.createdAt > b3.createdAt || x.startedAt >= b3.createdAt) continue
      for (let n = w.nodes.get(x.nodeId); n; n = n.parentId ? w.nodes.get(n.parentId) : undefined)
        if (n.id === b3.nodeId) {
          sum += x.durationSec
          break
        }
    }
    expect(b3.creditedAtCreationSec).toBe(sum)
  })

  it('stamps the archived mastery update with its archive time', () => {
    const m = world.nodes.get('demo-m3')
    expect(m?.updatedAt).toBe(m?.archivedAt)
  })

  it('no title or note matches the ban lists', () => {
    const pairs = [
      ...MASTERY_TITLES,
      ...AREAS.flat(),
      ...SUBS,
      EXERCISE,
      ...BENCHMARK_LABELS,
      DEMO_NOTE
    ]
    const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    for (const [en, zh] of pairs) {
      for (const term of [...BAN_EN, ...STRICT_EN]) {
        const hit = new RegExp(`\\b${escape(term)}`, 'i').test(en)
        expect(hit, `EN "${en}" contains banned term "${term}"`).toBe(false)
      }
      for (const term of [...BAN_ZH, ...STRICT_ZH, ...GLOSSARY_ZH_FORBIDDEN]) {
        expect(zh.includes(term), `ZH "${zh}" contains banned term "${term}"`).toBe(false)
      }
    }
  })
})
