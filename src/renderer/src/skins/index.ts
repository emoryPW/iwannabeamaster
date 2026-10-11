// Skins barrel (SK 5.1, Appendix D: R1g owns this file).
// Skin parts must NOT import this barrel (cycle: registry -> pixel -> parts). Use ../../parts, ../../types, ../../_fallback/DataTable or _kit.
// Pages import from '@renderer/skins' or '@renderer/skins/parts'.

export { useSkin } from './context'
export type { SkinContextValue } from './types'
export {
  FrameLayoutContext,
  useFrameLayout,
  type FrameLayoutValue,
  type FrameTier
} from './FrameLayout'
export { PART_NAMES } from './types'
export type {
  SkinDefinition,
  SkinParts,
  GraphMetrics,
  ShellFrameProps,
  PanelProps,
  IconProps,
  MasteryPortraitProps,
  HomeSceneProps,
  HomeSceneLabels,
  RankTrackProps,
  StreakEmblemProps,
  RestTokensProps,
  DayRingProps,
  AchievementItemProps,
  AchievementWallProps,
  BranchMarkProps,
  CelebrationArtProps,
  MosaicPainterProps,
  GraphNodeDraw,
  GraphNodeProps,
  HeatmapPainterProps,
  BarsPainterProps
} from './types'
export { SkinProvider, type SkinProviderProps } from './SkinProvider'
export { availableSkins, loadSkin } from './registry'
export {
  HEAT_MIN_REF_SEC,
  heatReference,
  heatOf,
  heatReadings,
  withHeat,
  heatPercent,
  heatFill,
  type HeatReading
} from './_kit/heatScale'
export { needsReadableHint } from './_kit/grain'
export { DataTable, type DataTableProps } from './_fallback/DataTable'
export {
  ShellFrame,
  Panel,
  Icon,
  MasteryPortrait,
  HomeScene,
  RankTrack,
  StreakEmblem,
  RestTokens,
  DayRing,
  AchievementItem,
  AchievementWall,
  BranchMark,
  CelebrationArt,
  MosaicPainter,
  GraphNode,
  HeatmapPainter,
  BarsPainter,
  MaterialBadge
} from './parts'
