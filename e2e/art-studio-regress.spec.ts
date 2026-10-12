/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return, @typescript-eslint/unbound-method */
// Art studio regressions found in review (offline page): keyboard undo, frame labels in history, typed text, drafts,
// unsaved reference images, JPEG orientation, and imports that carry oversized references.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, expect, test } from '@playwright/test'
import type { Browser, BrowserContext, Page } from '@playwright/test'

interface Built {
  buildStudio(o: { out: string }): { out: string; bytes: number }
}
let browser: Browser
let url: string
const dir = mkdtempSync(join(tmpdir(), 'art-studio-regress-'))
const DRAFT_KEY = 'iwbam-art-studio-draft-v1'

test.beforeAll(async () => {
  const mod = (await import(
    pathToFileURL(join(process.cwd(), 'scripts/build-art-studio.mjs')).href
  )) as Built
  const out = join(dir, 'art-studio.html')
  mod.buildStudio({ out })
  url = pathToFileURL(out).href
  browser = await chromium.launch()
})
test.afterAll(async () => {
  await browser.close()
})

async function open(
  ctx?: BrowserContext
): Promise<{ page: Page; ctx: BrowserContext; errors: string[] }> {
  const c =
    ctx ??
    (await browser.newContext({ viewport: { width: 1280, height: 1500 }, acceptDownloads: true }))
  const page = await c.newPage()
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url)
  await page.waitForSelector('html[data-ready="1"]')
  return { page, ctx: c, errors }
}
async function drag(page: Page, from: [number, number], to: [number, number]): Promise<void> {
  await page.locator('#annCv').scrollIntoViewIfNeeded()
  const box = (await page.locator('#annCv').boundingBox())!
  await page.mouse.move(box.x + box.width * from[0], box.y + box.height * from[1])
  await page.mouse.down()
  await page.mouse.move(
    box.x + box.width * ((from[0] + to[0]) / 2),
    box.y + box.height * ((from[1] + to[1]) / 2),
    { steps: 6 }
  )
  await page.mouse.move(box.x + box.width * to[0], box.y + box.height * to[1], { steps: 6 })
  await page.mouse.up()
}
/** A real click on the visible tool chip, so the radio button keeps keyboard focus like it does for a person. */
const chooseTool = (page: Page, label: string): Promise<void> =>
  page.locator('#toolChips label.chip', { hasText: label }).click()
const alphaAt = (page: Page, x: number, y: number): Promise<number> =>
  page.evaluate(
    ([px, py]) =>
      (document.getElementById('annCv') as HTMLCanvasElement)
        .getContext('2d')!
        .getImageData(px, py, 1, 1).data[3],
    [x, y]
  )
async function exportJson(page: Page): Promise<any> {
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /下载反馈文件/ }).click()
  ])
  const p = join(dir, `fb-${Date.now()}.json`)
  await dl.saveAs(p)
  return JSON.parse(readFileSync(p, 'utf8'))
}

test('Ctrl and Cmd+Z undo after a tool radio had focus, and Shift redoes', async () => {
  const { page, errors } = await open()
  await chooseTool(page, '直线')
  await drag(page, [0.25, 0.25], [0.75, 0.75])
  expect(await alphaAt(page, 640, 400)).toBeGreaterThan(0)
  // Focus back on the radio (what happens after picking any tool), then undo from the keyboard.
  await chooseTool(page, '直线')
  expect(await page.evaluate(() => (document.activeElement as HTMLInputElement).type)).toBe('radio')
  await page.keyboard.press('Control+z')
  expect(await alphaAt(page, 640, 400)).toBe(0)
  await page.keyboard.press('Control+Shift+z')
  expect(await alphaAt(page, 640, 400)).toBeGreaterThan(0)
  await page.keyboard.press('Meta+z')
  expect(await alphaAt(page, 640, 400)).toBe(0)
  // Right after a mouse stroke the canvas has focus, not the radio.
  await drag(page, [0.25, 0.75], [0.75, 0.25])
  expect(await page.evaluate(() => document.activeElement?.id)).toBe('annCv')
  await page.keyboard.press('Control+z')
  expect(await alphaAt(page, 640, 400)).toBe(0)
  // Typing in a text box keeps its own undo.
  await page.locator('#textInput').fill('abc')
  await page.locator('#textInput').press('Control+z')
  await expect(page.locator('#undoBtn')).toBeDisabled()
  expect(errors).toEqual([])
})

