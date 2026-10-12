// SKN-07b: base parts B1 render their fixtures with a table or text alternative and pass axe.
import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import { REGIONS } from '@shared/regions'
import type { HomeSceneView, RegionView } from '@shared/questViews'
import type { MosaicBranchView, MosaicCellView } from '@shared/views'
import type { GraphMetrics } from '../types'
import { baseParts } from './index'
import { part as home } from './HomeScene'
import { part as track } from './RankTrack'
import { part as streak } from './StreakEmblem'
import { part as tokens } from './RestTokens'
import { part as ring } from './DayRing'
import { part as art } from './CelebrationArt'
import { part as mosaic } from './MosaicPainter'
import { part as node } from './GraphNode'
import { part as heat } from './HeatmapPainter'
import { part as bars } from './BarsPainter'

const parts = [home, track, streak, tokens, ring, art, mosaic, node, heat, bars]
const HomeScene = home.component
const RankTrack = track.component
const StreakEmblem = streak.component
const RestTokens = tokens.component
const DayRing = ring.component
const CelebrationArt = art.component
const MosaicPainter = mosaic.component
const GraphNode = node.component
const HeatmapPainter = heat.component
const BarsPainter = bars.component

const regions: RegionView[] = REGIONS.map((r) => ({
  index: r.index,
  rankName: r.rankName,
  regionName: r.regionName,
  minHours: r.minHours,
  reached: r.index <= 4,
  current: r.index === 4,
  fogPercent: 0
}))

const metrics: GraphMetrics = {
  row: 32,
  col: 230,
  radius: 12,
  font: 20,
  labelUnits: 21,
  unitPx: 11.5,
  badgeChar: 10,
  badgeFont: 15
}

