/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-call */
// The remote art studio page (docs/design/art-v4/studio): a plain browser test, no Electron.
// Builds the page to a temp file, opens it from file://, and checks drawing, notes, export and import.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { deflateSync } from 'node:zlib'
import { chromium, expect, test } from '@playwright/test'
import type { Browser, Page } from '@playwright/test'

interface Built {
  buildStudio(o: { out: string }): { out: string; bytes: number }
}
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function crc32(buf: Buffer): number {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type: string, body: Buffer): Buffer {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(body.length)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type), body])))
  return Buffer.concat([len, Buffer.from(type), body, crc])
}
function png(w: number, h: number): Buffer {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 2
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 0x77)])
  const raw = Buffer.concat(Array.from({ length: h }, () => row))
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ])
}

let browser: Browser
let url: string
const dir = mkdtempSync(join(tmpdir(), 'art-studio-e2e-'))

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
  width: number,
  height = 1500
): Promise<{ page: Page; errors: string[]; requests: string[] }> {
  const ctx = await browser.newContext({ viewport: { width, height }, acceptDownloads: true })
  const page = await ctx.newPage()
  const errors: string[] = []
  const requests: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('request', (r) => {
    if (!/^(file|data|blob):/.test(r.url())) requests.push(r.url())
  })
  await page.goto(url)
  await page.waitForSelector('html[data-ready="1"]')
  return { page, errors, requests }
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
const pick = (page: Page, name: string, value: string): Promise<void> =>
  page.locator(`input[name=${name}][value="${value}"]`).check({ force: true })
const alphaAt = (page: Page, x: number, y: number): Promise<number> =>
  page.evaluate(
    ([px, py]) =>
      (document.getElementById('annCv') as HTMLCanvasElement)
        .getContext('2d')!
        .getImageData(px, py, 1, 1).data[3],
    [x, y]
  )

test('loads real screenshots with no network and no errors', async () => {
  const { page, errors, requests } = await open(1280)
  await expect(page).toHaveTitle('美术批注台')
  await expect(page.locator('.notice')).toContainText('不是在线同步')
  const painted = await page.evaluate(() => {
    const c = document.getElementById('baseCv') as HTMLCanvasElement
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
    const seen = new Set<number>()
    for (let i = 0; i < d.length; i += 4 * 997)
      seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2])
    return { w: c.width, h: c.height, colours: seen.size }
  })
  expect(painted).toMatchObject({ w: 1280, h: 800 })
  expect(painted.colours).toBeGreaterThan(20)
  expect(await page.locator('#skinChips .chip').count()).toBeGreaterThanOrEqual(5)
  expect(errors).toEqual([])
  expect(requests).toEqual([])
})

for (const width of [1280, 400]) {
  test(`brush lands on the same image pixel at ${width}px wide`, async () => {
    const { page } = await open(width)
    await drag(page, [0.25, 0.25], [0.75, 0.75])
    // 25% of 1280x800 is (320, 200); 75% is (960, 600); the diagonal midpoint is (640, 400).
    expect(await alphaAt(page, 320, 200)).toBeGreaterThan(0)
    expect(await alphaAt(page, 640, 400)).toBeGreaterThan(0)
    expect(await alphaAt(page, 960, 600)).toBeGreaterThan(0)
    expect(await alphaAt(page, 960, 200)).toBe(0)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
    expect(overflow).toBeLessThanOrEqual(0)
    await page.screenshot({ path: join(dir, `studio-${width}.png`), fullPage: true })
  })
}

test('undo, redo and clear', async () => {
  const { page } = await open(1000)
  await drag(page, [0.2, 0.5], [0.8, 0.5])
  expect(await alphaAt(page, 640, 400)).toBeGreaterThan(0)
  await page.getByRole('button', { name: '撤销' }).click()
  expect(await alphaAt(page, 640, 400)).toBe(0)
  await page.getByRole('button', { name: '重做' }).click()
  expect(await alphaAt(page, 640, 400)).toBeGreaterThan(0)
  await page.getByRole('button', { name: '清空本页' }).click()
  expect(await alphaAt(page, 640, 400)).toBe(0)
  await page.getByRole('button', { name: '撤销' }).click()
  expect(await alphaAt(page, 640, 400)).toBeGreaterThan(0)
})

