// Tabletop MasteryPortrait: the adventurer. hud and token are the framed bust, hero the full figure, sheet the framed
// character sheet portrait. The effective cosmetic look recolours face and hair and picks the cap; the outfit tier
// changes the tunic.
import { DEFAULT_COSMETICS } from '@shared/cosmetics'
import { useSkin } from '../../context'
import type { MasteryPortraitProps } from '../../types'
import { adventurerLook } from '../model'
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
  const archived = hero?.archived === true
  const attrs = {
    'data-size': size,
    'data-tier': tier,
    'data-silhouette': drawn ? undefined : '',
    'data-archived': archived ? '' : undefined
  }
  const art =
    size === 'sheet' ? (
      <AdventurerPrint look={look} tier={tier} />
    ) : size === 'hero' ? (
      <AdventurerFigure look={look} tier={tier} />
    ) : (
      <AdventurerBust look={look} tier={tier} />
    )
  if (size === 'sheet')
    return (
      <div
        className="tt-portrait"
        {...attrs}
        {...(label ? { role: 'group', 'aria-label': label } : {})}
      >
        {art}
      </div>
    )
  // The other sizes are decorative: a label never turns them into images.
  return (
    <span className="tt-portrait" {...attrs} aria-hidden="true">
      {art}
    </span>
  )
}

export const part = { name: 'MasteryPortrait', component: MasteryPortrait }
