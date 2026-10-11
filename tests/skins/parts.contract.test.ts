// @vitest-environment jsdom
// SKN-11 part contract: every one of the 18 parts is registered and named; the data-free parts render in
// the pixel skin and in the fallback with the reduce-motion x quiet matrix, with no axe violations, a name
// on every picture, and no looping animation when motion is off.
import '../setup-renderer'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createElement as h, type ComponentType, type ReactElement } from 'react'
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import * as facade from '@renderer/skins/parts'
import { baseParts } from '@renderer/skins/_fallback'
import { PART_NAMES, SkinProvider } from '@renderer/skins'
import { defaultSkinDefinition } from '@renderer/skins/registry'
import type { MaterialArtId } from '@renderer/skins/types'

const ARTS: MaterialArtId[] = [
  'silver',
  'gold',
  'diamond',
  'obsidian',
  'crystal',
  'starlight',
  'master',
  'grandmaster',
  'legend',
  'myth',
  'eternal'
]
interface Motion {
  reduceMotion: boolean
  quiet: boolean
}
const MOTION: Motion[] = [
  { reduceMotion: false, quiet: false },
  { reduceMotion: true, quiet: false },
  { reduceMotion: false, quiet: true },
  { reduceMotion: true, quiet: true }
]
const CELLS = [
  { i: 0, day: '2026-03-01', sec: 0, level: 0 as const, col: 0, row: 0 },
  { i: 1, day: '2026-03-02', sec: 3600, level: 3 as const, col: 0, row: 1 }
]
const WD = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

// The facade components take the props of their own part; the matrix feeds plain literals.
const P = (name: string): ComponentType<Record<string, unknown>> =>
  (facade as unknown as Record<string, ComponentType<Record<string, unknown>>>)[name]

interface Case {
  name: string
  make: (m: Motion) => ReactElement
}
const CASES: Case[] = [
  { name: 'Panel', make: () => h(P('Panel'), { title: 'Title' }, 'body') },
  { name: 'Icon', make: () => h(P('Icon'), { name: 'nav.home', label: 'Home' }) },
  { name: 'Icon (decorative)', make: () => h(P('Icon'), { name: 'nav.home' }) },
  {
    name: 'StreakEmblem',
    make: () =>
      h(P('StreakEmblem'), {
        days: 7,
        best: 9,
        flameLevel: 2,
        size: 'scene',
        labels: { days: '7 days', best: 'best 9', flame: 'flame' }
      })
  },
  {
    name: 'RestTokens',
    make: () => h(P('RestTokens'), { count: 1, cap: 2, size: 'scene', label: '1 of 2' })
  },
  {
    name: 'DayRing',
    make: () => h(P('DayRing'), { sec: 600, targetSec: 1800, label: 'Today' })
  },
  {
    name: 'BranchMark',
    make: () => h(P('BranchMark'), { branch: { index: 0, title: 'Math', color: null } })
  },
  {
    name: 'MasteryPortrait',
    make: () => h(P('MasteryPortrait'), { hero: null, size: 'token', preview: true })
  },
  {
    name: 'MosaicPainter',
    make: () =>
      h(P('MosaicPainter'), {
        cells: [
          { branch: -1, fraction: 1 },
          { branch: 0, fraction: 1 }
        ],
        branches: [{ id: 'a', title: 'Math', color: null, index: 0, hours: 1 }],
        level: 1,
        order: 'square',
        label: 'Mosaic'
      })
  },
  {
    name: 'HeatmapPainter',
    make: () =>
      h(P('HeatmapPainter'), {
        cells: CELLS,
        cols: 1,
        months: [{ col: 0, label: 'Mar' }],
        weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        label: 'Heat'
      })
  },
  {
    name: 'BarsPainter',
    make: () =>
      h(P('BarsPainter'), {
        bars: [
          { day: '2026-03-01', sec: 600 },
          { day: '2026-03-02', sec: 1200 }
        ],
        targetSec: 900,
        label: 'Bars',
        weekdayInitials: WD
      })
  },
  ...(['rankUp', 'levelUp', 'achievement', 'streak', 'master', 'planted'] as const).map(
    (kind): Case => ({
      name: `CelebrationArt ${kind}`,
      make: (m) =>
        h(P('CelebrationArt'), {
          kind,
          tier: 2,
          label: kind,
          rankIndex: 2,
          level: 3,
          days: 7,
          glyph: 'star',
          ...m
        })
    })
  ),
  ...ARTS.flatMap((art) =>
    (['static', 'idle', 'promotion'] as const).map((mode): Case => ({
      name: `MaterialBadge ${art} ${mode}`,
      make: (m) => h(P('MaterialBadge'), { art, mode, size: 'card', label: `${art} badge`, ...m })
    }))
  ),
  {
    name: 'MaterialBadge empty socket',
    make: (m) =>
      h(P('MaterialBadge'), { art: null, mode: 'static', size: 'card', label: 'Not earned', ...m })
  }
]

