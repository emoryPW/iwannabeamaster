import { expect, test } from './support/fixture'
import {
  PINNED_NOW,
  configureViewport,
  expectChipsUnclipped,
  expectMarkerAndValue,
  goalGeometry,
  showMasterRank
} from './support/shell-layout'

type Lang = 'en' | 'zh-CN'
const hash = (lang: Lang, extra = ''): string =>
  `#/home?demo=1&lang=${lang}${extra}&now=${PINNED_NOW}&tz=0`

// The Top rank phrase is the longest text a goal chip carries; the Master rank name is its Medium form.
const MASTER = {
  en: { full: 'Top rank', medium: 'Master' },
  'zh-CN': { full: '已到最高段位', medium: '大师' }
} as const

for (const lang of ['en', 'zh-CN'] as const) {
  for (const [name, view] of [
    ['Full', { width: 1600, height: 1000, dpr: 1, tier: 'full' }],
    ['Medium', { width: 1280, height: 800, dpr: 1.5, tier: 'medium' }],
    // Grain 1 (dpr 1): 960 CSS px is 480 art px, so this is Medium, not Tight (Tight needs grain 2)
    ['Medium 960x640 R1', { width: 960, height: 640, dpr: 1, tier: 'medium' }]
  ] as const) {
    for (const readable of name.endsWith('R1') ? [true] : [false, true]) {
      test(`Master goal chip stays on one unclipped line: ${name} ${readable ? 'Readable' : 'Text'} (${lang})`, async ({
        run
      }) => {
        const { app, page } = await run.launch({
          env: { IWBAM_START_HASH: hash(lang, readable ? '&readable=1' : '') },
          dpr: view.dpr
        })
        await configureViewport(app, page, {
          width: view.width,
          height: view.height,
          dpr: view.dpr
        })
        await expect(page.locator('html')).toHaveAttribute('data-tier', view.tier)
        await showMasterRank(page, view.tier === 'full' ? MASTER[lang].full : MASTER[lang].medium)
        const goals = await goalGeometry(page)
        const rank = goals.chips[1]
        expect(rank?.kind).toBe('text')
        expectChipsUnclipped(goals)
        expectMarkerAndValue(goals)
      })
    }
  }
}
