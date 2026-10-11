// R8a review: every dynamic key family of the celebration and Results copy resolves in both languages.
import { describe, expect, it } from 'vitest'
import { BADGE_IDS, MATERIAL_IDS } from '@shared/materials'
import en from '@shared/locales/en/materials.json'
import zh from '@shared/locales/zh-CN/materials.json'
import enCel from '@shared/locales/en/celebrations.json'
import zhCel from '@shared/locales/zh-CN/celebrations.json'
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
