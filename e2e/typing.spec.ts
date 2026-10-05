// E2E-08: Chinese typed into a node title through insertText is stored exactly.
import { invoke } from './support/bridge'
import { createAi, expect, nodeId, test } from './support/fixture'

test('typing 线性代数 into a node title stores exactly that title', async ({ run }) => {
  const { page } = await run.launch()
  await createAi(page)
  const root = await nodeId(page, 'AI')
  const math = await nodeId(page, 'Math')
  await page.evaluate((id) => {
    window.location.hash = `#/mastery/${id}`
  }, root)

  await page.getByTestId(`node-row-${math}`).click()
  const title = page.getByTestId('node-title')
  await expect(title).toHaveValue('Math')
  await title.click()
  await title.fill('')
  await page.keyboard.insertText('线性代数')
  await expect(title).toHaveValue('线性代数')
  await page.keyboard.press('Enter')

  await expect
    .poll(async () => {
      const snap = await invoke(page, 'core:snapshot', undefined)
      return snap.doc.nodes.find((n) => n.id === math)?.title
    })
    .toBe('线性代数')
  await expect(page.getByTestId(`node-row-${math}`)).toContainText('线性代数')
})
