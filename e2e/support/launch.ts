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
  /** The device scale factor the window starts with (Chromium `--force-device-scale-factor`), so a DPR test boots at its DPR. */
  dpr?: number
}

/** Dismisses every app notice dialog (recovered / slept / missing time) until none is left. */
export async function dismissNotices(page: Page): Promise<void> {
  const buttons = ['recovered-ok', 'slept-ok', 'missing-dismiss'].map((id) => page.getByTestId(id))
  // Notices appear after the first snapshot; allow a short settle window, then loop until none remains.
  let quietSince = Date.now()
  while (Date.now() - quietSince < 1500) {
    let clicked = false
    for (const b of buttons) {
      if (await b.isVisible().catch(() => false)) {
        await b.click({ timeout: 5000 }).catch(() => undefined)
        await b.waitFor({ state: 'detached', timeout: 5000 }).catch(() => undefined)
        clicked = true
      }
    }
    if (clicked) quietSince = Date.now()
    else await page.waitForTimeout(100)
  }
}

/** A fresh user-data directory under the OS temp directory; never the real one. */
export function tempUserData(): string {
  return mkdtempSync(join(tmpdir(), 'iwbam-e2e-'))
}

/** Writes a seed (scripts/seed-save.mjs) into `userData`. */
export function seed(userData: string, ...args: string[]): void {
  const full = [...args]
  if (args.includes('near100') && !args.includes('--now')) {
    // KNOWN PRODUCT BUG (escalated; remove this pin once fixed): splitByDay (src/core/time/days.ts) yields
    // fractional seconds when a session starts at a non-whole second and crosses dayStartHour, so
    // UnlockRecord.value is non-integer, SaveDataSchema fails and the save is quarantined (app starts empty).
    // Pin "now" to a whole-second 04:00 local, over an hour past, to avoid it.
    const d = new Date(Date.now() - 3_600_000)
    if (d.getHours() < 4) d.setDate(d.getDate() - 1)
    d.setHours(4, 0, 0, 0)
    full.push('--now', String(d.getTime()))
  }
  execFileSync(process.execPath, [resolve('scripts/seed-save.mjs'), '--out', userData, ...full], {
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
      args: [...(opts.dpr ? [`--force-device-scale-factor=${opts.dpr}`] : []), appDir],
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
    // Wait for the app's ready marker (first route rendered, document loaded).
    await page.waitForSelector('html[data-ready="1"]', { state: 'attached', timeout: 30_000 })
    const launchedApp = app
    return {
      app: launchedApp,
      page,
      userData,
      close: async () => {
        // A running timer makes the quit guard ask a question that would block the close: stop it first.
        // Wait for the stop to commit (timer idle) so the next launch has nothing to recover.
        await page
          .evaluate(async () => {
            const api = (
              window as unknown as { iwbam: { invoke(c: string, r?: unknown): Promise<unknown> } }
            ).iwbam
            await api.invoke('core:dispatch', { t: 'timer.stop' })
            for (let i = 0; i < 50; i++) {
              const snap = (await api.invoke('core:snapshot')) as { timer: { kind: string } }
              if (snap.timer.kind === 'idle') return
              await new Promise((r) => setTimeout(r, 100))
            }
          })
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
