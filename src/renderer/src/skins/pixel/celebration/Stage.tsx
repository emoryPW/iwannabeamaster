// The 210 x 100 art px celebration stage: CSS sky bands, SVG sprites, no canvas (CEL-04).
import { memo, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { OUTFITS, REGIONS } from '@shared/regions'
import type { AchievementItemView } from '@shared/questViews'
import { AchievementItem, Icon } from '../../parts'
import type { CelebrationArtProps } from '../../types'
import { useSkin } from '../../context'
import { cosmeticVars } from '../sprites/cosmetics'
import { PixelSprite } from '../../_kit/PixelSprite'
import type { Grid } from '../../_kit/sprite'
import { EMBLEMS } from '../sprites/emblems'
import { HEROES } from '../sprites/hero'
import { portraitFor } from '../sprites/bust'
import { compose } from '../sprites/hero/compose'
import { FLAME_FRAMES, logGrid, logsOnArc, tipiLogs } from '../sprites/world/campfire'
import { terrainGrid } from '../sprites/world/terrain'
import { starPixels } from '../sprites/world/backdrop'
import { Burst, TierBurst } from './Burst'
import {
  CAMP_STEPS,
  FIRE_X,
  FIRE_Y,
  GROUND_Y,
  LOGS_X,
  LOGS_Y,
  STAGE_H,
  STAGE_W,
  TENT_X,
  TENT_Y,
  campBackdrop,
  campSetupFrame,
  scaleGrid,
  seamGrid,
  starGrid,
  tentGrid
} from './campSetup'

const RAMPS = ['t1', 't2', 't3', 't4'] as const
const px = (n: number): string => `calc(${n} * var(--px))`
const at = (x: number, y: number): React.CSSProperties => ({
  position: 'absolute',
  left: px(x),
  top: px(y)
})
const SEAMS = [
  { y: 32, a: 'N', b: 'B' },
  { y: 56, a: 'B', b: 'U' }
] as const

/** A halo of 14 art px radius: cyan dither ring around the golden head, two complementary frames. */
function haloGrid(frame: 1 | 2): Grid {
  const size = 30
  const c = (size - 1) / 2
  const rows: string[] = []
  for (let y = 0; y < size; y++) {
    let row = ''
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c)
      const ring = d <= 14.5 && d >= 11
      row += ring && (x + y + frame) % 2 === 0 ? 'C' : '.'
    }
    rows.push(row)
  }
  return rows
}
const HALO: readonly [Grid, Grid] = [haloGrid(1), haloGrid(2)]

function Halo({ x, y, reduce }: { x: number; y: number; reduce: boolean }): React.JSX.Element {
  return (
    <>
      <PixelSprite
        grid={HALO[0]}
        style={at(x, y)}
        className={reduce ? 'pq-cel-halo' : 'pq-cel-halo pq-cel-halo1 pq-anim'}
      />
      {!reduce && (
        <PixelSprite grid={HALO[1]} style={at(x, y)} className="pq-cel-halo pq-cel-halo2 pq-anim" />
      )}
    </>
  )
}

function Backdrop({ seed }: { seed: number }): React.JSX.Element {
  const stars = useMemo(() => starGrid(starPixels(seed, STAGE_W, 34, 12), STAGE_W, 34), [seed])
  return (
    <>
      <div
        className="pq-cel-band"
        style={{ top: 0, height: px(34), background: 'var(--pq-navy)' }}
      />
      <div
        className="pq-cel-band"
        style={{ top: px(34), height: px(24), background: 'var(--pq-blue)' }}
      />
      <div
        className="pq-cel-band"
        style={{ top: px(58), height: px(20), background: 'var(--pq-sky)' }}
      />
      <div
        className="pq-cel-band"
        style={{ top: px(GROUND_Y), height: px(STAGE_H - GROUND_Y), background: 'var(--pq-green)' }}
      />
      <div
        className="pq-cel-band"
        style={{ top: px(GROUND_Y), height: px(2), background: 'var(--pq-teal)' }}
      />
      {SEAMS.map((s) => (
        <PixelSprite key={s.y} grid={seamGrid(STAGE_W, s.a, s.b)} style={at(0, s.y)} />
      ))}
      <PixelSprite grid={stars} style={at(0, 0)} />
    </>
  )
}

