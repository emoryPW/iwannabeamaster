// Main process entry (PLAN 4.1, 4.7, 7.2): boot order, services, window, menu, security, quit.
import { mkdtempSync, readFileSync } from 'node:fs'
import { hostname, tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  Notification,
  powerMonitor,
  powerSaveBlocker,
  session,
  shell
} from 'electron'
import { getEdition, getSteamAppId, isRelease } from '@shared/buildInfo'
import { resolveSkin, SKIN_META, zoomFor } from '@shared/skins'
import { createClock } from './timer'
import { boot } from './app/boot'
import { createMainI18n } from './app/i18n'
import { buildMenuTemplate } from './app/menu'
import { createDialogPort, createShellPort, createStagePort } from './app/ports'
import { createQuitGuard } from './app/quit'
import { checkCsp, denyPermissions } from './app/security'
import { wire, type WiredApp } from './app/wire'
import { createMainWindow, type MainWindow } from './app/window'
import { appUrlMatcher, isAllowedExternal } from './ipc'
import { createLogger } from './platform/logger'
import { NodeFs } from './platform/fsPort'
import { resolveDirs } from './platform/paths'
import { createElectronPowerPort } from './timer'
import { createAdapter, fileMockStore, type SteamMode } from './steam'
import { runSelfTest } from './selftest'

const env = process.env
const isSelftest = env.IWBAM_SELFTEST === '1'
const packaged = app.isPackaged

function steamMode(): SteamMode {
  const m = env.IWBAM_STEAM
  return m === 'mock' || m === 'real' || m === 'auto' || m === 'offline' ? m : 'auto'
}

/** IWBAM_DEMO=1 (unpackaged, non-release only): a throw-away profile. */
const demo = env.IWBAM_DEMO === '1' && !packaged && !isRelease()
const override = demo ? mkdtempSync(join(tmpdir(), 'iwbam-demo-')) : env.IWBAM_USER_DATA
const dirs = resolveDirs({
  platform: process.platform,
  appData: app.getPath('appData'),
  env: { ...env, IWBAM_USER_DATA: override },
  packaged
})
const rendererDir = join(__dirname, '../renderer')
const devUrl = !packaged ? env.ELECTRON_RENDERER_URL : undefined
const isAppUrl = appUrlMatcher({
  ...(devUrl ? { devUrl } : {}),
  fileUrlPrefix: new URL(
    `file://${rendererDir.startsWith('/') ? '' : '/'}${rendererDir.replaceAll('\\', '/')}/`
  ).href
})

const i18n = createMainI18n()
let guard: ReturnType<typeof createQuitGuard> | null = null
let main: MainWindow | null = null
let wired: WiredApp | null = null
const logger = createLogger({ fs: new NodeFs(), dir: dirs.logs, now: () => Date.now() })

process.on('uncaughtException', (e) => {
  logger.error('uncaught exception', e)
})
process.on('unhandledRejection', (e) => {
  logger.error('unhandled rejection', e)
})

async function start(): Promise<void> {
  const fs = new NodeFs()
  const adapter = createAdapter({
    mode: steamMode(),
    isPackaged: packaged,
    release: isRelease(),
    appId: getSteamAppId(),
    mock: { store: fileMockStore(join(dirs.userData, 'steam-mock.json')) }
  })
  const result = await boot({
    app: {
      setPath: (n, p) => app.setPath(n, p),
      requestSingleInstanceLock: () => app.requestSingleInstanceLock(),
      onSecondInstance: (cb) => void app.on('second-instance', cb),
      whenReady: () => app.whenReady(),
      quit: () => app.quit(),
      setAppUserModelId: (id) => app.setAppUserModelId(id)
    },
    adapter,
    platform: process.platform,
    isPackaged: packaged,
    release: isRelease(),
    appId: getSteamAppId(),
    steamMode: steamMode(),
    argv: process.argv,
    paths: {
      userData: dirs.userData,
      sessionData: override ? dirs.userData : dirs.chromium
    },
    focusWindow: reopenOrFocus,
    onReady: async () => {
      denyPermissions(session.defaultSession)
      const demoWorld = demo ? await demoState() : undefined
      wired = await wire({
        fs,
        dirs,
        clock: createClock({ scale: env.IWBAM_TIME_SCALE, packaged }),
        adapter,
        appId: getSteamAppId(),
        edition: getEdition(),
        deviceName: hostname(),
        systemLocale: app.getLocale(),
        logger,
        ipc: ipcMain,
        i18n,
        dialogs: createDialogPort(
          {
            showSaveDialog: (o) => dialog.showSaveDialog(o),
            showOpenDialog: (o) => dialog.showOpenDialog(o),
            showMessageBox: (o) => dialog.showMessageBox(o)
          },
          i18n,
          () => wired?.refreshLang()
        ),
        shell: createShellPort(shell),
        stage: createStagePort(fs, join(dirs.userData, 'tmp'), () => crypto.randomUUID()),
        window: {
          send: (ev, payload) => main?.send(ev, payload),
          setZoom: (f) => main?.setZoom(f)
        },
        power: createElectronPowerPort({ powerMonitor, powerSaveBlocker }),
        showNotification: (title, body) => {
          if (Notification.isSupported()) new Notification({ title, body }).show()
        },
        setTitle: (t) => main?.setTitle(t),
        setBadge: (text) => app.dock?.setBadge(text),
        isAppUrl,
        ...(demoWorld ? { demoWorld } : {})
      })
      Menu.setApplicationMenu(
        Menu.buildFromTemplate(
          buildMenuTemplate(process.platform, app.name, { devTools: !packaged })
        )
      )
      openWindow(wired)
    }
  })
  if (result !== 'started') logger.info(`boot ended early: ${result}`)
}

