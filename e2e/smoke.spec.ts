import { expect, test } from '@playwright/test'
import { invoke } from './support/bridge'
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

test('the shell shows', async () => {
  const { page } = launched as Launched
  await expect(page.getByTestId('app-header')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-ready', '1')
})

test('core:snapshot and core:dispatch round trip through the real bridge', async () => {
  const { page } = launched as Launched
  const before = await invoke(page, 'core:snapshot', undefined)
  expect(before.edition).toBe('full')
  expect(before.steam.kind).toBe('mock')
  expect(before.readonly).toBe(false)

  const created = await invoke(page, 'core:dispatch', {
    t: 'mastery.create',
    title: 'Smoke',
    lang: 'en'
  })
  expect(created.ok).toBe(true)
  if (!created.ok) return
  expect(created.value.applied?.patch.nodes?.[0]?.title).toBe('Smoke')

  const after = await invoke(page, 'core:snapshot', undefined)
  expect(after.version).toBeGreaterThan(before.version)
  expect(after.doc.nodes.some((n) => n.title === 'Smoke')).toBe(true)

  // An invalid payload is refused by the zod validation in main.
  const bad = await page.evaluate(() =>
    (
      window as unknown as { iwbam: { invoke(c: string, r: unknown): Promise<{ ok: boolean }> } }
    ).iwbam.invoke('core:dispatch', { t: 'nope' })
  )
  expect(bad.ok).toBe(false)
})
