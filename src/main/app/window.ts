// The main window (PLAN 4.6, 8): 1280x800, minimum 960x640, IWBAM_START_HASH, title and zoom.
import { pathToFileURL } from 'node:url'
import type { EventMap, EventName } from '@shared/ipc'
import type { WindowPort } from '../ipc'
import { hardenContents, type ContentsLike } from './security'

export const APP_TITLE = 'I Wanna Be A Master'

export interface WindowUrlOptions {
  /** `ELECTRON_RENDERER_URL`, honoured only when unpackaged. */
  devUrl?: string | undefined
  packaged: boolean
  /** Absolute path of the built `renderer/index.html`. */
  indexPath: string
  /** `IWBAM_START_HASH`, with or without the leading `#`. */
  startHash?: string | undefined
}

export function windowUrl(o: WindowUrlOptions): string {
  const hash = o.startHash?.replace(/^#/, '')
  const base = !o.packaged && o.devUrl ? o.devUrl : pathToFileURL(o.indexPath).href
  return hash ? `${base}#${hash}` : base
}

/** The part of `webContents` the window uses. */
export interface WindowContents extends ContentsLike {
  send(channel: string, payload: unknown): void
  setZoomFactor(factor: number): void
  isDestroyed(): boolean
}

export interface WindowLike {
  webContents: WindowContents
  once(event: 'ready-to-show', cb: () => void): unknown
  on(event: 'closed', cb: () => void): unknown
  on(event: 'close', cb: (e: { preventDefault(): void }) => void): unknown
  on(event: 'page-title-updated', cb: (e: { preventDefault(): void }) => void): unknown
  show(): void
  focus(): void
  restore(): void
  isMinimized(): boolean
  isDestroyed(): boolean
  setTitle(title: string): void
  loadURL(url: string): Promise<void>
}

export interface WindowOptions extends WindowUrlOptions {
  create(opts: Record<string, unknown>): WindowLike
  preloadPath: string
  isAppUrl(url: string): boolean
  openExternal(url: string): void
  zoom?: number
  /** BrowserWindow background colour until the first paint (from SKIN_META). */
  background?: string
  /** Called on the window's `close`; may call `preventDefault` to keep it open. */
  onClose?(preventDefault: () => void): void
}

export interface MainWindow extends WindowPort {
  readonly win: WindowLike
  /** `null` restores the plain app title. */
  setTitle(title: string | null): void
  focus(): void
}

export function createMainWindow(o: WindowOptions): MainWindow {
  const win = o.create({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: APP_TITLE,
    ...(o.background ? { backgroundColor: o.background } : {}),
    webPreferences: {
      preload: o.preloadPath,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true
    }
  })
  hardenContents(win.webContents, o)
  // The page's own <title> must not replace the elapsed-time title.
  win.on('page-title-updated', (e) => e.preventDefault())
  win.on('close', (e) => o.onClose?.(() => e.preventDefault()))
  let zoom = o.zoom ?? 1
  const alive = (): boolean => !win.isDestroyed() && !win.webContents.isDestroyed()
  win.once('ready-to-show', () => {
    if (alive()) win.webContents.setZoomFactor(zoom)
    win.show()
  })
  void win.loadURL(windowUrl(o)).catch(() => undefined)
  return {
    win,
    send<E extends EventName>(event: E, payload: EventMap[E]): void {
      if (alive()) win.webContents.send(event, payload)
    },
    setZoom(factor) {
      zoom = factor
      if (alive()) win.webContents.setZoomFactor(factor)
    },
    setTitle(title) {
      if (!win.isDestroyed()) win.setTitle(title === null ? APP_TITLE : `${title} - ${APP_TITLE}`)
    },
    focus() {
      if (win.isDestroyed()) return
      if (win.isMinimized()) win.restore()
      win.show()
      win.focus()
    }
  }
}
