// E2E-SKIN-UKIYOE: pick the ukiyoe skin in Settings, visit every route under it, and keep it after a relaunch.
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

test('the ukiyoe skin is selectable, renders every route, and survives a relaunch', async ({
  run
}) => {
  const userData = run.userData()
  const first = await run.launch({ userData })
  const { page } = first
  await createAi(page)
  await go(page, 'settings')

  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-skin', 'pixel')
  await expect(page.getByTestId('settings-skin-ukiyoe')).toHaveAttribute('data-state', 'available')
  await page.getByTestId('settings-skin').selectOption('ukiyoe')
  await expect(root).toHaveAttribute('data-skin', 'ukiyoe')
  await expect(page.getByTestId('settings-skin-ukiyoe')).toHaveAttribute('data-state', 'in-use')
  await expect(page.getByTestId('uk-shell')).toBeVisible()

  const routes: (readonly [string, string])[] = [
    ...PAGES,
    [`mastery/${await nodeId(page, 'AI')}`, 'page-mastery']
  ]
  for (const [route, id] of routes) {
    await go(page, route)
    await expect(page.getByTestId(id), route).toBeVisible()
    await expect(page.getByTestId('error-boundary'), route).toHaveCount(0)
    await expect(root, route).toHaveAttribute('data-skin', 'ukiyoe')
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    )
    expect(overflow, `${route}: no horizontal page scroll`).toBeLessThanOrEqual(1)
  }

  await first.close()
  const second = await run.launch({ userData })
  await expect(second.page.locator('html')).toHaveAttribute('data-skin', 'ukiyoe')
  await go(second.page, 'settings')
  await expect(second.page.getByTestId('settings-skin')).toHaveValue('ukiyoe')
})

test('the ukiyoe home draws the station print in its art slot, keeps the traveller clickable and never idles', async ({
  run
}) => {
  const { page } = await run.launch({ userData: run.userData(), dpr: 1 })
  await createAi(page)
  await go(page, 'settings')
  await page.getByTestId('settings-skin').selectOption('ukiyoe')
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'ukiyoe')
  await go(page, 'home')

  const slot = page.locator('[data-art-slot="ukiyoe.home"]')
  await expect(slot).toHaveAttribute('data-art-state', 'fallback')
  await expect(slot.locator('svg')).toBeVisible()
  await expect(page.getByTestId('home-camp-hero')).toBeVisible()

  const running = await page.evaluate(
    () =>
      document
        .getAnimations()
        .filter(
          (a) => a.playState === 'running' && (a.effect?.getTiming().iterations ?? 1) === Infinity
        ).length
  )
  expect(running, 'no infinite animation runs on the ukiyoe home').toBe(0)

  // A real frame, not an exact width: Chromium snaps a 1.5px border to a whole device pixel (1px at DPR 1).
  const frame = await page.evaluate(() => {
    const cs = getComputedStyle(document.querySelector('[data-ui="panel"]') as Element)
    return { border: parseFloat(cs.borderTopWidth), style: cs.borderTopStyle, shadow: cs.boxShadow }
  })
  expect(frame.style, 'the panel frame is drawn').not.toBe('none')
  expect(frame.border, 'the panel frame is at least a device-pixel line').toBeGreaterThanOrEqual(1)
})

test('the ukiyoe plain achievement reward is centred and fully inside the stage during and after its reveal', async ({
  run
}) => {
  // Dev-only capture hash: the skin and one ceremony beat (DAYS_100 is a tier 3 achievement with no rank art).
  const hash = '#/home?lang=en&skin=ukiyoe&light=ach:DAYS_100'
  const { app, page } = await run.launch({
    userData: run.userData('--preset', 'near100'),
    env: { IWBAM_START_HASH: hash },
    dpr: 1
  })
  await configureViewport(app, page, { width: 1280, height: 800, dpr: 1 })
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'ukiyoe')
  const stage = page.getByTestId('celebration-stage')
  await expect(stage).toHaveAttribute('data-kind', 'achievement', { timeout: 15_000 })
  const item = stage.locator('.uk-cel-item')
  await expect(item).toBeVisible()

  // Drive the reveal by its own timeline (no sleeps): the item animation is paused and set to the first frame,
  // the middle and the end, then finished and measured again.
  const frames = await item.evaluate((el) => {
    const anim = el
      .getAnimations()
      .find((a) => (a as CSSAnimation).animationName === 'uk-mo-reveal-item')
    if (!anim) return null
    const art = el.closest('.uk-cel-art') as HTMLElement
    const measure = (at: string): Record<string, number | string> => {
      const i = el.getBoundingClientRect()
      const a = art.getBoundingClientRect()
      return {
        at,
        iL: i.left,
        iT: i.top,
        iR: i.right,
        iB: i.bottom,
        aL: a.left,
        aT: a.top,
        aR: a.right,
        aB: a.bottom,
        layoutH: (el as HTMLElement).offsetHeight
      }
    }
    anim.pause()
    const out: Record<string, number | string>[] = []
    for (const t of [0, 350, 700]) {
      anim.currentTime = t
      out.push(measure(`${t}ms`))
    }
    anim.finish()
    out.push(measure('finished'))
    return out
  })
  expect(frames, 'the reveal runs the item-only keyframes (motion is on)').not.toBeNull()
  for (const f of frames ?? []) {
    const at = String(f.at)
    const n = (k: string): number => f[k] as number
    expect(n('iL'), `${at}: left inside the stage`).toBeGreaterThanOrEqual(n('aL') - 0.5)
    expect(n('iR'), `${at}: right inside the stage`).toBeLessThanOrEqual(n('aR') + 0.5)
    expect(n('iT'), `${at}: top inside the stage`).toBeGreaterThanOrEqual(n('aT') - 0.5)
    expect(n('iB'), `${at}: bottom inside the stage`).toBeLessThanOrEqual(n('aB') + 0.5)
    const dx = (n('iL') + n('iR')) / 2 - (n('aL') + n('aR')) / 2
    expect(Math.abs(dx), `${at}: horizontally centred`).toBeLessThanOrEqual(1)
  }
  // At rest the item sits at its static place: centred across, and 8 percent of its height above the middle.
  const last = frames?.[frames.length - 1]
  if (last) {
    const n = (k: string): number => last[k] as number
    const dy = (n('iT') + n('iB')) / 2 - (n('aT') + n('aB')) / 2
    expect(
      Math.abs(dy + n('layoutH') * 0.08),
      'finished: vertical place of translate(-50%, -58%)'
    ).toBeLessThanOrEqual(1.5)
  }
})
