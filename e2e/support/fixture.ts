import { test as base } from '@playwright/test'
import type { Page } from '@playwright/test'
import { invoke } from './bridge'
import { rmSync } from 'node:fs'
import { launchApp, seed, tempUserData } from './launch'
import type { LaunchOptions, Launched } from './launch'

export interface Runner {
  /** Launches an app; every launched app is closed after the test. */
  launch(opts?: LaunchOptions): Promise<Launched>
  /** A temp user-data directory, removed after the test (use it to relaunch on the same data). */
  userData(...seedArgs: string[]): string
}

/**
 * `test` with a `run` fixture: closes what it launched, and on a failure saves a screenshot of every open
 * window and prints its path (the "SCREENSHOT <path>" line).
 */
export const test = base.extend<{ run: Runner }>({
  // eslint-disable-next-line no-empty-pattern
  run: async ({}, use, testInfo) => {
    const opened: Launched[] = []
    const dirs: string[] = []
    await use({
      userData: (...seedArgs) => {
        const dir = tempUserData()
        dirs.push(dir)
        if (seedArgs.length > 0) seed(dir, ...seedArgs)
        return dir
      },
      launch: async (opts) => {
        const l = await launchApp(opts)
        opened.push(l)
        return l
      }
    })
    if (testInfo.status !== testInfo.expectedStatus) {
      for (const [i, l] of opened.entries()) {
        const path = testInfo.outputPath(`failure-${i}.png`)
        const saved = await l.page
          .screenshot({ path })
          .then(() => true)
          .catch(() => false)
        if (saved) console.log(`SCREENSHOT ${path}`)
      }
    }
    try {
      for (const l of opened.reverse()) await l.close().catch(() => undefined)
    } finally {
      for (const d of dirs) rmSync(d, { recursive: true, force: true })
    }
  }
})

export { dismissNotices } from './launch'
export { expect } from '@playwright/test'

/** The first node with this title in the app's document. */
export async function nodeId(page: Page, title: string): Promise<string> {
  const snap = await invoke(page, 'core:snapshot', undefined)
  const node = snap.doc.nodes.find((n) => n.title === title && n.deletedAt === null)
  if (!node) throw new Error(`no node titled ${title}`)
  return node.id
}

/** Creates the AI mastery through the bridge (a shortcut past onboarding). */
export async function createAi(page: Page): Promise<void> {
  const r = await invoke(page, 'core:dispatch', {
    t: 'mastery.create',
    title: 'AI',
    templateId: 'ai',
    lang: 'en'
  })
  if (!r.ok) throw new Error(`mastery.create: ${r.code}`)
}

export async function go(page: Page, route: string): Promise<void> {
  await page.evaluate((r) => {
    window.location.hash = `#/${r}`
  }, route)
}

/** The practice day (YYYY-MM-DD) of "now" in the app, honoring the day-start hour. */
export async function practiceDay(page: Page): Promise<string> {
  const snap = await invoke(page, 'core:snapshot', undefined)
  const hour = snap.doc.settings.dayStartHour
  return page.evaluate((h) => {
    const d = new Date(Date.now() - h * 3_600_000)
    const p = (n: number): string => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
  }, hour)
}

/** Shows the Results screen after every session (so a short run still lands there). */
export async function resultsAlways(
  page: Page,
  mode: 'always' | 'never' = 'always'
): Promise<void> {
  const r = await invoke(page, 'core:dispatch', {
    t: 'prefs.update',
    patch: { resultsMode: mode }
  })
  if (!r.ok) throw new Error(`prefs.update: ${r.code}`)
}

type DayStartHour = 0 | 1 | 2 | 3 | 4 | 5 | 6

/**
 * Pins the day-start hour to the 0..6 value farthest (in local time) from "now", so a run at the harness's
 * 60x clock (16 s is about 16 app minutes) never crosses a practice-day boundary. Without it a spec started
 * shortly before 04:00 local sees its block day and its session day differ.
 */
export async function pinDayStart(page: Page): Promise<DayStartHour> {
  const hour = await page.evaluate((): DayStartHour => {
    const hours = [0, 1, 2, 3, 4, 5, 6] as const
    const d = new Date()
    const at = d.getHours() + d.getMinutes() / 60
    let best: DayStartHour = 4
    let far = -1
    for (const h of hours) {
      const diff = Math.abs(at - h)
      const gap = Math.min(diff, 24 - diff)
      if (gap > far) {
        far = gap
        best = h
      }
    }
    return best
  })
  const r = await invoke(page, 'core:dispatch', { t: 'settings.update', dayStartHour: hour })
  if (!r.ok) throw new Error(`settings.update: ${r.code}`)
  return hour
}
