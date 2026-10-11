// Skin definition types (SK 3.1, Appendix A.3 of IMPLEMENTATION.md).
// Pure types: no runtime code.

import type { ComponentType, ReactNode } from 'react'
import type { Skin } from '@shared/skins'
import type { CosmeticsSelection } from '@shared/cosmetics'
import type { IconName } from '@shared/iconNames'
import type { Tier, Glyph } from '@shared/achievementData'
import type {
  AchievementItemView,
  AchievementSetView,
  HeroView,
  HomeSceneView,
  HudView,
  RegionView
} from '@shared/questViews'
import type { MosaicBranchView, MosaicCellView } from '@shared/views'
import type { ConfettiProps } from '../feel/Confetti'

// ---------------------------------------------------------------------------
// GraphMetrics (R3f may extend this type additively)
// ---------------------------------------------------------------------------

export interface GraphMetrics {
  row: number
  col: number
  radius: number
  font: number
  labelUnits: number
  unitPx: number
  badgeChar: number
  badgeFont: number
  /** 'steps' draws in whole art px at integer zoom (pixel skins); absent or 'smooth' zooms freely. */
  zoom?: 'smooth' | 'steps'
}

// ---------------------------------------------------------------------------
// Part names
// ---------------------------------------------------------------------------

export const PART_NAMES = [
  'ShellFrame',
  'Panel',
  'Icon',
  'MasteryPortrait',
  'HomeScene',
  'RankTrack',
  'StreakEmblem',
  'RestTokens',
  'DayRing',
  'AchievementItem',
  'AchievementWall',
  'BranchMark',
  'CelebrationArt',
  'MosaicPainter',
  'GraphNode',
  'HeatmapPainter',
  'BarsPainter',
  'MaterialBadge'
] as const // 18: the 15 of SK 3.3, the two chart painters and the material badge

// ---------------------------------------------------------------------------
// SkinDefinition
// ---------------------------------------------------------------------------

export interface SkinDefinition {
  id: Skin
  paletteVars: readonly string[]
  /** Lazy CSS: tokens, @font-face, @layer skin rules. The default skin's CSS is in the main bundle (no flash). */
  styles?: () => Promise<unknown>
  /** Any part left out falls back to the base part (text plus table). */
  parts: Partial<SkinParts>
  feel?: {
    confetti?: readonly string[]
    Confetti?: ComponentType<ConfettiProps>
    /** Canvas size per placement (the skin's own px). Absent: the base sizes (banner 320x120, dialog 360x240). */
    confettiBox?: { banner: { w: number; h: number }; dialog: { w: number; h: number } }
  }
  /** Celebration capabilities; absent fields mean off. */
  celebration?: {
    /** Draw the achievement/level icon in light toasts and banners. */
    lightIcons?: boolean
    /** Name the grand (master) celebration art "hero" (`celebrations:grand.hero`) instead of "bonsai". */
    heroLabel?: boolean
  }
  graph?: GraphMetrics
}

// ---------------------------------------------------------------------------
// Part props
// ---------------------------------------------------------------------------

export interface ShellFrameProps {
  title: ReactNode
  hud: HudView | null
  nav: ReactNode
  timer: ReactNode
  celebrations: ReactNode
  status: ReactNode
  overlays: ReactNode
  skipLabel: string
  children: ReactNode
}

export interface PanelProps {
  title?: ReactNode
  actions?: ReactNode
  tone?: 'raised' | 'sunken' | 'plain'
  level?: 2 | 3 | 4 | 'none'
  as?: 'section' | 'aside' | 'div'
  labelledBy?: string
  ariaLabel?: string
  testId?: string
  win?: string
  className?: string
  children: ReactNode
}

export interface IconProps {
  name: IconName
  size?: number
  tier?: Tier | 'ui' | 'done'
  label?: string
}

