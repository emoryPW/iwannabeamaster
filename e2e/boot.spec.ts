import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, test } from '@playwright/test'
import { launchApp } from './support/launch'
import type { Launched } from './support/launch'

let launched: Launched | undefined

test.beforeEach(async () => {
  launched = await launchApp()
})
test.afterEach(async () => {
  await launched?.close()
  launched = undefined
})

test('renders the title and the preload ping works', async () => {
  const { page } = launched as Launched
  await expect(page.locator('h1')).toHaveText('I Wanna Be A Master')
  const pong = await page.evaluate(() =>
    (window as unknown as { iwbam: { ping(): Promise<string> } }).iwbam.ping()
  )
  expect(pong).toBe('pong')
})

test('the CSP blocks eval', async () => {
  const { page } = launched as Launched
  // page.evaluate runs through the inspector, which is exempt from CSP; load a real same-origin script instead.
  const dir = process.env.IWBAM_APP_DIR ?? ''
  writeFileSync(
    join(dir, 'renderer', 'eval-probe.js'),
    "try { eval('1'); window.__evalProbe = 'allowed' } catch (err) { window.__evalProbe = 'blocked' }"
  )
  await page.addScriptTag({ url: pathToFileURL(join(dir, 'renderer', 'eval-probe.js')).href })
  const result = await page.evaluate(
    () => (window as unknown as { __evalProbe?: string }).__evalProbe
  )
  expect(result).toBe('blocked')
})
