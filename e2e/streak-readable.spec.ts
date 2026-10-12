import { expect, test } from './support/fixture'
import { PINNED_NOW, configureViewport } from './support/shell-layout'
import { expectStreakOneLine } from './support/rail-layout'

// Readable Days and Best keep one line each at Full and Medium, at 100% and 125% UI scale (en and zh-CN).
// Grain 1 (dpr 1): 960 CSS px is 480 art px, which is Medium.
for (const lang of ['en', 'zh-CN'] as const) {
  for (const view of [
    { name: 'Full', width: 1280, height: 800, tier: 'full' },
    { name: 'Medium', width: 960, height: 640, tier: 'medium' }
  ] as const) {
    test(`Readable streak emblem keeps Days and Best on one line: ${view.name} (${lang})`, async ({
      run
    }) => {
      const { app, page } = await run.launch({
        env: { IWBAM_START_HASH: `#/home?demo=1&lang=${lang}&readable=1&now=${PINNED_NOW}&tz=0` },
        dpr: 1
      })
      await configureViewport(app, page, { width: view.width, height: view.height, dpr: 1 })
      await expect(page.locator('html')).toHaveAttribute('data-tier', view.tier)
      await expectStreakOneLine(page)

      await page.evaluate(() => {
        location.hash = '#/settings'
      })
      await page.getByTestId('settings-scale').selectOption('125')
      await page.evaluate((h) => {
        location.hash = h
      }, `/home?demo=1&lang=${lang}&readable=1&now=${PINNED_NOW}&tz=0`)
      await expect(page.getByTestId('pq-shell')).toBeVisible()
      await page.evaluate(async () => {
        window.dispatchEvent(new Event('resize'))
        await new Promise<void>((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r()))
        )
      })
      await expectStreakOneLine(page)
    })
  }
}

// The Readable emblem width rules belong to Full and Medium only: Compact keeps its 64 art px and Tight its own
// 56 to 74 art px range (shell-tiers.css), whatever the text.
for (const lang of ['en', 'zh-CN'] as const) {
  for (const view of [
    { name: 'Compact', width: 1280, height: 800, tier: 'compact' },
    { name: 'Tight', width: 960, height: 640, tier: 'tight' }
  ] as const) {
    test(`Readable emblem keeps its ${view.name} width rules (${lang})`, async ({ run }) => {
      const { app, page } = await run.launch({
        env: {
          IWBAM_START_HASH: `#/home?demo=1&lang=${lang}&readable=1&grain=2&now=${PINNED_NOW}&tz=0`
        },
        dpr: 1
      })
      await configureViewport(app, page, { width: view.width, height: view.height, dpr: 1 })
      await expect(page.locator('html')).toHaveAttribute('data-tier', view.tier)
      await expect(page.locator('html')).toHaveAttribute('data-readable', '')
      const g = await page.evaluate(() => {
        const px =
          parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui-scale')) * 2
        const em = document.querySelector<HTMLElement>('.pq-hud [data-testid="streak-emblem"]')
        if (!em) return null
        const cs = getComputedStyle(em)
        return {
          px,
          width: em.getBoundingClientRect().width,
          min: parseFloat(cs.minWidth),
          max: parseFloat(cs.maxWidth)
        }
      })
      expect(g).not.toBeNull()
      if (!g) return
      if (view.tier === 'compact') {
        expect(g.width).toBeCloseTo(64 * g.px, 0)
      } else {
        expect(g.min).toBeCloseTo(56 * g.px, 0)
        expect(g.max).toBeCloseTo(74 * g.px, 0)
      }
      expect(g.min).not.toBeCloseTo(70 * g.px, 0)
    })
  }
}
