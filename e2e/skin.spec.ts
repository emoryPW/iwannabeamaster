// E2E-SKIN: Settings skin picker, theme lock, Readable text switch, and the choice surviving a relaunch.
import { invoke } from './support/bridge'
import { createAi, expect, go, test } from './support/fixture'

test('Settings shows the skin select and cards, locks the theme, and Readable survives a relaunch', async ({
  run
}) => {
  const userData = run.userData()
  const first = await run.launch({ userData })
  const { page } = first
  await createAi(page)
  await go(page, 'settings')

  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-skin', 'pixel')
  const select = page.getByTestId('settings-skin')
  await expect(select).toBeVisible()
  await expect(select).toHaveValue('pixel')
  await expect(page.getByTestId('settings-skin-pixel')).toHaveAttribute('data-state', 'in-use')
  await expect(page.getByTestId('settings-skin-tabletop')).toHaveAttribute(
    'data-state',
    'available'
  )
  const soon = page.getByTestId('settings-skin-card-album')
  await expect(soon).toHaveAttribute('data-state', 'soon')
  await expect(soon).toHaveAttribute('aria-disabled', 'true')
  await expect(page.getByTestId('settings-theme')).toBeDisabled()
  await expect(page.getByTestId('settings-theme-hint')).toBeVisible()

  await expect(root).not.toHaveAttribute('data-readable', /.*/)
  const readable = page.getByTestId('settings-readable')
  await readable.click()
  await expect(readable).toHaveAttribute('aria-checked', 'true')
  await expect(root).toHaveAttribute('data-readable', '')
  expect((await invoke(page, 'core:snapshot', undefined)).prefs.readableText).toBe(true)

  await first.close()
  const second = await run.launch({ userData })
  await expect(second.page.locator('html')).toHaveAttribute('data-skin', 'pixel')
  await expect(second.page.locator('html')).toHaveAttribute('data-readable', '')
  await go(second.page, 'settings')
  await expect(second.page.getByTestId('settings-skin')).toHaveValue('pixel')
  await expect(second.page.getByTestId('settings-readable')).toHaveAttribute('aria-checked', 'true')
  await second.page.getByTestId('settings-readable').click()
  await expect(second.page.locator('html')).not.toHaveAttribute('data-readable', /.*/)
})
