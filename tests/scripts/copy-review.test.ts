import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

import { REVIEW_FILE, sameTokens, tokens } from '../../scripts/copy-review.mjs'

const locales = resolve(import.meta.dirname, '../../src/shared/locales')
const flat = (v: unknown, p = '', out = new Map<string, string>()): Map<string, string> => {
  if (typeof v === 'string') out.set(p, v)
  else if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v)) flat(x, p ? `${p}.${k}` : k, out)
  return out
}
const read = (lng: string, ns: string) =>
  flat(JSON.parse(readFileSync(resolve(locales, lng, `${ns}.json`), 'utf8')))

interface Summary {
  audited: number
  selected: number
  notSelected: number
  changed: number
  unchangedAfterAudit: number
  rejectedKeptOld: number
  droppedUnusedPlural?: number
  pending: number
  stale?: number
}
interface Locale {
  ns: string
  key: string
  status: string
  final?: string
}

describe('copy-review token helpers', () => {
  it('compares interpolation tokens regardless of order and spacing', () => {
    expect(tokens('{{a}} and {{ b }} <b>x</b>')).toEqual(['<b>', '</b>', '{{a}}', '{{b}}'].sort())
    expect(sameTokens('{{n}} 个', '共 {{ n }}')).toBe(true)
    expect(sameTokens('{{n}}', '{{m}}')).toBe(false)
  })
})

describe('copy review record', () => {
  const state = existsSync(REVIEW_FILE)
    ? (JSON.parse(readFileSync(REVIEW_FILE, 'utf8')) as {
        summary: Summary
        items: Record<string, Locale>
      })
    : null
  it('covers every shared namespace and counts add up', () => {
    expect(state).not.toBeNull()
    const s = (state as NonNullable<typeof state>).summary
    expect(s.pending).toBe(0)
    expect(s.stale).toBe(0)
    expect(s.selected).toBe(
      s.changed + s.unchangedAfterAudit + s.rejectedKeptOld + (s.droppedUnusedPlural ?? 0)
    )
    expect(s.audited).toBe(s.selected + s.notSelected)
  })
  it('every applied change keeps tokens and is live in the locale file', () => {
    for (const item of Object.values((state as NonNullable<typeof state>).items)) {
      if (item.status !== 'changed') continue
      const en = read('en', item.ns).get(item.key) as string
      const zh = read('zh-CN', item.ns).get(item.key) as string
      expect(zh).toBe(item.final)
      expect(sameTokens(en, zh)).toBe(true)
    }
  })
})

describe('copy review extra record (hard-coded sources)', () => {
  const f = resolve(import.meta.dirname, '../../docs/design/art-v4/copy-review-extra.json')
  const extra = JSON.parse(readFileSync(f, 'utf8')) as {
    summary: Summary
    items: Record<
      string,
      { file: string; line: number; status: string; final?: string; old: string }
    >
  }
  it('has no pending items and consistent counts', () => {
    const s = extra.summary
    expect(s.pending).toBe(0)
    expect(s.stale).toBe(0)
    expect(s.audited).toBe(s.selected + s.notSelected)
    expect(s.selected).toBe(
      s.changed + s.unchangedAfterAudit + s.rejectedKeptOld + (s.droppedUnusedPlural ?? 0)
    )
  })
  it('every applied change is live in its source file and keeps tokens', () => {
    for (const it of Object.values<{
      file: string
      line: number
      status: string
      final?: string
      old: string
    }>(extra.items)) {
      if (it.status !== 'changed') continue
      const line = readFileSync(resolve(import.meta.dirname, '../..', it.file), 'utf8').split('\n')[
        it.line - 1
      ]
      expect(line).toContain(it.final)
      expect(sameTokens(it.old, it.final as string)).toBe(true)
    }
  })
})

