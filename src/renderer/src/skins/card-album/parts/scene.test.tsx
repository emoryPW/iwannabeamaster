// The card-album scene parts (S3): HomeScene, RankTrack, StreakEmblem, RestTokens, DayRing and MasteryPortrait render the
// contract's test ids, keep their words as text, carry a table or label for every picture, and pass axe.
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { createI18n } from '@renderer/app/i18n'
import { expectNoAxeViolations } from '@renderer/data/testing'
import { DEFAULT_COSMETICS, type CosmeticsSelection } from '@shared/cosmetics'
import type { HeroView, HomeSceneView, RegionView } from '@shared/questViews'
import { baseParts } from '../../_fallback'
import { SkinContext } from '../../context'
import type { HomeSceneLabels, SkinContextValue } from '../../types'
import { part as dayRing } from './DayRing'
import { part as homeScene } from './HomeScene'
import { part as masteryPortrait } from './MasteryPortrait'
import { part as rankTrack } from './RankTrack'
import { part as restTokens } from './RestTokens'
import { part as streakEmblem } from './StreakEmblem'

const HomeScene = homeScene.component
const RankTrack = rankTrack.component
const StreakEmblem = streakEmblem.component
const RestTokens = restTokens.component
const DayRing = dayRing.component
const MasteryPortrait = masteryPortrait.component

const value = (cosmetics: CosmeticsSelection | null = null): SkinContextValue => ({
  id: 'card-album',
  def: { id: 'card-album', paletteVars: [], parts: {} },
  parts: {
    ...baseParts,
    HomeScene: HomeScene,
    RankTrack: RankTrack,
    StreakEmblem: StreakEmblem,
    RestTokens: RestTokens,
    DayRing: DayRing,
    MasteryPortrait: MasteryPortrait
  },
  version: 1,
  cosmetics
})

const wrap = (
  node: React.ReactNode,
  lang: 'en' | 'zh-CN' = 'en',
  cosmetics: CosmeticsSelection | null = null
): React.JSX.Element => (
  <I18nextProvider i18n={createI18n(lang)}>
    <SkinContext.Provider value={value(cosmetics)}>{node}</SkinContext.Provider>
  </I18nextProvider>
)

const level = {
  level: 16,
  spanHours: 33,
  startSec: 0,
  nextSec: 0,
  intoSec: 61200,
  spanSec: 118800,
  remainingSec: 57600,
  fraction: 0.52,
  litPips: 17,
  partial: 0,
  xpInto: 1020,
  xpSpan: 1980
}
const hero = (over: Partial<HeroView> = {}): HeroView => ({
  masteryId: 'm1',
  title: 'Spanish',
  color: null,
  archived: false,
  rankIndex: 4,
  rankName: { en: 'Practitioner', 'zh-CN': '熟手' },
  nextRankName: { en: 'Journeyman', 'zh-CN': '工匠' },
  rankFraction: 0.09,
  rankIntoSec: 82800,
  rankSpanSec: 900000,
  remainingToRankSec: 817200,
  level,
  outfit: { tier: 1, nextTier: 2, nextAtHours: 500 },
  position: 4.09,
  rolledSec: 982800,
  creditedSec: 982800,
  masteryPct: 2.7,
  ...over
})
const regions = (cur = 4): RegionView[] =>
  Array.from({ length: 12 }, (_, i) => ({
    index: i,
    rankName: { en: `Rank ${i}`, 'zh-CN': `段位${i}` },
    regionName: { en: `Region ${i}`, 'zh-CN': `地区${i}` },
    minHours: [0, 10, 50, 100, 250, 500, 1000, 2500, 5000, 7500, 9000, 10000][i],
    reached: i <= cur,
    current: i === cur,
    fogPercent: i <= cur ? 0 : (([25, 50, 75, 75] as const)[(i - cur - 1) % 4] ?? 75)
  }))
const view = (days: number, best: number, over: Partial<HomeSceneView> = {}): HomeSceneView => ({
  hero: hero(),
  day: { sec: 2700, targetSec: 1800, bonusSec: 900, met: true },
  streak: { days, best, flameLevel: 2 },
  tokens: { count: 1, cap: 3 },
  regions: [],
  pace: { nextRank: null, etaDays: null },
  goals: { nextLevelSec: null, nextRankSec: null, nextItem: null },
  atRisk: false,
  practicedToday: true,
  ...over
})
const labels: HomeSceneLabels = {
  title: 'Camp',
  day: 'Day 7 of your chain',
  fire: 'Campfire: 7 logs lit',
  perLog: null,
  signNext: 'Next: Journeyman',
  signLeft: '227 h to go',
  invitation: 'Today counts. The flame is lit.',
  hero: 'Open Spanish',
  flame: 'Chain flame, 7 days',
  tokens: 'Rest Tokens: 1 of 3'
}

