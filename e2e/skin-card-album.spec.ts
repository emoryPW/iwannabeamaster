// E2E-SKIN-CARD-ALBUM: pick the card-album skin in Settings, visit every route under it, and keep it after a relaunch.
import { createAi, expect, go, nodeId, test } from './support/fixture'
import { configureViewport } from './support/shell-layout'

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

test('the card-album skin is selectable, renders every route, and survives a relaunch', async ({
  run
}) => {
  const userData = run.userData()
  const first = await run.launch({ userData })
  const { page } = first
  await createAi(page)
  await go(page, 'settings')

  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-skin', 'pixel')
  await expect(page.getByTestId('settings-skin-card-album')).toHaveAttribute(
    'data-state',
    'available'
  )
  await page.getByTestId('settings-skin').selectOption('card-album')
  await expect(root).toHaveAttribute('data-skin', 'card-album')
  await expect(page.getByTestId('settings-skin-card-album')).toHaveAttribute('data-state', 'in-use')
  await expect(page.getByTestId('ca-shell')).toBeVisible()

  const routes: (readonly [string, string])[] = [
    ...PAGES,
    [`mastery/${await nodeId(page, 'AI')}`, 'page-mastery']
  ]
  for (const [route, id] of routes) {
    await go(page, route)
    await expect(page.getByTestId(id), route).toBeVisible()
    await expect(page.getByTestId('error-boundary'), route).toHaveCount(0)
    await expect(root, route).toHaveAttribute('data-skin', 'card-album')
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    )
    expect(overflow, `${route}: no horizontal page scroll`).toBeLessThanOrEqual(1)
  }

  await go(page, 'achievements')
  const card = page.getByTestId('inv-grid').getByRole('gridcell').first().locator('.ca-ach')
  await expect(card.locator('svg.ca-card-win')).toBeVisible()
  await expect(card.locator('.ca-card-no')).toHaveText(/^\d{3}$/)

  await go(page, 'home')
  await expect(page.locator('[data-art-slot="card-album.home"]')).toHaveAttribute(
    'data-art-state',
    'fallback'
  )
  await expect(page.locator('[data-art-slot="card-album.route"]')).toHaveAttribute(
    'data-art-state',
    'fallback'
  )

  await configureViewport(first.app, page, { width: 1280, height: 800, dpr: 1 })
  await go(page, `mastery/${await nodeId(page, 'AI')}`)
  const tree = await page.getByTestId('goal-tree').boundingBox()
  expect(tree, 'the goal tree is on the page').not.toBeNull()
  expect(tree?.y ?? 9999, 'the goal tree starts in the first viewport').toBeLessThan(560)

  await go(page, 'home')
  await page.evaluate(() => {
    const seen: string[] = []
    ;(window as unknown as { __motion: string[] }).__motion = seen
    new MutationObserver(() => {
      const v = document.documentElement.getAttribute('data-practice-motion')
      if (v && seen.at(-1) !== v) seen.push(v)
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-practice-motion']
    })
  })
  await page.getByTestId('timer-start').click()
  await expect(page.getByTestId('timer-elapsed')).toBeVisible()
  await page.getByTestId('timer-pause').click()
  await page.getByTestId('timer-resume').click()
  const events = (): Promise<string[]> =>
    page.evaluate(() => (window as unknown as { __motion: string[] }).__motion)
  await expect
    .poll(async () => (await events()).filter((e) => e !== 'saved'))
    .toEqual(['start', 'pause', 'resume'])
  await expect(root).not.toHaveAttribute('data-practice-motion', /.+/)

  await first.close()
  const second = await run.launch({ userData })
  await expect(second.page.locator('html')).toHaveAttribute('data-skin', 'card-album')
  await go(second.page, 'settings')
  await expect(second.page.getByTestId('settings-skin')).toHaveValue('card-album')
})
