import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { _electron as electron } from '@playwright/test'
import type { ElectronApplication, Page } from '@playwright/test'

export interface Launched {
  app: ElectronApplication
  page: Page
  userData: string
  close: () => Promise<void>
}

/** Launch the app built by scripts/test-e2e.mjs (IWBAM_APP_DIR) with a fresh user-data directory and mock Steam. */
export async function launchApp(extraEnv: Record<string, string> = {}): Promise<Launched> {
  const appDir = process.env.IWBAM_APP_DIR
  if (!appDir) throw new Error('IWBAM_APP_DIR is not set; run through npm run test:e2e')
  const userData = mkdtempSync(join(tmpdir(), 'iwbam-e2e-'))
  const env: Record<string, string> = {}
  for (const [k, v] of Object.entries(process.env)) {
    if (v !== undefined && k !== 'ELECTRON_RUN_AS_NODE' && !k.startsWith('VSCODE_')) env[k] = v
  }
  let app: ElectronApplication | undefined
  try {
    app = await electron.launch({
      args: [appDir],
      env: { ...env, IWBAM_USER_DATA: userData, IWBAM_STEAM: 'mock', ...extraEnv }
    })
    const page = await app.firstWindow()
    await page.waitForLoadState('domcontentloaded')
    const launchedApp = app
    return {
      app: launchedApp,
      page,
      userData,
      close: async () => {
        await launchedApp.close().catch(() => undefined)
        rmSync(userData, { recursive: true, force: true })
      }
    }
  } catch (err) {
    await app?.close().catch(() => undefined)
    rmSync(userData, { recursive: true, force: true })
    throw err
  }
}
