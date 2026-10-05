import { describe, expect, it } from 'vitest'
import { isAllowedExternal } from './system'
import { makeIpcRig } from './testkit'

describe('IPC-06 system channels', () => {
  it('opens only the three known folders', async () => {
    const r = await makeIpcRig()
    expect(await r.invoke('system:openPath', { target: 'logs' })).toEqual({ ok: true, value: null })
    expect(r.shellCalls).toEqual(['path:/ud/logs'])
    expect(await r.invoke('system:openPath', { target: '/etc' })).toMatchObject({
      code: 'INVALID_INPUT'
    })
    r.deps.shell.openPath = () => Promise.resolve('no app')
    expect(await r.invoke('system:openPath', { target: 'data' })).toMatchObject({
      code: 'INTERNAL'
    })
  })

  it('opens https links to the allow-listed hosts only', async () => {
    const r = await makeIpcRig()
    expect(
      await r.invoke('system:openExternal', { url: 'https://store.steampowered.com/app/480' })
    ).toEqual({ ok: true, value: null })
    expect(r.shellCalls).toEqual(['url:https://store.steampowered.com/app/480'])
    for (const url of [
      'http://store.steampowered.com/',
      'https://evil.example/',
      'https://store.steampowered.com.evil.example/',
      'https://user:pw@steamcommunity.com/',
      'https://steamcommunity.com:8443/',
      'file:///etc/passwd',
      'javascript:alert(1)',
      'nonsense'
    ]) {
      expect(await r.invoke('system:openExternal', { url })).toMatchObject({ ok: false })
    }
    expect(await r.invoke('system:openExternal', {})).toMatchObject({ code: 'INVALID_INPUT' })
    expect(r.shellCalls).toHaveLength(1)
    expect(isAllowedExternal('https://steamcommunity.com/x')?.hostname).toBe('steamcommunity.com')
  })

  it('sets the zoom within the UI scale bounds', async () => {
    const r = await makeIpcRig()
    expect(await r.invoke('system:setZoom', { factor: 1.25 })).toEqual({ ok: true, value: null })
    expect(r.shellCalls).toEqual(['zoom:1.25'])
    for (const factor of [0, 5, Number.NaN, '2'])
      expect(await r.invoke('system:setZoom', { factor })).toMatchObject({ code: 'INVALID_INPUT' })
  })
})

describe('IPC-07 lifecycle', () => {
  it('dispose removes the handlers and stops the broadcasts', async () => {
    const r = await makeIpcRig()
    r.handle.dispose()
    expect(r.handlers.size).toBe(0)
    r.sent.length = 0
    r.store.execute({ t: 'mastery.create', title: 'Plain', lang: 'en' })
    expect(r.sent).toEqual([])
  })

  it('publishes timer views, steam status and notices', async () => {
    const r = await makeIpcRig()
    r.handle.publishTimerView({ kind: 'idle' })
    r.handle.publishSteamStatus(r.deps.steam.status())
    r.handle.publishNotice('storage', { message: 'x' })
    expect(r.sent.map((s) => s.ev)).toEqual(['timer:view', 'steam:status', 'app:notice'])
    const snap = (await r.invoke('core:snapshot')) as { notices: unknown[] }
    expect(snap.notices).toHaveLength(1)
  })

  it('refuses mutations while readonly', async () => {
    const r = await makeIpcRig()
    Object.defineProperty(r.deps.repo, 'isReadonly', { get: () => true })
    expect(await r.dispatch({ t: 'mastery.create', title: 'Plain', lang: 'en' })).toMatchObject({
      code: 'READONLY'
    })
    expect(
      await r.dispatch({ t: 'timer.start', nodeId: 'node-1', mode: 'stopwatch' })
    ).toMatchObject({
      code: 'READONLY'
    })
  })
})
