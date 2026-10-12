// E2E-SKIN-DANQING: pick the danqing skin in Settings, visit every route under it (a light paper page with replaceable art
// slots and a practice-start motion), and keep it after a relaunch.
import { createAi, expect, go, nodeId, test } from './support/fixture'

const PAGES: readonly (readonly [string, string])[] = [
  ['home', 'page-home'],
  ['plan', 'page-plan'],
  ['masteries', 'page-masteries'],
  ['benchmarks', 'page-benchmarks'],
  ['achievements', 'page-achievements'],
  ['stats', 'page-stats'],
  ['log', 'page-log'],
  ['settings', 'page-settings'],
  ['honest', 'page-honest'],
  ['about', 'page-about'],
  ['onboarding', 'page-onboarding'],
  ['results', 'results-screen']
]

test('the danqing skin is selectable, renders every route, and survives a relaunch', async ({
  run
}) => {
  const userData = run.userData()
  const first = await run.launch({ userData })
  const { page } = first
  await createAi(page)
  await go(page, 'settings')

  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-skin', 'pixel')
  await expect(page.getByTestId('settings-skin-danqing')).toHaveAttribute('data-state', 'available')
  await page.getByTestId('settings-skin').selectOption('danqing')
  await expect(root).toHaveAttribute('data-skin', 'danqing')
  await expect(page.getByTestId('settings-skin-danqing')).toHaveAttribute('data-state', 'in-use')
  await expect(page.getByTestId('dq-shell')).toBeVisible()

  const routes: (readonly [string, string])[] = [
    ...PAGES,
    [`mastery/${await nodeId(page, 'AI')}`, 'page-mastery']
  ]
  for (const [route, id] of routes) {
    await go(page, route)
    await expect(page.getByTestId(id), route).toBeVisible()
    await expect(page.getByTestId('error-boundary'), route).toHaveCount(0)
    await expect(root, route).toHaveAttribute('data-skin', 'danqing')
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    )
    expect(overflow, `${route}: no horizontal page scroll`).toBeLessThanOrEqual(1)
  }

  await go(page, 'home')
  await expect(page.locator('[data-art-slot="danqing.home"]')).toHaveAttribute(
    'data-art-state',
    'fallback'
  )
  await expect(page.locator('[data-art-slot="danqing.route"]')).toHaveAttribute(
    'data-art-state',
    'fallback'
  )
  const page_bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  expect(page_bg, 'the page is warm paper, not lacquer').toBe('rgb(239, 227, 200)')

  // Starting the timer shows one practice-start event on <html> (an attribute that goes away by itself).
  await page.evaluate(() => {
    const w = window as unknown as { __dqMotion: string[] }
    w.__dqMotion = []
    new MutationObserver(() => {
      const v = document.documentElement.getAttribute('data-practice-motion')
      if (v) w.__dqMotion.push(v)
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-practice-motion']
    })
  })
  await page.getByTestId('timer-start').click()
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __dqMotion: string[] }).__dqMotion))
    .toContain('start')
  await expect(root).not.toHaveAttribute('data-practice-motion', /.+/)

  await first.close()
  const second = await run.launch({ userData })
  await expect(second.page.locator('html')).toHaveAttribute('data-skin', 'danqing')
  await go(second.page, 'settings')
  await expect(second.page.getByTestId('settings-skin')).toHaveValue('danqing')
})
