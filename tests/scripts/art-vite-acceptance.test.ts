// The real thing: build a page with Vite the way the renderer is built (base './', default 4 KB inline limit), load
// it from a file:// URL in Chromium, and check that ArtSlot actually DISPLAYS an imported raster larger than the
// inline limit (it compiles to new URL(asset, import.meta.url).href = file:///.../assets/x.png) and refuses a
// look-alike outside the assets folder. Validates the rendered image, not just the accepted string.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { deflateSync } from 'node:zlib'
import { afterAll, describe, expect, it } from 'vitest'

const ROOT = resolve(import.meta.dirname, '../..')
const dirs: string[] = []
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })))

function crc32(b: Buffer): number {
  let c = ~0
  for (const x of b) {
    c ^= x
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return ~c >>> 0
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type, 'latin1'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
/** A noisy (poorly compressible) RGBA PNG, well above 8 KB. */
function noisyPng(w: number, h: number): Buffer {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  let s = 12345
  const rows: Buffer[] = []
  for (let y = 0; y < h; y++) {
    const row = Buffer.alloc(1 + w * 4)
    for (let i = 1; i < row.length; i++) {
      s = (Math.imul(s, 1103515245) + 12345) >>> 0
      row[i] = s >>> 24
    }
    rows.push(row)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0))
  ])
}

describe('Vite production raster acceptance', () => {
  it('displays a >8 KB imported PNG from file:// and refuses an outside lookalike', async () => {
    const cache = join(ROOT, '.cache')
    mkdirSync(cache, { recursive: true })
    const proj = mkdtempSync(join(cache, 'art-vite-'))
    dirs.push(proj)
    const png = noisyPng(48, 48)
    expect(png.length).toBeGreaterThan(8 * 1024)
    writeFileSync(join(proj, 'home.png'), png)
    writeFileSync(
      join(proj, 'index.html'),
      '<!doctype html><html><body><div id="root"></div><script type="module" src="./entry.tsx"></script></body></html>'
    )
    const slot = join(ROOT, 'src/renderer/src/skins/_kit/ArtSlot.tsx').replaceAll('\\', '/')
    writeFileSync(
      join(proj, 'entry.tsx'),
      `import { createRoot } from 'react-dom/client'
import { ArtSlot } from '${slot}'
import home from './home.png'
;(window as unknown as { __src: string }).__src = home
createRoot(document.getElementById('root')!).render(
  <div>
    <ArtSlot id="t.ok" src={home} fallback={<i id="fb-ok" />} />
    <ArtSlot id="t.out" src={new URL('../home.png', home).href} fallback={<i id="fb-out" />} />
    <ArtSlot id="t.svg" src={home + '?x.svg'} fallback={<i id="fb-svg" />} />
  </div>
)
`
    )
    const { build } = await import('vite')
    const react = (await import('@vitejs/plugin-react')).default
    await build({
      root: proj,
      base: './',
      configFile: false,
      logLevel: 'silent',
      plugins: [react()],
      resolve: { alias: { 'react-dom/client': join(ROOT, 'node_modules/react-dom/client.js') } },
      build: { outDir: join(proj, 'out/renderer'), emptyOutDir: true, minify: true }
    })
    const assets = readdirSync(join(proj, 'out/renderer/assets'))
    expect(assets.some((f) => f.endsWith('.png'))).toBe(true) // not inlined as a data URI

    const { chromium } = await import('playwright')
    const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] })
    try {
      const page = await browser.newPage()
      await page.goto(pathToFileURL(join(proj, 'out/renderer/index.html')).href)
      await page.waitForSelector('[data-art-slot="t.ok"]')
      const src = await page.evaluate(() => (window as unknown as { __src: string }).__src)
      expect(src).toMatch(/^file:\/\/\/.*\/out\/renderer\/assets\/home-[^/]+\.png$/)
      await page.waitForFunction(() => {
        const i = document.querySelector<HTMLImageElement>('[data-art-slot="t.ok"] img')
        return !!i && i.complete
      })
      const shown = await page.evaluate(() => {
        const i = document.querySelector<HTMLImageElement>('[data-art-slot="t.ok"] img')
        return i ? { w: i.naturalWidth, h: i.naturalHeight } : null
      })
      expect(shown).toEqual({ w: 48, h: 48 })
      expect(await page.locator('[data-art-slot="t.ok"]').getAttribute('data-art-state')).toBe(
        'image'
      )
      expect(await page.locator('[data-art-slot="t.out"]').getAttribute('data-art-state')).toBe(
        'fallback'
      )
      expect(await page.locator('[data-art-slot="t.svg"]').getAttribute('data-art-state')).toBe(
        'fallback'
      )
    } finally {
      await browser.close()
    }
    expect(readFileSync(join(proj, 'home.png')).length).toBe(png.length)
  }, 120_000)
})

