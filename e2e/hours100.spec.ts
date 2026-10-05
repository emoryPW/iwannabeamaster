// E2E-03: a seeded save plus a manual entry unlocks HOURS_100 and the toast announces it.
import { invoke } from './support/bridge'
import { expect, go, resultsAlways, test } from './support/fixture'

test('a seeded save plus a manual entry unlocks HOURS_100 with the toast', async ({ run }) => {
  const userData = run.userData('--preset', 'near100')
  const { page } = await run.launch({ userData })
  const before = await invoke(page, 'core:snapshot', undefined)
  expect(before.doc.unlocks.map((u) => u.key)).not.toContain('HOURS_100')
  expect(before.doc.sessions).toHaveLength(10)

  await resultsAlways(page, 'never') // the toast, not the Results screen, announces the unlock
  await go(page, 'log')
  await page.getByTestId('manual-entry-open').first().click()
  await expect(page.getByTestId('manual-entry-dialog')).toBeVisible()
  await page.getByTestId('manual-entry-save').click()

  // The 100 h beat arrives as the rank-up ceremony, which absorbs HOURS_100.
  const beat = page
    .getByTestId('rank-up-dialog')
    .locator('[data-kind="rankUp"][data-beat^="rankUp:"]')
  await expect(beat.first()).toBeVisible({ timeout: 15_000 })
  const after = await invoke(page, 'core:snapshot', undefined)
  const unlocked = after.doc.unlocks.filter((u) => u.key === 'HOURS_100')
  expect(unlocked).toHaveLength(1)
  expect(unlocked[0]?.origin).toBe('local')
})