test('a layout frame label typed after a stroke survives undoing that stroke', async () => {
  const { page } = await open()
  await chooseTool(page, '布局框')
  await drag(page, [0.1, 0.1], [0.4, 0.4])
  await chooseTool(page, '画笔')
  await drag(page, [0.5, 0.5], [0.8, 0.8])
  await page.locator('#frameList input').fill('标题区')
  await page.locator('#undoBtn').click()
  expect(await alphaAt(page, 800, 500)).toBe(0)
  await expect(page.locator('#frameList input')).toHaveValue('标题区')
  await expect(page.locator('.frametab')).toHaveText('标题区')
  // Redo, then undo the frame itself and bring it back: it keeps the label too.
  await page.locator('#redoBtn').click()
  await expect(page.locator('#frameList input')).toHaveValue('标题区')
  await page.locator('#frameList button', { hasText: '删除' }).click()
  await page.locator('#undoBtn').click()
  await expect(page.locator('#frameList input')).toHaveValue('标题区')
  const fb = await exportJson(page)
  expect(fb.shots[0].frames[0].label).toBe('标题区')
})

test('tag-like text, hidden characters and emoji joiners never block export or the draft', async () => {
  const { page, ctx, errors } = await open()
  const family = '👨\u200d👩\u200d👧'
  await chooseTool(page, '文字')
  await page.locator('#textInput').fill(`<Start>\u200b ${family}`)
  await expect(page.locator('#textInput')).toHaveValue(`＜Start＞ ${family}`)
  await page.locator('#annCv').scrollIntoViewIfNeeded()
  const box = (await page.locator('#annCv').boundingBox())!
  await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.3)
  await chooseTool(page, '布局框')
  await drag(page, [0.5, 0.5], [0.7, 0.7])
  await page.locator('#frameList input').fill('<img src=x onerror=1>\ufeff')
  await expect(page.locator('#frameList input')).toHaveValue('＜img src=x onerror=1＞')
  await page.locator('#addNoteBtn').click()
  await page.locator('[data-note-text="1"]').fill(`第一行 ${family}\u200b\n<b>粗</b>`)
  await expect(page.locator('[data-note-text="1"]')).toHaveValue(`第一行 ${family}\n＜b＞粗＜/b＞`)
  await page.locator('#authorName').fill('Lin\u200b 林')
  await expect(page.locator('#authorName')).toHaveValue('Lin 林')
  await page.locator('#message').fill(`好${family}\u202e`)
  await expect(page.locator('#message')).toHaveValue(`好${family}`)

  const fb = await exportJson(page)
  expect(fb.author.name).toBe('Lin 林')
  expect(fb.shots[0].strokes[0].text).toBe(`＜Start＞ ${family}`)
  expect(fb.shots[0].frames[0].label).toBe('＜img src=x onerror=1＞')
  expect(fb.shots[0].notes[0].text).toBe(`第一行 ${family}\n＜b＞粗＜/b＞`)
  await expect(page.locator('#status')).toContainText('已下载')

  // The draft saved from the same text must come back after a reload instead of being dropped.
  await page.waitForTimeout(1000)
  await page.close()
  const again = await open(ctx)
  await expect(again.page.locator('#banner')).toBeVisible()
  await expect(again.page.locator('#bannerText')).toContainText('已经导出过')
  await again.page.locator('#bannerYes').click()
  await expect(again.page.locator('[data-note-text="1"]')).toHaveValue(
    `第一行 ${family}\n＜b＞粗＜/b＞`
  )
  expect(errors).toEqual([])
})

