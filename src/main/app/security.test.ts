import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  checkCsp,
  denyPermissions,
  extractCsp,
  hardenContents,
  type ContentsLike,
  type NavEvent,
  type SessionLike
} from './security'

const index = readFileSync(join(__dirname, '../../renderer/index.html'), 'utf8')

function fakeContents() {
  const listeners = new Map<string, (e: NavEvent, url: string) => void>()
  let open: ((d: { url: string }) => { action: 'deny' }) | null = null
  const contents: ContentsLike = {
    on: (event: string, cb: (e: NavEvent, url: string) => void) => {
      listeners.set(event, cb)
    },
    setWindowOpenHandler: (cb) => void (open = cb)
  }
  const navigate = (event: string, url: string): boolean => {
    let prevented = false
    listeners.get(event)?.({ preventDefault: () => void (prevented = true) }, url)
    return prevented
  }
  return { contents, navigate, openWindow: (url: string) => open?.({ url }) }
}

describe('CSP check (PLAN 4.6)', () => {
  it('accepts the shipped index.html', () => {
    expect(checkCsp(index)).toEqual([])
    expect(extractCsp(index)).toContain("default-src 'self'")
  })
  it('rejects a missing, loosened or eval-enabled policy', () => {
    expect(checkCsp('<html></html>')).toEqual(['no Content-Security-Policy meta tag'])
    const loose = `<meta http-equiv="Content-Security-Policy" content="default-src *; script-src 'unsafe-eval'">`
    const problems = checkCsp(loose)
    expect(problems).toContain("default-src must be 'self'")
    expect(problems).toContain("script-src must contain 'self'")
    expect(problems).toContain("script-src must not allow 'unsafe-eval'")
    expect(problems.some((p) => p.startsWith('object-src'))).toBe(true)
  })
  it('reads the attributes in either order', () => {
    const html = `<meta content="default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'" http-equiv="Content-Security-Policy">`
    expect(checkCsp(html)).toEqual([])
  })
})

describe('window hardening', () => {
  const isAppUrl = (u: string): boolean => u.startsWith('file:///app/')

  it('blocks navigation and redirects away from the app', () => {
    const f = fakeContents()
    hardenContents(f.contents, { isAppUrl, openExternal: () => undefined })
    expect(f.navigate('will-navigate', 'https://evil.example/')).toBe(true)
    expect(f.navigate('will-redirect', 'https://evil.example/')).toBe(true)
    expect(f.navigate('will-navigate', 'file:///app/renderer/index.html#/home')).toBe(false)
    expect(f.navigate('will-attach-webview', '')).toBe(true)
  })

  it('denies window.open and sends only allow-listed https links to the browser', () => {
    const f = fakeContents()
    const opened: string[] = []
    hardenContents(f.contents, { isAppUrl, openExternal: (u) => void opened.push(u) })
    expect(f.openWindow('https://evil.example/')).toEqual({ action: 'deny' })
    expect(f.openWindow('http://store.steampowered.com/app/1')).toEqual({ action: 'deny' })
    expect(f.openWindow('https://store.steampowered.com/app/1')).toEqual({ action: 'deny' })
    expect(opened).toEqual(['https://store.steampowered.com/app/1'])
  })

  it('denies every permission request and check', () => {
    let request: Parameters<SessionLike['setPermissionRequestHandler']>[0] | null = null
    let check: (() => boolean) | null = null
    denyPermissions({
      setPermissionRequestHandler: (cb) => void (request = cb),
      setPermissionCheckHandler: (cb) => void (check = cb)
    })
    const answers: boolean[] = []
    ;(request as unknown as (...a: unknown[]) => void)(null, 'media', (g: boolean) =>
      answers.push(g)
    )
    expect(answers).toEqual([false])
    expect((check as unknown as () => boolean)()).toBe(false)
  })
})
