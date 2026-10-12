/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */
// The hosted art studio (docs/design/art-v4/studio/hosted-art-studio.html): an HTML fragment for a viewer that blocks
// downloads. Export must copy text and show a preview, and must never start a download or create a blob: URL.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

interface Built {
  buildHostedStudio(o: { out: string }): { out: string; bytes: number }
}

declare global {
  interface Window {
    __clip: string[]
    __downloads: string[]
    __blobUrls: number
  }
}

test('hosted export copies text and previews images, and never downloads', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'art-studio-hosted-'))
  const mod = (await import(
    pathToFileURL(join(process.cwd(), 'scripts/build-art-studio.mjs')).href
  )) as Built
  const fragment = join(dir, 'hosted-art-studio.html')
  const { bytes } = mod.buildHostedStudio({ out: fragment })
  const source = readFileSync(fragment, 'utf8')

  // A fragment: the host supplies the document. No network-only or capability code either.
  expect(bytes).toBeLessThan(16 * 1024 * 1024)
  expect(source.startsWith('<title>')).toBe(true)
  expect(source).not.toMatch(
    /<!doctype|<\/?(html|head|body)[\s>]|<meta|<a [^>]*download|window\.claude/i
  )
  expect(source).toContain('"hosted":true')

  // Stand in for the host's wrapper, and for a viewer whose clipboard works.
  const wrapped = join(dir, 'wrapped.html')
  writeFileSync(
    wrapped,
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>${source}</body></html>`
  )
  const browser = await chromium.launch()
  try {
    const open = async (clipboardWorks: boolean): Promise<{ page: Page; downloads: string[] }> => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 1500 } })
      await ctx.addInitScript((works) => {
        window.__clip = []
        window.__downloads = []
        window.__blobUrls = 0
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: {
            writeText: (t: string) => {
              if (!works) return Promise.reject(new Error('denied'))
              window.__clip.push(t)
              return Promise.resolve()
            }
          }
        })
        const proto = HTMLAnchorElement.prototype
        const original = Object.getOwnPropertyDescriptor(proto, 'click')!.value as () => void
        proto.click = function (this: HTMLAnchorElement): void {
          if (this.hasAttribute('download')) window.__downloads.push(this.download)
          original.call(this)
        }
        const create = URL.createObjectURL.bind(URL)
        URL.createObjectURL = (o: Blob | MediaSource): string => {
          window.__blobUrls++
          return create(o)
        }
      }, clipboardWorks)
      const page = await ctx.newPage()
      const downloads: string[] = []
      page.on('download', (d) => downloads.push(d.suggestedFilename()))
      await page.goto(pathToFileURL(wrapped).href)
      await page.waitForSelector('html[data-ready="1"]')
      return { page, downloads }
    }
    const note = async (page: Page): Promise<void> => {
      await page.locator('input[name=tool][value="note"]').check({ force: true })
      await page.locator('#annCv').scrollIntoViewIfNeeded()
      const box = (await page.locator('#annCv').boundingBox())!
      await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.25)
      await page.locator('[data-note-text="1"]').fill('标题太小')
      await page.locator('#authorName').fill('Lin')
    }

    // 1. Clipboard works: summary and JSON are copied, images are previewed, nothing is downloaded.
    const { page, downloads } = await open(true)
    await expect(page.getByRole('button', { name: /下载/ })).toHaveCount(0)
    await expect(page.locator('.notice')).toContainText('没有下载功能')
    await note(page)
    const refPng = await page.evaluate(() => {
      const c = document.createElement('canvas')
      c.width = 300
      c.height = 200
      c.getContext('2d')!.fillRect(0, 0, 300, 200)
      return c.toDataURL('image/png').split(',')[1]
    })
    await page.locator('#refInput').setInputFiles({
      name: 'ref.png',
      mimeType: 'image/png',
      buffer: Buffer.from(refPng, 'base64')
    })
    await expect(page.locator('#refList .ref')).toHaveCount(1)

    await page.locator('#exportSummary').click()
    await expect(page.locator('#outStatus')).toContainText('已复制批注摘要')
    await expect(page.locator('#outStatus')).toContainText('不会自动发送')
    const summary = await page.evaluate(() => window.__clip.at(-1)!)
    expect(summary).toContain('署名:Lin')
    expect(summary).toContain('备注 1(画面上方,x 640, y 200):标题太小')
    expect(summary).toContain('ref.png(300×200)')
    expect(summary.length).toBeLessThan(1200)
    await expect(page.locator('#outText')).toHaveValue(summary)

    await page.locator('#exportJson').click()
    await expect(page.locator('#outStatus')).toContainText('已复制反馈 JSON')
    const json = JSON.parse(await page.evaluate(() => window.__clip.at(-1)!))
    expect(json.format).toBe('iwbam-art-studio-feedback')
    expect(json.shots[0].notes[0]).toMatchObject({ n: 1, x: 640, y: 200, text: '标题太小' })
    expect(json.references).toEqual([])
    await expect(page.locator('#outTextLabel')).toBeHidden()

    for (const [button, title] of [
      ['#exportPng', '合成图'],
      ['#exportOverlay', '透明覆盖层']
    ] as const) {
      await page.locator(button).click()
      await expect(page.locator('#hOut')).toContainText(title)
      await expect(page.locator('#outHelp')).toContainText('长按')
      await expect(page.locator('#outHelp')).toContainText('不能下载文件')
      await expect(page.locator('#outStatus')).toContainText('没有发给任何人')
      await expect(page.locator('#outImg')).toBeVisible()
      expect(await page.locator('#outImg').getAttribute('src')).toMatch(/^data:image\/png;base64,/)
      expect(await page.locator('#outImg').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(
        1280
      )
      expect(await page.locator('#outImg').evaluate((i: HTMLImageElement) => i.naturalHeight)).toBe(
        800
      )
    }

    expect(downloads).toEqual([])
    expect(await page.evaluate(() => window.__downloads)).toEqual([])
    expect(await page.evaluate(() => window.__blobUrls)).toBe(0)
    expect(await page.evaluate(() => window.__clip.length)).toBe(2)

    // 2. Clipboard refused: the text is shown and fully selected, and the page says the copy did not happen.
    const refused = await open(false)
    await note(refused.page)
    await refused.page.locator('#exportJson').click()
    await expect(refused.page.locator('#outStatus')).toHaveClass(/bad/)
    await expect(refused.page.locator('#outStatus')).toContainText('不能自动复制')
    const sel = await refused.page.locator('#outText').evaluate((t: HTMLTextAreaElement) => ({
      value: t.value,
      start: t.selectionStart,
      end: t.selectionEnd
    }))
    expect(JSON.parse(sel.value).format).toBe('iwbam-art-studio-feedback')
    expect([sel.start, sel.end]).toEqual([0, sel.value.length])
    expect(refused.downloads).toEqual([])
  } finally {
    await browser.close()
  }
})