export interface MasteryPortraitProps {
  hero: HeroView | null
  size: 'hud' | 'token' | 'hero' | 'sheet'
  showNextOutfit?: boolean
  label?: string
  labels?: { slots: readonly [string, string, string] }
  /** Effective look; absent means the legacy portrait. */
  cosmetics?: CosmeticsSelection
  /** Explicit preview: lets the pure avatar art draw when `hero` is null. */
  preview?: boolean
  animate?: boolean
}

export interface HomeSceneLabels {
  title: string
  day: string
  fire: string
  perLog: string | null
  signNext: string
  signLeft: string
  invitation: string | null
  hero: string
  /** Pre-translated accessible name and title of the flame (`home.chain.flame`). */
  flame?: string
  /** Pre-translated accessible name and title of the rest tents (`home.tokens.summary`), no count/cap text. */
  tokens?: string
}

export interface HomeSceneProps {
  view: HomeSceneView
  labels: HomeSceneLabels
  onOpenMastery?: (id: string) => void
  /** Test id for the invitation line (Home passes `at-risk-hint` while at risk). */
  invitationTestId?: string
}

export interface RankTrackProps {
  regions: readonly RegionView[]
  position: number
  trueScalePct: number
  compact?: boolean
  showTable: boolean
  /** The hero for the road's token; the fallback ignores it. */
  hero?: HeroView | null
}

export interface StreakEmblemProps {
  days: number
  best: number
  flameLevel: 1 | 2 | 3 | 4
  size: 'hud' | 'scene' | 'celebration'
  labels: { days: string; best: string | null; flame: string }
  // `streak-days` and `streak-best` test ids sit on the day-count text alone, so a header can wrap just that text.
}

export interface RestTokensProps {
  count: number
  cap: number
  size: 'hud' | 'scene'
  label: string
}

export interface DayRingProps {
  sec: number
  targetSec: number
  label: string
}

export interface AchievementItemProps {
  item: AchievementItemView
  size: 'slot' | 'detail' | 'mini'
  selected?: boolean
  testId?: string
}

export interface AchievementWallProps {
  sets: readonly AchievementSetView[]
  activeSet: AchievementSetView['id']
  selectedKey: string | null
  onSelect(key: string): void
  onSetChange(id: AchievementSetView['id']): void
  summary: { earned: number; total: number }
  next: {
    item: AchievementItemView
    remainingSec: number | null
    remainingDays: number | null
  } | null
  recent: readonly AchievementItemView[]
  detailFooter?: ReactNode
}

export interface BranchMarkProps {
  branch: { index: number; title: string; color: string | null }
  size?: 'chip' | 'row'
  icon?: IconName
}

export interface CelebrationArtProps {
  kind: 'rankUp' | 'levelUp' | 'achievement' | 'streak' | 'master' | 'planted' | 'light'
  tier: Tier
  label: string
  rankIndex?: number
  level?: number
  days?: number
  glyph?: Glyph
  outfitTier?: 0 | 1 | 2 | 3
  outfitChanged?: boolean
  regionIndex?: number
  progress?: number
  /** Seed of the planted camp (the onboarding seed); the planted kind draws with it. */
  seed?: number
  /** The `light` kind: the item frame of a light beat, 16 art px (toast) or 24 (banner); the fallback draws nothing. */
  lightSize?: 16 | 24
  /** The `light` kind: the picture inside the frame (an icon name, signpost, day ring); null draws the level number. */
  lightGlyph?: IconName | 'signpost' | 'dayRing' | null
  reduceMotion: boolean
  quiet: boolean
}

export interface MosaicPainterProps {
  cells: readonly MosaicCellView[]
  branches: readonly MosaicBranchView[]
  level: number
  order: 'square' | 'rows'
  label: string
}

export interface GraphNodeDraw {
  id: string
  title: string
  x: number
  y: number
  r: number
  progress: number
  depth: number
  archived: boolean
}

export interface GraphNodeProps {
  node: GraphNodeDraw
  selected: boolean
  focused: boolean
  hiddenChildren: number | undefined
  badge: string | null
  metrics: GraphMetrics
}

