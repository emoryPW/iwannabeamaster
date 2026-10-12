// R8a review: every dynamic key family of the celebration and Results copy resolves in both languages.
import { describe, expect, it } from 'vitest'
import { BADGE_IDS, MATERIAL_IDS } from '@shared/materials'
import en from '@shared/locales/en/materials.json'
import zh from '@shared/locales/zh-CN/materials.json'
import enCel from '@shared/locales/en/celebrations.json'
import zhCel from '@shared/locales/zh-CN/celebrations.json'
import { ERROR_CODES } from '@shared/result'
import enErr from '@shared/locales/en/errors.json'
import zhErr from '@shared/locales/zh-CN/errors.json'
import enPlan from '@shared/locales/en/plan.json'
import zhPlan from '@shared/locales/zh-CN/plan.json'
import enHome from '@shared/locales/en/home.json'
import zhHome from '@shared/locales/zh-CN/home.json'
import enMastery from '@shared/locales/en/mastery.json'
import zhMastery from '@shared/locales/zh-CN/mastery.json'
import enBench from '@shared/locales/en/benchmarks.json'
import zhBench from '@shared/locales/zh-CN/benchmarks.json'
import enRes from '@shared/locales/en/results.json'
import zhRes from '@shared/locales/zh-CN/results.json'

const get = (o: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((a, k) => (a as Record<string, unknown> | undefined)?.[k], o)

describe('dynamic key families', () => {
  const langs = { en: { m: en, c: enCel, r: enRes }, 'zh-CN': { m: zh, c: zhCel, r: zhRes } }
  for (const [lang, { m, c, r }] of Object.entries(langs)) {
    it(`${lang}: material.*, badge.*.name and rule, outfit.*, zoom.* resolve`, () => {
      for (const id of MATERIAL_IDS) expect(typeof get(m, `material.${id}`), id).toBe('string')
      for (const id of BADGE_IDS) {
        expect(typeof get(m, `badge.${id}.name`), id).toBe('string')
        expect(typeof get(m, `badge.${id}.rule`), id).toBe('string')
      }
      for (const o of [0, 1, 2, 3]) expect(typeof get(c, `outfit.${o}`)).toBe('string')
      for (const k of ['level', 'rank', 'master']) expect(typeof get(r, `zoom.${k}`)).toBe('string')
    })
  }
})

describe('status.* and errors.* key families (G-36)', () => {
  const langs = {
    en: { err: enErr, plan: enPlan, home: enHome, mastery: enMastery, bench: enBench },
    'zh-CN': { err: zhErr, plan: zhPlan, home: zhHome, mastery: zhMastery, bench: zhBench }
  }
  for (const [lang, d] of Object.entries(langs)) {
    it(`${lang}: every error code and plan or benchmark status resolves`, () => {
      for (const code of ERROR_CODES) {
        expect(typeof get(d.err, `errors.${code}`), code).toBe('string')
      }
      for (const st of ['done', 'inProgress', 'planned', 'notDone']) {
        expect(typeof get(d.plan, `status.${st}`), st).toBe('string')
        expect(typeof get(d.home, `home.plan.status.${st}`), st).toBe('string')
        expect(typeof get(d.mastery, `plan.status.${st}`), st).toBe('string')
      }
      for (const st of ['reached', 'upcoming', 'overdue']) {
        expect(typeof get(d.bench, `status.${st}`), st).toBe('string')
      }
    })
  }
  it('the tiny delta reads without a plus sign', () => {
    expect(String(get(enRes, 'zoom.deltaTiny'))).not.toContain('+')
    expect(String(get(zhRes, 'zoom.deltaTiny'))).not.toContain('+')
  })
})
