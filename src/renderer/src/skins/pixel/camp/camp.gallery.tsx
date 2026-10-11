// Gallery: the camp at inner widths 322, 256 and 520 (dev and capture only; scripts/shot-kit.mjs).
// renderToStaticMarkup never runs effects, so the canvas art is shown as recorded rects behind the parts.
import type { HeroView, HomeSceneView } from '@shared/questViews'
import { recordPaint } from '../../_kit/PixelCanvas'
import { baseParts } from '../../_fallback'
import { SkinContext } from '../../context'
import { CampScene, part as homeScene } from '../parts/HomeScene'
import { part as restTokens } from '../parts/RestTokens'
import { part as streakEmblem } from '../parts/StreakEmblem'
import type { HomeSceneLabels } from '../../types'
import { CAMP_H, drawCamp } from './drawCamp'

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

export const campHero: HeroView = {
  masteryId: 'm1',
  title: 'Spanish',
  color: null,
  archived: false,
  rankIndex: 4,
  rankName: { en: 'Practitioner', 'zh-CN': '熟手' },
  nextRankName: { en: 'Journeyman', 'zh-CN': '驾轻就熟' },
  rankFraction: 0.09,
  rankIntoSec: 82800,
  rankSpanSec: 900000,
  remainingToRankSec: 817200,
  level,
  outfit: { tier: 1, nextTier: 2, nextAtHours: 500 },
  position: 4.09,
  rolledSec: 982800,
  creditedSec: 982800,
  masteryPct: 2.7
}

export function campView(days: number, best: number, tokens = 1): HomeSceneView {
  return {
    hero: campHero,
    day: { sec: 2700, targetSec: 1800, bonusSec: 900, met: true },
    streak: { days, best, flameLevel: 2 },
    tokens: { count: tokens, cap: 3 },
    regions: [],
    pace: { nextRank: null, etaDays: null },
    goals: { nextLevelSec: null, nextRankSec: null, nextItem: null },
    atRisk: false,
    practicedToday: true
  }
}

export const campLabels = (perLog: string | null = null): HomeSceneLabels => ({
  title: 'Camp',
  day: 'Day 7 of your chain',
  fire: 'Campfire: 7 logs lit, 17 more to match your best (24)',
  perLog,
  signNext: 'Next: Journeyman',
  signLeft: '227 h to go',
  invitation: 'Today counts. The flame is lit.',
  hero: 'Open Spanish',
  flame: 'Chain flame, 7 days',
  tokens: 'Rest Tokens: 1 of 3'
})

// The registry glob also loads test files, which shot-kit cannot run, so the gallery builds its own context.
const def = {
  id: 'pixel' as const,
  paletteVars: [],
  parts: {
    HomeScene: homeScene.component,
    RestTokens: restTokens.component,
    StreakEmblem: streakEmblem.component
  }
}
const ctxValue = { id: def.id, def, parts: { ...baseParts, ...def.parts }, version: 1 }

export function CampAt({
  w,
  days,
  best
}: {
  w: number
  days: number
  best: number
}): React.JSX.Element {
  const svg = recordPaint(
    (ctx, a) => drawCamp(ctx, { w: a.w, h: a.h, seed: 1, rank: 4, flameLevel: 2 }),
    w,
    CAMP_H
  )
  return (
    <div
      style={{
        position: 'relative',
        width: `calc(${w} * var(--px))`,
        marginBottom: 'calc(8 * var(--px))'
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: `calc(${w} * var(--px))`,
          height: `calc(${CAMP_H} * var(--px))`
        }}
        dangerouslySetInnerHTML={{
          __html: svg.replace('<svg ', '<svg style="width:100%;height:100%" ')
        }}
      />
      <div style={{ position: 'relative' }} className="pq-camp-gallery">
        <SkinContext.Provider value={ctxValue}>
          <CampScene
            w={w}
            view={campView(days, best)}
            labels={campLabels(days > 30 ? '1 log = 4 days' : null)}
          />
        </SkinContext.Provider>
      </div>
    </div>
  )
}

export function CampGallery(): React.JSX.Element {
  return (
    <div style={{ padding: 'calc(8 * var(--px))', background: 'var(--paper)' }}>
      <style>{'.pq-camp-gallery .pq-camp{background:transparent!important}'}</style>
      <CampAt w={322} days={7} best={24} />
      <CampAt w={256} days={7} best={24} />
      <CampAt w={520} days={120} best={120} />
    </div>
  )
}
