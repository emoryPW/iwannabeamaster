import { expect, test } from './support/fixture'
import {
  PINNED_NOW,
  configureViewport,
  expectChipsUnclipped,
  expectMarkerAndValue,
  expectTodayStrict,
  goalGeometry,
  restGeometry,
  slotGeometry,
  todayGeometry
} from './support/shell-layout'
import { expectCompactRail, expectStreakEmblem, expectTightHero } from './support/rail-layout'

type Lang = 'en' | 'zh-CN'
const FULL_UNIT: Record<Lang, RegExp> = { en: /h$/, 'zh-CN': /小时$/ }
const hash = (lang: Lang, extra = ''): string =>
  `#/home?demo=1&lang=${lang}${extra}&now=${PINNED_NOW}&tz=0`

for (const lang of ['en', 'zh-CN'] as const) {
  test(`Full tier geometry (${lang}): goal chips, Today window and HUD rest-pips are unclipped`, async ({
    run
  }) => {
    const { app, page } = await run.launch({ env: { IWBAM_START_HASH: hash(lang) }, dpr: 1 })

    await configureViewport(app, page, { width: 1280, height: 800, dpr: 1 })
    await expect(page.locator('html')).toHaveAttribute('data-skin', 'pixel')
    await expect(page.locator('html')).toHaveAttribute('data-tier', 'full')
    await expect(page.getByTestId('pq-shell')).toHaveAttribute('data-layout', 'full')

    // 1. Goal chips at Full (3 x 48 x 32 art px): full units, true 8x8 markers, no clipping
    const goals = await goalGeometry(page)
    expectChipsUnclipped(goals)
    expectMarkerAndValue(goals)
    for (const chip of goals.chips) {
      if (chip?.kind === 'quantity') expect(chip.text).toMatch(FULL_UNIT[lang])
    }
    expect(goals.chips.some((c) => c?.kind === 'quantity')).toBe(true)

    for (const slot of await slotGeometry(page)) {
      expect(slot).not.toBeNull()
      if (!slot) continue
      expect(slot.scrollH).toBeLessThanOrEqual(slot.clientH)
      expect(slot.spanBottom).toBeLessThanOrEqual(slot.btnBottom)
    }

    // 2. Today window at Full: header, amount, meter, status and the separate bonus row
    await expect(page.getByTestId('hud-today')).toBeVisible()
    const today = await todayGeometry(page)
    expect(today).not.toBeNull()
    if (today) {
      expectTodayStrict(today)
      for (const id of ['hud-today-header', 'hud-today-amount', 'hud-today-status']) {
        expect(today.rows[id]).not.toBeNull()
      }
      // Bonus is its own figures row, never a second chip inside the status row
      expect(today.chips.length).toBeLessThanOrEqual(1)
      const bonus = today.rows['hud-today-bonus']
      const status = today.rows['hud-today-status']
      if (bonus && status) {
        expect(bonus.figs).toBe(true)
        expect(bonus.top).toBeGreaterThanOrEqual(status.bottom)
      }
    }
    await expect(
      page.locator('[data-testid="hud-today-status"] [data-testid="hud-today-bonus"]')
    ).toHaveCount(0)

    // 3. Full HUD rest-pips: no horizontal or vertical clipping of the 3 tent pips
    const rest = await restGeometry(page)
    expect(rest).not.toBeNull()
    if (rest) {
      expect(rest.scrollW).toBeLessThanOrEqual(rest.clientW)
      expect(rest.scrollH).toBeLessThanOrEqual(rest.clientH)
      expect(rest.pips).toHaveLength(3)
      for (const pip of rest.pips) {
        expect(pip.left).toBeGreaterThanOrEqual(rest.rest.left)
        expect(pip.right).toBeLessThanOrEqual(rest.rest.right)
        expect(pip.top).toBeGreaterThanOrEqual(rest.rest.top)
        expect(pip.bottom).toBeLessThanOrEqual(rest.rest.bottom)
      }
    }
  })

  // 1280x800 at DPR 1.5 is Medium (at DPR 1.25 it is still Full)
  test(`Medium goal chips (${lang}): bare quantity, one text node, true 8x8 marker, equal size`, async ({
    run
  }) => {
    const { app, page } = await run.launch({ env: { IWBAM_START_HASH: hash(lang) }, dpr: 1.5 })
    await configureViewport(app, page, { width: 1280, height: 800, dpr: 1.5 })
    await expect(page.locator('html')).toHaveAttribute('data-tier', 'medium')

    const goals = await goalGeometry(page)
    expectChipsUnclipped(goals)
    expectMarkerAndValue(goals)
    const chips = goals.chips.filter((c) => c !== null)
    expect(chips).toHaveLength(3)
    expect(chips.some((c) => c.kind === 'quantity')).toBe(true)
    for (const chip of chips) {
      if (chip.kind === 'quantity') {
        expect(chip.text).toMatch(/^[\d.,\s]+$/)
        expect(chip.text).not.toMatch(/h|時|时|小|d|天/)
      }
      expect(chip.chip.width).toBeGreaterThan(8 * chip.px)
      expect(chip.chip.height).toBeGreaterThan(8 * chip.px)
      expect(Math.abs(chip.chip.width - chips[0].chip.width)).toBeLessThanOrEqual(0.01)
      expect(Math.abs(chip.chip.height - chips[0].chip.height)).toBeLessThanOrEqual(0.01)
    }
  })
}