test('numbered note keeps original-image coordinates and round-trips through JSON', async () => {
  const { page } = await open(700)
  await pick(page, 'tool', 'note')
  await page.locator('#annCv').scrollIntoViewIfNeeded()
  const box = (await page.locator('#annCv').boundingBox())!
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.25)
  await expect(page.locator('#noteX1')).toHaveValue('640')
  await expect(page.locator('#noteY1')).toHaveValue('200')
  await page.locator('[data-note-text="1"]').fill('<img src=x onerror=alert(1)> 标题太小')
  await pick(page, 'tool', 'pen')
  await drag(page, [0.1, 0.9], [0.4, 0.9])
  await page.locator('#authorName').fill('Lin 林')
  await page.locator('#license').selectOption('CC-BY-4.0')

  const [jsonDl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /下载反馈文件/ }).click()
  ])
  expect(jsonDl.suggestedFilename()).toMatch(/^iwbam-art_lin_feedback_\d{8}\.json$/)
  const jsonPath = join(dir, 'feedback.json')
  await jsonDl.saveAs(jsonPath)
  const fb = JSON.parse(readFileSync(jsonPath, 'utf8'))
  expect(fb.format).toBe('iwbam-art-studio-feedback')
  expect(fb.author).toEqual({ name: 'Lin 林', license: 'CC-BY-4.0' })
  expect(fb.shots).toHaveLength(1)
  expect(fb.shots[0]).toMatchObject({ id: 'ukiyoe-home', width: 1280, height: 800 })
  expect(fb.shots[0].notes[0]).toMatchObject({ n: 1, x: 640, y: 200 })
  expect(fb.shots[0].strokes).toHaveLength(1)

  const [ovDl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /下载透明覆盖层/ }).click()
  ])
  const ovPath = join(dir, 'overlay.png')
  await ovDl.saveAs(ovPath)
  const ov = readFileSync(ovPath)
  expect([ov.readUInt32BE(16), ov.readUInt32BE(20), ov[25]]).toEqual([1280, 800, 6])

  const [ptDl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /下载合成图/ }).click()
  ])
  const ptPath = join(dir, 'paintover.png')
  await ptDl.saveAs(ptPath)
  const pt = readFileSync(ptPath)
  expect([pt.readUInt32BE(16), pt.readUInt32BE(20)]).toEqual([1280, 800])

  // Fresh page: import the file back.
  const fresh = await open(700)
  await fresh.page.locator('#importInput').setInputFiles(jsonPath)
  await expect(fresh.page.locator('#bannerText')).toContainText('Lin 林')
  await fresh.page.getByRole('button', { name: '导入并替换' }).click()
  await expect(fresh.page.locator('#noteX1')).toHaveValue('640')
  await expect(fresh.page.locator('[data-note-text="1"]')).toHaveValue(
    '\uff1cimg src=x onerror=alert(1)\uff1e 标题太小'
  )
  expect(await fresh.page.locator('#notesList img').count()).toBe(0)
  expect(await alphaAt(fresh.page, 256, 720)).toBeGreaterThan(0)
  expect(fresh.errors).toEqual([])
})