describe('HomeScene', () => {
  it('draws the camp with its words as text and one log per campfire log', async () => {
    const { container } = render(wrap(<HomeScene view={view(7, 24)} labels={labels} />))
    const camp = screen.getByTestId('home-camp')
    expect(camp).toHaveAttribute('aria-label', 'Camp')
    expect(screen.getByTestId('camp-fire').textContent).toBe(labels.fire)
    expect(within(screen.getByTestId('camp-sign')).getByText('Next: Journeyman')).toBeTruthy()
    expect(within(screen.getByTestId('camp-sign')).getByText('227 h to go')).toBeTruthy()
    expect(screen.getByTestId('camp-invitation').textContent).toBe(labels.invitation)
    const logs = screen.getByTestId('camp-logs')
    expect(logs.getAttribute('data-count')).toBe('24')
    expect(logs.querySelectorAll('[data-log="lit"]')).toHaveLength(7)
    expect(logs.querySelectorAll('[data-log="ghost"]')).toHaveLength(17)
    expect(within(camp).getByRole('img', { name: 'Chain flame, 7 days' })).toBeTruthy()
    expect(within(camp).getByRole('img', { name: 'Rest Tokens: 1 of 3' })).toBeTruthy()
    expect(within(camp).getAllByTestId('rest-pip')).toHaveLength(3)
    expect(container.querySelector('.ca-scene-art')?.getAttribute('aria-hidden')).toBe('true')
    await expectNoAxeViolations(container)
  })

  it('is a collectible: the name bar carries the real hero title, the code is the real mastery id', () => {
    render(wrap(<HomeScene view={view(7, 24)} labels={labels} />))
    expect(screen.getByTestId('camp-card-name').textContent).toBe('Spanish')
    expect(screen.getByTestId('camp-card-code').textContent).toBe('M1')
    expect(screen.getByTestId('camp-card-code')).toHaveAttribute('title', 'm1')
    const camp = screen.getByTestId('home-camp')
    for (const cls of ['.ca-scene-head', '.ca-scene-stage', '.ca-scene-caption']) {
      expect(camp.querySelector(cls), cls).not.toBeNull()
    }
    // The live vector hero and the numeric overlays are HTML siblings of the art slot, never part of it.
    const slot = camp.querySelector('[data-art-slot="card-album.home"]')
    expect(slot?.contains(screen.getByTestId('home-camp-hero'))).toBe(false)
    expect(slot?.contains(screen.getByTestId('camp-sign'))).toBe(false)
  })

  it('an empty profile shows the camp title and no code', () => {
    render(wrap(<HomeScene view={view(0, 0, { hero: hero({ masteryId: '' }) })} labels={labels} />))
    expect(screen.getByTestId('camp-card-name').textContent).toBe('Camp')
    expect(screen.queryByTestId('camp-card-code')).toBeNull()
  })

  it('keeps a long real title reachable in full, Chinese or English, and gives the empty profile no tooltip', () => {
    for (const title of [
      'An extremely long English goal name that will certainly be ellipsized',
      '一个非常非常长的中文目标名称用来测试卡片名称栏的省略显示是否可以完整查看'
    ]) {
      const { unmount } = render(
        wrap(<HomeScene view={view(7, 24, { hero: hero({ title }) })} labels={labels} />)
      )
      const name = screen.getByTestId('camp-card-name')
      expect(name.textContent).toBe(title)
      expect(name).toHaveAttribute('title', title)
      unmount()
    }
    render(wrap(<HomeScene view={view(0, 0, { hero: hero({ masteryId: '' }) })} labels={labels} />))
    expect(screen.getByTestId('camp-card-name')).not.toHaveAttribute('title')
  })

  it('shows the per-log note when one log is several days', () => {
    render(wrap(<HomeScene view={view(40, 40)} labels={{ ...labels, perLog: '1 log = 2 days' }} />))
    expect(screen.getByTestId('camp-per-log').textContent).toContain('1 log = 2 days')
    expect(screen.getByTestId('camp-logs').getAttribute('data-count')).toBe('20')
  })

  it('draws no logs when the chain is empty', () => {
    render(wrap(<HomeScene view={view(0, 0)} labels={labels} />))
    expect(screen.queryByTestId('camp-logs')).toBeNull()
  })

  it('the adventurer opens the mastery', () => {
    const open = vi.fn()
    render(wrap(<HomeScene view={view(7, 24)} labels={labels} onOpenMastery={open} />))
    const btn = screen.getByTestId('home-camp-hero')
    expect(btn).toHaveAttribute('aria-label', 'Open Spanish')
    fireEvent.click(btn)
    expect(open).toHaveBeenCalledWith('m1')
  })

  it('the at-risk invitation takes the page test id', () => {
    render(wrap(<HomeScene view={view(7, 24)} labels={labels} invitationTestId="at-risk-hint" />))
    expect(screen.getByTestId('at-risk-hint')).toBeTruthy()
  })

  it('an empty profile shows a silhouette, no sign, no logs and no adventurer button', async () => {
    const empty = view(0, 0, { hero: hero({ masteryId: '' }), tokens: null })
    const { container } = render(
      wrap(<HomeScene view={empty} labels={{ ...labels, signNext: '', signLeft: '' }} />)
    )
    expect(screen.getByTestId('home-camp-silhouette')).toBeTruthy()
    expect(screen.queryByTestId('home-camp-hero')).toBeNull()
    expect(screen.queryByTestId('camp-sign')).toBeNull()
    expect(screen.queryByTestId('camp-logs')).toBeNull()
    expect(screen.queryByTestId('streak-emblem')).toBeNull()
    await expectNoAxeViolations(container)
  })

  it('the art is static: no animation or script-driven motion in its source', () => {
    const { container } = render(wrap(<HomeScene view={view(7, 24)} labels={labels} />))
    expect(container.querySelector('animate, animateTransform, animateMotion, style')).toBeNull()
  })
})