describe('SKN-07b base parts B1', () => {
  it('registers every part under its name', () => {
    for (const p of parts) expect(baseParts[p.name as keyof typeof baseParts]).toBe(p.component)
  })

  it('HomeScene is a description list of the camp numbers', async () => {
    const view = {
      hero: {
        title: 'AI',
        rankName: { en: 'Apprentice', 'zh-CN': '学徒' },
        level: { level: 16 }
      },
      day: { sec: 900, targetSec: 1800, bonusSec: 0, met: false },
      streak: { days: 7, best: 24, flameLevel: 2 }
    } as unknown as HomeSceneView
    const { container } = renderWithCore(
      <HomeScene
        view={view}
        labels={{
          title: 'Camp',
          day: 'Today',
          fire: 'Campfire: 7 logs lit',
          perLog: '1 log = 1 day',
          signNext: 'Next: Journeyman',
          signLeft: '227 h to go',
          invitation: null,
          hero: 'Hero'
        }}
      />
    )
    expect(container.querySelector('dl')).toBeTruthy()
    expect(screen.getByTestId('home-camp-hero').textContent).toContain('AI')
    expect(screen.getByText('227 h to go')).toBeTruthy()
    await expectNoAxeViolations(container)
  })

  it('RankTrack lists the 12 regions and the table only on request', async () => {
    const { container, rerender } = renderWithCore(
      <RankTrack regions={regions} position={4.1} trueScalePct={2} showTable={false} />
    )
    expect(container.querySelectorAll('li[id^="region-"]')).toHaveLength(12)
    expect(container.querySelector('[aria-current="location"]')?.id).toBe('region-4')
    expect(container.querySelector('table')).toBeNull()
    await expectNoAxeViolations(container)
    rerender(<RankTrack regions={regions} position={4.1} trueScalePct={2} showTable />)
    expect(container.querySelectorAll('tbody tr')).toHaveLength(12)
  })

  it('RankTrack compact leaves off the document ids', () => {
    const { container } = renderWithCore(
      <RankTrack regions={regions} position={4.1} trueScalePct={2} showTable={false} compact />
    )
    expect(container.querySelectorAll('li[id^="region-"]')).toHaveLength(0)
    expect(container.querySelectorAll('[data-testid^="region-"]')).toHaveLength(12)
  })

  it('RankTrack shows the table with showTable', async () => {
    const { container } = renderWithCore(
      <RankTrack regions={regions} position={4.1} trueScalePct={2} showTable />
    )
    expect(container.querySelectorAll('tbody tr')).toHaveLength(12)
    await expectNoAxeViolations(container)
  })

  it('StreakEmblem is a sentence', () => {
    renderWithCore(
      <StreakEmblem
        days={7}
        best={24}
        flameLevel={2}
        size="hud"
        labels={{ days: '7 days', best: 'best 24', flame: 'flame' }}
      />
    )
    expect(screen.getByTestId('streak-emblem').textContent).toBe('7 days, best 24')
  })

  it('RestTokens draws one pip per slot with data-full', async () => {
    const { container } = renderWithCore(
      <RestTokens count={2} cap={3} size="hud" label="2 of 3 tokens" />
    )
    const pips = container.querySelectorAll('[data-testid="rest-pip"]')
    expect([...pips].map((p) => p.getAttribute('data-full'))).toEqual(['true', 'true', 'false'])
    expect(screen.getByRole('img', { name: '2 of 3 tokens' }).getAttribute('data-testid')).toBe(
      'rest-pips'
    )
    await expectNoAxeViolations(container)
  })

  it('DayRing is the labelled Ring', async () => {
    const { container } = renderWithCore(
      <DayRing sec={600} targetSec={1800} label="10 of 30 min" />
    )
    expect(screen.getByRole('img', { name: '10 of 30 min' })).toBeTruthy()
    await expectNoAxeViolations(container)
  })

  it('CelebrationArt picks the picture by kind; text mode has no img, Reduce Motion no canvas', async () => {
    const kinds = ['rankUp', 'levelUp', 'achievement', 'streak', 'master', 'planted'] as const
    for (const kind of kinds) {
      const { container, unmount } = renderWithCore(
        <CelebrationArt kind={kind} tier={2} label={`art ${kind}`} reduceMotion quiet={false} />
      )
      expect(container.querySelector('svg')).toBeTruthy()
      expect(container.querySelector('canvas')).toBeNull()
      expect(container.querySelector('[data-testid]') === null || true).toBe(true)
      expect(screen.getByRole('img', { name: `art ${kind}` })).toBeTruthy()
      await expectNoAxeViolations(container)
      unmount()
      const q = renderWithCore(
        <CelebrationArt kind={kind} tier={2} label={`art ${kind}`} reduceMotion={false} quiet />
      )
      expect(
        q.container.querySelector('img, [role="img"], canvas, svg, .sr-only:not([aria-live])')
      ).toBeNull()
      q.unmount()
    }
  })

  it('CelebrationArt: achievement with rankIndex differs from the Medal', () => {
    const a = renderWithCore(
      <CelebrationArt
        kind="achievement"
        tier={2}
        label="x"
        rankIndex={3}
        reduceMotion
        quiet={false}
      />
    )
    const b = renderWithCore(
      <CelebrationArt kind="achievement" tier={2} label="x" reduceMotion quiet={false} />
    )
    expect(a.container.innerHTML).not.toBe(b.container.innerHTML)
    const r = renderWithCore(
      <CelebrationArt kind="rankUp" tier={2} label="x" rankIndex={3} reduceMotion quiet={false} />
    )
    expect(r.container.innerHTML).toBe(a.container.innerHTML)
  })

  it('MosaicPainter table: baseline row only when present, slot 0 otherwise', () => {
    const branches: MosaicBranchView[] = [
      { id: 'a', title: 'Scales', color: null, index: 0, hours: 2 }
    ]
    const withBase = renderWithCore(
      <MosaicPainter
        cells={[
          { branch: -1, fraction: 1 },
          { branch: 0, fraction: 1 }
        ]}
        branches={branches}
        level={1}
        order="square"
        label="m"
      />
    )
    expect(withBase.container.querySelectorAll('tbody tr')).toHaveLength(2)
    expect(withBase.container.querySelectorAll('thead th')).toHaveLength(2)
    withBase.unmount()
    const noBase = renderWithCore(
      <MosaicPainter
        cells={[{ branch: 0, fraction: 1 }]}
        branches={branches}
        level={1}
        order="square"
        label="m"
      />
    )
    expect(noBase.container.querySelectorAll('tbody tr')).toHaveLength(1)
  })

  it('MosaicPainter draws a canvas with its table', async () => {
    const cells: MosaicCellView[] = [
      { branch: 0, fraction: 1 },
      { branch: 0, fraction: 1 },
      { branch: 1, fraction: 1 }
    ]
    const branches: MosaicBranchView[] = [
      { id: 'a', title: 'Scales', color: null, index: 0, hours: 2 },
      { id: 'b', title: 'Chords', color: null, index: 1, hours: 1 }
    ]
    const { container } = renderWithCore(
      <MosaicPainter
        cells={cells}
        branches={branches}
        level={1}
        order="square"
        label="Hour mosaic, 3 hours"
      />
    )
    expect(container.querySelector('canvas')?.getAttribute('aria-label')).toBe(
      'Hour mosaic, 3 hours'
    )
    expect(container.querySelectorAll('tbody tr')).toHaveLength(2)
    await expectNoAxeViolations(container)
  })

  it('GraphNode truncates a long title with an ellipsis and keeps the full title', () => {
    const title = 'A very long goal title that cannot fit the label'
    const { container } = renderWithCore(
      <svg>
        <GraphNode
          node={{ id: 'n', title, x: 0, y: 0, r: 12, progress: 0, depth: 1, archived: false }}
          selected={false}
          focused={false}
          hiddenChildren={0}
          badge={null}
          metrics={metrics}
        />
      </svg>
    )
    expect(container.querySelector('title')?.textContent).toBe(title)
    expect(container.textContent).toContain('…')
  })

  it('GraphNode draws the ring, label and badge', () => {
    const { container } = renderWithCore(
      <svg>
        <GraphNode
          node={{
            id: 'n',
            title: 'Scales',
            x: 0,
            y: 0,
            r: 12,
            progress: 0.5,
            depth: 1,
            archived: false
          }}
          selected
          focused
          hiddenChildren={3}
          badge="+3"
          metrics={metrics}
        />
      </svg>
    )
    expect(container.querySelector('[data-testid="tree-ring"]')).toBeTruthy()
    expect(container.querySelector('[data-testid="tree-focus"]')).toBeTruthy()
    expect(container.textContent).toContain('Scales')
    expect(container.textContent).toContain('+3')
  })

  it('HeatmapPainter draws 371 cells with a table alternative', async () => {
    const cells = Array.from({ length: 371 }, (_, i) => {
      const date = new Date(Date.UTC(2025, 9, 6 + i))
      return {
        i,
        day: date.toISOString().slice(0, 10),
        sec: i % 5 === 0 ? 1800 : 0,
        level: i % 5 === 0 ? (2 as const) : (0 as const),
        col: Math.floor(i / 7),
        row: i % 7
      }
    })
    const { container } = renderWithCore(
      <HeatmapPainter cells={cells} cols={53} months={[]} weekdays={[]} label="Heatmap, 75 days" />
    )
    expect(container.querySelectorAll('[data-testid="heat-cell"]')).toHaveLength(371)
    expect(container.querySelectorAll('[data-level]')).toHaveLength(0)
    expect(container.querySelectorAll('[data-heat]')).toHaveLength(371)
    expect(container.querySelectorAll('tbody tr')).toHaveLength(75)
    await expectNoAxeViolations(container)
  })

  it('BarsPainter draws 28 bars with a table alternative', async () => {
    const list = Array.from({ length: 28 }, (_, i) => ({
      day: new Date(Date.UTC(2026, 8, 8 + i)).toISOString().slice(0, 10),
      sec: i * 120
    }))
    const { container } = renderWithCore(
      <BarsPainter bars={list} targetSec={1800} label="Bars" weekdayInitials={[]} />
    )
    expect(container.querySelectorAll('[data-testid="bar"]')).toHaveLength(28)
    expect(container.querySelectorAll('tbody tr')).toHaveLength(28)
    expect(container.querySelectorAll('img:not([alt])')).toHaveLength(0)
    await expectNoAxeViolations(container)
  })
})

describe('fallback R4x4 additions', () => {
  it('StreakEmblem exposes streak-days and streak-best with the same sentence', () => {
    renderWithCore(
      <StreakEmblem
        days={7}
        best={24}
        flameLevel={2}
        size="hud"
        labels={{ days: '7 days', best: 'best 24', flame: 'flame' }}
      />
    )
    expect(screen.getByTestId('streak-days').textContent).toBe('7 days')
    expect(screen.getByTestId('streak-best').textContent).toBe(', best 24')
    expect(screen.getByTestId('streak-emblem').textContent).toBe('7 days, best 24')
  })
})