test('Compact and Tight tiers keep main-bar transport visible while running/paused and support keyboard options panel', async ({
  run
}) => {
  const { app, page } = await run.launch({
    env: {
      IWBAM_START_HASH: `#/home?demo=1&lang=en&grain=2&now=${PINNED_NOW}&tz=0`
    },
    dpr: 1
  })

  const tiers = [
    { name: 'compact', width: 1280, height: 800, dpr: 1 },
    { name: 'tight', width: 960, height: 640, dpr: 1 }
  ] as const

  for (const { name, width, height, dpr } of tiers) {
    await configureViewport(app, page, { width, height, dpr })
    await expect(page.locator('html')).toHaveAttribute('data-tier', name)
    await expect(page.getByTestId('pq-shell')).toHaveAttribute('data-layout', name)

    // Idle before opening options: Enter on bar-options must never start a timer
    const elapsed = page.getByTestId('timer-elapsed')
    await expect(elapsed).toHaveAttribute('data-state', 'idle')
    await expect(page.getByTestId('timer-start')).toBeVisible()
    await expect(page.getByTestId('timer-pause')).toBeDisabled()
    await expect(page.getByTestId('timer-stop')).toBeDisabled()
    await expect(page.getByTestId('timer-resume')).toHaveCount(0)

    // Keyboard open of bar-options panel and Escape focus return
    const optsBtn = page.getByTestId('bar-options')
    await expect(optsBtn).toBeVisible()
    await expect(optsBtn).toHaveAttribute('aria-expanded', 'false')
    await optsBtn.focus()
    await page.keyboard.press('Enter')
    await expect(optsBtn).toHaveAttribute('aria-expanded', 'true')

    const panel = page.getByTestId('bar-options-panel')
    await expect(panel).toBeVisible()
    await expect(panel.getByTestId('timer-node')).toBeVisible()
    await expect(panel.getByTestId('timer-mode')).toBeVisible()
    await expect(panel.getByTestId('bar-goals')).toBeVisible()

    const panelFits = await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>('[data-testid="bar-options-panel"]')
      if (!el) return null
      const r = el.getBoundingClientRect()
      return {
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
        vw: window.innerWidth,
        vh: window.innerHeight
      }
    })
    expect(panelFits).not.toBeNull()
    if (panelFits) {
      expect(panelFits.left).toBeGreaterThanOrEqual(0)
      expect(panelFits.top).toBeGreaterThanOrEqual(0)
      expect(panelFits.right).toBeLessThanOrEqual(panelFits.vw)
      expect(panelFits.bottom).toBeLessThanOrEqual(panelFits.vh)
    }

    await page.keyboard.press('Escape')
    await expect(optsBtn).toHaveAttribute('aria-expanded', 'false')
    await expect(page.getByTestId('bar-options-panel')).toHaveCount(0)
    await expect(optsBtn).toBeFocused()

    // Still idle after Escape: the panel interaction did not start or alter the timer
    await expect(elapsed).toHaveAttribute('data-state', 'idle')
    await expect(page.getByTestId('timer-start')).toBeVisible()
    await expect(page.getByTestId('timer-pause')).toBeDisabled()
    await expect(page.getByTestId('timer-stop')).toBeDisabled()
    await expect(page.getByTestId('timer-resume')).toHaveCount(0)

    // Start timer -> verify transport controls stay visible on the main bar while running
    await page.getByTestId('timer-start').click()
    await expect(page.getByTestId('timer-elapsed')).toHaveAttribute('data-state', 'running')
    for (const id of ['timer-start', 'timer-elapsed', 'timer-pause', 'timer-stop', 'bar-options']) {
      const box = await page.getByTestId(id).boundingBox()
      expect(box).not.toBeNull()
      if (box) {
        expect(box.width).toBeGreaterThan(0)
        expect(box.height).toBeGreaterThan(0)
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width).toBeLessThanOrEqual(width)
      }
    }

    // Real Chromium accessible names while running: Pause and Stop (Resume is not rendered yet)
    if (name === 'tight') {
      await expect(page.getByRole('button', { name: 'Pause', exact: true })).toHaveAttribute(
        'data-testid',
        'timer-pause'
      )
      await expect(page.getByRole('button', { name: 'Stop', exact: true })).toHaveAttribute(
        'data-testid',
        'timer-stop'
      )
    }

    // Pause timer -> verify Resume takes the Pause slot and transport stays visible while paused
    await page.getByTestId('timer-pause').click()
    await expect(page.getByTestId('timer-elapsed')).toHaveAttribute('data-state', 'paused')
    await expect(page.getByTestId('timer-pause')).toBeHidden()
    if (name === 'tight') {
      await expect(page.getByRole('button', { name: 'Resume', exact: true })).toHaveAttribute(
        'data-testid',
        'timer-resume'
      )
    }
    for (const id of [
      'timer-start',
      'timer-elapsed',
      'timer-resume',
      'timer-stop',
      'bar-options'
    ]) {
      const box = await page.getByTestId(id).boundingBox()
      expect(box).not.toBeNull()
      if (box) {
        expect(box.width).toBeGreaterThan(0)
        expect(box.height).toBeGreaterThan(0)
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width).toBeLessThanOrEqual(width)
      }
    }

    // While paused: Resume (already asserted above) and Stop; Pause is intentionally hidden
    if (name === 'tight') {
      await expect(page.getByRole('button', { name: 'Stop', exact: true })).toHaveAttribute(
        'data-testid',
        'timer-stop'
      )
      await expect(page.getByRole('button', { name: 'Pause', exact: true })).toHaveCount(0)
    }

    // Stop timer to reset to idle before the next tier
    await page.getByTestId('timer-stop').click()
    await expect(page.getByTestId('timer-elapsed')).toHaveAttribute('data-state', 'idle')
  }
})

