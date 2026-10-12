// E2E-SKIN-DANQING-SKILLS: in the danqing skin the Skills window never clips a row: the remaining time (number and unit)
// and the title stay fully visible at 960, 1280 and 1920 wide, with a long title and a long count, and no cell overlaps.
import { createAi, expect, go, nodeId, test } from './support/fixture'
import { invoke } from './support/bridge'
import { configureViewport } from './support/shell-layout'

const SIZES = [
  { width: 960, height: 720 },
  { width: 1280, height: 800 },
  { width: 1920, height: 1080 }
] as const

const LONG_TITLE = 'A very long sub-skill title that has to wrap inside its cell'
const STRESS_TOGO = ['123456 h 59 min to Lv 100', '距 Lv 100 还差 123456 小时 59 分钟']

for (const size of SIZES) {
  test(`danqing Skills rows show the whole title and remaining time at ${size.width}`, async ({
    run
  }) => {
    const { app, page } = await run.launch({ dpr: 1 })
    await createAi(page)
    const id = await nodeId(page, 'AI')
    const snap = await invoke(page, 'core:snapshot', undefined)
    const child = snap.doc.nodes.find((n) => n.parentId === id && n.deletedAt === null)
    if (child) {
      const r = await invoke(page, 'core:dispatch', {
        t: 'node.update',
        id: child.id,
        title: LONG_TITLE
      })
      expect(r.ok, 'rename a child to a long title').toBe(true)
    }
    await go(page, 'settings')
    await page.getByTestId('settings-skin').selectOption('danqing')
    await expect(page.locator('html')).toHaveAttribute('data-skin', 'danqing')
    await configureViewport(app, page, { ...size, dpr: 1 })
    await go(page, `mastery/${id}`)
    await expect(page.getByTestId('page-mastery')).toBeVisible()
    const rows = page.locator('.pq-skill-row')
    await expect(rows.first()).toBeVisible()

    for (const stress of [null, ...STRESS_TOGO]) {
      const report = await page.evaluate((text) => {
        const out: string[] = []
        const rects = (el: Element): DOMRect => el.getBoundingClientRect()
        document.querySelectorAll('.pq-skill-row').forEach((row, i) => {
          const togo = row.querySelector<HTMLElement>('.pq-skill-togo')
          if (togo && text) togo.textContent = text
          const cells = [...row.children] as HTMLElement[]
          for (const c of cells) {
            if (c.classList.contains('pq-skill-pct')) continue // screen-reader text on purpose
            const cs = getComputedStyle(c)
            if (cs.textOverflow === 'ellipsis') out.push(`row ${i}: ellipsis on ${c.className}`)
            if (c.scrollWidth > c.clientWidth + 1)
              out.push(
                `row ${i}: ${c.className} clipped sideways (${c.scrollWidth}>${c.clientWidth})`
              )
            if (
              cs.overflow === 'hidden' &&
              c.scrollHeight > c.clientHeight + 1 &&
              !/pq-skill-pct/.test(c.className)
            )
              out.push(`row ${i}: ${c.className} clipped vertically`)
          }
          if (togo) {
            const t = togo.textContent ?? ''
            if (!/\d/.test(t)) out.push(`row ${i}: remaining time has no number: ${t}`)
            if (getComputedStyle(togo).whiteSpace === 'nowrap') out.push(`row ${i}: togo is nowrap`)
            const r = rects(togo)
            const rr = rects(row)
            if (r.right > rr.right + 1) out.push(`row ${i}: togo leaves the row`)
          }
          const visible = cells.filter((c) => !c.classList.contains('pq-skill-pct'))
          for (let a = 0; a < visible.length; a++)
            for (let b = a + 1; b < visible.length; b++) {
              const A = rects(visible[a]),
                B = rects(visible[b])
              const ox = Math.min(A.right, B.right) - Math.max(A.left, B.left)
              const oy = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top)
              if (ox > 1 && oy > 1)
                out.push(`row ${i}: ${visible[a].className} overlaps ${visible[b].className}`)
            }
        })
        if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
          out.push('page scrolls horizontally')
        return out
      }, stress)
      expect(report, `${size.width} ${stress ?? 'real text'}`).toEqual([])
    }
    const names = await page.locator('.pq-skill-name').allTextContents()
    expect(names.join('|')).toContain(LONG_TITLE.slice(0, 10))
  })
}
