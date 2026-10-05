import { describe, expect, it } from 'vitest'
import { assertNotRealUserData, realUserDataDirs, resolveDirs } from './paths'

describe('resolveDirs', () => {
  it('macOS layout, packaged', () => {
    const d = resolveDirs({
      platform: 'darwin',
      appData: '/Users/me/Library/Application Support',
      env: {}
    })
    expect(d).toEqual({
      userData: '/Users/me/Library/Application Support/IWannaBeAMaster',
      saves: '/Users/me/Library/Application Support/IWannaBeAMaster/saves',
      backups: '/Users/me/Library/Application Support/IWannaBeAMaster/backups',
      corrupt: '/Users/me/Library/Application Support/IWannaBeAMaster/corrupt',
      logs: '/Users/me/Library/Application Support/IWannaBeAMaster/logs',
      chromium: '/Users/me/Library/Application Support/IWannaBeAMaster/chromium'
    })
  })

  it('Windows layout with a non-ASCII path with spaces', () => {
    const appData = 'C:\\Users\\测试 用户\\AppData\\Roaming'
    const d = resolveDirs({ platform: 'win32', appData, env: {} })
    expect(d.userData).toBe('C:\\Users\\测试 用户\\AppData\\Roaming\\IWannaBeAMaster')
    expect(d.saves).toBe('C:\\Users\\测试 用户\\AppData\\Roaming\\IWannaBeAMaster\\saves')
    expect(d.chromium).toBe('C:\\Users\\测试 用户\\AppData\\Roaming\\IWannaBeAMaster\\chromium')
    expect(d.logs.endsWith('\\logs')).toBe(true)
  })

  it('unpackaged adds -dev; IWBAM_USER_DATA overrides', () => {
    expect(
      resolveDirs({ platform: 'darwin', appData: '/a', env: {}, packaged: false }).userData
    ).toBe('/a/IWannaBeAMaster-dev')
    const o = resolveDirs({
      platform: 'win32',
      appData: 'C:\\x',
      env: { IWBAM_USER_DATA: 'D:\\tmp\\数据 x\\' },
      packaged: false
    })
    expect(o.userData).toBe('D:\\tmp\\数据 x\\')
    expect(o.backups).toBe('D:\\tmp\\数据 x\\backups')
    expect(
      resolveDirs({ platform: 'linux', appData: '/a', env: { IWBAM_USER_DATA: '' } }).userData
    ).toBe('/a/IWannaBeAMaster')
  })
})

describe('assertNotRealUserData', () => {
  const ctx = { platform: 'darwin' as const, appData: '/Users/me/Library/Application Support' }
  it('refuses the real directory, dev or not, and anything inside it', () => {
    for (const real of realUserDataDirs(ctx)) {
      expect(() =>
        assertNotRealUserData(resolveDirs({ ...ctx, env: { IWBAM_USER_DATA: real } }), ctx)
      ).toThrow(/real user data/)
    }
    const inside = resolveDirs({
      ...ctx,
      env: { IWBAM_USER_DATA: '/Users/me/Library/Application Support/IWannaBeAMaster/saves' }
    })
    expect(() => assertNotRealUserData(inside, ctx)).toThrow()
  })

  it('refuses case-insensitively on Windows and accepts a temp directory', () => {
    const w = { platform: 'win32' as const, appData: 'C:\\Users\\测试 用户\\AppData\\Roaming' }
    const bad = resolveDirs({
      ...w,
      env: { IWBAM_USER_DATA: 'c:\\users\\测试 用户\\appdata\\roaming\\iwannabeamaster' }
    })
    expect(() => assertNotRealUserData(bad, w)).toThrow()
    const ok = resolveDirs({ ...w, env: { IWBAM_USER_DATA: 'C:\\Temp\\t1' } })
    expect(assertNotRealUserData(ok, w)).toBe(ok)
    const mac = resolveDirs({ ...ctx, env: { IWBAM_USER_DATA: '/tmp/t1' } })
    expect(assertNotRealUserData(mac, ctx)).toBe(mac)
  })

  it('refuses case and normalization variants on macOS', () => {
    const bad = resolveDirs({
      ...ctx,
      env: { IWBAM_USER_DATA: '/users/me/library/application support/IWANNABEAMASTER' }
    })
    expect(() => assertNotRealUserData(bad, ctx)).toThrow(/real user data/)
  })
})

describe('relative override', () => {
  it('is rejected with a clear error', () => {
    expect(() =>
      resolveDirs({ platform: 'linux', appData: '/a', env: { IWBAM_USER_DATA: './tmp-profile' } })
    ).toThrow(/absolute/)
  })
})
