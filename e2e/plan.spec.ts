// E2E-09: a plan block for today is started from the Today strip; Results shows the plan line.
import { invoke } from './support/bridge'
import {
  createAi,
  expect,
  go,
  nodeId,
  pinDayStart,
  practiceDay,
  resultsAlways,
  test
} from './support/fixture'

test('a plan block starts from the Today strip and Results shows the plan line', async ({
  run
}) => {
  const { page } = await run.launch()
  await createAi(page)
  await resultsAlways(page)
  await pinDayStart(page) // a 16 s run is ~16 app minutes: keep it clear of the day boundary
  const leaf = await nodeId(page, 'Linear algebra')
  const day = await practiceDay(page)
  const created = await invoke(page, 'core:dispatch', {
    t: 'plan.create',
    nodeId: leaf,
    day,
    plannedMin: 15
  })
  expect(created.ok).toBe(true)
  const snap = await invoke(page, 'core:snapshot', undefined)
  const block = snap.doc.planBlocks[0]
  expect(block?.nodeId).toBe(leaf)

  await go(page, 'home')
  await expect(page.getByTestId('today-plan')).toBeVisible()
  await expect(page.getByTestId(`plan-block-${block?.id}`)).toBeVisible()
  await page.getByTestId(`plan-start-${block?.id}`).click()
  await expect(page.getByTestId('timer-elapsed')).toBeVisible()
  expect((await invoke(page, 'core:snapshot', undefined)).timer.kind).toBe('running')

  await page.waitForTimeout(16_000)
  await page.getByTestId('timer-stop').click()
  await expect(page.getByTestId('results-screen')).toBeVisible()
  await expect(page.getByTestId('results-plan')).toBeVisible()
  await expect(page.getByTestId('results-plan')).toHaveText("Today's plan: 1 of 1 blocks done")
})
