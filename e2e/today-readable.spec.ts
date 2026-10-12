import { expect, test } from './support/fixture'
import {
  PINNED_NOW,
  configureViewport,
  expectTodayStrict,
  todayGeometry
} from './support/shell-layout'

// Readable Full at 1280x800 (dpr 1): the side column (menu + Today) stays above the timer bar, the whole bonus row
// is visible, and the menu is what shrinks (its nav scrolls inside): every link stays reachable.
for (const lang of ['en', 'zh-CN'] as const) {
  for (const scale of ['100', '125'] as const) {
    test(`Readable Today window clears the timer bar at 1280x800, ${scale}% (${lang})`, async ({
      run
    }) => {
      const hash = `#/home?demo=1&lang=${lang}&readable=1&now=${PINNED_NOW}&tz=0`
      const { app, page } = await run.launch({ env: { IWBAM_START_HASH: hash }, dpr: 1 })
      await configureViewport(app, page, { width: 1280, height: 800, dpr: 1 })
      await expect(page.locator('html')).toHaveAttribute('data-tier', 'full')
      await expect(page.locator('html')).toHaveAttribute('data-readable', '')
      if (scale === '125') {
        await page.evaluate(() => {
          location.hash = '#/settings'
        })
        await page.getByTestId('settings-scale').selectOption('125')
        await page.evaluate((h) => {
          location.hash = h
        }, hash.slice(1))
        await expect(page.getByTestId('pq-shell')).toBeVisible()
        await page.evaluate(async () => {
          window.dispatchEvent(new Event('resize'))
          await new Promise<void>((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r()))
          )
        })
      }
      const g = await todayGeometry(page)
      expect(g).not.toBeNull()
      if (!g) return
      expect(g.barTop).not.toBeNull()
      expectTodayStrict(g)
      const bonus = g.rows['hud-today-bonus']
      expect(bonus).not.toBeNull()
      if (g.barTop !== null && bonus) {
        expect(g.win.bottom).toBeLessThanOrEqual(g.barTop)
        expect(bonus.bottom).toBeLessThanOrEqual(g.barTop)
      }
      // The menu gave the room: every nav link can still be reached inside its own scroller
      const links = page.getByTestId('menu-window').getByRole('link')
      await expect(links).toHaveCount(8)
      await links.last().scrollIntoViewIfNeeded()
      await expect(links.last()).toBeInViewport()
    })
  }
}
