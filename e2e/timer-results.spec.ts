// E2E-02: a timer run at 60x stops on the Results screen.
import { invoke } from './support/bridge'
import { createAi, expect, nodeId, resultsAlways, test } from './support/fixture'

test('the timer shows Results after stop', async ({ run }) => {
  const { page } = await run.launch()
  await createAi(page)
  await resultsAlways(page)
  const leaf = await nodeId(page, 'Linear algebra')
  await page.evaluate(() => {
    window.location.hash = '#/home'
  })
  const started = await invoke(page, 'core:dispatch', {
    t: 'timer.start',
    nodeId: leaf,
    mode: 'stopwatch'
  })
  expect(started.ok).toBe(true)

  const elapsed = page.getByTestId('timer-elapsed')
  await expect(elapsed).toBeVisible()
  await page.waitForTimeout(4000) // 4 s at 60x: four minutes of practice
  await page.getByTestId('timer-stop').click()

  await expect(page.getByTestId('results-screen')).toBeVisible()
  await expect(page.getByTestId('results-line')).toBeVisible()
  const snap = await invoke(page, 'core:snapshot', undefined)
  expect(snap.timer.kind).toBe('idle')
  expect(snap.doc.sessions).toHaveLength(1)
  expect(snap.doc.sessions[0]?.durationSec).toBeGreaterThan(60)
})