test('Compact rail focus tooltip renders inside viewport without rail clipping and steam-dot sits in the rail', async ({
  run
}) => {
  const { app, page } = await run.launch({
    env: {
      IWBAM_START_HASH: `#/home?demo=1&lang=zh-CN&readable=1&now=${PINNED_NOW}&tz=0`
    },
    dpr: 1.5
  })

  // Verify startup appearance options (zh-CN + readable=1) at Medium (1280x800, dpr=1.5; at dpr=1.25 this size is still Full)
  await configureViewport(app, page, { width: 1280, height: 800, dpr: 1.5 })
  await expect(page.locator('html')).toHaveAttribute('data-tier', 'medium')
  await expect(page.locator('html')).toHaveAttribute('data-readable', '')
  // Medium shows the bare quantity: no unit in either script
  await expect(page.getByTestId('goal-level').locator('.pq-goal-value')).not.toContainText(/时|h/)
  expectMarkerAndValue(await goalGeometry(page))

  // Switch to Compact tier at the same DPR (880x640, dpr=1.5, grain 2 -> artW=330, artH=240)
  await configureViewport(app, page, { width: 880, height: 640, dpr: 1.5 })
  await expect(page.locator('html')).toHaveAttribute('data-tier', 'compact')
  await expect(page.getByTestId('pq-shell')).toHaveAttribute('data-layout', 'compact')

  // Single steam-dot instance placed inside the Compact menu rail
  await expect(page.getByTestId('steam-dot')).toHaveCount(1)
  await expect(page.getByTestId('menu-window').getByTestId('steam-dot')).toBeVisible()

  // Focus a nav link in the Compact rail and verify the tooltip appears inside the viewport outside the rail
  const navAchievements = page.getByTestId('nav-achievements')
  await navAchievements.focus()
  const tooltip = page.getByTestId('nav-tooltip')
  await expect(tooltip).toBeVisible()

  // The tooltip text is the localized label of the focused link
  await expect(tooltip).toHaveText('成就')
  await expectCompactRail(page, false)
})

