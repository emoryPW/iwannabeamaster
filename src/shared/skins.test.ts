// SKN-01, SKN-02, SKN-02b: skin contract tests for src/shared/skins.ts.
import { describe, expect, it } from 'vitest'
import { ICON_NAMES } from './iconNames'
import {
  BUILT_SKINS,
  DEFAULT_SKIN,
  isSkin,
  resolveSkin,
  PICKER_SKINS,
  SKIN_META,
  SKIN_PREVIEW,
  SKINS,
  themeSelectable,
  zoomFor
} from './skins'

describe('skins.ts', () => {
  it('isSkin', () => {
    expect(isSkin('pixel')).toBe(true)
    expect(isSkin('summit')).toBe(true)
    expect(isSkin('card-album')).toBe(true)
    expect(isSkin('guild-forge')).toBe(true)
    expect(isSkin('classic')).toBe(true)
    expect(isSkin('zzz')).toBe(false)
    expect(isSkin(42)).toBe(false)
    expect(isSkin(null)).toBe(false)
    expect(isSkin(undefined)).toBe(false)
  })

  it('SKIN_META has a row for every id', () => {
    for (const id of SKINS) {
      expect(SKIN_META[id]).toBeDefined()
      expect(SKIN_META[id].grain).toMatch(/^(pixel|smooth)$/)
      expect(SKIN_META[id].themes.length).toBeGreaterThanOrEqual(1)
      expect(SKIN_META[id].background).toMatch(/^#[0-9A-Fa-f]{6}$/)
    }
  })

  it('v3 ids are known; the picker lists the lineup without summit and guild-forge', () => {
    for (const id of ['danqing', 'tabletop', 'card-album', 'summit', 'guild-forge'])
      expect(isSkin(id)).toBe(true)
    for (const id of ['summit', 'guild-forge']) expect(resolveSkin(id)).toBe('pixel')
    expect(resolveSkin('danqing')).toBe('danqing')
    expect(resolveSkin('tabletop')).toBe('tabletop')
    expect(resolveSkin('card-album')).toBe('card-album')
    expect(PICKER_SKINS).toEqual(['pixel', 'ukiyoe', 'danqing', 'tabletop', 'card-album'])
    expect(SKIN_META.ukiyoe).toEqual({ grain: 'smooth', themes: ['light'], background: '#F5EBDD' })
    expect(SKIN_META.danqing.themes).toEqual(['light'])
    expect(SKIN_META.tabletop.themes).toEqual(['light'])
    expect(SKIN_META['card-album'].themes).toEqual(['dark'])
    expect(SKIN_META.danqing.background).toBe('#EFE3C8')
    expect(SKIN_META.tabletop.background).toBe('#E9DDC3')
    expect(SKIN_META['card-album'].background).toBe('#1F2733')
    for (const id of PICKER_SKINS)
      expect(SKIN_PREVIEW[id as keyof typeof SKIN_PREVIEW]).toHaveLength(3)
  })

  it('BUILT_SKINS is [pixel, ukiyoe, danqing, tabletop, card-album]', () => {
    expect(BUILT_SKINS).toEqual(['pixel', 'ukiyoe', 'danqing', 'tabletop', 'card-album'])
  })

  it('resolveSkin: summit and zzz resolve to pixel', () => {
    expect(resolveSkin('summit')).toBe('pixel')
    expect(resolveSkin('zzz')).toBe('pixel')
  })

  it('resolveSkin: pixel resolves to pixel', () => {
    expect(resolveSkin('pixel')).toBe('pixel')
  })

  it('resolveSkin with a custom built list', () => {
    expect(resolveSkin('classic', ['pixel', 'classic'])).toBe('classic')
    expect(resolveSkin('summit', ['pixel', 'classic'])).toBe(DEFAULT_SKIN)
  })

  it('zoomFor: pixel gives 1 regardless of uiScale', () => {
    expect(zoomFor('pixel', 1.5)).toBe(1)
    expect(zoomFor('pixel', 2)).toBe(1)
    expect(zoomFor('pixel', 0.8)).toBe(1)
  })

  it('zoomFor: classic is not built, so it resolves to pixel and gives 1', () => {
    expect(zoomFor('classic', 1.5)).toBe(1)
  })

  it('zoomFor: classic with a custom built list that includes classic gives uiScale', () => {
    expect(zoomFor('classic', 1.5, ['pixel', 'classic'])).toBe(1.5)
  })

  it('themeSelectable: pixel is false (dark only)', () => {
    expect(themeSelectable('pixel')).toBe(false)
  })

  it('themeSelectable: classic with a custom built list is true (light and dark)', () => {
    expect(themeSelectable('classic', ['pixel', 'classic'])).toBe(true)
  })

  it('themeSelectable: classic without being built resolves to pixel (false)', () => {
    expect(themeSelectable('classic')).toBe(false)
  })
})

describe('iconNames smoke', () => {
  it('ICON_NAMES has 117 unique entries', () => {
    expect(ICON_NAMES).toHaveLength(117)
    expect(new Set(ICON_NAMES).size).toBe(117)
  })

  it('contains representative names', () => {
    expect(ICON_NAMES).toContain('ui.led.down')
    expect(ICON_NAMES).toContain('region.11')
  })
})