describe('RankTrack', () => {
  const props = { regions: regions(), position: 4.09, trueScalePct: 2.7, showTable: false }

  it('lists the 12 real ranks as text, marks the current one and shows the hours', async () => {
    const { container } = render(wrap(<RankTrack {...props} hero={hero()} />))
    expect(screen.getByTestId('rank-track')).toBeTruthy()
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(12)
    expect(screen.getByTestId('region-4')).toHaveAttribute('aria-current', 'location')
    expect(screen.getByTestId('region-3')).not.toHaveAttribute('aria-current')
    expect(screen.getByTestId('region-4').textContent).toBe('Rank 4, Region 4, from 250 h')
    expect(screen.getByTestId('road-hours-11').textContent).toBe('10,000h')
    const pic = container.querySelector('.ca-rk-pic')
    expect(pic?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelectorAll('.ca-rank-card')).toHaveLength(12)
    expect(container.querySelector('.ca-rank-card[data-state="current"]')?.textContent).toContain(
      'Rank 4'
    )
    expect(container.querySelector('.ca-rank-card[data-state="current"]')?.textContent).toContain(
      'Current'
    )
    expect(
      container.querySelectorAll('.ca-rank-card[data-state="locked"] .ca-rank-card-lock')
    ).toHaveLength(6)
    expect(container.querySelector('.ca-rank-card[data-state="next"]')?.textContent).toContain(
      'Rank 5'
    )
    expect(screen.getByTestId('road-marker')).toBeTruthy()
    expect(screen.queryByTestId('overworld-table')).toBeNull()
    expect(screen.getByRole('group', { name: 'Ranks on the road' })).toBeTruthy()
    await expectNoAxeViolations(container)
  })

  it('the table alternative has the card state as an extra column', async () => {
    const { container } = render(wrap(<RankTrack {...props} showTable />))
    const table = screen.getByTestId('overworld-table')
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((h) => h.textContent)
    ).toEqual(['Rank', 'Region', 'Card', 'From', 'State'])
    const rows = within(table).getAllByRole('row')
    expect(rows).toHaveLength(13)
    expect(within(rows[5]).getByText('You are here')).toBeTruthy()
    expect(within(rows[5]).getByText('Current')).toBeTruthy()
    expect(within(rows[6]).getByText('Next')).toBeTruthy()
    expect(within(rows[1]).getByText('Collected')).toBeTruthy()
    expect(within(rows[12]).getByText('Face down')).toBeTruthy()
    expect(within(rows[1]).getByText('Reached')).toBeTruthy()
    expect(within(rows[12]).getByText('Ahead')).toBeTruthy()
    expect(container.querySelector('.ca-rk-pic')).toBeNull()
    expect(screen.queryByTestId('road-scroll')).toBeNull()
    await expectNoAxeViolations(container)
  })

  it('the compact road leaves out the region anchors and names the card state in Chinese', () => {
    render(wrap(<RankTrack {...props} compact showTable />, 'zh-CN'))
    expect(document.getElementById('region-4')).toBeNull()
    expect(screen.getByText('下一张')).toBeTruthy()
    expect(screen.getByTestId('rank-track')).toHaveAttribute('data-compact', '')
  })

  it('fog thins a face-down card but never its words', () => {
    const { container } = render(wrap(<RankTrack {...props} />))
    const ahead = container.querySelector<HTMLElement>('.ca-rank-card[data-state="locked"]')
    expect(Number(ahead?.style.getPropertyValue('--ca-tint'))).toBeLessThan(1)
    const done = container.querySelector<HTMLElement>('.ca-rank-card[data-state="collected"]')
    expect(done?.style.getPropertyValue('--ca-tint')).toBe('1')
  })

  it('draws no traveller marker with no regions', () => {
    render(wrap(<RankTrack {...props} regions={[]} />))
    expect(screen.queryByTestId('road-marker')).toBeNull()
  })
})