describe('Vite dev server raster acceptance', () => {
  it('displays an imported skin raster served at the electron-vite renderer root path', async () => {
    const cache = join(ROOT, '.cache')
    mkdirSync(cache, { recursive: true })
    const proj = mkdtempSync(join(cache, 'art-dev-'))
    dirs.push(proj)
    // electron-vite's renderer root is src/renderer, so a skin file src/renderer/src/skins/x/... is served at /src/skins/x/...
    const rendererRoot = join(proj, 'src/renderer')
    const artDir = join(rendererRoot, 'src/skins/ukiyoe/assets/art')
    mkdirSync(artDir, { recursive: true })
    writeFileSync(join(artDir, 'home.png'), noisyPng(48, 48))
    writeFileSync(
      join(rendererRoot, 'index.html'),
      '<!doctype html><html><body><div id="root"></div><script type="module" src="/entry.tsx"></script></body></html>'
    )
    const slot = join(ROOT, 'src/renderer/src/skins/_kit/ArtSlot.tsx').replaceAll('\\', '/')
    writeFileSync(
      join(rendererRoot, 'entry.tsx'),
      `import { createRoot } from 'react-dom/client'
import { ArtSlot } from '${slot}'
import home from './src/skins/ukiyoe/assets/art/home.png'
;(window as unknown as { __src: string }).__src = home
createRoot(document.getElementById('root')!).render(
  <div>
    <ArtSlot id="t.ok" src={home} fallback={<i id="fb-ok" />} />
    <ArtSlot id="t.fonts" src="/src/skins/ukiyoe/assets/fonts/x.png" fallback={<i id="fb-f" />} />
    <ArtSlot id="t.old" src="/src/renderer/src/skins/ukiyoe/assets/art/home.png" fallback={<i id="fb-o" />} />
  </div>
)
`
    )
    const { createServer } = await import('vite')
    const react = (await import('@vitejs/plugin-react')).default
    const server = await createServer({
      root: rendererRoot,
      configFile: false,
      logLevel: 'silent',
      plugins: [react()],
      resolve: { alias: { 'react-dom/client': join(ROOT, 'node_modules/react-dom/client.js') } },
      server: { host: '127.0.0.1', port: 0, strictPort: false, fs: { allow: [ROOT, proj] } }
    })
    try {
      await server.listen()
      const url = server.resolvedUrls?.local[0]
      expect(url).toBeTruthy()
      const { chromium } = await import('playwright')
      const browser = await chromium.launch()
      try {
        const page = await browser.newPage()
        await page.goto(url!)
        await page.waitForSelector('[data-art-slot="t.ok"]')
        const src = await page.evaluate(() => (window as unknown as { __src: string }).__src)
        expect(src).toMatch(/^\/src\/skins\/ukiyoe\/assets\/art\/home\.png(\?t=\d+)?$/)
        await page.waitForFunction(() => {
          const i = document.querySelector<HTMLImageElement>('[data-art-slot="t.ok"] img')
          return !!i && i.complete
        })
        const shown = await page.evaluate(() => {
          const i = document.querySelector<HTMLImageElement>('[data-art-slot="t.ok"] img')
          return i ? { w: i.naturalWidth, h: i.naturalHeight } : null
        })
        expect(shown).toEqual({ w: 48, h: 48 })
        expect(await page.locator('[data-art-slot="t.ok"]').getAttribute('data-art-state')).toBe(
          'image'
        )
        for (const id of ['t.fonts', 't.old'])
          expect(await page.locator(`[data-art-slot="${id}"]`).getAttribute('data-art-state')).toBe(
            'fallback'
          )
      } finally {
        await browser.close()
      }
    } finally {
      await server.close()
    }
  }, 120_000)
})