describe('fresh recheck evidence', () => {
  const dir = resolve(import.meta.dirname, '../../docs/design/art-v4')
  type Rec = {
    status: string
    final?: string
    hash?: string
    hashProvenance?: string
    attempts: { candidate: string; verdict: string }[]
  }
  interface Check {
    verdict: string
    current: string
    tokensIntact: boolean
  }
  interface Store {
    items: Record<string, Rec>
  }
  const load = <T>(f: string) => JSON.parse(readFileSync(resolve(dir, f), 'utf8')) as T
  const main = load<Store>('copy-review.json')
  const extra = load<Store>('copy-review-extra.json')
  const recheck = load<{ items: Record<string, Check>; summary: object }>('copy-recheck.json')
  const applied = [...Object.entries<Rec>(main.items), ...Object.entries<Rec>(extra.items)].filter(
    ([, i]) => i.status === 'changed'
  )

  it('every applied text equals an approved Gemini candidate and was fresh-checked by Opus on exactly that text', () => {
    expect(Object.keys(recheck.items)).toHaveLength(applied.length)
    expect(recheck.summary).toMatchObject({
      applied: applied.length,
      orphans: 0,
      reject: 0,
      error: 0,
      unchecked: 0
    })
    for (const [id, it] of applied) {
      expect(
        it.attempts.some((a) => a.candidate === it.final && a.verdict === 'approved'),
        id
      ).toBe(true)
      const r = recheck.items[id]
      expect(r?.verdict, id).toBe('approve')
      expect(r.current, id).toBe(it.final)
      expect(r.tokensIntact, id).toBe(true)
    }
  })
  it('legacy source hashes are labelled as after-the-fact, never as contemporaneous', () => {
    for (const [id, it] of [
      ...Object.entries<Rec>(main.items),
      ...Object.entries<Rec>(extra.items)
    ]) {
      if (it.hash) expect(it.hashProvenance, id).toMatch(/^live$|not contemporaneous/)
    }
  })
})

describe('owner term, Steam terminology and rank ladder (post-review corrections)', () => {
  const zh = (ns: string, key: string) => read('zh-CN', ns).get(key) as string
  it('keeps the owner feature name 炫彩模式 for the Settings action, as the release docs call it', () => {
    expect(zh('settings', 'settings.general.flashy')).toBe('炫彩模式')
    for (const f of ['store-page.zh-CN.md', 'RELEASE-NOTES.zh-CN.md'])
      expect(readFileSync(resolve(import.meta.dirname, '../../docs/release', f), 'utf8')).toContain(
        '炫彩模式'
      )
  })
  it('says 计入 Steam for the generic English "counts for Steam" and never narrows it to 成就', () => {
    const generic = [
      ['benchmarks', 'steam.yes'],
      ['benchmarks', 'steam.no'],
      ['log', 'badge.counts'],
      ['log', 'reason.manualTimerOnly'],
      ['log', 'reason.import'],
      ['log', 'manual.warnOld_other'],
      ['log', 'manual.warnTimerOnly'],
      ['results', 'counted'],
      ['results', 'progressOnly'],
      ['honest', 'honest.credit.manualTimerOnly'],
      ['honest', 'honest.credit.progressOnly']
    ] as const
    for (const [ns, key] of generic) {
      const en = read('en', ns).get(key) as string
      const text = zh(ns, key)
      expect(en, `${ns}:${key}`).toMatch(/for Steam/)
      expect(text, `${ns}:${key}`).toContain('Steam')
      expect(text, `${ns}:${key}`).not.toMatch(/Steam 成就|计入成就/)
    }
    // where English says "Steam achievement(s)" the zh keeps 成就
    expect(zh('honest', 'honest.credit.intro')).toContain('Steam 成就')
    expect(zh('honest', 'honest.level.p3')).toContain('计入 Steam 的时间')
  })
  it('the 12-rank ladder is one plain person-title style, indices and thresholds untouched', async () => {
    const { RANKS } = await import('../../src/shared/ranks')
    expect(RANKS.map((r) => r.name['zh-CN'])).toEqual([
      '新手',
      '探路者',
      '入门者',
      '学徒',
      '熟手',
      '工匠',
      '能手',
      '行家',
      '专家',
      '妙手',
      '名家',
      '大师'
    ])
    expect(RANKS.map((r) => r.minHours)).toEqual([
      0, 10, 50, 100, 250, 500, 1000, 2500, 5000, 7500, 9000, 10000
    ])
    for (const r of RANKS) expect(r.name['zh-CN']).not.toMatch(/^[一-鿿]{4}$/) // no four-character idioms
    const rec = JSON.parse(
      readFileSync(
        resolve(import.meta.dirname, '../../docs/design/art-v4/rank-ladder.json'),
        'utf8'
      )
    ) as { ladder: { zh: string }[]; check: { verdict: string; ascending: boolean } }
    expect(rec.check).toMatchObject({ verdict: 'approve', ascending: true })
    expect(rec.ladder.map((r) => r.zh)).toEqual(RANKS.map((r) => r.name['zh-CN']))
  })
})
