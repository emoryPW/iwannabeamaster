import { describe, expect, it } from 'vitest'
import { TIMER_MESSAGE_KEY_LIST } from '../timer'
import { MAIN_RESOURCES, createMainI18n, createNotificationPort } from './i18n'

const keysOf = (tree: unknown, prefix = ''): string[] =>
  typeof tree === 'string'
    ? [prefix]
    : Object.entries(tree as Record<string, unknown>).flatMap(([k, v]) =>
        keysOf(v, prefix ? `${prefix}.${k}` : k)
      )

describe('main.json', () => {
  it('contains every key of TIMER_MESSAGE_KEYS in en and zh-CN', () => {
    expect(TIMER_MESSAGE_KEY_LIST.length).toBe(12)
    for (const lng of ['en', 'zh-CN'] as const) {
      const i18n = createMainI18n(lng)
      for (const key of TIMER_MESSAGE_KEY_LIST) expect(i18n.has(key), `${lng} ${key}`).toBe(true)
    }
  })
  it('has identical keys and placeholders in en and zh-CN', () => {
    const en = keysOf(MAIN_RESOURCES.en).sort()
    expect(keysOf(MAIN_RESOURCES['zh-CN']).sort()).toEqual(en)
    const en18 = createMainI18n('en')
    const zh18 = createMainI18n('zh-CN')
    const names = (s: string): string[] => [...s.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1] ?? '')
    for (const k of en) expect(names(zh18.t(k)).sort()).toEqual(names(en18.t(k)).sort())
  })
})

describe('createMainI18n', () => {
  it('interpolates, switches language and falls back to the key', () => {
    const i18n = createMainI18n('en')
    expect(i18n.t('dialog.restoreBackup.message', { name: 'x.json' })).toContain('x.json')
    expect(i18n.t('dialog.restoreBackup.message')).toContain('{{name}}')
    expect(i18n.t('nope.missing')).toBe('nope.missing')
    expect(i18n.t('timer')).toBe('timer')
    i18n.setLang('zh-CN')
    expect(i18n.lang).toBe('zh-CN')
    expect(i18n.t('quit.keep')).toBe('继续练习')
  })
  it('falls back to English for a key the language lacks', () => {
    const i18n = createMainI18n('zh-CN', { en: { a: 'A' }, 'zh-CN': {} })
    expect(i18n.t('a')).toBe('A')
  })
})

describe('NotificationPort', () => {
  const make = (muted = false) => {
    const shown: [string, string][] = []
    let refreshed = 0
    const port = createNotificationPort({
      i18n: createMainI18n('en'),
      show: (t, b) => void shown.push([t, b]),
      nodeTitle: (id) => (id === 'n1' ? 'Piano' : null),
      muted: () => muted,
      refresh: () => void refreshed++
    })
    return { port, shown, refreshed: () => refreshed }
  }
  it('shows localized text with the node title and minutes', () => {
    const r = make()
    r.port.notify({
      titleKey: 'timer.recovered.title',
      bodyKey: 'timer.recovered.body',
      params: { nodeId: 'n1', sec: 1500 }
    })
    expect(r.shown).toEqual([['Timer recovered', expect.stringContaining('25 min on Piano')]])
    expect(r.refreshed()).toBe(1)
  })
  it('says less than a minute for a recovery under 60 s, in both languages', () => {
    const r = make()
    const n = {
      titleKey: 'timer.recovered.title',
      bodyKey: 'timer.recovered.body',
      params: { nodeId: 'n1', sec: 15 }
    }
    r.port.notify(n)
    expect(r.shown[0]?.[1]).toBe(
      'The app closed unexpectedly. Less than a minute on Piano was saved.'
    )
    const zh = createMainI18n('zh-CN')
    expect(zh.t('timer.recovered.bodyShort', { node: 'Piano' })).toContain('不到一分钟')
    r.port.notify({ ...n, params: { nodeId: 'n1', sec: 59 } })
    expect(r.shown[1]?.[1]).toContain('Less than a minute')
    r.port.notify({ ...n, params: { nodeId: 'n1', sec: 60 } })
    expect(r.shown[2]?.[1]).toContain('1 min on Piano')
  })
  it('copes with an unknown node and no seconds', () => {
    const r = make()
    r.port.notify({ titleKey: 'timer.clockSkew.title', bodyKey: 'timer.slept.body', params: {} })
    expect(r.shown[0]?.[0]).toBe('Check your clock')
  })
  it('stays silent in quiet mode', () => {
    const r = make(true)
    r.port.notify({ titleKey: 'timer.chime.title', bodyKey: 'timer.chime.body', params: {} })
    expect(r.shown).toEqual([])
  })
})