// Short windows at grain 2 (the captured failure was 1280x800 g2): the nav is the one scroller, the status
// LED stays in the visible column, and the HUD streak fits at Short and Tight.
test('Compact rail scrolls inside the nav and the LED stays visible; HUD streak fits at Short and Tight', async ({
  run
}) => {
  const { app, page } = await run.launch({
    env: { IWBAM_START_HASH: `#/home?demo=1&lang=en&grain=2&now=${PINNED_NOW}&tz=0` },
    dpr: 1
  })
  await configureViewport(app, page, { width: 1280, height: 800, dpr: 1 })
  await expect(page.locator('html')).toHaveAttribute('data-tier', 'compact')
  await expectCompactRail(page, false)

  await configureViewport(app, page, { width: 1280, height: 500, dpr: 1 })
  await expect(page.locator('html')).toHaveAttribute('data-tier', 'compact')
  await expect(page.locator('html')).toHaveAttribute('data-short', '')
  await expectCompactRail(page, true)
  await expectStreakEmblem(page, false)

  await configureViewport(app, page, { width: 960, height: 640, dpr: 1 })
  await expect(page.locator('html')).toHaveAttribute('data-tier', 'tight')
  await expectStreakEmblem(page, true)
  await expectTightHero(page)
})

test('Tight Pause/Resume/Stop keep zh-CN accessible names in Chromium', async ({ run }) => {
  const { app, page } = await run.launch({
    env: { IWBAM_START_HASH: hash('zh-CN', '&grain=2') },
    dpr: 1
  })
  await configureViewport(app, page, { width: 960, height: 640, dpr: 1 })
  await expect(page.locator('html')).toHaveAttribute('data-tier', 'tight')
  await expect(page.getByRole('button', { name: '暂停', exact: true })).toHaveAttribute(
    'data-testid',
    'timer-pause'
  )
  await expect(page.getByRole('button', { name: '停止', exact: true })).toHaveAttribute(
    'data-testid',
    'timer-stop'
  )
  await page.getByTestId('timer-start').click()
  await page.getByRole('button', { name: '暂停', exact: true }).click()
  await expect(page.getByRole('button', { name: '继续', exact: true })).toHaveAttribute(
    'data-testid',
    'timer-resume'
  )
  await page.getByRole('button', { name: '停止', exact: true }).click()
  await expect(page.getByTestId('timer-elapsed')).toHaveAttribute('data-state', 'idle')
})

// The start hash has no uiScale parameter, so the 1.25x scale is set through the real Settings UI.
for (const lang of ['en', 'zh-CN'] as const) {
  test(`Readable at 1x and 1.25x keeps shell geometry unclipped (${lang})`, async ({ run }) => {
    const { app, page } = await run.launch({
      env: { IWBAM_START_HASH: hash(lang, '&readable=1') },
      dpr: 1
    })
    await configureViewport(app, page, { width: 1600, height: 1000, dpr: 1 })
    await expect(page.locator('html')).toHaveAttribute('data-readable', '')
    const check = async (): Promise<void> => {
      await page.evaluate(async () => {
        window.dispatchEvent(new Event('resize'))
        await new Promise<void>((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r()))
        )
      })
      const goals = await goalGeometry(page)
      if (goals.chips.some((c) => c !== null)) {
        expectChipsUnclipped(goals)
        expectMarkerAndValue(goals)
      }
      if (await page.getByTestId('hud-today').count()) {
        const today = await todayGeometry(page)
        if (today) expectTodayStrict(today)
      }
    }
    await check()
    await page.evaluate(() => {
      location.hash = '#/settings'
    })
    await page.getByTestId('settings-scale').selectOption('125')
    await page.evaluate((h) => {
      location.hash = h
    }, hash(lang, '&readable=1').slice(1))
    await expect(page.getByTestId('pq-shell')).toBeVisible()
    await check()
  })
}
