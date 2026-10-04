import { join } from 'node:path'
import { app, BrowserWindow, ipcMain } from 'electron'
import { runSelfTest } from './selftest'

// These must be read before `ready`.
const userData = process.env.IWBAM_USER_DATA
if (userData) {
  app.setPath('userData', userData)
  app.setPath('sessionData', userData)
}
const startHash = process.env.IWBAM_START_HASH?.replace(/^#/, '')
const selftest = process.env.IWBAM_SELFTEST === '1'

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true
    }
  })
  win.once('ready-to-show', () => win.show())
  const devUrl = process.env.ELECTRON_RENDERER_URL
  if (!app.isPackaged && devUrl) {
    void win.loadURL(startHash ? `${devUrl}#${startHash}` : devUrl)
  } else {
    void win.loadFile(
      join(__dirname, '../renderer/index.html'),
      startHash ? { hash: startHash } : {}
    )
  }
}

void app.whenReady().then(async () => {
  if (selftest) {
    const code = await runSelfTest((line) => process.stdout.write(line + '\n'))
    app.exit(code)
    return
  }
  ipcMain.handle('app:ping', () => 'pong')
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
