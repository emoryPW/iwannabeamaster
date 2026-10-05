// Window and session hardening (PLAN 4.6): navigation blocked, window.open denied, permissions denied, CSP verified.
import { isAllowedExternal } from '../ipc'

/** Directives the page's CSP must carry (PLAN 4.6). The dev server adds origins on top, never removes these. */
export const REQUIRED_CSP: Readonly<Record<string, string>> = {
  'default-src': "'self'",
  'object-src': "'none'",
  'base-uri': "'none'"
}

export function extractCsp(html: string): string | null {
  const m =
    /<meta\s[^>]*http-equiv\s*=\s*["']Content-Security-Policy["'][^>]*content\s*=\s*"([^"]*)"/i.exec(
      html
    ) ??
    /<meta\s[^>]*content\s*=\s*"([^"]*)"[^>]*http-equiv\s*=\s*["']Content-Security-Policy["']/i.exec(
      html
    )
  return m?.[1] ?? null
}

/** Problems in the CSP of an HTML page (empty means it is acceptable). */
export function checkCsp(html: string): string[] {
  const csp = extractCsp(html)
  if (csp === null) return ['no Content-Security-Policy meta tag']
  const directives = new Map<string, string>()
  for (const part of csp.split(';')) {
    const [name, ...rest] = part.trim().split(/\s+/)
    if (name) directives.set(name, rest.join(' '))
  }
  const problems: string[] = []
  for (const [name, value] of Object.entries(REQUIRED_CSP)) {
    if (directives.get(name) !== value) problems.push(`${name} must be ${value}`)
  }
  const script = directives.get('script-src') ?? ''
  if (!script.split(' ').includes("'self'")) problems.push("script-src must contain 'self'")
  if (script.includes("'unsafe-eval'")) problems.push("script-src must not allow 'unsafe-eval'")
  return problems
}

export interface NavEvent {
  preventDefault(): void
}

/** The part of `webContents` that hardening touches. */
export interface ContentsLike {
  on(event: 'will-navigate' | 'will-redirect', cb: (e: NavEvent, url: string) => void): unknown
  on(event: 'will-attach-webview', cb: (e: NavEvent) => void): unknown
  setWindowOpenHandler(cb: (details: { url: string }) => { action: 'deny' }): unknown
}

export interface SessionLike {
  setPermissionRequestHandler(
    cb: (wc: unknown, permission: string, callback: (granted: boolean) => void) => void
  ): void
  setPermissionCheckHandler(cb: () => boolean): void
}

export interface HardenOptions {
  isAppUrl(url: string): boolean
  openExternal(url: string): void
}

/** Only the app's own pages may load; allow-listed https links go to the system browser, nothing else opens. */
export function hardenContents(contents: ContentsLike, o: HardenOptions): void {
  const block = (e: NavEvent, url: string): void => {
    if (!o.isAppUrl(url)) e.preventDefault()
  }
  contents.on('will-navigate', block)
  contents.on('will-redirect', block)
  contents.on('will-attach-webview', (e) => e.preventDefault())
  contents.setWindowOpenHandler(({ url }) => {
    const external = isAllowedExternal(url)
    if (external !== null) o.openExternal(external.href)
    return { action: 'deny' }
  })
}

export function denyPermissions(session: SessionLike): void {
  session.setPermissionRequestHandler((_wc, _permission, callback) => callback(false))
  session.setPermissionCheckHandler(() => false)
}
