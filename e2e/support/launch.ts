import { execFileSync } from 'node:child_process'
import { mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { _electron as electron } from '@playwright/test'
import type { ElectronApplication, Page } from '@playwright/test'

export interface Launched {
  app: ElectronApplication
  page: Page
  userData: string
  /** Closes the app gracefully and removes the user-data directory (unless `keep`). */
  close: () => Promise<void>
}

export interface LaunchOptions {
  /** Reuse this user-data directory (a relaunch); it is not removed by `close`. */
  userData?: string
  env?: Record<string, string>
}

/** A fresh user-data directory under the OS temp directory; never the real one. */
export function tempUserData(): string {
  return mkdtempSync(join(tmpdir(), 'iwbam-e2e-'))
}

/** Writes a seed (scripts/seed-save.mjs) into `userData`. */
export function seed(userData: string, ...args: string[]): void {
  execFileSync(process.execPath, [resolve('scripts/seed-save.mjs'), '--out', userData, ...args], {
    stdio: 'pipe',
    timeout: 60_000
  })
}

/** Launch the app built by scripts/test-e2e.mjs (IWBAM_APP_DIR) with a temp user-data directory, mock Steam and a 60x clock. */
export async function launchApp(opts: LaunchOptions = {}): Promise<Launched> {
  const appDir = process.env.IWBAM_APP_DIR
  if (!appDir) throw new Error('IWBAM_APP_DIR is not set; run through npm run test:e2e')
  const owned = opts.userData === undefined
  const userData = opts.userData ?? tempUserData()
  const env: Record<string, string> = {}
  for (const [k, v] of Object.entries(process.env)) {
    if (v !== undefined && k !== 'ELECTRON_RUN_AS_NODE' && !k.startsWith('VSCODE_')) env[k] = v
  }
  const cleanup = (): void => {
    if (owned) rmSync(userData, { recursive: true, force: true })
  }
  let app: ElectronApplication | undefined
  try {
    app = await electron.launch({
      args: [appDir],
      env: {
        ...env,
        IWBAM_USER_DATA: userData,
        IWBAM_STEAM: 'mock',
        IWBAM_TIME_SCALE: '60',
        ...opts.env
      }
    })
    const reported = await app.evaluate(({ app: a }) => a.getPath('userData'))
    if (realpathSync(reported) !== realpathSync(userData) || reported.includes('IWannaBeAMaster')) {
      throw new Error(`the app is not using the temp user-data directory: ${reported}`)
    }
    const page = await app.firstWindow()
    await page.waitForLoadState('domcontentloaded')
    const launchedApp = app
    return {
      app: launchedApp,
      page,
      userData,
      close: async () => {
        // A running timer makes the quit guard ask a question that would block the close: stop it first.
        await page
          .evaluate(() =>
            (
              window as unknown as { iwbam: { invoke(c: string, r: unknown): Promise<unknown> } }
            ).iwbam.invoke('core:dispatch', { t: 'timer.stop' })
          )
          .catch(() => undefined)
        const killer = setTimeout(() => launchedApp.process().kill('SIGKILL'), 15_000)
        await launchedApp.close().catch(() => undefined)
        clearTimeout(killer)
        cleanup()
      }
    }
  } catch (err) {
    await app?.close().catch(() => undefined)
    cleanup()
    throw err
  }
}