test('a draft that cannot be read is reported, and a draft that cannot be saved removes the old one', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1500 } })
  await ctx.addInitScript(() => {
    const set = Storage.prototype.setItem
    ;(window as any).__quota = false
    Storage.prototype.setItem = function (k: string, v: string): void {
      if ((window as any).__quota) throw new DOMException('full', 'QuotaExceededError')
      set.call(this, k, v)
    }
  })
  const { page } = await open(ctx)
  await chooseTool(page, '画笔')
  await drag(page, [0.2, 0.2], [0.4, 0.4])
  await page.waitForTimeout(1000)
  expect(await page.evaluate((k) => localStorage.getItem(k), DRAFT_KEY)).not.toBeNull()
  // Storage is full: the old draft must not stay behind to be restored later as if it were current.
  await page.evaluate(() => ((window as any).__quota = true))
  await drag(page, [0.5, 0.5], [0.7, 0.7])
  await page.waitForTimeout(1000)
  expect(await page.evaluate((k) => localStorage.getItem(k), DRAFT_KEY)).toBeNull()
  await expect(page.locator('#draftHint')).toHaveClass(/warn/)
  await expect(page.locator('#draftHint')).toContainText('没有自动保存')
  await expect(page.locator('#status')).toHaveClass(/bad/)
  // Space comes back: the warning clears and drafts resume.
  await page.evaluate(() => ((window as any).__quota = false))
  await drag(page, [0.1, 0.8], [0.3, 0.9])
  await page.waitForTimeout(1000)
  await expect(page.locator('#draftHint')).not.toHaveClass(/warn/)
  expect(await page.evaluate((k) => localStorage.getItem(k), DRAFT_KEY)).not.toBeNull()

  // A damaged draft is explained and offered for deletion, never skipped silently.
  await page.evaluate(
    (k) => localStorage.setItem(k, '{"draft":1,"feedback":{"format":"x"}}'),
    DRAFT_KEY
  )
  await page.close()
  const second = await open(ctx)
  await expect(second.page.locator('#status')).toHaveClass(/bad/)
  await expect(second.page.locator('#status')).toContainText('草稿')
  await expect(second.page.locator('#problems')).toContainText('这不是美术批注台导出的反馈文件')
  await expect(second.page.locator('#banner')).toBeVisible()
  expect(await second.page.evaluate((k) => localStorage.getItem(k), DRAFT_KEY)).not.toBeNull()
  await second.page.locator('#bannerYes').click()
  expect(await second.page.evaluate((k) => localStorage.getItem(k), DRAFT_KEY)).toBeNull()
})

test('a draft over 2 MB replaces the old one with a warning, and reference images alone count as unsaved', async () => {
  const { page } = await open()
  const hash = await page.evaluate(
    () =>
      JSON.parse(document.getElementById('studio-data')!.textContent).shots.find(
        (s: any) => s.id === 'ukiyoe-home'
      ).hash
  )
  // 37 long strokes, about 2.2 MB of points: valid for the file format, too big for a draft.
  const strokes = Array.from({ length: 37 }, (_, k) => ({
    tool: 'pen',
    color: '#e8341c',
    size: 4,
    points: Array.from({ length: 4000 }, (_, i) => [1000.5 + (i % 280), 100.5 + k * 10 + (i % 7)])
  }))
  const file = join(dir, 'big.json')
  writeFileSync(
    file,
    JSON.stringify({
      format: 'iwbam-art-studio-feedback',
      version: 1,
      datasetId: 'baseline-2026-10-12',
      createdAt: '2026-10-12T00:00:00.000Z',
      author: { name: 'x', license: 'unspecified' },
      shots: [{ id: 'ukiyoe-home', imageHash: hash, width: 1280, height: 800, strokes, notes: [] }]
    })
  )
  await page.locator('#importInput').setInputFiles(file)
  await page.locator('#bannerYes').click()
  await expect(page.locator('#status')).toContainText('已导入')
  await drag(page, [0.2, 0.2], [0.3, 0.3])
  await page.waitForTimeout(1200)
  expect(await page.evaluate((k) => localStorage.getItem(k), DRAFT_KEY)).toBeNull()
  await expect(page.locator('#draftHint')).toHaveClass(/warn/)

  // Reference images alone: the page is dirty, so closing it asks first.
  const fresh = await open()
  const isDirty = (): Promise<boolean> =>
    fresh.page.evaluate(() => {
      const e = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(e)
      return e.defaultPrevented
    })
  expect(await isDirty()).toBe(false)
  const png = await fresh.page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 40
    c.height = 30
    c.getContext('2d')!.fillRect(0, 0, 40, 30)
    return c.toDataURL('image/png').split(',')[1]
  })
  await fresh.page.locator('#refInput').setInputFiles({
    name: 'ref.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png, 'base64')
  })
  await expect(fresh.page.locator('#refList .ref')).toHaveCount(1)
  expect(await isDirty()).toBe(true)
})