describe('StreakEmblem', () => {
  const l = { days: '7 days', best: 'Best: 24', flame: 'Chain flame, 7 days' }
  it('hud shows the numbers as text beside a lit flame', async () => {
    const { container } = render(
      wrap(<StreakEmblem days={7} best={24} flameLevel={2} size="hud" labels={l} />)
    )
    expect(screen.getByTestId('streak-days').textContent).toBe('7 days')
    expect(screen.getByTestId('streak-best').textContent).toBe('Best: 24')
    expect(container.querySelector('[data-flame="lit"]')).toBeTruthy()
    expect(screen.getByTestId('streak-emblem')).toHaveAttribute('data-level', '2')
    await expectNoAxeViolations(container)
  })
  it('scene is a labelled picture with no text; zero days is an unlit flame', async () => {
    const { container } = render(
      wrap(
        <StreakEmblem days={0} best={5} flameLevel={1} size="scene" labels={{ ...l, days: '0' }} />
      )
    )
    expect(screen.getByRole('img', { name: 'Chain flame, 7 days' })).toBeTruthy()
    expect(screen.queryByTestId('streak-days')).toBeNull()
    expect(container.querySelector('[data-flame="dim"]')).toBeTruthy()
    expect(container.querySelector('[data-flame="lit"]')).toBeNull()
    await expectNoAxeViolations(container)
  })
  it('higher flame levels add to the flame', () => {
    const html = (lv: 1 | 2 | 3 | 4): string => {
      const r = render(
        wrap(<StreakEmblem days={7} best={7} flameLevel={lv} size="hud" labels={l} />)
      )
      const out = r.container.querySelector('svg')?.innerHTML ?? ''
      r.unmount()
      return out
    }
    expect(new Set([html(1), html(2), html(3), html(4)]).size).toBe(4)
  })
  it('a best of null prints no best', () => {
    render(
      wrap(
        <StreakEmblem
          days={7}
          best={24}
          flameLevel={2}
          size="celebration"
          labels={{ ...l, best: null }}
        />
      )
    )
    expect(screen.queryByTestId('streak-best')).toBeNull()
  })
})

describe('RestTokens', () => {
  it('draws one gem per slot, cut while available', async () => {
    const { container } = render(
      wrap(<RestTokens count={1} cap={3} size="hud" label="Rest Tokens 1/3" />)
    )
    expect(screen.getByRole('img', { name: 'Rest Tokens 1/3' })).toBeTruthy()
    const pips = screen.getAllByTestId('rest-pip')
    expect(pips.map((p) => p.getAttribute('data-full'))).toEqual(['true', 'false', 'false'])
    expect(pips.every((p) => p.getAttribute('aria-hidden') === 'true')).toBe(true)
    await expectNoAxeViolations(container)
  })
  it('a full set and an empty set differ only in the gems', () => {
    const html = (n: number): string => {
      const r = render(wrap(<RestTokens count={n} cap={3} size="scene" label="x" />))
      const out = r.container.innerHTML
      r.unmount()
      return out
    }
    expect(html(3)).not.toBe(html(0))
  })
})

describe('DayRing', () => {
  const ring = (sec: number, target = 1800): Element => {
    const r = render(wrap(<DayRing sec={sec} targetSec={target} label="Today 45 of 30 min" />))
    const el = r.container.querySelector('[data-testid="day-ring"]') as Element
    return el
  }
  it('is a labelled picture whose data attributes follow the day', async () => {
    const el = ring(2700)
    expect(el.getAttribute('role')).toBe('img')
    expect(el.getAttribute('aria-label')).toBe('Today 45 of 30 min')
    expect(el.getAttribute('data-lit')).toBe('30')
    expect(el.getAttribute('data-bonus')).toBe('15')
    await expectNoAxeViolations(el.parentElement as HTMLElement)
  })
  it('draws no arc before any practice and a bonus lap only past the target', () => {
    const none = ring(0)
    expect(none.querySelectorAll('circle[stroke-linecap="round"]')).toHaveLength(0)
    expect(none.getAttribute('data-lit')).toBe('0')
    const part = ring(900)
    expect(part.querySelectorAll('circle[stroke-linecap="round"]')).toHaveLength(1)
    const over = ring(2700)
    expect(over.querySelectorAll('circle[stroke-linecap="round"]')).toHaveLength(2)
  })
  it('a missing target draws an empty ring', () => {
    expect(ring(900, 0).getAttribute('data-lit')).toBe('0')
  })
})

