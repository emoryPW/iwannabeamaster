// Shared helpers of the real-Chromium accessibility scripts (run-axe.mjs, run-target-sweep.mjs).
/* global document, process, window */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { _electron as electron } from '@playwright/test'
import { root } from '../../../scripts/lib/aliases.mjs'
import { electronBinary, scrubbedEnv } from '../../../scripts/lib/electron-env.mjs'

/** The 13 routes, in the order of the sidebar and then the rest. */
export const ROUTES = [
  'home',
  'plan',
  'masteries',
  'mastery/demo-m1',
  'benchmarks',
  'achievements',
  'stats',
  'log',
  'settings',
  'honest',
  'about',
  'onboarding',
  'results'
]

/** The test id each route renders (a page root; Results has its own). */
export const PAGE_ID = {
  home: 'page-home',
  plan: 'page-plan',
  masteries: 'page-masteries',
  'mastery/demo-m1': 'page-mastery',
  benchmarks: 'page-benchmarks',
  achievements: 'page-achievements',
  stats: 'page-stats',
  log: 'page-log',
  settings: 'page-settings',
  honest: 'page-honest',
  about: 'page-about',
  onboarding: 'page-onboarding',
  results: 'results-screen'
}

/** `--name a,b` as a list, `--name` alone as [''] and a missing flag as `dflt`. */
export function listArg(name, dflt) {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? (process.argv[i + 1] ?? '').split(',') : dflt
}
export const flag = (name) => process.argv.includes(`--${name}`)

/** The hash a route starts with: demo world, language, theme, skin and extras. */
export function startHash({ route, lang, theme, skin, extra = '' }) {
  const q = [`demo=1`, `lang=${lang}`]
  if (theme) q.push(`theme=${theme}`)
  if (skin) q.push(`skin=${skin}`)
  if (route === 'results') q.push('results=always')
  return `#/${route}?${q.join('&')}${extra}`
}

/**
 * Launches the built app on a demo world in a throw-away user-data dir.
 * `dpr` forces the device scale factor before the first paint (the app reads it at start).
 */
export async function launchApp(dir, { hash, dpr, width = 1280, height = 800 }) {
  const userData = mkdtempSync(join(tmpdir(), 'iwbam-a11y-'))
  const app = await electron.launch({
    executablePath: electronBinary(),
    args: [...(dpr ? [`--force-device-scale-factor=${dpr}`] : []), dir],
    env: scrubbedEnv({ IWBAM_USER_DATA: userData, IWBAM_STEAM: 'mock', IWBAM_START_HASH: hash }),
    cwd: root
  })
  const page = await app.firstWindow()
  const bw = await app.browserWindow(page)
  await bw.evaluate(
    (win, [w, h]) => {
      win.setMinimumSize(1, 1)
      win.setContentSize(w, h)
    },
    [width, height]
  )
  return {
    app,
    page,
    async close() {
      await app.close().catch(() => {})
      rmSync(userData, { recursive: true, force: true })
    }
  }
}

/** Waits until the page of `route` has rendered (no error boundary) and fonts and canvases settled. */
export async function waitForRoute(page, route, settleMs = 600) {
  await page.waitForSelector('html[data-ready]', { timeout: 20_000, state: 'attached' })
  await page.waitForSelector('main > *', { timeout: 15_000 })
  await page.waitForSelector(`[data-testid=${PAGE_ID[route]}]`, { timeout: 15_000 })
  if ((await page.locator('[data-testid=error-boundary]').count()) > 0)
    throw new Error('error boundary rendered')
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(settleMs)
}

/** Moves the running app to another route (the demo world and appearance stay). */
export async function goRoute(page, route) {
  await page.evaluate((r) => {
    const q = window.location.hash.split('?')[1] ?? ''
    const more = r === 'results' && !/results=/.test(q) ? '&results=always' : ''
    window.location.hash = `#/${r}${q || more ? `?${q}${more}` : ''}`
  }, route)
  await waitForRoute(page, route)
}
