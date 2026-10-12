// E2E-SKIN-TABLETOP: pick the tabletop skin in Settings, visit every route under it, and keep it after a relaunch.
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

test('the tabletop skin is selectable, renders every route, and survives a relaunch', async ({
  run
}) => {
  const userData = run.userData()
  const first = await run.launch({ userData })
  const { page } = first
  await createAi(page)
  await go(page, 'settings')

  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-skin', 'pixel')
  await expect(page.getByTestId('settings-skin-tabletop')).toHaveAttribute(
    'data-state',
    'available'
  )
  await page.getByTestId('settings-skin').selectOption('tabletop')
  await expect(root).toHaveAttribute('data-skin', 'tabletop')
  await expect(page.getByTestId('settings-skin-tabletop')).toHaveAttribute('data-state', 'in-use')
  await expect(page.getByTestId('tt-shell')).toBeVisible()

  const routes: (readonly [string, string])[] = [
    ...PAGES,
    [`mastery/${await nodeId(page, 'AI')}`, 'page-mastery']
  ]
  for (const [route, id] of routes) {
    await go(page, route)
    await expect(page.getByTestId(id), route).toBeVisible()
    await expect(page.getByTestId('error-boundary'), route).toHaveCount(0)
    await expect(root, route).toHaveAttribute('data-skin', 'tabletop')
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    )
    expect(overflow, `${route}: no horizontal page scroll`).toBeLessThanOrEqual(1)
  }

  await first.close()
  const second = await run.launch({ userData })
  await expect(second.page.locator('html')).toHaveAttribute('data-skin', 'tabletop')
  await go(second.page, 'settings')
  await expect(second.page.getByTestId('settings-skin')).toHaveValue('tabletop')
})
