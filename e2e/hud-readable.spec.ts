import { expect, test } from './support/fixture'
import { PINNED_NOW, configureViewport } from './support/shell-layout'

// The HUD Practice window never cuts a glyph: Readable shows the compact hours figure inside the window,
// the plain run keeps the exact duration.
const EXACT = { en: '492 h 17 min', 'zh-CN': '492 小时 17 分钟' } as const

for (const lang of ['en', 'zh-CN'] as const) {
  for (const readable of [true, false]) {
    test(`HUD Practice time fits its window at 1280x800, ${readable ? 'Readable' : 'plain'} (${lang})`, async ({
      run
    }) => {
      const hash = `#/home?demo=1&lang=${lang}${readable ? '&readable=1' : ''}&now=${PINNED_NOW}&tz=0`
      const { app, page } = await run.launch({ env: { IWBAM_START_HASH: hash }, dpr: 1 })
      await configureViewport(app, page, { width: 1280, height: 800, dpr: 1 })
      await expect(page.locator('html')).toHaveAttribute('data-tier', 'full')
      const win = page.getByTestId('hud-practice')
      await expect(win).toBeVisible()
      const shown = win.locator(readable ? '.pq-hud-compact' : '.pq-hud-exact')
      await expect(shown).toBeVisible()
      const m = await win.evaluate((w) => {
        const el = [...w.querySelectorAll<HTMLElement>('.pq-hud-time > span')].find(
          (e) => e.getClientRects().length > 0 && !e.classList.contains('pq-hud-rings')
        )
        if (!el) return null
        const r = el.getBoundingClientRect()
        const wr = w.getBoundingClientRect()
        const cs = getComputedStyle(w)
        const right = wr.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight)
        return {
          text: el.textContent,
          right: r.right,
          limit: right,
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth
        }
      })
      expect(m).not.toBeNull()
      if (!m) return
      if (!readable) {
        expect(m.text).toBe(EXACT[lang])
        return
      }
      expect(m.text).toMatch(/^492\.2 /)
      expect(m.right).toBeLessThanOrEqual(m.limit + 0.5)
      expect(m.scrollWidth).toBeLessThanOrEqual(m.clientWidth + 1)
    })
  }
}
