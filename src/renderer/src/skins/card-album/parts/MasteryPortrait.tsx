// Card album MasteryPortrait: the adventurer as a hero card. hud and token are the bust card, hero the full figure
// (on the camp), sheet the hero card print. The foil frame (a colour by rank band) is CSS on the card; the effective
// cosmetic look recolours face, hair and crown, and the outfit tier recolours the armour.
import { DEFAULT_COSMETICS } from '@shared/cosmetics'
import { useSkin } from '../../context'
import type { MasteryPortraitProps } from '../../types'
import { adventurerLook, frameBand } from '../model'
import { AdventurerBust, AdventurerFigure, AdventurerPrint } from '../scene/Adventurer'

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
      <AdventurerPrint look={look} tier={tier} candy={rank} />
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
