import { describe, expect, it } from 'vitest'
import {
  formatDate,
  formatDuration,
  formatHours,
  formatMinutes,
  formatNumber,
  formatPercent,
  formatTime,
  matchLanguage,
  pluralCategory,
  resolveLanguage
} from './index'

const EN = { h: 'h', min: 'min' }
const ZH = { h: '小时', min: '分钟' }

describe('I18N-LANG resolveLanguage', () => {
  it('the player setting wins over Steam and the system', () => {
    expect(resolveLanguage('en', 'schinese', 'zh-CN')).toBe('en')
    expect(resolveLanguage('zh-CN', 'english', 'en-US')).toBe('zh-CN')
  })
  it('auto falls to Steam, then the system locale, then English', () => {
    expect(resolveLanguage('auto', 'schinese', 'en-US')).toBe('zh-CN')
    expect(resolveLanguage('auto', 'english', 'zh-CN')).toBe('en')
    expect(resolveLanguage('auto', 'french', 'zh-CN')).toBe('zh-CN')
    expect(resolveLanguage('auto', null, 'en_GB')).toBe('en')
    expect(resolveLanguage('auto', undefined, 'fr-FR')).toBe('en')
    expect(resolveLanguage(undefined, '', '')).toBe('en')
  })
  it('any Chinese variant gives zh-CN until zh-Hant ships', () => {
    for (const tag of ['zh', 'zh-TW', 'zh-HK', 'zh_Hant_TW', 'tchinese', 'schinese', 'ZH-cn']) {
      expect(resolveLanguage('auto', null, tag)).toBe('zh-CN')
      expect(matchLanguage(tag)).toBe('zh-CN')
    }
    expect(resolveLanguage('zh-TW', null, 'en')).toBe('zh-CN')
  })
  it('an unknown setting is ignored', () => {
    expect(resolveLanguage('klingon', 'schinese', null)).toBe('zh-CN')
  })
})

describe('I18N-FMT formats', () => {
  it('formats numbers per language', () => {
    expect(formatNumber('en', 1234567.5)).toBe('1,234,567.5')
    expect(formatNumber('zh-CN', 10000)).toBe('10,000')
    expect(formatPercent('en', 0.256)).toBe('26%')
    expect(formatPercent('en', 0.256, 1)).toBe('25.6%')
  })
  it('formats durations with injected unit words', () => {
    expect(formatDuration('en', 1000, EN)).toBe('16 h 40 min')
    expect(formatDuration('zh-CN', 1000, ZH)).toBe('16 小时 40 分钟')
    expect(formatDuration('en', 120, EN)).toBe('2 h')
    expect(formatDuration('en', 45.4, EN)).toBe('45 min')
    expect(formatDuration('en', 0, EN)).toBe('0 min')
    expect(formatDuration('en', -5, EN)).toBe('0 min')
    expect(formatMinutes('en', 1000, EN)).toBe('1,000 min')
    expect(formatHours('en', 90, EN)).toBe('1.5 h')
    expect(formatHours('zh-CN', 60000, ZH)).toBe('1,000 小时')
  })
  it('formats dates in the given zone, not the host zone', () => {
    const at = Date.UTC(2026, 2, 1, 23, 30)
    expect(formatDate('en', at, 0, 'long')).toBe('March 1, 2026')
    expect(formatDate('en', at, 120, 'long')).toBe('March 2, 2026')
    expect(formatDate('zh-CN', at, 0, 'long')).toBe('2026年3月1日')
    expect(formatDate('en', at)).toBe('Mar 1, 2026')
    expect(formatTime('en', at, 0)).toBe('23:30')
    expect(formatTime('zh-CN', at, 90)).toBe('01:00')
  })
  it('selects plural categories per language', () => {
    expect(pluralCategory('en', 1)).toBe('one')
    expect(pluralCategory('en', 2)).toBe('other')
    expect(pluralCategory('zh-CN', 1)).toBe('other')
  })
})
