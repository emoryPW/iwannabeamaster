// Gallery: the three high ranks (9, 10, 11) side by side at every production size (dev and capture only).
// The art is the real MasteryPortrait; a rank-less top outfit and an archived rank 11 are the references.
// Every HeroView here is a diagnostic demo fixture built from the real rank table, not saved progress.
import type { HeroView } from '@shared/questViews'
import { RANKS } from '@shared/ranks'
import { heroPosition, nextOutfit, outfitTier } from '@shared/regions'
import { levelProgress } from '@core/progress/levels'
import { rankProgress } from '@core/progress/ranks'
import { PixelSprite } from '../../_kit/PixelSprite'
import { part } from '../parts/MasteryPortrait'
import { portraitFor, tokenFor } from '../sprites/bust'
import { compose } from '../sprites/hero'
import { RAMPS } from './GearSlot'

const P = part.component

/** A complete HeroView at the rank's first hour, built the way the real view builder does. */
const hero = (rankIndex: 9 | 10 | 11, archived = false): HeroView => {
  const rolledSec = RANKS[rankIndex].minHours * 3600
  const p = rankProgress(rolledSec)
  const out = nextOutfit(rankIndex)
  return {
    masteryId: `demo-rank-${rankIndex}`,
    title: `Demo ${RANKS[rankIndex].name['zh-CN']}`,
    color: null,
    archived,
    rankIndex,
    rankName: RANKS[rankIndex].name,
    nextRankName: p.next ? RANKS[p.next.index].name : null,
    rankFraction: p.fraction,
    rankIntoSec: p.intoSec,
    rankSpanSec: p.spanSec,
    remainingToRankSec: p.remainingSec,
    level: levelProgress(rolledSec),
    outfit: {
      tier: outfitTier(rankIndex),
      nextTier: out?.tier ?? null,
      nextAtHours: out?.atHours ?? null
    },
    position: heroPosition(rankIndex, p.fraction),
    rolledSec,
    creditedSec: rolledSec,
    masteryPct: 0
  }
}

const slots = ['Head: Helm', 'Body: Plate', 'Hand: Shield'] as const
const row: React.CSSProperties = {
  display: 'flex',
  gap: 24,
  alignItems: 'flex-end',
  flexWrap: 'wrap'
}
const cell: React.CSSProperties = {
  margin: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 6
}
const caption: React.CSSProperties = { color: 'var(--ink)', fontSize: 14 }

type Size = 'hud' | 'token' | 'hero'
const sizeCaptions: Record<Size | 'sheet', string> = {
  hud: '头像 hud',
  token: '徽章 token',
  hero: '全身 hero',
  sheet: '角色面板 sheet'
}

// The rank-less tier-3 reference, drawn straight from the sprite API (no HeroView at all).
function Plain({ size }: { size: Size }): React.JSX.Element {
  const grid = size === 'hero' ? compose(3, 1) : size === 'token' ? tokenFor(3) : portraitFor(3)
  return (
    <span className="pq-portrait" data-size={size} data-tier={3} aria-hidden="true">
      <span className="pq-portrait-art">
        <PixelSprite grid={grid} ramp={RAMPS[3]} />
      </span>
    </span>
  )
}

interface Case {
  name: string
  caption: string
  hero: HeroView | null
}
const cases: Case[] = [
  { name: 'plain', caption: '旧装束参考', hero: null },
  { name: '9', caption: '登峰造极 7500小时', hero: hero(9) },
  { name: '10', caption: '出神入化 9000小时', hero: hero(10) },
  { name: '11', caption: '大师 10000小时', hero: hero(11) },
  { name: '11 archived', caption: '大师归档示例', hero: hero(11, true) }
]

export function RankGallery(): React.JSX.Element {
  return (
    <div
      data-testid="rank-gallery"
      style={{ background: 'var(--pq-navy)', padding: 16, display: 'grid', gap: 16 }}
    >
      {(['hud', 'token', 'hero'] as const).map((size) => (
        <section key={size} data-row={size} style={{ display: 'grid', gap: 8 }}>
          <div style={caption}>尺寸: {sizeCaptions[size]}</div>
          <div style={row}>
            {cases.map((c) => (
              <figure key={c.name} style={cell} data-rank-index={c.hero?.rankIndex}>
                {c.hero ? <P hero={c.hero} size={size} /> : <Plain size={size} />}
                <figcaption style={caption}>{c.caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
      <section data-row="sheet" style={{ display: 'grid', gap: 8 }}>
        <div style={caption}>尺寸: {sizeCaptions.sheet}</div>
        <div style={row}>
          {cases.slice(1, 4).map((c) => (
            <figure key={c.name} style={cell} data-rank-index={c.hero?.rankIndex}>
              <P hero={c.hero} size="sheet" labels={{ slots }} />
              <figcaption style={caption}>{c.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  )
}
