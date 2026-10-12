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

  // The page is paper (an open book on a walnut table), not a dark window.
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  expect(bg, 'the page is paper').toBe('rgb(233, 221, 195)')

  // Home: the scenery is the replaceable art slot (vector fallback today); twelve shields have twelve subjects.
  await go(page, 'home')
  await expect(page.getByTestId('page-home')).toBeVisible()
  await expect(page.locator('[data-art-slot="tabletop.home"]')).toHaveAttribute(
    'data-art-state',
    'fallback'
  )
  await expect(page.locator('[data-art-slot="tabletop.route"]')).toHaveAttribute(
    'data-art-state',
    'fallback'
  )
  const shields = await page
    .locator('.tt-room-tile')
    .evaluateAll((els) => els.map((e) => e.innerHTML.replace(/#[0-9a-fA-F]{6}/g, '')))
  expect(shields).toHaveLength(12)
  expect(new Set(shields).size, 'twelve different shield subjects').toBe(12)
  await expect(page.getByTestId('home-camp-hero')).toBeVisible()

  // Starting the timer shows one practice-start event on <html> (an attribute that goes away by itself).
  await page.evaluate(() => {
    const w = window as unknown as { __ttMotion: string[] }
    w.__ttMotion = []
    new MutationObserver(() => {
      const v = document.documentElement.getAttribute('data-practice-motion')
      if (v) w.__ttMotion.push(v)
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-practice-motion']
    })
  })
  await page.getByTestId('timer-start').click()
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __ttMotion: string[] }).__ttMotion))
    .toContain('start')
  await expect(root).not.toHaveAttribute('data-practice-motion', /.+/)

  await first.close()
  const second = await run.launch({ userData })
  await expect(second.page.locator('html')).toHaveAttribute('data-skin', 'tabletop')
  await go(second.page, 'settings')
  await expect(second.page.getByTestId('settings-skin')).toHaveValue('tabletop')
})

test('the tabletop mastery page shows the goal tree in the first viewport', async ({ run }) => {
  const { page } = await run.launch()
  await createAi(page)
  await go(page, 'settings')
  await page.getByTestId('settings-skin').selectOption('tabletop')
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'tabletop')
  await go(page, `mastery/${await nodeId(page, 'AI')}`)
  await expect(page.getByTestId('page-mastery')).toBeVisible()
  const tree = page.locator('.pq-tree-list')
  await expect(tree).toBeVisible()
  const box = await tree.boundingBox()
  const viewport = page.viewportSize()
  expect(box, 'the outline has a box').not.toBeNull()
  expect(box!.y, 'the outline starts in the first viewport').toBeLessThan(
    (viewport?.height ?? 800) - 160
  )
})

test('the tabletop home is an atlas: a map plate with the live camp as a separate inset', async ({
  run
}) => {
  const { page } = await run.launch()
  await createAi(page)
  await go(page, 'settings')
  await page.getByTestId('settings-skin').selectOption('tabletop')
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'tabletop')
  await go(page, 'home')
  await expect(page.getByTestId('home-camp-hero')).toBeVisible()
  const geometry = async (): Promise<{
    map: DOMRect
    inset: DOMRect
    hero: DOMRect
    sign: DOMRect | null
    tokens: DOMRect | null
    clip: { left: number; top: number; right: number; bottom: number }
    overflow: number
  }> =>
    page.evaluate(() => {
      const r = (sel: string): DOMRect | null =>
        document.querySelector(sel)?.getBoundingClientRect() ?? null
      // The stage clips (overflow hidden) at its padding box: its rect minus the leather border.
      const stage = document.querySelector('.tt-scene-stage') as HTMLElement
      const sr = stage.getBoundingClientRect()
      const cs = getComputedStyle(stage)
      const clip = {
        left: sr.left + parseFloat(cs.borderLeftWidth),
        top: sr.top + parseFloat(cs.borderTopWidth),
        right: sr.right - parseFloat(cs.borderRightWidth),
        bottom: sr.bottom - parseFloat(cs.borderBottomWidth)
      }
      return {
        clip,
        tokens: r('.tt-scene-tokens'),
        map: r('.tt-scene-box')!,
        inset: r('.tt-scene-inset')!,
        hero: r('[data-testid="home-camp-hero"]')!,
        sign: r('[data-testid="camp-sign"]'),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
      }
    })
  for (const [w, h] of [
    [1280, 800],
    [1150, 800],
    [960, 640],
    [1920, 1080]
  ] as const) {
    await page.setViewportSize({ width: w, height: h })
    await expect(page.getByTestId('home-camp-hero')).toBeVisible()
    const g = await geometry()
    const at = `${String(w)}x${String(h)}`
    // The map is the main painting and the inset is a distinct third of it, inside it, at the lower left.
    const share = g.inset.width / g.map.width
    expect(share, `${at}: inset is 30 to 35 percent of the map`).toBeGreaterThan(0.3)
    expect(share, `${at}: inset is 30 to 35 percent of the map`).toBeLessThan(0.36)
    expect(g.inset.left, at).toBeGreaterThanOrEqual(g.map.left - 1)
    expect(g.inset.bottom, at).toBeLessThanOrEqual(g.map.bottom + 1)
    expect(g.inset.left - g.map.left, `${at}: lower left`).toBeLessThan(g.map.width * 0.1)
    // The hero is a real target inside the inset; the sign tag sits beside the inset, never on it.
    expect(g.hero.width, `${at}: hero width`).toBeGreaterThanOrEqual(24)
    expect(g.hero.height, `${at}: hero height`).toBeGreaterThanOrEqual(24)
    expect(g.hero.left, at).toBeGreaterThanOrEqual(g.inset.left - 1)
    expect(g.hero.right, at).toBeLessThanOrEqual(g.inset.right + 1)
    expect(g.sign, `${at}: sign`).not.toBeNull()
    expect(g.sign!.left, `${at}: sign is outside the inset`).toBeGreaterThanOrEqual(g.inset.right)
    expect(g.sign!.right, `${at}: sign is on the page`).toBeLessThanOrEqual(g.map.right + 1)
    expect(g.overflow, `${at}: no horizontal scroll`).toBeLessThanOrEqual(1)
    // Nothing the map carries is clipped by the stage: the whole box, the inset, the sign and the rest tokens sit
    // inside the stage's clip bounds (the box is contained on both axes, never cropped).
    const inClip = (name: string, d: DOMRect): void => {
      expect(d.left, `${at}: ${name} left in clip`).toBeGreaterThanOrEqual(g.clip.left - 1)
      expect(d.top, `${at}: ${name} top in clip`).toBeGreaterThanOrEqual(g.clip.top - 1)
      expect(d.right, `${at}: ${name} right in clip`).toBeLessThanOrEqual(g.clip.right + 1)
      expect(d.bottom, `${at}: ${name} bottom in clip`).toBeLessThanOrEqual(g.clip.bottom + 1)
    }
    inClip('map box', g.map)
    inClip('inset', g.inset)
    inClip('sign', g.sign!)
    if (g.tokens) inClip('tokens', g.tokens)
    expect(g.map.width / g.map.height, `${at}: map keeps its 700:360 aspect`).toBeCloseTo(
      700 / 360,
      1
    )
  }
  // The map plate is the slot's vector fallback and carries no words.
  const slot = page.locator('[data-art-slot="tabletop.home"]')
  await expect(slot).toHaveAttribute('data-art-state', 'fallback')
  expect(await slot.locator('text').count()).toBe(0)
  await expect(slot.locator('#tt-map-land')).toHaveCount(1)
})
