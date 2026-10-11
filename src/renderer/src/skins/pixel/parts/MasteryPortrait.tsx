// Pixel MasteryPortrait: bust (hud, token), figure (hero) and the character sheet (SK 3.4, scr/mastery 1.1).
import { DEFAULT_COSMETICS } from '@shared/cosmetics'
import type { MasteryPortraitProps } from '../../types'
import { useSkin } from '../../context'
import { PixelSprite } from '../../_kit/PixelSprite'
import type { Grid } from '../../_kit/sprite'
import { cosmeticVars } from '../sprites/cosmetics'
import { nextOutfit } from '../sprites/hero'
import { RAMPS, archivedGrid, ghostGrid } from '../portrait/GearSlot'
import { Figure, figureGrids } from '../portrait/Figure'
import { portraitFor, tokenFor } from '../sprites/bust'
import { Sheet } from '../portrait/Sheet'

function MasteryPortrait({
  hero,
  size,
  showNextOutfit = false,
  label,
  labels,
  cosmetics,
  preview = false,
  animate
}: MasteryPortraitProps): React.JSX.Element {
  const ctxLook = useSkin().cosmetics ?? undefined
  // The look is used for a real hero, or for an explicit preview; a missing hero stays a ghost otherwise.
  const pure = hero === null && preview
  const look =
    hero || pure ? (cosmetics ?? ctxLook ?? (pure ? DEFAULT_COSMETICS : undefined)) : undefined
  const blink = animate ?? size !== 'token'
  const tier = hero?.outfit.tier ?? 0
  const rank = hero?.rankIndex
  const archived = hero?.archived === true
  const vars = look ? cosmeticVars(look) : undefined
  if (size === 'sheet') {
    const slots = labels?.slots ?? ['', '', '']
    return (
      <div
        className="pq-portrait"
        data-size="sheet"
        data-tier={tier}
        data-silhouette={hero || pure ? undefined : ''}
        data-archived={archived ? '' : undefined}
        data-look={look ? '' : undefined}
        style={vars}
        {...(label ? { role: 'group', 'aria-label': label } : {})}
      >
        <Sheet
          hero={hero}
          showNextOutfit={showNextOutfit}
          slotLabels={slots}
          look={look}
          pure={pure}
          blink={blink}
        />
      </div>
    )
  }
  const legacy = (): Grid =>
    size === 'hero'
      ? nextOutfit(0)
      : size === 'token'
        ? ghostGrid(tokenFor(0))
        : ghostGrid(portraitFor(0))
  const shown =
    hero || pure ? figureGrids(size, tier, rank, look, blink) : { open: legacy(), closed: null }
  // decorative sizes: aria-hidden, a label never turns them into images
  return (
    <span
      className="pq-portrait"
      data-size={size}
      data-tier={tier}
      data-silhouette={hero || pure ? undefined : ''}
      data-archived={archived ? '' : undefined}
      data-look={look ? '' : undefined}
      style={vars}
      aria-hidden="true"
    >
      <span className={archived ? 'pq-portrait-art pq-portrait-archived' : 'pq-portrait-art'}>
        {hero || pure ? (
          <Figure
            open={shown.open}
            closed={shown.closed}
            ramp={RAMPS[tier]}
            {...(archived ? { map: archivedGrid } : {})}
          />
        ) : (
          <PixelSprite grid={shown.open} ramp={RAMPS[tier]} />
        )}
      </span>
    </span>
  )
}

export const part = { name: 'MasteryPortrait', component: MasteryPortrait }