/** Words a page passes in; each part falls back to its built-in words only when absent. */
export interface ChartLabels {
  less?: string
  more?: string
  rule?: string
  units?: { h: string; min: string }
}

export interface HeatmapPainterProps {
  cells: readonly {
    i: number
    day: string
    sec: number
    level: 0 | 1 | 2 | 3 | 4
    col: number
    row: number
    /** Relative heat 0..1 from the raw seconds; derived by the part when absent. */
    readonly intensity?: number
    /** True when the day is above the heat reference (drawn with a cap). */
    readonly clipped?: boolean
    /** Seconds that heat 1 stands for. */
    readonly referenceSec?: number
  }[]
  cols: number
  months: readonly { col: number; label: string }[]
  weekdays: readonly string[]
  label: string
  onHover?: (day: string | null) => void
  labels?: ChartLabels
}

export interface BarsPainterProps {
  bars: readonly { day: string; sec: number }[]
  targetSec: number | null
  label: string
  weekdayInitials: readonly string[]
  labels?: ChartLabels
}

/** The 11 material arts of the ladder (ids of the baked art, see skins/pixel/sprites/materials). */
export type MaterialArtId =
  | 'silver'
  | 'gold'
  | 'diamond'
  | 'obsidian'
  | 'crystal'
  | 'starlight'
  | 'master'
  | 'grandmaster'
  | 'legend'
  | 'myth'
  | 'eternal'

export interface MaterialBadgeProps {
  /** Null means not earned yet: an empty, ink-outlined socket. */
  art: MaterialArtId | null
  mode: 'static' | 'idle' | 'promotion'
  /** Both draw 64 art px; `stage` is positioned by the caller. */
  size: 'card' | 'stage'
  /** Pre-translated accessible name (aria-label of the role="img" wrapper). */
  label: string
  reduceMotion: boolean
  quiet: boolean
  /** Which badge this is: a small icon on a plate at the bottom-right corner (pixel skin; the fallback ignores it). */
  emblem?: IconName
  /** Called once when the promotion ended, or at once when it is suppressed (reduceMotion, quiet). */
  onPromotionEnd?: () => void
}

// ---------------------------------------------------------------------------
// SkinParts
// ---------------------------------------------------------------------------

export interface SkinParts {
  ShellFrame: ComponentType<ShellFrameProps>
  Panel: ComponentType<PanelProps>
  Icon: ComponentType<IconProps>
  MasteryPortrait: ComponentType<MasteryPortraitProps>
  HomeScene: ComponentType<HomeSceneProps>
  RankTrack: ComponentType<RankTrackProps>
  StreakEmblem: ComponentType<StreakEmblemProps>
  RestTokens: ComponentType<RestTokensProps>
  DayRing: ComponentType<DayRingProps>
  AchievementItem: ComponentType<AchievementItemProps>
  AchievementWall: ComponentType<AchievementWallProps>
  BranchMark: ComponentType<BranchMarkProps>
  CelebrationArt: ComponentType<CelebrationArtProps>
  MosaicPainter: ComponentType<MosaicPainterProps>
  GraphNode: ComponentType<GraphNodeProps>
  HeatmapPainter: ComponentType<HeatmapPainterProps>
  BarsPainter: ComponentType<BarsPainterProps>
  MaterialBadge: ComponentType<MaterialBadgeProps>
}

// ---------------------------------------------------------------------------
// Re-export ConfettiProps for external consumers
// ---------------------------------------------------------------------------

export type { ConfettiProps }

// ---------------------------------------------------------------------------
// Skin context value
// ---------------------------------------------------------------------------

export interface SkinContextValue {
  id: Skin
  def: SkinDefinition
  parts: SkinParts
  version: number
  /** Effective cosmetic look; null/undefined means legacy. */
  cosmetics?: CosmeticsSelection | null
}
