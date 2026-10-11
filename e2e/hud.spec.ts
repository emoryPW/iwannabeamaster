// E2E-HUD: the HUD portrait opens the mastery page, digit keys navigate, Space and the bar Start start the timer.
import { invoke } from './support/bridge'
import { createAi, expect, test } from './support/fixture'
import { configureViewport } from './support/shell-layout'

const ROUTES = [
  'home',
  'plan',
  'masteries',
  'achievements',
  'stats',
  'benchmarks',
  'log',
  'settings'
]

test('the HUD portrait opens the mastery page and digits navigate', async ({ run }) => {
  const { page } = await run.launch()
  await createAi(page)
  const portrait = page.getByTestId('hud-portrait')
  await expect(portrait).toBeVisible()
  await portrait.click()
  await expect(page).toHaveURL(/#\/mastery\//)
  await expect(page.getByTestId('hud-portrait')).toBeVisible()

  await page.locator('body').click({ position: { x: 1, y: 1 } })
  for (const [i, route] of ROUTES.entries()) {
    await page.keyboard.press(String(i + 1))
    await expect
      .poll(() => page.evaluate(() => window.location.hash))
      .toMatch(new RegExp(`^#/${route}`))
  }
})

test('Space starts the timer', async ({ run }) => {
  const { page } = await run.launch()
  await createAi(page)
  await page.evaluate(() => {
    window.location.hash = '#/home'
    ;(document.activeElement as HTMLElement | null)?.blur()
  })
  await page.keyboard.press('Space')
  await expect(page.getByTestId('timer-elapsed')).toBeVisible()
  expect((await invoke(page, 'core:snapshot', undefined)).timer.kind).toBe('running')
})

test('the bar Start works at 960x640 and the stop control stays visible', async ({ run }) => {
  const { app, page } = await run.launch({ dpr: 1 })
  await createAi(page)
  await configureViewport(app, page, { width: 960, height: 640, dpr: 1 })
  const start = page.getByTestId('timer-start')
  await expect(start).toBeVisible()
  await expect(start).toBeEnabled()
  await start.click()
  await expect(page.getByTestId('timer-elapsed')).toBeVisible()
  expect((await invoke(page, 'core:snapshot', undefined)).timer.kind).toBe('running')
  const stop = page.getByTestId('timer-stop')
  await expect(stop).toBeVisible()
  const box = await stop.boundingBox()
  expect(box).not.toBeNull()
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(640)
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(960)
})