describe('MasteryPortrait', () => {
  const html = (
    size: 'hud' | 'token' | 'hero' | 'sheet',
    c: CosmeticsSelection,
    h: HeroView | null = hero()
  ): string => {
    const r = render(wrap(<MasteryPortrait hero={h} size={size} cosmetics={c} />))
    const out = r.container.innerHTML
    r.unmount()
    return out
  }
  it('every size draws the look: face, hair, skin, accessory and hat each change the art', () => {
    for (const size of ['hud', 'token', 'hero', 'sheet'] as const) {
      const base = html(size, DEFAULT_COSMETICS)
      expect(html(size, { ...DEFAULT_COSMETICS, face: 'masked' })).not.toBe(base)
      expect(html(size, { ...DEFAULT_COSMETICS, skin: 'deep' })).not.toBe(base)
      expect(html(size, { ...DEFAULT_COSMETICS, headwear: 'none' })).not.toBe(base)
      expect(html(size, { ...DEFAULT_COSMETICS, headwear: 'none', hair: 'tied' })).not.toBe(
        html(size, { ...DEFAULT_COSMETICS, headwear: 'none' })
      )
      for (const accessory of [
        'cloth-knot',
        'leaf-pin',
        'bell-tassel',
        'sky-tassel',
        'silver-moon',
        'crystal-star',
        'amethyst-orbit'
      ] as const)
        expect(html(size, { ...DEFAULT_COSMETICS, accessory })).not.toBe(base)
    }
  })
  it('the outfit tier changes the robe', () => {
    const t = (tier: 0 | 1 | 2 | 3): string =>
      html('hero', DEFAULT_COSMETICS, hero({ outfit: { tier, nextTier: null, nextAtHours: 0 } }))
    expect(new Set([t(0), t(1), t(2), t(3)]).size).toBe(4)
  })
  it('hud, token and hero are decorative; the sheet is a group only with a label', async () => {
    for (const size of ['hud', 'token', 'hero'] as const) {
      const r = render(wrap(<MasteryPortrait hero={hero()} size={size} label="Spanish" />))
      const el = r.container.querySelector('.ca-portrait')
      expect(el?.getAttribute('aria-hidden')).toBe('true')
      expect(el?.getAttribute('role')).toBeNull()
      r.unmount()
    }
    const sheet = render(
      wrap(<MasteryPortrait hero={hero()} size="sheet" label="Character sheet" />)
    )
    expect(screen.getByRole('group', { name: 'Character sheet' })).toBeTruthy()
    await expectNoAxeViolations(sheet.container)
    sheet.unmount()
    const bare = render(wrap(<MasteryPortrait hero={hero()} size="sheet" />))
    expect(bare.container.querySelector('[role]')).toBeNull()
  })
  it('no hero is a flat silhouette unless the preview flag draws the look', () => {
    const none = render(wrap(<MasteryPortrait hero={null} size="hero" />))
    expect(none.container.querySelector('.ca-portrait')?.hasAttribute('data-silhouette')).toBe(true)
    none.unmount()
    const pure = render(wrap(<MasteryPortrait hero={null} size="hero" preview />))
    expect(pure.container.querySelector('.ca-portrait')?.hasAttribute('data-silhouette')).toBe(
      false
    )
  })
  it('an archived hero is marked, and the context look is used when none is passed', () => {
    const r = render(wrap(<MasteryPortrait hero={hero({ archived: true })} size="hud" />))
    expect(r.container.querySelector('.ca-portrait')?.hasAttribute('data-archived')).toBe(true)
    r.unmount()
    const withCtx = (c: CosmeticsSelection | null): string => {
      const x = render(wrap(<MasteryPortrait hero={hero()} size="hud" />, 'en', c))
      const out = x.container.innerHTML
      x.unmount()
      return out
    }
    expect(withCtx({ ...DEFAULT_COSMETICS, skin: 'deep' })).not.toBe(withCtx(null))
  })
})
