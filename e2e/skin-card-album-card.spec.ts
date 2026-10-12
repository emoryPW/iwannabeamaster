// E2E-SKIN-CARD-ALBUM-CARD: the Home hero card keeps its anatomy (name bar, window, description strip) inside its frame at
// 960, 1280 and 1920 wide with nothing clipped or overlapping, and the detail reveal gates hold on an ACTUALLY opened
// <details> in the real cascade under Reduce Motion, Quiet, a hidden window and the OS query.
import type { Page } from '@playwright/test'
import { createAi, expect, go, nodeId, test } from './support/fixture'
import { configureViewport } from './support/shell-layout'

interface Box {
  x: number
  y: number
  w: number
  h: number
}

async function box(page: Page, selector: string): Promise<Box> {
  const b = await page.locator(selector).first().boundingBox()
  expect(b, selector).not.toBeNull()
  return { x: b?.x ?? 0, y: b?.y ?? 0, w: b?.width ?? 0, h: b?.height ?? 0 }
}

const inside = (inner: Box, outer: Box): boolean =>
  inner.x >= outer.x - 0.5 &&
  inner.y >= outer.y - 0.5 &&
  inner.x + inner.w <= outer.x + outer.w + 0.5 &&
  inner.y + inner.h <= outer.y + outer.h + 0.5

test('the home hero card keeps its anatomy whole at 960, 1280 and 1920', async ({ run }) => {
  const first = await run.launch({ userData: run.userData(), dpr: 1 })
  const { page } = first
  await createAi(page)
  await go(page, 'settings')
  await page.getByTestId('settings-skin').selectOption('card-album')
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'card-album')
  const masteryId = await nodeId(page, 'AI')

  for (const [width, height] of [
    [960, 700],
    [1280, 800],
    [1920, 1080]
  ] as const) {
    await configureViewport(first.app, page, { width, height, dpr: 1 })
    await go(page, 'home')
    await expect(page.getByTestId('home-camp')).toBeVisible()
    const tag = `${width}x${height}`
    const card = await box(page, '[data-testid="home-camp"]')
    const head = await box(page, '.ca-scene-head')
    const stage = await box(page, '.ca-scene-stage')
    const caption = await box(page, '.ca-scene-caption')
    for (const [name, b] of [
      ['name bar', head],
      ['window', stage],
      ['description', caption]
    ] as const) {
      expect(inside(b, card), `${tag}: ${name} is inside the card`).toBe(true)
    }
    expect(head.y + head.h, `${tag}: name bar above window`).toBeLessThanOrEqual(stage.y + 1)
    expect(stage.y + stage.h, `${tag}: window above description`).toBeLessThanOrEqual(caption.y + 1)
    // The name is the real hero title; the code is the tail of the real mastery id.
    await expect(page.getByTestId('camp-card-name')).not.toHaveText('')
    expect(
      await page.getByTestId('camp-card-code').textContent(),
      `${tag}: code from the mastery id`
    ).toBe(masteryId.slice(-6).toUpperCase())
    // Nothing in the name bar or description is cut off, and the live overlays sit inside the window.
    const clipped = await page.evaluate(() =>
      [
        ...document.querySelectorAll<HTMLElement>(
          '.ca-scene-title, .ca-scene-day, .ca-scene-caption p'
        )
      ]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.className)
    )
    expect(clipped, `${tag}: no clipped text on the card`).toEqual([])
    for (const sel of ['[data-testid="home-camp-hero"]', '[data-testid="camp-sign"]']) {
      expect(inside(await box(page, sel), stage), `${tag}: ${sel} inside the window`).toBe(true)
    }
    const hero = await box(page, '[data-testid="home-camp-hero"]')
    const sign = await box(page, '[data-testid="camp-sign"]')
    const apart =
      hero.x + hero.w <= sign.x || sign.x + sign.w <= hero.x || hero.y + hero.h <= sign.y
    expect(apart, `${tag}: adventurer and signpost do not overlap`).toBe(true)

    await go(page, `mastery/${masteryId}`)
    await expect(page.getByTestId('page-mastery')).toBeVisible()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    )
    expect(overflow, `${tag}: mastery has no horizontal scroll`).toBeLessThanOrEqual(1)
  }
})

test('an opened details keeps a finite 200 ms reveal and stops under every motion gate', async ({
  run
}) => {
  const first = await run.launch({ userData: run.userData() })
  const { page } = first
  await createAi(page)
  await go(page, 'settings')
  await page.getByTestId('settings-skin').selectOption('card-album')
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'card-album')
  await go(page, 'home')
  // The host's own OS setting must not decide the baseline.
  await page.emulateMedia({ reducedMotion: 'no-preference' })

  const probe = (): Promise<{ name: string; dur: string; count: string }> =>
    page.evaluate(() => {
      document.getElementById('ca-probe')?.remove()
      const d = document.createElement('details')
      d.id = 'ca-probe'
      d.innerHTML = '<summary>s</summary><div id="ca-probe-body">body</div>'
      d.open = true
      document.body.append(d)
      const cs = getComputedStyle(document.getElementById('ca-probe-body') as HTMLElement)
      return {
        name: cs.animationName,
        dur: cs.animationDuration,
        count: cs.animationIterationCount
      }
    })

  // The skin sheet may land a beat after the route: wait for the reveal before judging the gates.
  await expect.poll(async () => (await probe()).name).toBe('ca-mo-detail')
  const normal = await probe()
  expect(normal).toEqual({ name: 'ca-mo-detail', dur: '0.2s', count: '1' })

  const root = page.locator('html')
  for (const [mode, on, off] of [
    [
      'reduce motion',
      () => document.documentElement.setAttribute('data-reduce-motion', 'on'),
      () => document.documentElement.removeAttribute('data-reduce-motion')
    ],
    [
      'quiet',
      () => document.documentElement.setAttribute('data-ca-quiet', ''),
      () => document.documentElement.removeAttribute('data-ca-quiet')
    ],
    [
      'hidden window',
      () => document.documentElement.setAttribute('data-hidden', ''),
      () => document.documentElement.removeAttribute('data-hidden')
    ]
  ] as const) {
    await page.evaluate(on)
    expect((await probe()).name, `${mode}: no animation on an open details`).toBe('none')
    await page.evaluate(off)
    expect((await probe()).name, `${mode}: back to the reveal`).toBe('ca-mo-detail')
  }

  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect((await probe()).name, 'OS reduce: no animation').toBe('none')
  await root.evaluate((el) => el.setAttribute('data-reduce-motion', 'off'))
  expect((await probe()).name, 'explicit Off beats the OS query').toBe('ca-mo-detail')
})
