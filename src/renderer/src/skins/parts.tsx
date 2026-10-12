// Facade: dispatchers that read the current skin's parts from context (SK 4.2).
// Pages import these named exports and never import a specific skin's parts directly.

import { createElement, type ComponentType } from 'react'
import { useSkin } from './context'
import type { SkinParts } from './types'

function cast<T>(value: unknown): T {
  return value as T
}

function dispatch<K extends keyof SkinParts>(name: K): SkinParts[K] {
  const Dispatcher = (props: object): React.JSX.Element => {
    const Part = useSkin().parts[name] as unknown as ComponentType<object>
    return createElement(Part, props)
  }
  Dispatcher.displayName = `Skin(${name})`
  return cast<SkinParts[K]>(Dispatcher)
}

export const ShellFrame = dispatch('ShellFrame')
export const Panel = dispatch('Panel')
export const Icon = dispatch('Icon')
export const MasteryPortrait = dispatch('MasteryPortrait')
export const HomeScene = dispatch('HomeScene')
export const RankTrack = dispatch('RankTrack')
export const StreakEmblem = dispatch('StreakEmblem')
export const RestTokens = dispatch('RestTokens')
export const DayRing = dispatch('DayRing')
export const AchievementItem = dispatch('AchievementItem')
export const AchievementWall = dispatch('AchievementWall')
export const BranchMark = dispatch('BranchMark')
export const CelebrationArt = dispatch('CelebrationArt')
export const MosaicPainter = dispatch('MosaicPainter')
export const GraphNode = dispatch('GraphNode')
export const HeatmapPainter = dispatch('HeatmapPainter')
export const BarsPainter = dispatch('BarsPainter')
export const MaterialBadge = dispatch('MaterialBadge')