test('import rejects hostile and malformed files without changing anything', async () => {
  const { page } = await open(1280)
  const good = {
    format: 'iwbam-art-studio-feedback',
    version: 1,
    datasetId: 'baseline-2026-10-12',
    createdAt: '2026-10-12T00:00:00.000Z',
    author: { name: 'x', license: 'unspecified' },
    shots: []
  }
  const cases: Array<[string, unknown, string]> = [
    ['extra-key.json', { ...good, evil: 1 }, 'unknown key'],
    ['proto.json', JSON.parse('{"__proto__":{"x":1},"format":"x"}'), '__proto__'],
    ['wrong-set.json', { ...good, datasetId: 'other' }, 'different screenshot set'],
    [
      'bad-shot.json',
      {
        ...good,
        shots: [{ id: 'nope', imageHash: 'x', width: 1, height: 1, strokes: [], notes: [] }]
      },
      'unknown screenshot'
    ],
    [
      'pixel-palette.json',
      { ...good, palettes: { pixel: { paper: '#ffffff' } } },
      'cannot take palette edits'
    ]
  ]
  for (const [name, body, expected] of cases) {
    const p = join(dir, name)
    writeFileSync(p, JSON.stringify(body))
    await page.locator('#importInput').setInputFiles(p)
    await expect(page.locator('#status')).toHaveClass(/bad/)
    await expect(page.locator('#problems')).toContainText(expected)
    await expect(page.locator('#banner')).toBeHidden()
  }
  writeFileSync(join(dir, 'broken.json'), '{not json')
  await page.locator('#importInput').setInputFiles(join(dir, 'broken.json'))
  await expect(page.locator('#problems')).toContainText('not valid JSON')
  writeFileSync(join(dir, 'a<b>.json'), JSON.stringify(good))
  await page.locator('#importInput').setInputFiles(join(dir, 'a<b>.json'))
  await expect(page.locator('#status')).toContainText('文件名不安全')
  expect(await page.locator('#notesList li').count()).toBe(0)
})

test('reference upload decodes PNG and refuses SVG, fakes and oversize', async () => {
  const { page } = await open(1280)
  writeFileSync(join(dir, 'ref ok.png'), png(300, 200))
  await page.locator('#refInput').setInputFiles(join(dir, 'ref ok.png'))
  await expect(page.locator('#refList .ref')).toHaveCount(1)
  await expect(page.locator('#refList .name')).toHaveText('ref ok.png')
  writeFileSync(
    join(dir, 'x.svg'),
    '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
  )
  writeFileSync(
    join(dir, 'fake.png'),
    '<svg xmlns="http://www.w3.org/2000/svg"></svg>'.padEnd(64, ' ')
  )
  const huge = png(300, 200)
  huge.writeUInt32BE(5000, 16)
  writeFileSync(join(dir, 'huge.png'), huge)
  for (const f of ['x.svg', 'fake.png', 'huge.png']) {
    await page.locator('#refInput').setInputFiles(join(dir, f))
    await expect(page.locator('#status')).toHaveClass(/bad/)
  }
  await expect(page.locator('#refList .ref')).toHaveCount(1)
  await page.locator('input[name=view][value=cmp]').check({ force: true })
  await expect(page.locator('#cmpA option')).toHaveCount(19)
  await page.locator('#cmpB').selectOption({ label: '参考图 ref ok.png' })
  await expect(page.locator('#legB')).toContainText('ref ok.png')
})

test('Pixel is kept: comments allowed, no palette editing', async () => {
  const { page } = await open(1280)
  await expect(page.locator('#palCard')).toBeVisible()
  await pick(page, 'skin', 'pixel')
  await expect(page.locator('#palCard')).toBeHidden()
  await expect(page.locator('#keepNote')).toBeVisible()
  await expect(page.locator('#skinChips')).toContainText('保留版')
  await expect(page.locator('#addNoteBtn')).toBeEnabled()
})

test('blank asset template is transparent and exports at its 2x size', async () => {
  const { page } = await open(1000)
  await page.locator('#skinChips .chip').filter({ hasText: '空白素材' }).first().click()
  await expect(page.locator('#palCard')).toBeHidden()
  await page.locator('#pageChips .chip').filter({ hasText: '徽章' }).first().click()
  const size = await page.evaluate(() => {
    const c = document.getElementById('annCv') as HTMLCanvasElement
    const b = document.getElementById('baseCv') as HTMLCanvasElement
    return [c.width, c.height, b.getContext('2d')!.getImageData(5, 5, 1, 1).data[3]]
  })
  expect(size).toEqual([256, 256, 0])
  await drag(page, [0.2, 0.2], [0.8, 0.8])
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /下载透明覆盖层/ }).click()
  ])
  const p = join(dir, 'badge.png')
  await dl.saveAs(p)
  const ov = readFileSync(p)
  expect([ov.readUInt32BE(16), ov.readUInt32BE(20), ov[25]]).toEqual([256, 256, 6])
})