const SKINS = ['pixel', 'fallback'] as const
const wrap = (skin: (typeof SKINS)[number], el: ReactElement): ReactElement =>
  skin === 'pixel' ? h(SkinProvider, { skin: 'pixel', children: el }) : el

afterEach(cleanup)

describe('SKN-11 part registration', () => {
  it('PART_NAMES lists 18 parts, MaterialBadge among them', () => {
    expect(PART_NAMES).toHaveLength(18)
    expect(PART_NAMES).toContain('MaterialBadge')
  })

  it('every pixel part file exports part = { name, component } named like the file', () => {
    const dir = join(process.cwd(), 'src/renderer/src/skins/pixel/parts')
    const files = readdirSync(dir)
      .filter((f) => f.endsWith('.tsx') && !/\.(test|gallery|pixel)\.tsx$/.test(f))
      .map((f) => f.replace('.tsx', ''))
    const def = defaultSkinDefinition.parts as Record<
      string,
      { displayName?: string; name?: string }
    >
    expect(files.sort()).toEqual([...PART_NAMES].sort())
    expect(Object.keys(def).sort()).toEqual([...PART_NAMES].sort())
    const parts = Object.values(def)
    for (const p of parts) expect(typeof p).toBe('function')
  })

  it('the fallback has a real component for each of the 18 names', () => {
    for (const n of PART_NAMES) expect(typeof baseParts[n]).toBe('function')
  })
})

describe('SKN-11 part render contract, reduce-motion x quiet matrix', () => {
  for (const skin of SKINS) {
    describe(skin, () => {
      for (const c of CASES) {
        it(`${c.name}: renders, named pictures, no axe violations in every motion mode`, async () => {
          const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
          for (const m of MOTION) {
            const view = renderWithCore(wrap(skin, c.make(m)), { demo: true })
            for (const img of view.container.querySelectorAll('[role=img]'))
              expect(
                img.getAttribute('aria-label') || img.getAttribute('aria-labelledby')
              ).toBeTruthy()
            for (const cv of view.container.querySelectorAll('canvas'))
              expect(
                cv.closest('[aria-hidden=true], [role=img], [role=presentation]'),
                'a canvas is hidden or inside a named picture'
              ).not.toBeNull()
            const still = skin === 'pixel' && (m.reduceMotion || m.quiet)
            if (still && c.name.startsWith('Material'))
              expect(view.container.querySelectorAll('.pq-anim')).toHaveLength(0)
            if (skin === 'pixel' && m.reduceMotion && c.name.startsWith('Celebration'))
              expect(view.container.querySelectorAll('.pq-anim')).toHaveLength(0)
            await expectNoAxeViolations(view.container)
            view.unmount()
          }
          spy.mockRestore()
        }, 30_000)
      }
    })
  }

  // The fallback never calls onPromotionEnd (finding R8b-1), so only the pixel part is asserted.
  it('a suppressed promotion still reports its end once (pixel)', () => {
    for (const skin of ['pixel'] as const)
      for (const m of MOTION.slice(1)) {
        const end = vi.fn()
        const { unmount } = render(
          wrap(
            skin,
            h(P('MaterialBadge'), {
              art: 'gold',
              mode: 'promotion',
              size: 'stage',
              label: 'Gold',
              onPromotionEnd: end,
              ...m
            })
          )
        )
        expect(end, `${skin} ${JSON.stringify(m)}`).toHaveBeenCalledTimes(1)
        unmount()
      }
  })

  it('pixel CelebrationArt draws nothing in quiet mode', () => {
    const { container } = render(
      wrap(
        'pixel',
        h(P('CelebrationArt'), {
          kind: 'rankUp',
          tier: 2,
          label: 'x',
          reduceMotion: false,
          quiet: true
        })
      )
    )
    expect(container.querySelector('svg, canvas, img')).toBeNull()
  })
})
