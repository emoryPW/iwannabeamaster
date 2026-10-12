// Card album MasteryPortrait: the adventurer as a hero card. hud and token are the bust card, hero the full figure
// (on the camp), sheet the hero card print (a backdrop slot under an always-vector figure). The foil frame (a colour by rank band) is CSS on the card; the effective
// cosmetic look recolours face, hair and crown, and the outfit tier recolours the armour.
import { DEFAULT_COSMETICS } from '@shared/cosmetics'
import { ArtSlot } from '../../_kit/ArtSlot'
import { useSkin } from '../../context'
import type { MasteryPortraitProps } from '../../types'
import { ARTWORK } from '../assets/artwork'
import { adventurerLook, frameBand } from '../model'
import {
  AdventurerBust,
  AdventurerFigure,
  AdventurerPrintBackdrop,
  AdventurerPrintFigure
} from '../scene/Adventurer'

function MasteryPortrait({
  hero,
  size,
  label,
  cosmetics,
  preview = false
}: MasteryPortraitProps): React.JSX.Element {
  const ctxLook = useSkin().cosmetics ?? undefined
  // The look is used for a real hero or an explicit preview; a missing hero stays a flat silhouette otherwise.
  const pure = hero === null && preview
  const drawn = hero !== null || pure
  const look = adventurerLook(cosmetics ?? ctxLook ?? (pure ? DEFAULT_COSMETICS : undefined))
  const tier = hero?.outfit.tier ?? 1
  const rank = hero?.rankIndex ?? 0
  const archived = hero?.archived === true
  const attrs = {
    'data-size': size,
    'data-tier': tier,
    'data-band': frameBand(rank),
    'data-silhouette': drawn ? undefined : '',
    'data-archived': archived ? '' : undefined
  }
  const art =
    size === 'sheet' ? (
      // The slot may replace the print's scenery only; the figure (face, hair, crown, outfit tier) is always vector on top.
      <div className="ca-print-stack">
        <ArtSlot
          id="card-album.portrait"
          src={ARTWORK.portrait}
          className="ca-portrait-slot"
          fallback={<AdventurerPrintBackdrop candy={rank} />}
        />
        <AdventurerPrintFigure look={look} tier={tier} />
      </div>
    ) : size === 'hero' ? (
      <AdventurerFigure look={look} tier={tier} />
    ) : (
      <AdventurerBust look={look} tier={tier} candy={rank} />
    )
  if (size === 'sheet')
    return (
      <div
        className="ca-portrait"
        {...attrs}
        {...(label ? { role: 'group', 'aria-label': label } : {})}
      >
        {art}
      </div>
    )
  // The other sizes are decorative: a label never turns them into images.
  return (
    <span className="ca-portrait" {...attrs} aria-hidden="true">
      {art}
    </span>
  )
}

export const part = { name: 'MasteryPortrait', component: MasteryPortrait }
