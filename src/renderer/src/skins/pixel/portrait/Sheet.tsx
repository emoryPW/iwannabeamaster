// Sheet size of MasteryPortrait: the figure on a 56 x 8 pedestal plus three gear slots (scr/mastery 1.1).
import type { HeroView } from '@shared/questViews'
import type { CosmeticsSelection } from '@shared/cosmetics'
import { PixelSprite } from '../../_kit/PixelSprite'
import type { Grid } from '../../_kit/sprite'
import { nextOutfit, type GearSlot as Slot } from '../sprites/hero'
import { Figure, figureGrids } from './Figure'
import { GearSlot, RAMPS, archivedGrid } from './GearSlot'

const SLOTS: readonly Slot[] = ['head', 'body', 'hand']
const PEDESTAL: Grid = Array.from({ length: 8 }, (_, y) =>
  y === 0 ? 'S'.repeat(56) : y === 7 ? 'K'.repeat(56) : 'Z'.repeat(56)
)

export interface SheetProps {
  hero: HeroView | null
  showNextOutfit: boolean
  slotLabels: readonly [string, string, string]
  /** Effective look; absent draws the legacy figure. */
  look?: CosmeticsSelection | undefined
  /** Explicit preview: draw the pure tier 0 figure without a hero. */
  pure?: boolean
  /** Show the low-frequency blink frame. */
  blink?: boolean
}

export function Sheet({
  hero,
  showNextOutfit,
  slotLabels,
  look,
  pure = false,
  blink = false
}: SheetProps): React.JSX.Element {
  const tier = hero?.outfit.tier ?? 0
  const rank = hero?.rankIndex
  const drawn = hero || pure
  const figure = drawn
    ? figureGrids('sheet', tier, rank, look, blink)
    : { open: nextOutfit(0), closed: null }
  return (
    <div className="pq-sheet">
      <div className="pq-sheet-figure" data-testid="sheet-hero" aria-hidden="true">
        <PixelSprite grid={PEDESTAL} className="pq-sheet-pedestal" />
        <span className="pq-sheet-body">
          <Figure
            open={figure.open}
            closed={figure.closed}
            ramp={RAMPS[tier]}
            className="pq-sprite"
            {...(hero?.archived ? { map: archivedGrid } : {})}
          />
        </span>
      </div>
      <div className="pq-sheet-slots">
        {SLOTS.map((s, i) => (
          <GearSlot
            key={s}
            slot={s}
            tier={tier}
            next={hero?.outfit.nextTier ?? null}
            showNext={showNextOutfit && hero !== null}
            label={slotLabels[i]}
            ghost={hero === null}
          />
        ))}
      </div>
    </div>
  )
}