function Chip({
  x,
  y,
  w,
  center,
  children
}: {
  x: number
  y: number
  w?: number
  center?: boolean
  children: string
}) {
  return (
    <span
      className="pq-cel-chip"
      style={{
        ...at(x, y),
        ...(center ? { transform: 'translateX(-50%)' } : {}),
        ...(w ? { width: px(w), justifyContent: 'center' } : {})
      }}
    >
      {children}
    </span>
  )
}

function RankUp({ p, grand }: { p: CelebrationArtProps; grand: boolean }): React.JSX.Element {
  const { t, i18n } = useTranslation('celebrations')
  const rank = p.rankIndex ?? 0
  const outfit = p.outfitTier ?? (Math.min(3, Math.floor(rank / 3)) as 0 | 1 | 2 | 3)
  const region = REGIONS[Math.max(0, Math.min(11, p.regionIndex ?? rank))]
  const lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const tile = useMemo(() => terrainGrid(region.biome, region.index + 1), [region])
  const emblem = useMemo(() => scaleGrid(EMBLEMS[outfit], 2), [outfit])
  const look = useSkin().cosmetics ?? undefined
  return (
    <>
      {!p.reduceMotion && <Burst rank={rank} master={grand} outfit={outfit} />}
      <PixelSprite grid={tile} style={at(8, 44)} data-testid="celebration-tile" />
      <span style={{ ...at(8 + 10, 44 + 10), width: px(16), height: px(16) }}>
        <Icon name={region.icon} size={16} />
      </span>
      <Chip x={8} y={82}>
        {t('rankUp.region', {
          region: region.regionName[lang],
          defaultValue: 'Region: {{region}}'
        })}
      </Chip>
      {grand && <Halo x={90} y={9} reduce={!!p.reduceMotion} />}
      <PixelSprite
        ramp={RAMPS[outfit]}
        grid={compose(outfit, 1, rank, look)}
        style={at(81, 8)}
        data-testid="celebration-hero"
      />
      <PixelSprite grid={emblem} ramp={RAMPS[outfit]} style={at(166, 8)} />
      <span
        className="pq-cel-num"
        style={{ ...at(166 + 11, 8 + 11), width: px(10), height: px(10) }}
      >
        {grand ? 12 : rank}
      </span>
      {p.outfitChanged && (
        <Chip x={105} y={90} center>
          {t('rankUp.outfit', {
            outfit: t(`outfit.${outfit}`, { defaultValue: OUTFITS[outfit].name[lang] }),
            defaultValue: 'New outfit: {{outfit}}'
          })}
        </Chip>
      )}
    </>
  )
}

