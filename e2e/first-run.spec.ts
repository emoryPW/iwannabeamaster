// E2E-01: the first run from the AI template takes 6 clicks or fewer and under 90 s to a running timer.
import { invoke } from './support/bridge'
import { expect, test } from './support/fixture'

const MAX_CLICKS = 6
const BUDGET_MS = 90_000

test('first run: AI template to a running timer in 6 clicks and 90 s', async ({ run }) => {
  const started = Date.now()
  const { page, userData } = await run.launch()
  expect(userData).toContain('iwbam-e2e-')
  let clicks = 0
  const click = async (testId: string): Promise<void> => {
    await page.getByTestId(testId).click()
    clicks++
  }

  await expect(page.getByTestId('onboarding-name')).toBeVisible()
  await page.getByTestId('onboarding-name').fill('AI')
  await click('onboarding-template-ai')
  await click('onboarding-plant')
  await click('onboarding-skip')
  await click('first-start')

  await expect(page.getByTestId('timer-elapsed')).toBeVisible()
  const snap = await invoke(page, 'core:snapshot', undefined)
  expect(snap.timer.kind).toBe('running')
  expect(snap.doc.nodes.some((n) => n.title === 'Math')).toBe(true)
  expect(clicks).toBeLessThanOrEqual(MAX_CLICKS)
  expect(Date.now() - started).toBeLessThan(BUDGET_MS)
})
