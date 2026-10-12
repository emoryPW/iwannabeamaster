import { expect, test } from './support/fixture'
import { PINNED_NOW } from './support/shell-layout'

// The pixel Stats garden is a real keyboard listbox: options are visible, arrows move the selection,
// a stationary pointer never overrides the keyboard, and the table alternative still opens.
for (const lang of ['en', 'zh-CN'] as const) {
  test(`Pixel Stats garden listbox: options, arrows, hover vs keyboard, table (${lang})`, async ({
    run
  }) => {
    const { page } = await run.launch({
      env: { IWBAM_START_HASH: `#/stats?demo=1&lang=${lang}&now=${PINNED_NOW}&tz=0` },
      dpr: 1
    })
    const box = page.getByRole('listbox')
    await expect(box).toBeVisible()
    const cells = page.getByTestId('heat-cell')
    await expect(cells).toHaveCount(371)
    await expect(cells.first()).toBeVisible()

    const readout = page.getByTestId('stats-garden-readout')
    await cells.nth(200).hover()
    await expect(readout).toHaveText((await cells.nth(200).getAttribute('aria-label')) ?? '')

    // The pointer stays on cell 200; the keyboard selection must win.
    await box.focus()
    await page.keyboard.press('ArrowRight')
    const id = await box.getAttribute('aria-activedescendant')
    expect(id).toBeTruthy()
    const label = await page.locator(`[id="${id}"]`).getAttribute('aria-label')
    expect(label).not.toBe(await cells.nth(200).getAttribute('aria-label'))
    await expect(readout).toHaveText(label ?? '')
    await expect(page.locator(`[id="${id}"]`)).toHaveAttribute('aria-selected', 'true')

    const toggle = page.getByTestId('heatmap-table-toggle')
    await toggle.click()
    await expect(page.getByTestId('heatmap-table')).toBeVisible()
  })
}
