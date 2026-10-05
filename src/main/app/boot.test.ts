import { describe, expect, it } from 'vitest'
import { OfflineSteamAdapter } from '../steam'
import { APP_USER_MODEL_ID, boot, shouldRestartViaSteam, type BootOptions } from './boot'

function rig(over: Partial<BootOptions> & { lock?: boolean; restart?: boolean } = {}) {
  const steps: string[] = []
  const second: (() => void)[] = []
  const adapter = new OfflineSteamAdapter()
  adapter.restartIfNeeded = () => (steps.push('restartIfNeeded'), over.restart === true)
  const opts: BootOptions = {
    app: {
      setPath: (n) => void steps.push(`setPath:${n}`),
      requestSingleInstanceLock: () => (steps.push('requestLock'), over.lock !== false),
      onSecondInstance: (cb) => void second.push(cb),
      whenReady: () => (steps.push('whenReady'), Promise.resolve()),
      quit: () => void steps.push('quit'),
      setAppUserModelId: (id) => void steps.push(`aumid:${id}`)
    },
    adapter,
    platform: 'darwin',
    isPackaged: false,
    release: false,
    appId: 480,
    steamMode: 'mock',
    argv: [],
    paths: { userData: '/ud', sessionData: '/ud' },
    focusWindow: () => void steps.push('focus'),
    onReady: () => (steps.push('onReady'), Promise.resolve()),
    ...over
  }
  return { opts, steps, second }
}

describe('boot order (PLAN 7.2)', () => {
  it('sets paths, then takes the lock, then waits for ready, then starts', async () => {
    const r = rig()
    expect(await boot(r.opts)).toBe('started')
    expect(r.steps).toEqual([
      'setPath:userData',
      'setPath:sessionData',
      'requestLock',
      'whenReady',
      'onReady'
    ])
  })

  it('TMR-10 a second instance is denied, quits at once and the first window is focused', async () => {
    const first = rig()
    await boot(first.opts)
    const denied = rig({ lock: false })
    expect(await boot(denied.opts)).toBe('second-instance')
    expect(denied.steps).toEqual(['setPath:userData', 'setPath:sessionData', 'requestLock', 'quit'])
    // The running instance gets the `second-instance` event and focuses its window.
    first.second.forEach((cb) => cb())
    expect(first.steps).toContain('focus')
  })

  it('asks Steam to restart a packaged release before the lock, and quits when it says so', async () => {
    const r = rig({ release: true, isPackaged: true, steamMode: 'real', restart: true })
    expect(await boot(r.opts)).toBe('steam-restart')
    expect(r.steps).toEqual(['setPath:userData', 'setPath:sessionData', 'restartIfNeeded', 'quit'])
  })

  it('checks restartIfNeeded before the lock when Steam does not restart the game', async () => {
    const r = rig({ release: true, isPackaged: true, steamMode: 'auto' })
    await boot(r.opts)
    expect(r.steps.indexOf('restartIfNeeded')).toBeLessThan(r.steps.indexOf('requestLock'))
  })

  it('never restarts in dev, with a mock, or with --no-steam-restart', () => {
    const base = { release: true, isPackaged: true, steamMode: 'real', argv: [] as string[] }
    expect(shouldRestartViaSteam(base)).toBe(true)
    expect(shouldRestartViaSteam({ ...base, release: false })).toBe(false)
    expect(shouldRestartViaSteam({ ...base, isPackaged: false })).toBe(false)
    expect(shouldRestartViaSteam({ ...base, steamMode: 'mock' })).toBe(false)
    expect(shouldRestartViaSteam({ ...base, argv: ['--no-steam-restart'] })).toBe(false)
  })

  it('sets the Windows AppUserModelId before ready, and only on Windows', async () => {
    const win = rig({ platform: 'win32' })
    await boot(win.opts)
    expect(win.steps).toContain(`aumid:${APP_USER_MODEL_ID}`)
    expect(APP_USER_MODEL_ID).toBe('com.iwannabeamaster.app')
    expect(win.steps.indexOf(`aumid:${APP_USER_MODEL_ID}`)).toBeLessThan(
      win.steps.indexOf('whenReady')
    )
    const mac = rig({ platform: 'darwin' })
    await boot(mac.opts)
    expect(mac.steps.some((s) => s.startsWith('aumid'))).toBe(false)
  })

  it('keeps the default paths when none are given and reports steps through trace', async () => {
    const traced: string[] = []
    const r = rig({ paths: null, trace: (s) => void traced.push(s) })
    await boot(r.opts)
    expect(r.steps.some((s) => s.startsWith('setPath'))).toBe(false)
    expect(traced).toEqual(['lock', 'ready', 'started'])
  })
})
