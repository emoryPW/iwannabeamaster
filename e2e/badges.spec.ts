// E2E-BADGE: a real timer session earns the first practice-day material; the celebration shows and the
// Achievements section count changes from none to 1.
import { createAi, expect, go, nodeId, pinDayStart, resultsAlways, test } from './support/fixture'
import { invoke } from './support/bridge'

test('a timer session earns a practice badge: celebration and Achievements count', async ({
  run
}) => {
  const { page } = await run.launch()
  await createAi(page)
  await resultsAlways(page, 'never')
  await pinDayStart(page)
  const leaf = await nodeId(page, 'Linear algebra')

  await go(page, 'achievements')
  const count = page.getByTestId('badge-count-practice-day')
  await expect(count).toBeVisible()
  const before = await count.innerText()

  const started = await invoke(page, 'core:dispatch', {
    t: 'timer.start',
    nodeId: leaf,
    mode: 'stopwatch'
  })
  expect(started.ok).toBe(true)
  await page.waitForTimeout(17_000) // 17 s at 60x: 17 min; a practice day needs 15 credited minutes
  await page.getByTestId('timer-stop').click()

  const beat = page.locator('[data-kind="material"][data-beat^="material:practice-day:"]')
  await expect(beat.first()).toBeVisible({ timeout: 15_000 })
  await expect(beat.first()).toHaveAttribute('data-beat', 'material:practice-day:0')

  await expect(count).not.toHaveText(before)
  await expect(count).toHaveText(/1/)
  await expect(page.getByTestId('badge-practice-day')).toBeVisible()
})