function Level({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  const rank = p.rankIndex ?? 0
  const outfit = (p.outfitTier ?? Math.min(3, Math.floor(rank / 3))) as 0 | 1 | 2 | 3
  const look = useSkin().cosmetics ?? undefined
  return (
    <>
      <PixelSprite ramp={RAMPS[outfit]} grid={compose(outfit, 1, rank, look)} style={at(81, 40)} />
      <PixelSprite ramp={RAMPS[outfit]} grid={portraitFor(outfit, rank, look)} style={at(60, 6)} />
      <span
        className="pq-cel-chip pq-cel-chip-lg"
        style={{ ...at(105, 8), width: px(50), transform: 'translateX(-10%)' }}
      >
        {`Lv ${p.level ?? 0}`}
      </span>
    </>
  )
}

function itemView(p: CelebrationArtProps): AchievementItemView {
  return {
    key: 'celebration',
    name: p.label,
    description: '',
    family: 'HOURS',
    n: null,
    tier: p.tier,
    glyph: p.glyph ?? 'star',
    state: 'earned',
    progress: null,
    earnedOn: null,
    isNew: false,
    sync: null,
    inGameOnly: false,
    edited: false
  }
}

function Achievement({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  return (
    <>
      {!p.reduceMotion && <TierBurst tier={p.tier} />}
      <div className="pq-cel-pedestal" style={{ ...at(77, 68), width: px(56), height: px(6) }} />
      <div style={{ ...at(81, 20) }}>
        <AchievementItem item={itemView(p)} size="detail" />
      </div>
    </>
  )
}

const RING = logsOnArc(34, 24)

function Streak({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  const lit = Math.min(Math.max(0, p.days ?? 0), 24)
  const gold = p.tier === 4
  const ramp = gold ? 't4' : 't3'
  return (
    <>
      {gold && <Halo x={90} y={30} reduce={!!p.reduceMotion} />}
      {RING.slice(0, lit).map((l, i) => (
        <PixelSprite
          key={i}
          grid={logGrid(l.angle, true)}
          ramp={gold ? 't4' : undefined}
          style={at(105 + l.x, 56 + l.y)}
          data-testid="celebration-log"
        />
      ))}
      <PixelSprite ramp={ramp} grid={FLAME_FRAMES[0]} style={at(94, 41)} />
    </>
  )
}

function Planted({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  const step = Math.round((p.progress ?? 0) * CAMP_STEPS)
  const f = campSetupFrame(step, p.seed ?? 7)
  const backdrop = useMemo(() => campBackdrop(f.level), [f.level])
  const stars = useMemo(() => starGrid(f.stars, STAGE_W, 34), [f.stars])
  const tent = useMemo(() => tentGrid(f.tent), [f.tent])
  const slots = tipiLogs(f.logs)
  const look = useSkin().cosmetics ?? undefined
  const hero = useMemo(() => (look ? compose(0, 1, undefined, look) : HEROES[0]), [look])
  return (
    <div data-testid="celebration-camp" data-step={f.step}>
      <PixelSprite grid={backdrop} style={at(0, 0)} />
      <PixelSprite grid={stars} style={at(0, 0)} />
      {f.tent > 0 && <PixelSprite grid={tent} style={at(TENT_X, TENT_Y)} />}
      {slots.map((s, i) => (
        <PixelSprite
          key={i}
          grid={logGrid(0, f.flame > 0)}
          style={at(LOGS_X + s.x, LOGS_Y + s.y - 5)}
        />
      ))}
      {f.flame > 0 && (
        <PixelSprite ramp="t3" grid={FLAME_FRAMES[f.flame - 1]} style={at(FIRE_X, FIRE_Y)} />
      )}
      {f.heroX !== null && <PixelSprite ramp="t1" grid={hero} style={at(f.heroX, 8)} />}
    </div>
  )
}

function StageImpl(p: CelebrationArtProps): React.JSX.Element {
  const look = useSkin().cosmetics ?? undefined
  const planted = p.kind === 'planted'
  const gold = p.kind === 'master' || p.tier === 4
  return (
    <div
      className="pq-cel-stage"
      data-testid="celebration-stage"
      data-kind={p.kind}
      data-motion={p.reduceMotion ? 'off' : 'on'}
      role="img"
      aria-label={p.label}
    >
      <div
        aria-hidden="true"
        className="pq-cel-art"
        data-gold={gold || undefined}
        style={look ? cosmeticVars(look) : undefined}
      >
        {!planted && <Backdrop seed={(p.rankIndex ?? 0) * 31 + (p.level ?? 0) + 5} />}
        {p.kind === 'rankUp' && <RankUp p={p} grand={false} />}
        {p.kind === 'master' && (
          <RankUp p={{ ...p, rankIndex: 11, regionIndex: 11, outfitTier: 3 }} grand />
        )}
        {p.kind === 'levelUp' && <Level p={p} />}
        {p.kind === 'achievement' && <Achievement p={p} />}
        {p.kind === 'streak' && <Streak p={p} />}
        {planted && <Planted p={p} />}
      </div>
    </div>
  )
}

export const Stage = memo(StageImpl)
