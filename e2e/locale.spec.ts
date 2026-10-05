// E2E-04: switching the language to zh-CN changes the shell and survives a relaunch.
import { invoke } from './support/bridge'
import { createAi, expect, go, test } from './support/fixture'

test('the zh-CN switch translates the UI and is remembered', async ({ run }) => {
  const userData = run.userData()
  const first = await run.launch({ userData, env: { LC_ALL: 'en_US.UTF-8' } })
  const { page } = first
  await createAi(page)
  await go(page, 'settings')
  const english = await page.getByTestId('nav-settings').innerText()
  await page.getByTestId('settings-language').selectOption('zh-CN')

  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await expect(page.getByTestId('nav-settings')).not.toHaveText(english)
  await expect(page.getByTestId('nav-settings')).toHaveText(/[一-鿿]/)
  const snap = await invoke(page, 'core:snapshot', undefined)
  expect(snap.prefs.language).toBe('zh-CN')

  await first.close()
  const second = await run.launch({ userData })
  await expect(second.page.locator('html')).toHaveAttribute('lang', 'zh-CN')
})
