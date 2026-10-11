// DAT-08: the preload-bridge transport and the appearance derived from prefs.
import { describe, expect, it, vi } from 'vitest'
import { EMPTY_PREFS } from './mirror'
import { appearanceFromPrefs } from './appearance'
import { fromSaveData } from '@core/store/doc'
import { rolledSec, streakOf } from '@core/store/derive'
import { RULES } from '@shared/constants'
import { createDevTransport } from '../dev/devTransport'
import { electronTransport, hasBridge } from './transport'

const win = (iwbam: unknown): Window => ({ iwbam }) as unknown as Window

describe('DAT-08 electronTransport', () => {
  it('detects the bridge by its invoke function', () => {
    expect(hasBridge(win(undefined))).toBe(false)
    expect(hasBridge(win({ ping: () => 1 }))).toBe(false)
    expect(hasBridge(win({ invoke: () => 1 }))).toBe(true)
  })

  it('forwards invoke, on and ping to window.iwbam', async () => {
    const off = vi.fn()
    const bridge = {
      invoke: vi.fn(() => Promise.resolve('r')),
      on: vi.fn(() => off),
      ping: vi.fn(() => Promise.resolve('pong'))
    }
    const t = electronTransport(win(bridge))
    expect(await t.invoke('core:snapshot', undefined)).toBe('r')
    expect(bridge.invoke).toHaveBeenCalledWith('core:snapshot', undefined)
    const cb = vi.fn()
    expect(t.on('app:notice', cb)).toBe(off)
    expect(bridge.on).toHaveBeenCalledWith('app:notice', cb)
    expect(await t.ping()).toBe('pong')
  })

  it('throws without the bridge', () => {
    expect(() => electronTransport(win({ invoke: () => 1 }))).toThrow(/not available/)
    expect(() => electronTransport(win(undefined))).toThrow(/not available/)
  })
})

describe('DAT-08 appearanceFromPrefs', () => {
  it('resolves auto through Steam, then the OS locale', () => {
    expect(appearanceFromPrefs(EMPTY_PREFS, 'schinese', 'en-US').lang).toBe('zh-CN')
    expect(appearanceFromPrefs(EMPTY_PREFS, null, 'zh-TW').lang).toBe('zh-CN')
    expect(appearanceFromPrefs({ ...EMPTY_PREFS, language: 'en' }, 'schinese', 'zh').lang).toBe(
      'en'
    )
    expect(
      appearanceFromPrefs({ ...EMPTY_PREFS, theme: 'dark', uiScale: 1.5 }, null, 'en')
    ).toMatchObject({
      theme: 'dark',
      uiScale: 1.5
    })
  })

  it('includes skin and readableText in the appearance', () => {
    const prefs = { ...EMPTY_PREFS, skin: 'pixel' as const, readableText: true }
    const a = appearanceFromPrefs(prefs, null, 'en')
    expect(a.skin).toBe('pixel')
    expect(a.readableText).toBe(true)
  })

  it('resolves an unbuilt skin to pixel', () => {
    const prefs = { ...EMPTY_PREFS, skin: 'summit' as const, readableText: false }
    const a = appearanceFromPrefs(prefs, null, 'en')
    expect(a.skin).toBe('pixel')
    expect(a.readableText).toBe(false)
  })
})

describe('DAT-08 dev transport pinned clock', () => {
  it('AI has 982,920 rolled seconds, chain 7, best 24', async () => {
    const NOW = '2026-10-05T14:20:00Z'
    const t = createDevTransport({ demo: true, now: NOW, tz: 0 })
    const snap = await t.invoke('core:snapshot', undefined)
    const doc = fromSaveData(snap.doc)
    expect(rolledSec(doc, 'demo-m1')).toBe(982_920)
    const st = streakOf(doc, Date.parse(NOW), RULES)
    expect(st.current).toBe(7)
    expect(st.best).toBe(24)
  })
})
