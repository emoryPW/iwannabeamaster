import { describe, expect, it } from 'vitest'
import type { Skin } from '@shared/skins'
import { resolveSkin, SKIN_META, zoomFor } from '@shared/skins'
import type { NavEvent } from './security'
import {
  APP_TITLE,
  createMainWindow,
  windowUrl,
  type WindowLike,
  type WindowOptions
} from './window'

describe('windowUrl', () => {
  const base = { packaged: false, indexPath: '/app/renderer/index.html' }
  it('uses the dev server only when unpackaged and appends IWBAM_START_HASH', () => {
    expect(windowUrl({ ...base, devUrl: 'http://localhost:5173/' })).toBe('http://localhost:5173/')
    expect(windowUrl({ ...base, devUrl: 'http://localhost:5173/', startHash: '#/plan' })).toBe(
      'http://localhost:5173/#/plan'
    )
    expect(windowUrl({ ...base, packaged: true, devUrl: 'http://localhost:5173/' })).toBe(
      'file:///app/renderer/index.html'
    )
    expect(windowUrl({ ...base, startHash: '/mastery/demo-m1?demo=1' })).toBe(
      'file:///app/renderer/index.html#/mastery/demo-m1?demo=1'
    )
  })
})

function fakeWindow() {
  const calls: string[] = []
  const sent: [string, unknown][] = []
  const once = new Map<string, () => void>()
  const on = new Map<string, (e: NavEvent) => void>()
  let destroyed = false
  let minimized = false
  let created: Record<string, unknown> = {}
  const win = {
    webContents: {
      on: () => undefined,
      setWindowOpenHandler: () => undefined,
      send: (c: string, p: unknown) => void sent.push([c, p]),
      setZoomFactor: (f: number) => void calls.push(`zoom:${f}`),
      isDestroyed: () => destroyed
    },
    once: (e: string, cb: () => void) => void once.set(e, cb),
    on: (e: string, cb: (x: NavEvent) => void) => void on.set(e, cb),
    show: () => void calls.push('show'),
    focus: () => void calls.push('focus'),
    restore: () => void calls.push('restore'),
    isMinimized: () => minimized,
    isDestroyed: () => destroyed,
    setTitle: (t: string) => void calls.push(`title:${t}`),
    loadURL: (u: string) => (calls.push(`load:${u}`), Promise.reject(new Error('offline')))
  } as unknown as WindowLike
  const opts: WindowOptions = {
    create: (o) => ((created = o), win),
    preloadPath: '/app/preload/index.js',
    packaged: true,
    indexPath: '/app/renderer/index.html',
    startHash: '#/home',
    isAppUrl: () => true,
    openExternal: () => undefined,
    zoom: 1.25
  }
  return {
    opts,
    calls,
    sent,
    once,
    on,
    created: () => created,
    destroy: () => (destroyed = true),
    minimize: () => (minimized = true)
  }
}

describe('createMainWindow', () => {
  it('opens a hardened 1280x800 window with a 960x640 minimum', () => {
    const f = fakeWindow()
    createMainWindow(f.opts)
    const c = f.created() as {
      width: number
      height: number
      minWidth: number
      minHeight: number
      show: boolean
      webPreferences: Record<string, unknown>
    }
    expect([c.width, c.height, c.minWidth, c.minHeight, c.show]).toEqual([
      1280,
      800,
      960,
      640,
      false
    ])
    expect(c.webPreferences).toMatchObject({
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      preload: '/app/preload/index.js'
    })
    expect(f.calls).toContain('load:file:///app/renderer/index.html#/home')
  })

  it('shows when ready with the saved zoom, keeps its own title, and forwards events', () => {
    const f = fakeWindow()
    const w = createMainWindow(f.opts)
    let prevented = false
    f.on.get('page-title-updated')?.({ preventDefault: () => void (prevented = true) })
    expect(prevented).toBe(true)
    f.once.get('ready-to-show')?.()
    expect(f.calls).toEqual(expect.arrayContaining(['zoom:1.25', 'show']))
    w.send('timer:view', { kind: 'idle' })
    expect(f.sent).toEqual([['timer:view', { kind: 'idle' }]])
    w.setZoom(1.5)
    expect(f.calls).toContain('zoom:1.5')
    w.setTitle('0:05')
    w.setTitle(null)
    expect(f.calls).toEqual(
      expect.arrayContaining([`title:0:05 - ${APP_TITLE}`, `title:${APP_TITLE}`])
    )
  })

  it('lets onClose keep the window open by preventing the close', () => {
    const f = fakeWindow()
    let asked = 0
    createMainWindow({ ...f.opts, onClose: (prevent) => (asked++, prevent()) })
    let prevented = false
    f.on.get('close')?.({ preventDefault: () => void (prevented = true) })
    expect([asked, prevented]).toEqual([1, true])
  })

  it('focus restores a minimized window', () => {
    const f = fakeWindow()
    const w = createMainWindow(f.opts)
    f.minimize()
    w.focus()
    expect(f.calls.slice(-3)).toEqual(['restore', 'show', 'focus'])
  })

  it('does nothing once destroyed', () => {
    const f = fakeWindow()
    const w = createMainWindow(f.opts)
    f.destroy()
    const before = f.calls.length
    w.send('timer:view', { kind: 'idle' })
    w.setZoom(2)
    w.setTitle('x')
    w.focus()
    f.once.get('ready-to-show')?.()
    expect(f.sent).toEqual([])
    expect(f.calls.slice(before)).toEqual(['show'])
  })

  it('zoom 1 for pixel skin and background colour passed', () => {
    const f = fakeWindow()
    createMainWindow({ ...f.opts, zoom: 1, background: '#1A1C2C' })
    const c = f.created() as { backgroundColor: string }
    expect(c.backgroundColor).toBe('#1A1C2C')
    f.once.get('ready-to-show')?.()
    expect(f.calls).toContain('zoom:1')
  })

  it('SKN-02b a stored summit gives zoom 1 and the pixel background', () => {
    // zoomFor('summit', 1.5) === 1 because summit is not built (resolves to pixel).
    // SKIN_META[resolveSkin('summit')].background === '#1A1C2C' (the pixel background).
    // The wiring in main/index.ts (prefs -> createMainWindow options) is verified by selftest.
    const summit: Skin = 'summit'
    const zoom = zoomFor(summit, 1.5)
    const bg = SKIN_META[resolveSkin('summit')].background
    expect(zoom).toBe(1)
    expect(bg).toBe('#1A1C2C')
    const f = fakeWindow()
    createMainWindow({ ...f.opts, zoom, background: bg })
    f.once.get('ready-to-show')?.()
    expect(f.calls).toContain('zoom:1')
    const c = f.created() as { backgroundColor: string }
    expect(c.backgroundColor).toBe('#1A1C2C')
  })
})