test('a sideways phone JPEG is accepted, stored upright and stripped of metadata', async () => {
  const { page, errors } = await open()
  const base64 = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 300
    c.height = 200
    const x = c.getContext('2d')!
    x.fillStyle = '#c33'
    x.fillRect(0, 0, 300, 200)
    x.fillStyle = '#fff'
    x.fillRect(0, 0, 60, 60)
    return c.toDataURL('image/jpeg', 0.9).split(',')[1]
  })
  const plain = Buffer.from(base64, 'base64')
  const withOrientation = (o: number): Buffer => {
    const payload = Buffer.concat([
      Buffer.from('Exif\0\0', 'latin1'),
      Buffer.from([
        0x4d,
        0x4d,
        0,
        42,
        0,
        0,
        0,
        8,
        0,
        1,
        0x01,
        0x12,
        0,
        3,
        0,
        0,
        0,
        1,
        0,
        o,
        0,
        0,
        0,
        0,
        0,
        0
      ])
    ])
    const seg = Buffer.alloc(4)
    seg.writeUInt16BE(0xffe1, 0)
    seg.writeUInt16BE(payload.length + 2, 2)
    return Buffer.concat([plain.subarray(0, 2), seg, payload, plain.subarray(2)])
  }
  await page.locator('#refInput').setInputFiles({
    name: 'phone.jpg',
    mimeType: 'image/jpeg',
    buffer: withOrientation(6)
  })
  await expect(page.locator('#refList .ref')).toHaveCount(1)
  await expect(page.locator('#refList .meta')).toContainText('200×300')
  await expect(page.locator('#status')).toHaveClass(/ok/)
  await page.locator('#refInput').setInputFiles({
    name: 'flat.jpg',
    mimeType: 'image/jpeg',
    buffer: plain
  })
  await expect(page.locator('#refList .ref')).toHaveCount(2)
  await expect(page.locator('#refList .meta').nth(1)).toContainText('300×200')
  // What was stored is a fresh PNG or WebP: no JPEG, no EXIF.
  const fb = await exportJson(page)
  expect(fb.references.map((r: any) => r.type)).toEqual(['image/png', 'image/png'])
  for (const r of fb.references) {
    const bytes = Buffer.from(r.data, 'base64')
    expect(bytes.includes(Buffer.from('Exif'))).toBe(false)
  }
  expect(errors).toEqual([])
})

test('import explains oversized references in plain Chinese and changes nothing', async () => {
  const { page } = await open()
  const png = Buffer.alloc(40)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png)
  png.write('IHDR', 12)
  png.writeUInt32BE(1700, 16)
  png.writeUInt32BE(8, 20)
  const file = join(dir, 'wide-ref.json')
  const crc = await page.evaluate((b64) => {
    const bin = atob(b64)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return (window as any).StudioCore.hashBytes(bytes)
  }, png.toString('base64'))
  writeFileSync(
    file,
    JSON.stringify({
      format: 'iwbam-art-studio-feedback',
      version: 1,
      datasetId: 'baseline-2026-10-12',
      createdAt: '2026-10-12T00:00:00.000Z',
      author: { name: 'x', license: 'unspecified' },
      shots: [],
      references: [
        {
          name: 'wide.png',
          type: 'image/png',
          width: 1700,
          height: 8,
          bytes: 40,
          hash: crc,
          data: png.toString('base64')
        }
      ]
    })
  )
  await page.locator('#importInput').setInputFiles(file)
  await expect(page.locator('#status')).toHaveClass(/bad/)
  await expect(page.locator('#problems')).toContainText('第 1 张参考图')
  await expect(page.locator('#problems')).toContainText('图片边长超过 1600 像素')
  await expect(page.locator('#banner')).toBeHidden()
  await expect(page.locator('#refList .ref')).toHaveCount(0)
})
