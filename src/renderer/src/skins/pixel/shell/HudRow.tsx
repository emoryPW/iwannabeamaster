// The HUD row (scr/shell 2.2): portrait, hero, practice, mastery slots. Streak, tokens and the Steam
// LED come from the header slots; the Today window sits in the left column (R5a places it).
import type { HudView } from '@shared/questViews'
import { useFrameLayout } from '../../FrameLayout'
import { HeroPortrait, HeroWindow } from './HeroWindow'
import { MasterySlots } from './MasterySlots'
import { PracticeWindow } from './PracticeWindow'
import { MAX_PIPS } from './hud'

export interface HudRowProps {
  hud: HudView
  tier?: 'full' | 'medium'
  compact?: boolean
  tight?: boolean
}

const TIGHT_MAX_PIPS = 20

export function HudRow({
  hud,
  tier = 'full',
  compact = false,
  tight = false
}: HudRowProps): React.JSX.Element {
  const { tier: frameTier } = useFrameLayout()
  const domTier = typeof document !== 'undefined' ? document.documentElement.dataset.tier : ''
  const isTight = tight || frameTier === 'tight' || domTier === 'tight'
  const isCompact =
    compact || isTight || frameTier === 'compact' || domTier === 'compact'
  const maxPips = isTight ? TIGHT_MAX_PIPS : MAX_PIPS[tier]
  return (
    <>
      <HeroPortrait hero={hud.hero} />
      <HeroWindow hero={hud.hero} maxPips={maxPips} compact={isCompact} tight={isTight} />
      <PracticeWindow practice={hud.practice} />
      <MasterySlots others={hud.others} tier={tier} />
    </>
  )
}