async function demoState() {
  // Dynamic and behind !__RELEASE__: release bundles never contain the demo world.
  if (isRelease()) return undefined
  const { createDemoWorld } = await import('@core/demo')
  const now = Date.now()
  return createDemoWorld({
    lang: 'en',
    now,
    scale: 'normal',
    tzOffsetMin: -new Date(now).getTimezoneOffset()
  })
}

function openWindow(w: WiredApp): void {
  const indexPath = join(rendererDir, 'index.html')
  if (!devUrl) {
    try {
      const problems = checkCsp(readFileSync(indexPath, 'utf8'))
      if (problems.length > 0) logger.error('CSP check failed', problems)
    } catch (e) {
      logger.error('could not read index.html for the CSP check', e)
    }
  }
  const prefs = w.repo.getPrefs()
  main = createMainWindow({
    create: (opts) => new BrowserWindow(opts),
    preloadPath: join(__dirname, '../preload/index.js'),
    packaged,
    devUrl,
    indexPath,
    startHash: env.IWBAM_START_HASH,
    isAppUrl,
    openExternal: (url) => {
      const u = isAllowedExternal(url)
      if (u !== null) void shell.openExternal(u.href)
    },
    zoom: zoomFor(prefs.skin, prefs.uiScale),
    background: SKIN_META[resolveSkin(prefs.skin)].background,
    // A running timer keeps the window open until the quit guard's question is answered.
    onClose: (preventDefault) => {
      if (guard && (wired?.timer.view().kind ?? 'idle') !== 'idle') {
        preventDefault()
        guard.beforeQuit(() => undefined)
      }
    }
  })
}

function reopenOrFocus(): void {
  if (main && !main.win.isDestroyed()) main.focus()
  else if (wired) openWindow(wired)
}

if (isSelftest) {
  void app.whenReady().then(async () => {
    const code = await runSelfTest((line) => process.stdout.write(line + '\n'))
    app.exit(code)
  })
} else {
  guard = createQuitGuard({
    i18n,
    timerView: () => wired?.timer.view() ?? { kind: 'idle' },
    stopTimer: () =>
      wired?.timer.handle({ t: 'timer.stop' }) ?? Promise.resolve({ ok: true, value: null }),
    flushAll: async () => {
      await wired?.flushAll()
      await logger.flush()
    },
    ask: async (o) =>
      (
        await dialog.showMessageBox({
          type: 'question',
          ...o,
          defaultId: 0,
          cancelId: 1,
          noLink: true
        })
      ).response,
    exit: () => app.exit(0),
    logger,
    refresh: () => wired?.refreshLang()
  })
  app.on('activate', reopenOrFocus)
  app.on('before-quit', (e) => {
    guard?.beforeQuit(() => e.preventDefault())
  })
  app.on('window-all-closed', () => app.quit())
  void start().catch((e: unknown) => {
    logger.error('boot failed', e)
    dialog.showErrorBox(i18n.t('error.title'), i18n.t('error.detail'))
    app.exit(1)
  })
}
