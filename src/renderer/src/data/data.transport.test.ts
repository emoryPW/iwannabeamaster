// DAT-08: the preload-bridge transport and the appearance derived from prefs.
import { describe, expect, it, vi } from 'vitest'
import { EMPTY_PREFS } from './mirror'
import { appearanceFromPrefs } from './appearance'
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
})