test('arrow, text and draggable frame are recorded; reference images survive a round trip', async () => {
  const { page } = await open(1000)
  await page.locator('#toolChips .chip').filter({ hasText: '箭头' }).first().click()
  await drag(page, [0.1, 0.1], [0.3, 0.3])
  await page.locator('#toolChips .chip').filter({ hasText: '文字' }).first().click()
  await page.locator('#textInput').fill('图标放这里')
  const box = (await page.locator('#annCv').boundingBox())!
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5)
  await page.locator('#toolChips .chip').filter({ hasText: '布局框' }).first().click()
  await drag(page, [0.6, 0.6], [0.9, 0.9])
  await expect(page.locator('.frametab')).toHaveCount(1)
  const tab = (await page.locator('.frametab').boundingBox())!
  await page.mouse.move(tab.x + 5, tab.y + 5)
  await page.mouse.down()
  await page.mouse.move(tab.x - 95, tab.y - 55, { steps: 5 })
  await page.mouse.up()
  writeFileSync(join(dir, 'r.png'), png(120, 80))
  await page.locator('#refInput').setInputFiles(join(dir, 'r.png'))
  await expect(page.locator('#refList .ref')).toHaveCount(1)
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /下载反馈文件/ }).click()
  ])
  const p = join(dir, 'full.json')
  await dl.saveAs(p)
  const fb = JSON.parse(readFileSync(p, 'utf8'))
  expect(fb.shots[0].strokes.map((k: { tool: string }) => k.tool)).toEqual(['arrow', 'text'])
  expect(fb.shots[0].strokes[1].text).toBe('图标放这里')
  expect(fb.shots[0].frames).toHaveLength(1)
  expect(fb.references[0]).toMatchObject({ name: 'r.png', width: 120, height: 80 })
  expect(fb.references[0].hash).toMatch(/^[0-9a-f]{16}$/)
  expect(fb.references[0].data.length).toBeGreaterThan(50)
  const fresh = await open(1000)
  await fresh.page.locator('#importInput').setInputFiles(p)
  await fresh.page.getByRole('button', { name: '导入并替换' }).click()
  await expect(fresh.page.locator('#refList .ref')).toHaveCount(1)
  await expect(fresh.page.locator('.frametab')).toHaveCount(1)
  // A tampered reference image is refused.
  fb.references[0].hash = '0000000000000000'
  writeFileSync(join(dir, 'tampered.json'), JSON.stringify(fb))
  await fresh.page.locator('#importInput').setInputFiles(join(dir, 'tampered.json'))
  await expect(fresh.page.locator('#problems')).toContainText('does not match the image data')
})

test('palette edits are exported only for editable skins', async () => {
  const { page } = await open(1280)
  await page.locator('#pal-accent').fill('#00aa55')
  await pick(page, 'tool', 'note')
  await page.getByRole('button', { name: '在画面中央添加编号备注' }).click()
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /下载反馈文件/ }).click()
  ])
  const p = join(dir, 'pal.json')
  await dl.saveAs(p)
  const fb = JSON.parse(readFileSync(p, 'utf8'))
  expect(fb.palettes.ukiyoe.accent).toBe('#00aa55')
  expect(Object.keys(fb.palettes)).toEqual(['ukiyoe'])
})

test('storage failure does not break the page', async () => {
  const ctx = await browser.newContext({ viewport: { width: 400, height: 800 } })
  await ctx.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked')
      }
    })
  })
  const page = await ctx.newPage()
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url)
  await page.waitForSelector('html[data-ready="1"]')
  await drag(page, [0.3, 0.3], [0.6, 0.6])
  await page.waitForTimeout(1000)
  expect(errors).toEqual([])
})
