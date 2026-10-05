/* global process, console, document, axe */
// node tests/a11y/run-axe.mjs [--routes a,b] [--langs en] [--themes light]
// Real-Chromium axe pass (colour contrast ON) for six routes x two languages x two themes.
// Builds once in isolation, launches Electron per combination, prints violations, exits non-zero on any.
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { _electron as electron } from '@playwright/test'
import { root } from '../../scripts/lib/aliases.mjs'
import { buildIso, removeIso } from '../../scripts/lib/build-iso.mjs'
import { electronBinary, scrubbedEnv } from '../../scripts/lib/electron-env.mjs'

const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1].split(',') : dflt
}
const ROUTES = arg('routes', ['home', 'plan', 'mastery/demo-m1', 'log', 'achievements', 'settings'])
const LANGS = arg('langs', ['en', 'zh-CN'])
const THEMES = arg('themes', ['light', 'dark'])
const PAGE_ID = {
  home: 'page-home',
  plan: 'page-plan',
  'mastery/demo-m1': 'page-mastery',
  log: 'page-log',
  achievements: 'page-achievements',
  settings: 'page-settings'
}
const axeSource = readFileSync(join(root, 'node_modules/axe-core/axe.min.js'), 'utf8')

let dir
let bad = 0
try {
  dir = await buildIso()
  for (const route of ROUTES)
    for (const lang of LANGS)
      for (const theme of THEMES) {
        const userData = mkdtempSync(join(tmpdir(), 'iwbam-axe-'))
        let app
        const label = `${route} ${lang} ${theme}`
        try {
          const env = scrubbedEnv({
            IWBAM_USER_DATA: userData,
            IWBAM_STEAM: 'mock',
            IWBAM_START_HASH: `#/${route}?demo=1&lang=${lang}&theme=${theme}`
          })
          app = await electron.launch({
            executablePath: electronBinary(),
            args: [dir],
            env,
            cwd: root
          })
          const page = await app.firstWindow()
          await page.setViewportSize({ width: 1280, height: 800 })
          await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
          await page.waitForSelector('html[data-ready]', { timeout: 15_000, state: 'attached' })
          await page.waitForSelector('main > *', { timeout: 15_000 })
          await page.waitForSelector(`[data-testid=${PAGE_ID[route]}]`, { timeout: 15_000 })
          if ((await page.locator('[data-testid=error-boundary]').count()) > 0)
            throw new Error('error boundary rendered')
          await page.waitForTimeout(600)
          await page.evaluate(axeSource)
          const violations = await page.evaluate(async () => {
            const r = await axe.run(document, {
              runOnly: {
                type: 'tag',
                values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']
              }
            })
            const html = document.documentElement
            const cc = r.passes.find((p) => p.id === 'color-contrast')
            const ctx = {
              theme: html.dataset.theme,
              lang: html.lang,
              checked: cc ? cc.nodes.length : 0
            }
            return {
              ctx,
              list: r.violations.map((v) => ({
                id: v.id,
                help: v.help,
                nodes: v.nodes.map(
                  (n) =>
                    `${n.target.join(' ')} :: ${(n.any[0]?.message ?? n.failureSummary ?? '').split('\n')[0]}`
                )
              }))
            }
          })
          const { ctx, list } = violations
          if (ctx.theme !== theme || ctx.lang !== lang || ctx.checked === 0) {
            bad++
            console.log(`FAIL ${label}: bad context ${JSON.stringify(ctx)}`)
          }
          if (list.length === 0 && ctx.checked > 0)
            console.log(`ok   ${label} (contrast nodes ${ctx.checked})`)
          for (const v of list) {
            bad++
            console.log(`FAIL ${label}: ${v.id} - ${v.help}`)
            for (const n of v.nodes.slice(0, 8)) console.log(`       ${n}`)
          }
        } catch (err) {
          bad++
          console.log(`FAIL ${label}: ${err instanceof Error ? err.message : err}`)
        } finally {
          await app?.close().catch(() => {})
          rmSync(userData, { recursive: true, force: true })
        }
      }
} finally {
  if (dir) removeIso(dir)
}
console.log(bad === 0 ? 'axe: 0 violations' : `axe: ${bad} failing`)
process.exit(bad === 0 ? 0 : 1)
